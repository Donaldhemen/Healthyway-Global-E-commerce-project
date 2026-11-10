from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc
from typing import List, Optional, Dict, Any
from app.database import get_db
from app.models import (
    Category, Brand, Product, ProductVariant, ProductImage,
    ProductSpecification, Inventory, Review, User
)
from app.schemas import (
    CategoryResponse, BrandResponse, ProductCardResponse,
    ProductDetailResponse, ProductVariantSchema, ProductImageSchema,
    ProductSpecificationSchema, ReviewSchema, ReviewCreate
)
from app.auth import get_optional_current_user

router = APIRouter(prefix="/api/v1", tags=["Catalog & Discovery"])

@router.get("/categories", response_model=List[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).filter(Category.is_active == True).order_by(Category.display_order.asc()).all()
    return [
        CategoryResponse(
            id=c.id,
            parent_id=c.parent_id,
            name=c.name,
            slug=c.slug,
            description=c.description,
            image_url=c.image_url,
            display_order=c.display_order
        )
        for c in cats
    ]

@router.get("/brands", response_model=List[BrandResponse])
def get_brands(db: Session = Depends(get_db)):
    brands = db.query(Brand).all()
    return [
        BrandResponse(
            id=b.id,
            name=b.name,
            slug=b.slug,
            logo_url=b.logo_url,
            origin_country=b.origin_country
        )
        for b in brands
    ]

def map_product_card(p: Product) -> ProductCardResponse:
    prices = [v.price_ngn for v in p.variants if v.is_active]
    min_p = min(prices) if prices else 0.0
    max_p = max(prices) if prices else 0.0
    
    primary_img = ""
    for img in sorted(p.images, key=lambda x: (not x.is_primary, x.display_order)):
        primary_img = img.image_url
        break

    # Calculate average rating
    approved_reviews = [r for r in p.reviews if r.is_approved]
    avg_rating = round(sum(r.rating for r in approved_reviews) / len(approved_reviews), 1) if approved_reviews else 5.0
    
    in_stock = any(v.inventory and v.inventory.available_quantity > 0 for v in p.variants)
    tags_list = [t.strip() for t in p.tags.split(",") if t.strip()] if p.tags else []

    return ProductCardResponse(
        id=p.id,
        category_id=p.category_id,
        category_name=p.category.name if p.category else "",
        brand_name=p.brand.name if p.brand else "",
        name=p.name,
        slug=p.slug,
        short_description=p.short_description,
        warranty_months=p.warranty_months,
        is_featured=p.is_featured,
        price_min=min_p,
        price_max=max_p,
        primary_image=primary_img,
        rating_average=avg_rating,
        review_count=len(approved_reviews),
        in_stock=in_stock,
        tags=tags_list
    )

@router.get("/products", response_model=List[ProductCardResponse])
def get_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    featured: Optional[bool] = None,
    sort: Optional[str] = "newest", # newest, price_asc, price_desc, rating
    db: Session = Depends(get_db)
):
    query = db.query(Product).filter(Product.is_published == True)

    if category:
        # Match category slug or id
        query = query.join(Product.category).filter(
            or_(Category.slug == category, Category.id == category)
        )

    if brand:
        query = query.join(Product.brand).filter(
            or_(Brand.slug == brand, Brand.id == brand)
        )

    if q:
        search_term = f"%{q.strip().lower()}%"
        query = query.filter(
            or_(
                Product.name.ilike(search_term),
                Product.short_description.ilike(search_term),
                Product.full_description.ilike(search_term),
                Product.tags.ilike(search_term)
            )
        )

    if featured is not None:
        query = query.filter(Product.is_featured == featured)

    products = query.all()

    # In-memory price filter & sorting for accurate variant price ranges
    cards = [map_product_card(p) for p in products]

    if min_price is not None:
        cards = [c for c in cards if c.price_max >= min_price]
    if max_price is not None:
        cards = [c for c in cards if c.price_min <= max_price]

    if sort == "price_asc":
        cards.sort(key=lambda x: x.price_min)
    elif sort == "price_desc":
        cards.sort(key=lambda x: x.price_min, reverse=True)
    elif sort == "rating":
        cards.sort(key=lambda x: x.rating_average, reverse=True)
    else:
        # newest default
        cards.sort(key=lambda x: x.id, reverse=True)

    return cards

@router.get("/products/compare", response_model=List[Dict[str, Any]])
def compare_products(ids: str = Query(..., description="Comma-separated product IDs"), db: Session = Depends(get_db)):
    id_list = [i.strip() for i in ids.split(",") if i.strip()]
    if not id_list:
        return []
    
    products = db.query(Product).filter(Product.id.in_(id_list)).all()
    result = []
    for p in products:
        card = map_product_card(p)
        spec_map = {s.spec_key: s.spec_value for s in p.specifications}
        result.append({
            "product": card,
            "specifications": spec_map,
            "variants_count": len(p.variants),
            "warranty_months": p.warranty_months,
            "brand": p.brand.name if p.brand else ""
        })
    return result

