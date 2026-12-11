from fastapi import APIRouter, UploadFile, File
from app.services.product_retrival import RetrivalService
from app.schemas.search import ProductResponse, SearchResponse, TextSearchRequest

router = APIRouter(prefix="/product")
retrival_service = RetrivalService()

@router.post("/search")
def search_text(req: TextSearchRequest) : 
    print(req.query)
    results =  retrival_service.get_product_from_query(req.query)
    products = [
        ProductResponse(
            id=results["ids"][0][i],
            title=metadata["title"],
            price=float(metadata["price"]),
            category=metadata["category"],
            image=metadata["img"],
            productURL=metadata["link"],
            distance=float(results["distances"][0][i])
        )
        for i, metadata in enumerate(results["metadatas"][0])
    ]

    return SearchResponse(
        products=products,
        total=len(products)
    )


@router.post("/search/image")
async def search_image(image: UploadFile = File(...)) : 
    results = await retrival_service.get_product_from_image(image)
    
    products = [
        ProductResponse(
            id=results["ids"][0][i],
            title=metadata["title"],
            price=float(metadata["price"]),
            category=metadata["category"],
            image=metadata["img"],
            productURL=metadata["link"],
            distance=float(results["distances"][0][i])
        )
        for i, metadata in enumerate(results["metadatas"][0])
    ]

    return SearchResponse(
        products=products,
        total=len(products)
    )