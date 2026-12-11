
"""
build_db.py

Builds two ChromaDB collections:
    products_image : CLIP embeddings of product images
    products_text  : CLIP embeddings of product titles

Install:
    pip install sentence-transformers chromadb pillow requests pandas

Run:
    python build_db.py
"""

import math
import requests
import pandas as pd
import chromadb
import torch

from io import BytesIO
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from sentence_transformers import SentenceTransformer


# ---------- SETTINGS ----------

PRODUCTS_CSV = "amazon_products.csv"
CATEGORIES_CSV = "amazon_categories.csv"

MAX_PRODUCTS = 15000
N_CATEGORIES = 12
KEEP = []

CHUNK = 256
BATCH = 32
THREADS = 16

DB_DIR = "chroma_db"

MODEL_NAME = "clip-ViT-B-32"




# ---------- 1. LOAD AND CLEAN DATA ----------

print("Loading datasets...")

df = pd.read_csv(PRODUCTS_CSV)
df.columns = df.columns.str.lower()

cats = pd.read_csv(CATEGORIES_CSV)
cats.columns = cats.columns.str.lower()

IMG = "imageurl" if "imageurl" in df.columns else "imgurl"

df = df.merge(
    cats,
    left_on="category_id",
    right_on="id"
)

df = df.dropna(subset=["asin", "title", IMG])

df = df[
    (df["price"] > 0) &
    (df["reviews"] > 0)
].drop_duplicates("asin")

df["listprice"] = df["listprice"].fillna(0)

df["discount"] = (
    (1 - df["price"] / df["listprice"]) * 100
).where(
    df["listprice"] > df["price"], 0
).round()

df["boughtinlastmonth"] = (
    df["boughtinlastmonth"].fillna(0)
)

df["isbestseller"] = (
    df["isbestseller"].fillna(False)
)


# ---------- 2. CATEGORY SAMPLING ----------

if not KEEP:
    KEEP = (
        df["category_name"]
        .value_counts()
        .head(N_CATEGORIES)
        .index.tolist()
    )

print("Categories:", KEEP)

per_cat = math.ceil(
    MAX_PRODUCTS * 1.3 / len(KEEP)
)

df = df[
    df["category_name"].isin(KEEP)
].sample(
    frac=1,
    random_state=42
)

df = (
    df.groupby("category_name")
    .head(per_cat)
    .sample(frac=1, random_state=42)
)

# Restrict to the intended catalog size.
df = df.head(MAX_PRODUCTS)

print("Selected products:", len(df))


# ---------- 3. LOAD MODEL AND DATABASE ----------

print("Loading CLIP model...")
print("PyTorch version:", torch.__version__)
print("PyTorch CUDA version:", torch.version.cuda)
print("CUDA available:", torch.cuda.is_available())
print("GPU count:", torch.cuda.device_count())

if torch.cuda.is_available():
    print("GPU:", torch.cuda.get_device_name(0))

device = "cuda" if torch.cuda.is_available() else "cpu"

print("Using:", device)

model = SentenceTransformer(MODEL_NAME, device=device)

client = chromadb.PersistentClient(
    path=DB_DIR
)

image_col = client.get_or_create_collection(
    name="products_image",
    metadata={"hnsw:space": "cosine"}
)

text_col = client.get_or_create_collection(
    name="products_text",
    metadata={"hnsw:space": "cosine"}
)


# ---------- 4. RESUME SUPPORT ----------

image_done = set(image_col.get()["ids"])
text_done = set(text_col.get()["ids"])

# Process a product if either embedding is missing.
image_missing = set(df["asin"].astype(str)) - image_done
text_missing = set(df["asin"].astype(str)) - text_done

pending_ids = image_missing | text_missing

rows = (
    df[df["asin"].astype(str).isin(pending_ids)]
    .to_dict("records")
)

print("Existing image embeddings:", len(image_done))
print("Existing text embeddings:", len(text_done))
print("Products pending:", len(rows))


# ---------- 5. IMAGE DOWNLOAD ----------

def fetch(row):
    try:
        response = requests.get(
            row[IMG],
            timeout=10,
            headers={"User-Agent": "Mozilla/5.0"}
        )

        response.raise_for_status()

        image = Image.open(
            BytesIO(response.content)
        ).convert("RGB")

        return row, image

    except Exception:
        return row, None


# ---------- 6. METADATA BUILDER ----------

def build_metadata(row):

    return {
        "title": str(row["title"]),
        "price": float(row["price"]),
        "discount": float(row["discount"]),

        "stars": (
            float(row["stars"])
            if pd.notna(row.get("stars"))
            else 0.0
        ),

        "reviews": int(row["reviews"]),

        "bestseller": bool(row["isbestseller"]),

        "bought": int(row["boughtinlastmonth"]),

        "category": str(row["category_name"]),

        "img": str(row[IMG]),
        "link": str(row["producturl"])
    }


# ---------- 7. GENERATE AND STORE EMBEDDINGS ----------

total = 0

with ThreadPoolExecutor(THREADS) as executor:

    for i in range(0, len(rows), CHUNK):

        chunk = rows[i:i + CHUNK]

        good = [
            (row, image)
            for row, image in executor.map(fetch, chunk)
            if image is not None
        ]

        if not good:
            continue

        # Keep track of products independently for each collection.
        image_items = [
            (row, image)
            for row, image in good
            if str(row["asin"]) not in image_done
        ]

        text_items = [
            row
            for row, image in good
            if str(row["asin"]) not in text_done
        ]

        # IMAGE EMBEDDINGS
        if image_items:

            image_vectors = model.encode(
                [image for row, image in image_items],
                batch_size=BATCH,
                normalize_embeddings=True
            )

            image_col.add(
                ids=[
                    str(row["asin"])
                    for row, image in image_items
                ],

                embeddings=image_vectors.tolist(),

                metadatas=[
                    build_metadata(row)
                    for row, image in image_items
                ]
            )

            image_done.update(
                str(row["asin"])
                for row, image in image_items
            )

        # TITLE EMBEDDINGS
        if text_items:

            text_vectors = model.encode(
                [str(row["title"]) for row in text_items],
                batch_size=BATCH,
                normalize_embeddings=True
            )

            text_col.add(
                ids=[
                    str(row["asin"])
                    for row in text_items
                ],

                embeddings=text_vectors.tolist(),

                metadatas=[
                    build_metadata(row)
                    for row in text_items
                ]
            )

            text_done.update(
                str(row["asin"])
                for row in text_items
            )

        total += len(good)

        print(
            f"Processed {total} | "
            f"Image DB: {image_col.count()} | "
            f"Text DB: {text_col.count()}"
        )


# ---------- 8. SANITY CHECK ----------

print("\nBUILD COMPLETE")

print("Image collection:", image_col.count())
print("Text collection:", text_col.count())

print("\nTesting text retrieval...")

query = "a gift for someone who loves cooking"

query_vector = model.encode(
    query,
    normalize_embeddings=True
).tolist()

results = text_col.query(
    query_embeddings=[query_vector],
    n_results=5
)

for metadata, distance in zip(
    results["metadatas"][0],
    results["distances"][0]
):
    print(
        f"{distance:.3f} | "
        f"{metadata['category']} | "
        f"{metadata['title'][:70]}"
    )

print("\nTesting image retrieval...")

sample = image_col.get(limit=1)

print("Sample product:", sample["metadatas"][0]["title"])

print("\nDone!")