@router.get("/products/{slug}", response_model=ProductDetailResponse)
def get_product_detail(slug: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(
        (Product.slug == slug) | (Product.id == slug)
    ).first()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )

    # Prepare variants with inventory counts
    variant_schemas = []
    for v in product.variants:
        on_hand = v.inventory.quantity_on_hand if v.inventory else 0
        reserved = v.inventory.quantity_reserved if v.inventory else 0
        avail = max(0, on_hand - reserved)
        variant_schemas.append(
            ProductVariantSchema(
                id=v.id,
                sku=v.sku,
                variant_name=v.variant_name,
                price_ngn=v.price_ngn,
                compare_at_price_ngn=v.compare_at_price_ngn,
                weight_kg=v.weight_kg,
                dimensions_cm=v.dimensions_cm,
                is_active=v.is_active,
                quantity_on_hand=on_hand,
                quantity_reserved=reserved,
                available_stock=avail
            )
        )

    image_schemas = [
        ProductImageSchema(
            id=img.id,
            image_url=img.image_url,
            alt_text=img.alt_text or "",
            is_primary=img.is_primary
        )
        for img in sorted(product.images, key=lambda x: (not x.is_primary, x.display_order))
    ]

    spec_schemas = [
        ProductSpecificationSchema(
            group_name=s.group_name or "General",
            spec_key=s.spec_key,
            spec_value=s.spec_value,
            display_order=s.display_order
        )
        for s in sorted(product.specifications, key=lambda x: (x.group_name, x.display_order))
    ]

    approved_reviews = [r for r in product.reviews if r.is_approved]
    avg_rating = round(sum(r.rating for r in approved_reviews) / len(approved_reviews), 1) if approved_reviews else 5.0

    review_schemas = [
        ReviewSchema(
            id=r.id,
            author_name=r.author_name,
            rating=r.rating,
            title=r.title,
            comment=r.comment,
            is_verified_purchase=r.is_verified_purchase,
            created_at=r.created_at
        )
        for r in sorted(approved_reviews, key=lambda x: x.created_at, reverse=True)
    ]

    return ProductDetailResponse(
        id=product.id,
        category=CategoryResponse(
            id=product.category.id,
            parent_id=product.category.parent_id,
            name=product.category.name,
            slug=product.category.slug,
            description=product.category.description,
            image_url=product.category.image_url,
            display_order=product.category.display_order
        ),
        brand=BrandResponse(
            id=product.brand.id,
            name=product.brand.name,
            slug=product.brand.slug,
            logo_url=product.brand.logo_url,
            origin_country=product.brand.origin_country
        ),
        name=product.name,
        slug=product.slug,
        short_description=product.short_description,
        full_description=product.full_description,
        warranty_months=product.warranty_months,
        is_featured=product.is_featured,
        variants=variant_schemas,
        images=image_schemas,
        specifications=spec_schemas,
        reviews=review_schemas,
        rating_average=avg_rating,
        review_count=len(approved_reviews)
    )

@router.post("/products/{id}/reviews", response_model=ReviewSchema, status_code=status.HTTP_201_CREATED)
def submit_review(
    id: str,
    rev_in: ReviewCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    product = db.query(Product).filter(Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    author = f"{current_user.first_name} {current_user.last_name}" if current_user else "Verified Nigerian Shopper"
    new_rev = Review(
        product_id=product.id,
        user_id=current_user.id if current_user else None,
        author_name=author,
        rating=rev_in.rating,
        title=rev_in.title,
        comment=rev_in.comment,
        is_verified_purchase=True if current_user else False,
        is_approved=True
    )
    db.add(new_rev)
    db.commit()
    db.refresh(new_rev)

    return ReviewSchema(
        id=new_rev.id,
        author_name=new_rev.author_name,
        rating=new_rev.rating,
        title=new_rev.title,
        comment=new_rev.comment,
        is_verified_purchase=new_rev.is_verified_purchase,
        created_at=new_rev.created_at
    )

@router.get("/quiz/recommendations")
def get_quiz_recommendations(
    pain_point: str = Query("desk_stiffness", description="desk_stiffness, post_workout, foot_pain, cardio_fitness, strength"),
    intensity: str = Query("moderate", description="mild, moderate, intense"),
    budget: str = Query("medium", description="budget, medium, premium"),
    db: Session = Depends(get_db)
):
    """
    Intelligent wellness selector logic matching user answers to targeted recovery packages
    """
    tag_search = "massage"
    recommended_reason = "Targeted myofascial release for desk stiffness and ergonomics"
    
    if pain_point == "desk_stiffness":
        tag_search = "neck"
        recommended_reason = "8 bi-directional infrared heated kneading nodes dissolve cervical tension caused by prolonged computer posture and traffic stress."
    elif pain_point == "post_workout":
        tag_search = "percussion"
        recommended_reason = "High-torque 45-lb stall force percussion therapy flushes lactic acid and restores athletic mobility fast."
    elif pain_point == "foot_pain":
        tag_search = "foot"
        recommended_reason = "Full-coverage 3D reflexology air compression and arch rollers soothe plantar fasciitis and swollen legs."
    elif pain_point == "cardio_fitness":
        tag_search = "cardio"
        recommended_reason = "High-efficiency home cardiovascular conditioning with zero-impact knee cushioning."
    elif pain_point == "strength":
        tag_search = "weights"
        recommended_reason = "Commercial-grade cast iron resistance training to build bone density and upper body strength."

    # Fetch matching products
    products = db.query(Product).filter(
        Product.is_published == True,
        or_(
            Product.tags.ilike(f"%{tag_search}%"),
            Product.name.ilike(f"%{tag_search}%")
        )
    ).all()

    if not products:
        products = db.query(Product).filter(Product.is_featured == True).all()

    cards = [map_product_card(p) for p in products[:4]]
    return {
        "pain_point": pain_point,
        "recommendation_summary": recommended_reason,
        "recommended_products": cards
    }
