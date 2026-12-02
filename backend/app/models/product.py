from typing import List, Optional

from pydantic import BaseModel, Field, computed_field, model_validator

from app.models.category import Category
from app.models.collection import Collection


class ProductImage(BaseModel):
    id: int
    image: Optional[str] = None
    order: int = 1

    class Config:
        from_attributes = True

class ProductOption(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    values: List[str] = Field(..., min_length=1)


class ProductVariant(BaseModel):
    id: int
    product_id: Optional[int] = None
    sku: Optional[str] = None
    status: Optional[str] = None
    price: float
    old_price: Optional[float] = 0.0
    inventory: int = 0
    age: Optional[str] = None
    size: Optional[str] = None
    color: Optional[str] = None
    width: Optional[int] = None
    length: Optional[int] = None
    attributes: dict[str, str] = Field(default_factory=dict)

    class Config:
        from_attributes = True

class VariantWithStatus(BaseModel):
    id: Optional[int] = None
    price: Optional[float] = Field(None, gt=0)
    old_price: Optional[float] = 0.0
    inventory: int = Field(..., ge=0)
    size: Optional[str] = None
    color: Optional[str] = None
    width: Optional[int] = None
    length: Optional[int] = None
    age: Optional[str] = None
    attributes: Optional[dict[str, str]] = None

class ProductCreate(BaseModel):
    name: Optional[str] = Field(None)
    description: Optional[str] = None
    brand_id: Optional[int] = None
    category_ids: Optional[List[int]] = None
    collection_ids: Optional[List[int]] = None
    tags_ids: Optional[List[int]] = None
    active: Optional[bool] = True
    is_new: Optional[bool] = False

class ReviewCreate(BaseModel):
    product_id: int = Field(..., gt=0)
    text: str = Field(..., min_length=1, description="Review text is required")
    rating: int = Field(..., ge=1, le=5, description="Rating must be between 1 and 5")


class Product(BaseModel):
    id: int
    name: Optional[str] = None
    sku: Optional[str] = None
    slug: str
    description: Optional[str] = None
    images: Optional[List[ProductImage]] = []
    variants: Optional[List[ProductVariant]] = None
    options: List[ProductOption] = Field(default_factory=list)
    categories: Optional[List[Category]] = []
    collections: Optional[List[Collection]] = []
    active: Optional[bool] = True
    is_new: Optional[bool] = False

    @computed_field
    @property
    def in_stock(self) -> bool:
        return any(v.inventory > 0 for v in self.variants or [])

    class Config:
        from_attributes = True

class ProductSearch(BaseModel):
    id: int
    name: Optional[str] = None
    sku: Optional[str] = None
    slug: str
    image: Optional[str] = None
    images: Optional[List[str]] = []
    in_stock: bool = True
    variants: Optional[List[ProductVariant]] = []
    active: Optional[bool] = True
    is_new: Optional[bool] = False

class AvailableFilterValue(BaseModel):
    value: str
    count: int


class AvailableFilter(BaseModel):
    name: str
    values: List[AvailableFilterValue]


class FeedProducts(BaseModel):
    products: List[ProductSearch]
    total_count: int
    limit: int
    next_cursor: str | None
    available_filters: List[AvailableFilter] = Field(default_factory=list)

class IndexProducts(BaseModel):
    featured: List[ProductSearch]
    arrival: List[ProductSearch]
    trending: List[ProductSearch]

class ProductImageMetadata(ProductCreate):
    options: Optional[List[ProductOption]] = None
    variants: Optional[List[VariantWithStatus]] = None

class ImageMetadata(BaseModel):
    category_ids: Optional[List[int]] = None
    collection_ids: Optional[List[int]] = None
    tag_ids: Optional[List[int]] = None
    size: Optional[str] = None
    color: Optional[str] = None
    width: Optional[int] = None
    length: Optional[int] = None
    age: Optional[str] = None
    inventory: Optional[int] = None
    active: Optional[bool] = None
    is_new: Optional[bool] = None
    price: Optional[float] = None
    old_price: Optional[float] = None

class BulkVariantValue(BaseModel):
    attributes: dict[str, str]
    price: float = Field(..., gt=0)
    old_price: Optional[float] = 0.0
    inventory: int = Field(..., ge=0)


class VariantStructure(BaseModel):
    """One shared set of options and combinations, applied to every selected product."""
    options: List[ProductOption] = Field(..., min_length=1)
    variants: List[BulkVariantValue] = Field(..., min_length=1)


class ImagesBulkUpdate(BaseModel):
    image_ids: List[int]
    data: ImageMetadata
    variant_structure: Optional[VariantStructure] = None

    @model_validator(mode="after")
    def _pricing_is_either_simple_or_per_variant(self):
        # Price and stock are set per combination when a variant structure is sent.
        if self.variant_structure and any(
            getattr(self.data, field) is not None for field in ("price", "old_price", "inventory")
        ):
            raise ValueError("Price, old price and inventory are set per variant when variants are supplied")
        return self

class ProductImageBulkUrls(BaseModel):
    urls: list[str]

class ReviewStatus(BaseModel):
    has_purchased: bool
    has_reviewed: bool

class CategoryWithProducts(BaseModel):
    id: int
    name: Optional[str] = None
    slug: str = Field(..., min_length=1)
    products: Optional[List[ProductSearch]] = None
