import chromadb
from sentence_transformers import SentenceTransformer
from io import BytesIO
from fastapi import UploadFile
from PIL import Image

class RetrivalService() : 
    def __init__(self) : 
        self.MODEL_NAME = "clip-ViT-B-32"
        self.model = SentenceTransformer(self.MODEL_NAME, device="cpu")
        self.client = chromadb.PersistentClient(path="chroma_db")
        self.image_col = self.client.get_collection("products_image")
        self.text_col = self.client.get_collection("products_text")
        
    async def get_product_from_image(self, image: UploadFile) : 
        contents = await image.read()
        
        pil_image = Image.open(BytesIO(contents)).convert("RGB")
        embedding = self.model.encode(
            pil_image,
            normalize_embeddings=True
        ).tolist()

        results = self.image_col.query(
            query_embeddings=[embedding],
            n_results=20
        )

        return results

    def get_product_from_query(self, query:str) : 
        embedding = self.model.encode(
            query,
            normalize_embeddings=True
        ).tolist()

        text_results = self.image_col.query(
            query_embeddings=[embedding],
            n_results=20
        )
        
        return text_results