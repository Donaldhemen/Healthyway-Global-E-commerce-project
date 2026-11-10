import uuid
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal
from app.models import (
    User, Address, Category, Brand, Product, ProductVariant,
    ProductImage, ProductSpecification, Inventory, InventoryTransaction,
    Promotion, Review, Order, OrderItem, Payment, Shipment, ShipmentTrackingEvent
)
from app.auth import hash_password

def seed_database():
    Base.metadata.create_all(bind=engine)
    db: Session = SessionLocal()

    try:
        # Check if already seeded
        if db.query(User).filter(User.email == "admin@healthywayglobal.ng").first():
            print("Database already contains seed data. Skipping seed.")
            return

        print("Seeding Healthy Way Global production database...")

        # 1. Create Staff & Customer Accounts
        admin_user = User(
            id=str(uuid.uuid4()),
            email="admin@healthywayglobal.ng",
            phone_number="+2348039990001",
            password_hash=hash_password("AdminPassword@2026"),
            first_name="Folake",
            last_name="Adeyemi",
            role="ADMIN",
            is_active=True,
            is_verified=True
        )
        db.add(admin_user)

        customer_user = User(
            id=str(uuid.uuid4()),
            email="chidi@example.com",
            phone_number="+2348031234567",
            password_hash=hash_password("CustomerPassword@2026"),
            first_name="Chidi",
            last_name="Okonkwo",
            role="REGISTERED_CUSTOMER",
            is_active=True,
            is_verified=True
        )
        db.add(customer_user)
        db.flush()

        # Customer default address
        cust_addr = Address(
            id=str(uuid.uuid4()),
            user_id=customer_user.id,
            recipient_name="Chidi Okonkwo",
            phone_number="+2348031234567",
            street_address="14 Admiralty Way, Lekki Phase 1",
            city="Lagos",
            state="Lagos",
            lga="Eti-Osa",
            is_default=True
        )
        db.add(cust_addr)

        # 2. Categories
        cat_massage = Category(
            id=str(uuid.uuid4()),
            name="Massage & Recovery Equipment",
            slug="massage-equipment",
            description="Deep tissue percussion massage guns, heated neck wraps, foot reflexology massagers, and luxury full-body chairs.",
            image_url="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80",
            display_order=1
        )
        cat_cardio = Category(
            id=str(uuid.uuid4()),
            name="Cardio & Fitness Machines",
            slug="cardio-fitness",
            description="High-performance motorized treadmills, magnetic resistance spin bikes, and elliptical trainers for home and gym.",
            image_url="https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=600&q=80",
            display_order=2
        )
        cat_strength = Category(
            id=str(uuid.uuid4()),
            name="Weights & Strength Equipment",
            slug="strength-weights",
            description="Hexagonal cast iron dumbbells, adjustable weight benches, kettlebells, and barbell sets.",
            image_url="https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=600&q=80",
            display_order=3
        )
        cat_yoga = Category(
            id=str(uuid.uuid4()),
            name="Yoga & Recovery Accessories",
            slug="yoga-recovery",
            description="Orthopedic high-density yoga mats, vibrating foam rollers, resistance loop bands, and stretching straps.",
            image_url="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=600&q=80",
            display_order=4
        )
        db.add_all([cat_massage, cat_cardio, cat_strength, cat_yoga])
        db.flush()

        # 3. Brands
        brand_hwg = Brand(
            id=str(uuid.uuid4()),
            name="HealthyWay Signature",
            slug="healthyway-signature",
            origin_country="Nigeria / Germany"
        )
        brand_hyperice = Brand(
            id=str(uuid.uuid4()),
            name="Hyperice Pro",
            slug="hyperice-pro",
            origin_country="USA"
        )
        brand_nordic = Brand(
            id=str(uuid.uuid4()),
            name="NordicTrack",
            slug="nordictrack",
            origin_country="USA"
        )
        db.add_all([brand_hwg, brand_hyperice, brand_nordic])
        db.flush()

        # 4. Products, Variants, Specs & Inventory

        # PRODUCT 1: Massage Gun
        prod1 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_massage.id,
            brand_id=brand_hwg.id,
            name="HealthyWay Pro 30-Speed Percussion Massage Gun",
            slug="healthyway-pro-30-speed-percussion-massage-gun",
            short_description="High-torque 45-lb stall force brushless motor with 30 adjustable speeds for deep myofascial release and post-workout recovery.",
            full_description="""The HealthyWay Pro Percussion Massager is engineered for Nigerian professionals and athletes battling chronic desk stiffness, lower back tension, and muscle soreness. Equipped with an ultra-quiet brushless motor delivering up to 3,200 RPM and 45 lbs of stall force, it reaches 12mm deep into muscle tissue. Includes 6 interchangeable medical-grade silicone heads, HD LCD touch control, and an anti-drop silicone carrying case. Backed by HealthyWay's 1-Year Local Warranty with walk-in repair centers in Ikeja, Lagos and Wuse 2, Abuja.""",
            warranty_months=12,
            is_featured=True,
            is_published=True,
            tags="massage, recovery, back pain, neck stiffness, percussion, athlete"
        )
        db.add(prod1)
        db.flush()

        p1_img1 = ProductImage(id=str(uuid.uuid4()), product_id=prod1.id, image_url="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80", is_primary=True, display_order=1)
        p1_img2 = ProductImage(id=str(uuid.uuid4()), product_id=prod1.id, image_url="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80", is_primary=False, display_order=2)
        db.add_all([p1_img1, p1_img2])

        p1_spec1 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Motor & Performance", spec_key="Stall Force", spec_value="45 lbs (High Torque)", display_order=1)
        p1_spec2 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Motor & Performance", spec_key="Speed Range", spec_value="1,200 - 3,200 RPM (30 Speed Levels)", display_order=2)
        p1_spec3 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Motor & Performance", spec_key="Amplitude / Depth", spec_value="12 mm Deep Tissue Penetration", display_order=3)
        p1_spec4 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Battery & Power", spec_key="Battery Capacity", spec_value="2,600 mAh Rechargeable Li-ion (6-8 Hours)", display_order=4)
        p1_spec5 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Acoustics", spec_key="Noise Level", spec_value="35 - 45 dB (Whisper Quiet)", display_order=5)
        p1_spec6 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod1.id, group_name="Warranty", spec_key="Local Warranty", spec_value="12 Months (Lagos & Abuja Service Centers)", display_order=6)
        db.add_all([p1_spec1, p1_spec2, p1_spec3, p1_spec4, p1_spec5, p1_spec6])

        p1_var1 = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod1.id,
            sku="HWG-MG-PRO-BLK",
            variant_name="Matte Carbon Black / 6 Heads",
            price_ngn=65000.0,
            compare_at_price_ngn=85000.0,
            weight_kg=1.1,
            dimensions_cm="24 x 18 x 7",
            is_active=True
        )
        p1_var2 = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod1.id,
            sku="HWG-MG-PRO-SLV",
            variant_name="Titanium Silver / 6 Heads",
            price_ngn=68000.0,
            compare_at_price_ngn=88000.0,
            weight_kg=1.1,
            dimensions_cm="24 x 18 x 7",
            is_active=True
        )
        db.add_all([p1_var1, p1_var2])
        db.flush()

        inv1_1 = Inventory(id=str(uuid.uuid4()), product_variant_id=p1_var1.id, warehouse_location="Ikeja Central", quantity_on_hand=35, quantity_reserved=0, reorder_threshold=5)
        inv1_2 = Inventory(id=str(uuid.uuid4()), product_variant_id=p1_var2.id, warehouse_location="Ikeja Central", quantity_on_hand=20, quantity_reserved=0, reorder_threshold=5)
        db.add_all([inv1_1, inv1_2])

        # PRODUCT 2: Heated Neck & Shoulder Massager
        prod2 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_massage.id,
            brand_id=brand_hwg.id,
            name="Heated Shiatsu Neck & Shoulder Deep Kneading Massager",
            slug="heated-shiatsu-neck-shoulder-deep-kneading-massager",
            short_description="8 bi-directional 3D kneading nodes with optional 45°C infrared soothing heat for neck, cervical spine, and trapezius relief.",
            full_description="""Designed specifically for those who spend hours in Nigerian traffic and seated at office desks. This ergonomic U-shaped massager wraps comfortably around your neck and shoulders, delivering targeted shiatsu deep tissue therapy. Features 3 speed intensities, automatic 15-minute safety shut-off, and bi-directional rotation that mimics human therapist thumbs. Includes home AC adapter and 12V car adapter for on-the-go therapy.""",
            warranty_months=12,
            is_featured=True,
            is_published=True,
            tags="neck massager, shoulder pain, heat therapy, cervical spine, shiatsu"
        )
        db.add(prod2)
        db.flush()

        p2_img1 = ProductImage(id=str(uuid.uuid4()), product_id=prod2.id, image_url="https://images.unsplash.com/photo-1519823551278-64ac92734fb1?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p2_img1)

        p2_spec1 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod2.id, group_name="Massage Mechanics", spec_key="Massage Nodes", spec_value="8 Bi-Directional 3D Shiatsu Nodes")
        p2_spec2 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod2.id, group_name="Therapy", spec_key="Infrared Heat", spec_value="45°C Constant Temperature Soothing Heat")
        p2_spec3 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod2.id, group_name="Power", spec_key="Power Source", spec_value="110-240V AC Adapter + 12V Car Charger Included")
        db.add_all([p2_spec1, p2_spec2, p2_spec3])

        p2_var1 = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod2.id,
            sku="HWG-NS-HEAT-GRY",
            variant_name="Breathable Mesh Charcoal Grey",
            price_ngn=42000.0,
            compare_at_price_ngn=55000.0,
            weight_kg=1.4,
            dimensions_cm="40 x 18 x 16",
            is_active=True
        )
        db.add(p2_var1)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p2_var1.id, warehouse_location="Ikeja Central", quantity_on_hand=40, quantity_reserved=0, reorder_threshold=5))

        # PRODUCT 3: 3D Air Compression Foot Massager
        prod3 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_massage.id,
            brand_id=brand_hwg.id,
            name="3D Air Compression Shiatsu Foot Massager with Infrared Heat",
            slug="3d-air-compression-shiatsu-foot-massager-with-heat",
            short_description="Full-coverage reflexology foot massager with deep kneading rollers, rhythmic air compression, and thermotherapy for plantar fasciitis.",
            full_description="""Revitalize tired, aching feet after long days on your feet. The HealthyWay 3D Foot Massager combines deep kneading bottom rollers targeting plantar arches with side and heel air compression airbags. Features 5 customizable pressure levels, soothing infrared warmth to boost lower limb circulation, and removable zippered covers for easy washing.""",
            warranty_months=12,
            is_featured=False,
            is_published=True,
            tags="foot massager, plantar fasciitis, reflexology, circulation, swelling"
        )
        db.add(prod3)
        db.flush()

        p3_img = ProductImage(id=str(uuid.uuid4()), product_id=prod3.id, image_url="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p3_img)

        p3_var = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod3.id,
            sku="HWG-FT-3D-BLK",
            variant_name="Piano Black / Washable Sleeves",
            price_ngn=85000.0,
            compare_at_price_ngn=110000.0,
            weight_kg=4.5,
            dimensions_cm="42 x 36 x 22",
            is_active=True
        )
        db.add(p3_var)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p3_var.id, warehouse_location="Ikeja Central", quantity_on_hand=18, quantity_reserved=0, reorder_threshold=3))

        # PRODUCT 4: Commercial Motorized Treadmill 3.5 HP
        prod4 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_cardio.id,
            brand_id=brand_nordic.id,
            name="Commercial Motorized Heavy-Duty Treadmill 3.5 HP (140kg Capacity)",
            slug="commercial-motorized-heavy-duty-treadmill-35-hp",
            short_description="Commercial-grade 3.5 HP continuous-duty motor, 15% motorized auto-incline, multi-layer shock absorption deck, and Bluetooth stereo speakers.",
            full_description="""Engineered for serious home fitness and semi-commercial studios in Nigeria. Features a robust 3.5 HP continuous motor capable of speeds up to 18 km/h and supporting users up to 140 kg. The extra-wide 50cm x 135cm diamond-grain running belt is equipped with an 8-point elastomeric cushioning system to eliminate knee and ankle impact. Includes soft-drop hydraulic folding system and complimentary white-glove technician delivery and assembly in Lagos, Abuja, and Port Harcourt.""",
            warranty_months=24,
            is_featured=True,
            is_published=True,
            tags="treadmill, cardio, running, home gym, weight loss, 140kg"
        )
        db.add(prod4)
        db.flush()

        p4_img = ProductImage(id=str(uuid.uuid4()), product_id=prod4.id, image_url="https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p4_img)

        p4_spec1 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod4.id, group_name="Motor & Performance", spec_key="Motor Horsepower", spec_value="3.5 HP Continuous / 5.0 HP Peak")
        p4_spec2 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod4.id, group_name="Motor & Performance", spec_key="Speed Range", spec_value="1.0 - 18.0 km/h")
        p4_spec3 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod4.id, group_name="Incline", spec_key="Auto Incline", spec_value="0 - 15 Levels Motorized Incline")
        p4_spec4 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod4.id, group_name="Capacity & Deck", spec_key="Max User Weight", spec_value="140 kg (Heavy Duty)")
        p4_spec5 = ProductSpecification(id=str(uuid.uuid4()), product_id=prod4.id, group_name="Services", spec_key="Assembly Service", spec_value="Complimentary Lagos & Abuja On-Site Assembly")
        db.add_all([p4_spec1, p4_spec2, p4_spec3, p4_spec4, p4_spec5])

        p4_var = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod4.id,
            sku="HWG-TM-COMM-35",
            variant_name="Black & Silver Edition / LCD Console",
            price_ngn=850000.0,
            compare_at_price_ngn=980000.0,
            weight_kg=88.0,
            dimensions_cm="175 x 82 x 138",
            is_active=True
        )
        db.add(p4_var)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p4_var.id, warehouse_location="Ikeja Central", quantity_on_hand=6, quantity_reserved=0, reorder_threshold=2))

        # PRODUCT 5: Foldable Magnetic Spin Bike
        prod5 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_cardio.id,
            brand_id=brand_hwg.id,
            name="Foldable Magnetic Resistance Exercise Spin Bike with Pulse Monitor",
            slug="foldable-magnetic-resistance-exercise-spin-bike",
            short_description="Whisper-quiet magnetic flywheel with 16 resistance levels, pulse sensors, tablet holder, and space-saving fold-away frame.",
            full_description="""Perfect for apartments and homes where space is at a premium. The HealthyWay Foldable Spin Bike utilizes a contactless magnetic resistance system that operates in near total silence—ideal for early morning or late night workouts. Includes heart-rate pulse sensors on handlebars, cushioned height-adjustable saddle, and transport wheels for effortless storage.""",
            warranty_months=12,
            is_featured=False,
            is_published=True,
            tags="exercise bike, spin bike, cardio, cycling, folding, silent"
        )
        db.add(prod5)
        db.flush()

        p5_img = ProductImage(id=str(uuid.uuid4()), product_id=prod5.id, image_url="https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p5_img)

        p5_var = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod5.id,
            sku="HWG-BK-MAG-01",
            variant_name="Matte White & Coral Orange",
            price_ngn=175000.0,
            compare_at_price_ngn=220000.0,
            weight_kg=18.5,
            dimensions_cm="78 x 45 x 115",
            is_active=True
        )
        db.add(p5_var)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p5_var.id, warehouse_location="Ikeja Central", quantity_on_hand=15, quantity_reserved=0, reorder_threshold=3))

        # PRODUCT 6: Hex Dumbbell Set
        prod6 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_strength.id,
            brand_id=brand_hwg.id,
            name="Hexagonal Rubber-Encased Cast Iron Dumbbell Set (Pair)",
            slug="hexagonal-rubber-encased-cast-iron-dumbbell-set",
            short_description="Anti-roll hexagonal rubber-encased solid cast iron dumbbells with ergonomically knurled non-slip chrome handles.",
            full_description="""Commercial-grade hexagonal dumbbells that protect your flooring and reduce gym clatter. Crafted from solid cast iron cores with premium virgin rubber heads welded to contoured chrome-plated handles. Available in pairs from 5kg to 20kg.""",
            warranty_months=24,
            is_featured=False,
            is_published=True,
            tags="dumbbells, weights, strength, bodybuilding, bicep, hex"
        )
        db.add(prod6)
        db.flush()

        p6_img = ProductImage(id=str(uuid.uuid4()), product_id=prod6.id, image_url="https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p6_img)

        p6_var1 = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod6.id,
            sku="HWG-DB-HEX-10K",
            variant_name="Pair of 10kg (20kg Total)",
            price_ngn=48000.0,
            compare_at_price_ngn=58000.0,
            weight_kg=20.0,
            dimensions_cm="32 x 14 x 14",
            is_active=True
        )
        p6_var2 = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod6.id,
            sku="HWG-DB-HEX-15K",
            variant_name="Pair of 15kg (30kg Total)",
            price_ngn=68000.0,
            compare_at_price_ngn=80000.0,
            weight_kg=30.0,
            dimensions_cm="36 x 16 x 16",
            is_active=True
        )
        db.add_all([p6_var1, p6_var2])
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p6_var1.id, warehouse_location="Ikeja Central", quantity_on_hand=25, quantity_reserved=0, reorder_threshold=5))
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p6_var2.id, warehouse_location="Ikeja Central", quantity_on_hand=14, quantity_reserved=0, reorder_threshold=3))

        # PRODUCT 7: Orthopedic Yoga Mat
        prod7 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_yoga.id,
            brand_id=brand_hwg.id,
            name="Orthopedic High-Density Non-Slip Yoga & Exercise Mat (8mm)",
            slug="orthopedic-high-density-non-slip-yoga-exercise-mat",
            short_description="8mm extra-thick dual-layer eco-friendly TPE mat with laser-etched posture alignment system and free carry strap.",
            full_description="""Protect your knees, elbows, and spine during home workouts and yoga flows. Features 8mm of high-density cushioning that rebounds instantly. Laser-engraved alignment lines assist in maintaining correct stance during stretching and rehabilitation routines.""",
            warranty_months=6,
            is_featured=False,
            is_published=True,
            tags="yoga mat, pilates, stretching, orthopedic, knee support"
        )
        db.add(prod7)
        db.flush()

        p7_img = ProductImage(id=str(uuid.uuid4()), product_id=prod7.id, image_url="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p7_img)

        p7_var = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod7.id,
            sku="HWG-YM-ORTHO-08",
            variant_name="Emerald Green & Slate Grey (8mm)",
            price_ngn=24000.0,
            compare_at_price_ngn=32000.0,
            weight_kg=1.3,
            dimensions_cm="183 x 61 x 0.8",
            is_active=True
        )
        db.add(p7_var)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p7_var.id, warehouse_location="Ikeja Central", quantity_on_hand=50, quantity_reserved=0, reorder_threshold=10))

        # PRODUCT 8: Vibrating Foam Roller
        prod8 = Product(
            id=str(uuid.uuid4()),
            category_id=cat_yoga.id,
            brand_id=brand_hyperice.id,
            name="Vibrating Deep Tissue Foam Roller (4-Speed Myofascial Release)",
            slug="vibrating-deep-tissue-foam-roller-4-speed",
            short_description="Rechargeable high-frequency vibrating foam roller designed to accelerate lactic acid flushing and increase flexibility.",
            full_description="""Combining the proven benefits of foam rolling with high-intensity vibration therapy. Delivers 4 tuned vibration frequencies to desensitize muscle tissue, break up tough trigger points, and restore range of motion in hamstrings, quads, and back.""",
            warranty_months=12,
            is_featured=True,
            is_published=True,
            tags="foam roller, vibration, myofascial release, mobility, warmup"
        )
        db.add(prod8)
        db.flush()

        p8_img = ProductImage(id=str(uuid.uuid4()), product_id=prod8.id, image_url="https://images.unsplash.com/photo-1607962837359-5e7e89f86776?auto=format&fit=crop&w=800&q=80", is_primary=True)
        db.add(p8_img)

        p8_var = ProductVariant(
            id=str(uuid.uuid4()),
            product_id=prod8.id,
            sku="HWG-FR-VIB-04",
            variant_name="High-Density Obsidian Black",
            price_ngn=38000.0,
            compare_at_price_ngn=48000.0,
            weight_kg=1.6,
            dimensions_cm="30 x 15 x 15",
            is_active=True
        )
        db.add(p8_var)
        db.flush()
        db.add(Inventory(id=str(uuid.uuid4()), product_variant_id=p8_var.id, warehouse_location="Ikeja Central", quantity_on_hand=22, quantity_reserved=0, reorder_threshold=5))

        # 5. Promo Codes
        promo1 = Promotion(
            id=str(uuid.uuid4()),
            promo_code="HEALTHY10",
            description="10% discount on all wellness & fitness gear",
            discount_type="PERCENTAGE",
            discount_value=10.0,
            min_order_value_ngn=20000.0,
            usage_limit=500,
            usage_count=42,
            is_active=True
        )
        promo2 = Promotion(
            id=str(uuid.uuid4()),
            promo_code="WELLNESS5K",
            description="Flat ₦5,000 off on orders over ₦50,000",
            discount_type="FIXED_AMOUNT",
            discount_value=5000.0,
            min_order_value_ngn=50000.0,
            usage_limit=200,
            usage_count=18,
            is_active=True
        )
        promo3 = Promotion(
            id=str(uuid.uuid4()),
            promo_code="RECOVERY10",
            description="10% recovery equipment launch voucher",
            discount_type="PERCENTAGE",
            discount_value=10.0,
            min_order_value_ngn=15000.0,
            usage_limit=1000,
            usage_count=5,
            is_active=True
        )
        db.add_all([promo1, promo2, promo3])

        # 6. Customer Reviews
        rev1 = Review(
            id=str(uuid.uuid4()),
            product_id=prod1.id,
            user_id=customer_user.id,
            author_name="Engr. Chidi Okonkwo (Lekki, Lagos)",
            rating=5,
            title="Finally a real massage gun that does not stall!",
            comment="I had previously bought a cheap massager on an open marketplace that died after two weeks. This HealthyWay Pro has serious power and 45 lbs of real stall force. You can press it hard into your glutes or trapezius and the motor just powers through without slowing down. Battery easily lasts 2 weeks on a single charge. 10/10 recommend!",
            is_verified_purchase=True,
            is_approved=True
        )
        rev2 = Review(
            id=str(uuid.uuid4()),
            product_id=prod1.id,
            user_id=None,
            author_name="Dr. Amina Bello (Maitama, Abuja)",
            rating=5,
            title="Essential tool for my physiotherapy patients",
            comment="The 12mm stroke depth is authentic. Great build quality, and having an authorized service center in Wuse 2 Abuja gives peace of mind. Delivery to Abuja took exactly 2 business days via GIG Logistics.",
            is_verified_purchase=True,
            is_approved=True
        )
        rev3 = Review(
            id=str(uuid.uuid4()),
            product_id=prod2.id,
            user_id=None,
            author_name="Babajide Sanwo (Ikeja, Lagos)",
            rating=5,
            title="Traffic headache is gone",
            comment="After 3 hours on Third Mainland Bridge every evening, my neck is usually like concrete. 15 minutes with the infrared heat turned on completely melts the knots away. The car charger is a massive bonus.",
            is_verified_purchase=True,
            is_approved=True
        )
        db.add_all([rev1, rev2, rev3])

        # 7. Initial Demo Order (for Chidi Okonkwo)
        demo_order = Order(
            id=str(uuid.uuid4()),
            order_number="HWG-2026-84920",
            user_id=customer_user.id,
            customer_name="Chidi Okonkwo",
            customer_email="chidi@example.com",
            customer_phone="+2348031234567",
            shipping_street="14 Admiralty Way, Lekki Phase 1",
            shipping_city="Lagos",
            shipping_state="Lagos",
            shipping_lga="Eti-Osa",
            subtotal_ngn=65000.0,
            delivery_fee_ngn=3500.0,
            discount_total_ngn=6500.0,
            grand_total_ngn=62000.0,
            promo_code="HEALTHY10",
            order_status="IN_TRANSIT",
            customer_notes="Please call before arrival."
        )
        db.add(demo_order)
        db.flush()

        demo_order_item = OrderItem(
            id=str(uuid.uuid4()),
            order_id=demo_order.id,
            product_variant_id=p1_var1.id,
            product_name_snapshot="HealthyWay Pro 30-Speed Percussion Massage Gun",
            variant_name_snapshot="Matte Carbon Black / 6 Heads",
            sku_snapshot="HWG-MG-PRO-BLK",
            unit_price_ngn=65000.0,
            quantity=1,
            line_total_ngn=65000.0,
            image_url_snapshot="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=400&q=80"
        )
        db.add(demo_order_item)

        demo_payment = Payment(
            id=str(uuid.uuid4()),
            order_id=demo_order.id,
            payment_reference="HWG-TXN-20261110-84920",
            gateway_provider="PAYSTACK",
            payment_channel="CARD",
            amount_ngn=62000.0,
            status="SUCCESSFUL",
            verified_at=datetime.utcnow()
        )
        db.add(demo_payment)

        demo_shipment = Shipment(
            id=str(uuid.uuid4()),
            order_id=demo_order.id,
            courier_name="GIG Logistics",
            waybill_number="GIGL-WAY-84920194",
            tracking_url="https://giglogistics.com/track/GIGL-WAY-84920194",
            status="IN_TRANSIT",
            dispatched_at=datetime.utcnow(),
            estimated_delivery_date="Tomorrow by 2:00 PM"
        )
        db.add(demo_shipment)
        db.flush()

        event1 = ShipmentTrackingEvent(id=str(uuid.uuid4()), shipment_id=demo_shipment.id, status_code="PICKED_UP", status_description="Consignment collected from HealthyWay Ikeja Warehouse", location="Ikeja Hub")
        event2 = ShipmentTrackingEvent(id=str(uuid.uuid4()), shipment_id=demo_shipment.id, status_code="SORTED", status_description="Processed through GIG Logistics Central Sorting Center", location="Gbagada Sorting Facility")
        event3 = ShipmentTrackingEvent(id=str(uuid.uuid4()), shipment_id=demo_shipment.id, status_code="IN_TRANSIT", status_description="Dispatched on courier delivery van towards Lekki Phase 1 Hub", location="Victoria Island Transit")
        db.add_all([event1, event2, event3])

        db.commit()
        print("Database seeding completed successfully with 8 products, variants, specs, reviews, and test accounts!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
