def seed_products() -> list[dict]:

    def img(i: int) -> str:
        return f"https://picsum.photos/seed/{i}/400/400"

    products = [

# ===================== CLOTHING (1–20) =====================
{"_id": "1", "name": "Urban Street Hoodie", "category": "Clothing", "price": 5499, "rating": 4.5, "image": img(1), "description": "Comfortable oversized hoodie for casual wear.", "stock": 60, "brand": "UrbanX", "discount": 10},
{"_id": "2", "name": "Slim Fit Cotton Shirt", "category": "Clothing", "price": 3299, "rating": 4.3, "image": img(2), "description": "Breathable cotton shirt for daily use.", "stock": 70, "brand": "StylePro", "discount": 5},
{"_id": "3", "name": "Classic Denim Jacket", "category": "Clothing", "price": 7999, "rating": 4.6, "image": img(3), "description": "Durable denim jacket with modern fit.", "stock": 40, "brand": "DenimCo", "discount": 15},
{"_id": "4", "name": "Formal Office Blazer", "category": "Clothing", "price": 9999, "rating": 4.7, "image": img(4), "description": "Perfect blazer for professional wear.", "stock": 30, "brand": "EliteWear", "discount": 12},
{"_id": "5", "name": "Cotton Round Neck T-Shirt", "category": "Clothing", "price": 1499, "rating": 4.2, "image": img(5), "description": "Soft cotton t-shirt for everyday comfort.", "stock": 100, "brand": "UrbanX", "discount": 8},
{"_id": "6", "name": "Winter Wool Sweater", "category": "Clothing", "price": 6499, "rating": 4.4, "image": img(6), "description": "Warm wool sweater for winter season.", "stock": 50, "brand": "WarmWear", "discount": 10},
{"_id": "7", "name": "Jogger Track Pants", "category": "Clothing", "price": 2499, "rating": 4.3, "image": img(7), "description": "Flexible joggers for workouts.", "stock": 80, "brand": "FitWear", "discount": 5},
{"_id": "8", "name": "Athletic Gym Shorts", "category": "Clothing", "price": 1799, "rating": 4.2, "image": img(8), "description": "Lightweight shorts for gym.", "stock": 90, "brand": "FitWear", "discount": 5},
{"_id": "9", "name": "Premium Leather Jacket", "category": "Clothing", "price": 15999, "rating": 4.8, "image": img(9), "description": "Stylish leather jacket with premium finish.", "stock": 25, "brand": "EliteWear", "discount": 18},
{"_id": "10", "name": "Comfort Fit Jeans", "category": "Clothing", "price": 3999, "rating": 4.3, "image": img(10), "description": "Stretchable denim jeans.", "stock": 75, "brand": "DenimCo", "discount": 10},
{"_id": "11", "name": "Traditional Kurta Set", "category": "Clothing", "price": 4599, "rating": 4.4, "image": img(11), "description": "Elegant ethnic wear.", "stock": 60, "brand": "EthnicHub", "discount": 12},
{"_id": "12", "name": "Casual Hoodie Jacket", "category": "Clothing", "price": 4999, "rating": 4.5, "image": img(12), "description": "Warm hoodie jacket.", "stock": 55, "brand": "UrbanX", "discount": 10},
{"_id": "13", "name": "Cargo Utility Pants", "category": "Clothing", "price": 3599, "rating": 4.3, "image": img(13), "description": "Multi-pocket cargo pants.", "stock": 70, "brand": "StylePro", "discount": 6},
{"_id": "14", "name": "Formal Trousers", "category": "Clothing", "price": 4299, "rating": 4.4, "image": img(14), "description": "Office wear trousers.", "stock": 65, "brand": "EliteWear", "discount": 9},
{"_id": "15", "name": "Summer Floral Dress", "category": "Clothing", "price": 3799, "rating": 4.5, "image": img(15), "description": "Lightweight summer dress.", "stock": 50, "brand": "StylePro", "discount": 10},
{"_id": "16", "name": "Polo Collar T-Shirt", "category": "Clothing", "price": 2499, "rating": 4.3, "image": img(16), "description": "Smart casual polo shirt.", "stock": 80, "brand": "UrbanX", "discount": 5},
{"_id": "17", "name": "Denim Summer Shorts", "category": "Clothing", "price": 2299, "rating": 4.2, "image": img(17), "description": "Stylish denim shorts.", "stock": 90, "brand": "DenimCo", "discount": 6},
{"_id": "18", "name": "Heavy Winter Jacket", "category": "Clothing", "price": 11999, "rating": 4.6, "image": img(18), "description": "Insulated jacket for winter.", "stock": 35, "brand": "WarmWear", "discount": 15},
{"_id": "19", "name": "Stretchable Leggings", "category": "Clothing", "price": 1999, "rating": 4.3, "image": img(19), "description": "Comfortable leggings.", "stock": 100, "brand": "FitWear", "discount": 5},
{"_id": "20", "name": "Festival Silk Saree", "category": "Clothing", "price": 6999, "rating": 4.7, "image": img(20), "description": "Traditional silk saree.", "stock": 40, "brand": "EthnicHub", "discount": 12},

# ===================== ELECTRONICS (21–40) =====================
{"_id": "21", "name": "Smartphone X Pro", "category": "Electronics", "price": 79999, "rating": 4.8, "image": img(21), "description": "Flagship smartphone with high performance.", "stock": 30, "brand": "TechX", "discount": 10},
{"_id": "22", "name": "Wireless Earbuds", "category": "Electronics", "price": 5999, "rating": 4.5, "image": img(22), "description": "Noise cancelling earbuds.", "stock": 100, "brand": "SoundMax", "discount": 8},
{"_id": "23", "name": "Gaming Laptop", "category": "Electronics", "price": 129999, "rating": 4.7, "image": img(23), "description": "High-end gaming laptop.", "stock": 20, "brand": "TechX", "discount": 15},
{"_id": "24", "name": "Smart LED TV 55\"", "category": "Electronics", "price": 55999, "rating": 4.6, "image": img(24), "description": "Ultra HD smart TV.", "stock": 25, "brand": "ViewPlus", "discount": 12},
{"_id": "25", "name": "Bluetooth Speaker", "category": "Electronics", "price": 4999, "rating": 4.4, "image": img(25), "description": "Portable speaker with deep bass.", "stock": 80, "brand": "SoundMax", "discount": 10},
{"_id": "26", "name": "Smart Watch", "category": "Electronics", "price": 8999, "rating": 4.5, "image": img(26), "description": "Fitness tracking smartwatch.", "stock": 70, "brand": "TechX", "discount": 10},
{"_id": "27", "name": "DSLR Camera", "category": "Electronics", "price": 65999, "rating": 4.7, "image": img(27), "description": "Professional photography camera.", "stock": 15, "brand": "CamPro", "discount": 18},
{"_id": "28", "name": "Power Bank 20000mAh", "category": "Electronics", "price": 2499, "rating": 4.3, "image": img(28), "description": "Fast charging power bank.", "stock": 120, "brand": "ChargeIt", "discount": 5},
{"_id": "29", "name": "Mechanical Keyboard", "category": "Electronics", "price": 7499, "rating": 4.6, "image": img(29), "description": "RGB mechanical keyboard.", "stock": 50, "brand": "KeyTech", "discount": 10},
{"_id": "30", "name": "Wireless Mouse", "category": "Electronics", "price": 1999, "rating": 4.3, "image": img(30), "description": "Ergonomic wireless mouse.", "stock": 100, "brand": "KeyTech", "discount": 5},

# ===================== BEAUTY (41–60) =====================
{"_id": "41", "name": "Vitamin C Face Serum", "category": "Beauty", "price": 1499, "rating": 4.6, "image": img(41), "description": "Brightens and rejuvenates skin.", "stock": 100, "brand": "GlowCare", "discount": 10},
{"_id": "42", "name": "Hydrating Face Wash", "category": "Beauty", "price": 499, "rating": 4.3, "image": img(42), "description": "Gentle daily cleanser.", "stock": 120, "brand": "GlowCare", "discount": 5},
{"_id": "43", "name": "Matte Lipstick Set", "category": "Beauty", "price": 1999, "rating": 4.5, "image": img(43), "description": "Long-lasting matte finish.", "stock": 80, "brand": "BeautyPro", "discount": 8},
{"_id": "44", "name": "Hair Repair Mask", "category": "Beauty", "price": 899, "rating": 4.4, "image": img(44), "description": "Deep conditioning hair mask.", "stock": 90, "brand": "HairCare", "discount": 6},
{"_id": "45", "name": "SPF 50 Sunscreen", "category": "Beauty", "price": 799, "rating": 4.5, "image": img(45), "description": "Protects from UV rays.", "stock": 110, "brand": "SkinSafe", "discount": 5},
{"_id": "46", "name": "Aloe Vera Gel", "category": "Beauty", "price": 399, "rating": 4.4, "image": img(46), "description": "Soothing skin gel.", "stock": 130, "brand": "NatureCare", "discount": 5},
{"_id": "47", "name": "Face Moisturizer", "category": "Beauty", "price": 999, "rating": 4.5, "image": img(47), "description": "Hydrates skin deeply.", "stock": 100, "brand": "GlowCare", "discount": 7},
{"_id": "48", "name": "Perfume Spray", "category": "Beauty", "price": 2499, "rating": 4.6, "image": img(48), "description": "Long-lasting fragrance.", "stock": 70, "brand": "FragranceX", "discount": 10},
{"_id": "49", "name": "Face Scrub", "category": "Beauty", "price": 599, "rating": 4.3, "image": img(49), "description": "Exfoliating scrub.", "stock": 90, "brand": "GlowCare", "discount": 5},
{"_id": "50", "name": "Shampoo Herbal", "category": "Beauty", "price": 699, "rating": 4.4, "image": img(50), "description": "Natural herbal shampoo.", "stock": 110, "brand": "HairCare", "discount": 6},

# ===================== HOME APPLIANCES (61–70) =====================
{"_id": "61", "name": "Air Conditioner 1.5 Ton", "category": "Home Appliances", "price": 45999, "rating": 4.6, "image": img(61), "description": "Energy efficient cooling.", "stock": 20, "brand": "CoolAir", "discount": 15},
{"_id": "62", "name": "Refrigerator Double Door", "category": "Home Appliances", "price": 38999, "rating": 4.7, "image": img(62), "description": "Spacious fridge.", "stock": 25, "brand": "HomeCool", "discount": 12},
{"_id": "63", "name": "Washing Machine", "category": "Home Appliances", "price": 25999, "rating": 4.5, "image": img(63), "description": "Fully automatic washer.", "stock": 30, "brand": "WashPro", "discount": 10},
{"_id": "64", "name": "Microwave Oven", "category": "Home Appliances", "price": 9999, "rating": 4.4, "image": img(64), "description": "Fast cooking microwave.", "stock": 50, "brand": "CookEase", "discount": 8},
{"_id": "65", "name": "Vacuum Cleaner", "category": "Home Appliances", "price": 8999, "rating": 4.5, "image": img(65), "description": "Powerful suction cleaner.", "stock": 60, "brand": "CleanPro", "discount": 10},
{"_id": "66", "name": "Air Fryer", "category": "Home Appliances", "price": 7999, "rating": 4.4, "image": img(66), "description": "Oil-free cooking.", "stock": 70, "brand": "CookEase", "discount": 9},
{"_id": "67", "name": "Electric Kettle", "category": "Home Appliances", "price": 1999, "rating": 4.3, "image": img(67), "description": "Fast boiling kettle.", "stock": 100, "brand": "HomeEase", "discount": 5},
{"_id": "68", "name": "Mixer Grinder", "category": "Home Appliances", "price": 4999, "rating": 4.4, "image": img(68), "description": "Multi-purpose grinder.", "stock": 80, "brand": "CookEase", "discount": 8},
{"_id": "69", "name": "Water Purifier", "category": "Home Appliances", "price": 12999, "rating": 4.5, "image": img(69), "description": "Pure drinking water.", "stock": 40, "brand": "PureLife", "discount": 10},
{"_id": "70", "name": "Room Heater", "category": "Home Appliances", "price": 3999, "rating": 4.3, "image": img(70), "description": "Efficient heating.", "stock": 70, "brand": "WarmHome", "discount": 7},

# ===================== FURNITURE (71-90) =====================
{"_id": "71", "name": "Scandinavian Sofa", "category": "Furniture", "price": 42999, "rating": 4.6, "image": img(71), "description": "Three-seater fabric sofa with solid wood legs.", "stock": 22, "brand": "NestWood", "discount": 12},
{"_id": "72", "name": "Ergonomic Office Chair", "category": "Furniture", "price": 14999, "rating": 4.5, "image": img(72), "description": "Adjustable office chair with lumbar support.", "stock": 45, "brand": "WorkEase", "discount": 10},
{"_id": "73", "name": "Queen Storage Bed", "category": "Furniture", "price": 55999, "rating": 4.7, "image": img(73), "description": "Queen size bed with hydraulic storage.", "stock": 16, "brand": "SleepWell", "discount": 15},
{"_id": "74", "name": "Compact Study Desk", "category": "Furniture", "price": 11999, "rating": 4.3, "image": img(74), "description": "Space-saving desk for study and work setups.", "stock": 60, "brand": "WorkEase", "discount": 8},
{"_id": "75", "name": "Six Seater Dining Table", "category": "Furniture", "price": 48999, "rating": 4.6, "image": img(75), "description": "Solid wood dining table with six cushioned chairs.", "stock": 14, "brand": "NestWood", "discount": 12},
{"_id": "76", "name": "Modern Coffee Table", "category": "Furniture", "price": 8999, "rating": 4.4, "image": img(76), "description": "Low profile coffee table with storage shelf.", "stock": 48, "brand": "UrbanHome", "discount": 7},
{"_id": "77", "name": "Bookshelf Organizer", "category": "Furniture", "price": 6999, "rating": 4.3, "image": img(77), "description": "Five-tier bookshelf for books and display decor.", "stock": 55, "brand": "UrbanHome", "discount": 6},
{"_id": "78", "name": "TV Entertainment Unit", "category": "Furniture", "price": 21999, "rating": 4.5, "image": img(78), "description": "Wall-friendly TV unit with cable management.", "stock": 28, "brand": "NestWood", "discount": 10},
{"_id": "79", "name": "Recliner Lounge Chair", "category": "Furniture", "price": 32999, "rating": 4.7, "image": img(79), "description": "Single seater recliner for living room comfort.", "stock": 18, "brand": "ComfortPlus", "discount": 14},
{"_id": "80", "name": "Two Door Wardrobe", "category": "Furniture", "price": 27999, "rating": 4.4, "image": img(80), "description": "Spacious wardrobe with hanging and shelf sections.", "stock": 20, "brand": "StoreWell", "discount": 9},
    ]

    return products
