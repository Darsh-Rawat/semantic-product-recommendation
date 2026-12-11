
from fastapi import APIRouter, Depends, HTTPException
import chromadb
from sqlmodel import Session, select

from app.db.session import get_db
from app.models.whishlist import Wishlist
from app.routers.auth.dependencies import get_current_user

router = APIRouter(
    prefix="/wishlist",
    tags=["Wishlist"]
)

client = chromadb.PersistentClient(path="chroma_db")


@router.post("/{product_id}")
def add_to_wishlist(
    product_id: str,
    session: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    statement = select(Wishlist).where(
        Wishlist.user_id == current_user.id,
        Wishlist.product_id == product_id
    )

    existing = session.exec(statement).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Product already in wishlist"
        )

    item = Wishlist(
        user_id=current_user.id,
        product_id=product_id
    )

    session.add(item)
    session.commit()
    session.refresh(item)

    return {
        "message": "Product added to wishlist",
        "product_id": item.product_id
    }


@router.get("/")
def get_wishlist(
    session: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    statement = select(Wishlist).where(
        Wishlist.user_id == current_user.id
    )

    items = session.exec(statement).all()

    if not items:
        return {"total": 0, "products": []}

    product_ids = [item.product_id for item in items]
    products_collection = client.get_collection("products_image")

    results = products_collection.get(
        ids=product_ids,
        include=["metadatas"]
    )

    products = []

    for product_id, metadata in zip(
        results["ids"],
        results["metadatas"]
    ):
        products.append({
            "id": product_id,
            "title": metadata.get("title"),
            "price": metadata.get("price"),
            "category": metadata.get("category"),
            "image": metadata.get("img"),
            "productURL": metadata.get("link"),
            "stars": metadata.get("stars"),
            "reviews": metadata.get("reviews"),
        })

    return {
        "total": len(products),
        "products": products
    }


@router.delete("/{product_id}")
def remove_from_wishlist(
    product_id: str,
    session: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    statement = select(Wishlist).where(
        Wishlist.user_id == current_user.id,
        Wishlist.product_id == product_id
    )

    item = session.exec(statement).first()

    if not item:
        raise HTTPException(
            status_code=404,
            detail="Product not found in wishlist"
        )

    session.delete(item)
    session.commit()

    return {
        "message": "Product removed from wishlist",
        "product_id": product_id
    }


@router.get("/check/{product_id}")
def check_wishlist(
    product_id: str,
    session: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    statement = select(Wishlist).where(
        Wishlist.user_id == current_user.id,
        Wishlist.product_id == product_id
    )

    exists = session.exec(statement).first() is not None

    return {"is_saved": exists}
