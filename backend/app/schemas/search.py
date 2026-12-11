from pydantic import BaseModel
from typing import List


class TextSearchRequest(BaseModel) : 
    query: str

class ProductResponse(BaseModel):
    id: str
    title: str
    price: float
    category: str
    image: str
    productURL: str
    distance: float | None = None


class SearchResponse(BaseModel):
    products: List[ProductResponse]
    total: int