from datetime import datetime, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase


FAQS = [
  {
    "question": "What is your refund policy?",
    "answer": "Customers can request a refund for damaged, defective, or incorrect products within 7 days of delivery. Refunds are reviewed after order and item verification and are usually processed to the original payment method.",
  },
  {
    "question": "How do I return a product?",
    "answer": "Open your order details, contact support with the order ID, product name, reason for return, and photos if the item is damaged. The item should be unused and returned with original packaging where applicable.",
  },
  {
    "question": "Can I cancel my order?",
    "answer": "Orders can usually be cancelled while they are still in Processing status. Once an order has shipped or is out for delivery, cancellation may not be available and a return request may be required after delivery.",
  },
  {
    "question": "What is the shipping policy?",
    "answer": "Shipping depends on product stock, delivery location, and courier availability. IntelliCart shows order progress in the Track My Orders page and the AI assistant can explain the latest available status.",
  },
  {
    "question": "How long does delivery take?",
    "answer": "Typical delivery takes 3 to 7 business days after order confirmation, depending on location and product availability. Remote locations or high-demand periods may take longer.",
  },
  {
    "question": "Which payment methods are supported?",
    "answer": "IntelliCart supports UPI, card payment, and Cash on Delivery where available. Payment options may depend on product, location, and order value.",
  },
  {
    "question": "Is Cash on Delivery available?",
    "answer": "Cash on Delivery is available for eligible orders and serviceable delivery locations. If COD is unavailable, customers can use UPI or card payment.",
  },
  {
    "question": "How can I check product availability?",
    "answer": "Product availability is based on the stock shown in the catalog. If stock is low or unavailable, the AI assistant can suggest similar products by category, rating, price, or brand.",
  },
  {
    "question": "How do I track my order?",
    "answer": "Use the Track Order option in the user navbar or profile menu. The order tracking page shows each order status such as Placed, Processing, Shipping, and Delivered.",
  },
  {
    "question": "Why is my order still processing?",
    "answer": "Processing means your order has been received and is being prepared. It may remain in this status while stock is verified, payment is confirmed, or the courier pickup is scheduled.",
  },
  {
    "question": "How do I create an account?",
    "answer": "Use the Sign Up option, enter your details, and log in before checkout. An account helps save your orders and enables order tracking by registered email.",
  },
  {
    "question": "How do I manage my account?",
    "answer": "After logging in, use the profile menu to view orders and track purchases. For email or account changes, contact support with your registered email.",
  },
  {
    "question": "Is my payment information secure?",
    "answer": "IntelliCart follows secure checkout practices and does not ask customers to share passwords, OTPs, or sensitive card details in chat. Never share confidential payment information with anyone.",
  },
  {
    "question": "How does IntelliCart protect my privacy?",
    "answer": "Customer data is used to provide shopping, order tracking, and support experiences. The AI assistant uses available product, policy, and order context to answer questions without asking for sensitive credentials.",
  },
  {
    "question": "Can the AI recommend products?",
    "answer": "Yes. The AI assistant can recommend products based on category, price, rating, stock, discount, and description available in the catalog.",
  },
  {
    "question": "Do products come with warranty?",
    "answer": "Warranty depends on the product, brand, and manufacturer policy. If warranty details are not listed, contact support with the product name or order ID.",
  },
  {
    "question": "What is the exchange policy?",
    "answer": "Exchanges are available for eligible damaged, defective, incorrect-size, or wrong-item cases after support review. Availability depends on replacement stock.",
  },
  {
    "question": "How do I contact customer support?",
    "answer": "Use the IntelliCart AI assistant for quick help or contact support with your registered email, order ID, product name, and issue details.",
  },
  {
    "question": "What should I do if delivery is delayed?",
    "answer": "Check Track My Orders for the latest status. Delays can happen due to courier load, weather, address issues, or stock checks. Contact support if the status has not changed for several days.",
  },
  {
    "question": "What should I do if I receive a damaged product?",
    "answer": "Contact support within 7 days of delivery with the order ID, product name, issue description, and clear photos. The team will review refund, return, or exchange eligibility.",
  },
  {
    "question": "What happens if my payment fails?",
    "answer": "If payment fails, verify your bank or UPI app and try again. If money was deducted but the order was not created, contact support with transaction details and registered email.",
  },
  {
    "question": "Can I reorder a previous purchase?",
    "answer": "You can view previous orders from Track My Orders or My Orders and search the catalog for the same product. Availability depends on current stock.",
  },
  {
    "question": "Can I change my delivery address after ordering?",
    "answer": "Address changes may be possible only while the order is still Processing. Contact support quickly with the order ID and updated address.",
  },
  {
    "question": "Can I track an order without logging in?",
    "answer": "For privacy, order tracking is linked to the registered customer email. Log in with the email used at checkout to view order history and tracking.",
  },
  {
    "question": "What are IntelliCart AI features?",
    "answer": "IntelliCart includes an AI Customer Q&A chatbot, product recommendations, sales analytics, demand forecasting, anomaly detection, and admin insights for smarter ecommerce operations.",
  },
  {
    "question": "What does the AI chatbot do?",
    "answer": "The chatbot answers questions about products, policies, refunds, shipping, delivery, order tracking, recommendations, and platform features using RAG over MongoDB and ChromaDB knowledge.",
  },
  {
    "question": "What analytics features are available?",
    "answer": "The admin dashboard provides sales analytics, order insights, product performance metrics, customer data, forecasting views, and anomaly detection panels.",
  },
  {
    "question": "How does demand forecasting work?",
    "answer": "Demand forecasting uses historical order data and Prophet-based time series modeling to estimate future demand trends and help admins plan inventory.",
  },
  {
    "question": "How does anomaly detection work?",
    "answer": "Anomaly detection uses Isolation Forest to identify unusual order or sales patterns that may need admin review.",
  },
  {
    "question": "How does the recommendation system work?",
    "answer": "The recommendation system uses product attributes and machine learning concepts to suggest relevant items based on category, rating, price, stock, and user interest signals.",
  },
  {
    "question": "Can the chatbot answer project technology questions?",
    "answer": "Yes. The chatbot can explain the platform architecture, FastAPI backend, React frontend, MongoDB database, LangChain RAG pipeline, ChromaDB vector store, OpenAI integration, Prophet forecasting, and Isolation Forest anomaly detection.",
  },
  {
    "question": "Can admins manage products?",
    "answer": "Yes. Admins can add, update, and delete products, manage product details, review stock, and monitor catalog performance from the admin dashboard.",
  },
  {
    "question": "Can admins manage orders?",
    "answer": "Admins can view order data and operational insights. Order status information is used by customers for tracking and by analytics modules for business intelligence.",
  },
  {
    "question": "What is RAG in the chatbot?",
    "answer": "RAG means Retrieval-Augmented Generation. The assistant retrieves relevant product, FAQ, support, policy, and order context from ChromaDB before generating a response with OpenAI.",
  },
  {
    "question": "Why does the chatbot ask for login for order questions?",
    "answer": "Order details are private. The assistant uses the logged-in customer's email to retrieve only that customer's order context.",
  },
  {
    "question": "Can I ask the chatbot for the best product in a category?",
    "answer": "Yes. Ask for a category, budget, preferred rating, or use case, and the chatbot can recommend matching products from the current catalog.",
  },
  {
    "question": "What if a product is out of stock?",
    "answer": "If a product is out of stock, the chatbot can suggest similar available products or recommend checking back later.",
  },
  {
    "question": "Are prices inclusive of taxes?",
    "answer": "The cart and checkout summary show item totals and applicable GST estimates. Final totals are displayed before placing the order.",
  },
  {
    "question": "How do I know my order was placed successfully?",
    "answer": "After checkout, IntelliCart shows an order success message and order ID. The order also appears in Track My Orders for the registered email.",
  },
  {
    "question": "Can I change payment method after placing an order?",
    "answer": "Payment method changes are usually not possible after order placement. If the order is not confirmed, retry checkout with the preferred payment method.",
  },
  {
    "question": "What should I do if I get the wrong item?",
    "answer": "Contact support within 7 days with order ID, product photos, and issue details. The team will review replacement, exchange, or refund options.",
  },
]


SUPPORT_KNOWLEDGE = [
  {
    "title": "Platform Overview",
    "content": "IntelliCart AI is an AI-powered ecommerce platform that lets customers browse products, add items to cart, place orders, track deliveries, manage accounts, and receive intelligent support. It combines a React storefront, FastAPI backend, MongoDB database, and AI modules for recommendations, analytics, forecasting, anomaly detection, and customer Q&A.",
  },
  {
    "title": "Customer Q&A AI Agent",
    "content": "The Customer Q&A AI Agent is a real-time support chatbot for ecommerce questions. It uses LangChain, OpenAI API, ChromaDB, and Retrieval-Augmented Generation to answer questions about products, shipping, refunds, delivery, order tracking, platform features, and support policies. It retrieves relevant context before generating professional responses.",
  },
  {
    "title": "RAG Architecture",
    "content": "The RAG pipeline creates embeddings for products, FAQs, policies, and support knowledge, stores them in ChromaDB, performs semantic similarity search for each question, and passes retrieved context to an OpenAI chat model through LangChain. This improves answer accuracy by grounding responses in platform data.",
  },
  {
    "title": "OpenAI Integration",
    "content": "The platform uses the OpenAI API as the LLM provider. The API key is loaded securely from the .env file through application settings and is never hardcoded in source code.",
  },
  {
    "title": "ChromaDB Vector Store",
    "content": "ChromaDB stores embeddings for ecommerce knowledge so the chatbot can perform fast semantic search. Embeddings are refreshed when support knowledge, FAQs, or products change.",
  },
  {
    "title": "FastAPI Backend",
    "content": "FastAPI powers the backend API for users, products, carts, orders, admin analytics, forecasting, anomaly detection, and the customer AI agent. The API is organized with routers, services, models, and MongoDB access layers.",
  },
  {
    "title": "React Frontend",
    "content": "The React frontend provides a responsive storefront, catalog filters, product cards, cart drawer, checkout, order tracking, admin dashboard, and floating AI chatbot widget with chat history and loading indicators.",
  },
  {
    "title": "MongoDB Database",
    "content": "MongoDB stores users, products, carts, orders, FAQs, support knowledge, policies, and analytics-related data. The AI agent dynamically reads MongoDB data to build its knowledge base.",
  },
  {
    "title": "Product Management",
    "content": "Admins can create, update, delete, and review products. Product records include name, category, price, rating, image, description, stock, brand, and discount. Product data is embedded for AI product recommendations.",
  },
  {
    "title": "Order Management",
    "content": "Orders include customer email, shipping details, payment method, items, total amount, status, and timestamp. Customers can track order status from the user interface and ask the chatbot about their orders when logged in.",
  },
  {
    "title": "Cart and Checkout System",
    "content": "Customers can add products to cart, update quantities, remove items, review totals, select shipping and payment details, and place orders. Checkout supports UPI, card, and Cash on Delivery where available.",
  },
  {
    "title": "Admin Dashboard",
    "content": "The admin dashboard provides operational visibility into products, users, orders, sales performance, demand forecasting, anomaly detection, and business intelligence insights for ecommerce management.",
  },
  {
    "title": "Sales Analytics Module",
    "content": "The sales analytics module summarizes order revenue, product performance, customer activity, and trends. It helps admins understand ecommerce performance and make better business decisions.",
  },
  {
    "title": "Demand Forecasting with Prophet",
    "content": "Demand forecasting uses Prophet to model time series patterns from order history and estimate future demand. This helps admins plan inventory, understand sales trends, and prepare for expected product demand.",
  },
  {
    "title": "Anomaly Detection with Isolation Forest",
    "content": "Anomaly detection uses Isolation Forest to identify unusual sales or order patterns. It helps admins notice suspicious spikes, drops, or abnormal behavior that may require investigation.",
  },
  {
    "title": "Recommendation System",
    "content": "The recommendation system uses machine learning ideas such as RandomForestClassifier and product attributes to recommend relevant items. Recommendations may consider category, price, rating, brand, stock, and user preferences.",
  },
  {
    "title": "AI Analytics Assistant",
    "content": "The AI analytics capability helps explain sales metrics, forecasting results, anomaly signals, and business intelligence information in a way that admins and users can understand.",
  },
  {
    "title": "Security Features",
    "content": "The platform protects user flows with authentication, secure password hashing, role-based admin access, CORS controls, and privacy-aware chatbot behavior. The chatbot should not request passwords, OTPs, or sensitive card details.",
  },
  {
    "title": "JWT Authentication",
    "content": "JWT authentication can be used to secure API access and identify users. The project also uses frontend local storage email context for simplified protected route and order lookup flows.",
  },
  {
    "title": "Refund Rules",
    "content": "Refunds are available for eligible damaged, defective, wrong, or failed-order cases after verification. Customers should contact support with the order ID, product details, and supporting evidence within 7 days of delivery.",
  },
  {
    "title": "Cancellation Rules",
    "content": "Orders can generally be cancelled while in Processing status. Once shipped or delivered, cancellation may be replaced by return or refund workflows depending on eligibility.",
  },
  {
    "title": "Shipping Rules",
    "content": "Shipping depends on stock, customer address, courier serviceability, and operational load. Customers can track status from Track My Orders and contact support if an order remains unchanged for several days.",
  },
  {
    "title": "Delivery Policies",
    "content": "Delivery timelines are typically 3 to 7 business days but may vary by location, availability, holidays, weather, and courier constraints. Delayed delivery does not always mean order failure.",
  },
  {
    "title": "Privacy and Data Use",
    "content": "Customer data is used for account access, checkout, order tracking, support, and personalization. The chatbot uses only relevant retrieved context and should avoid exposing private order data unless the user is identified.",
  },
  {
    "title": "Customer Support Information",
    "content": "Customers should provide registered email, order ID, product name, and issue details when contacting support. For damaged items, photos help speed up review. The AI assistant can answer common questions instantly.",
  },
  {
    "title": "Technologies Used",
    "content": "The project uses FastAPI, React, MongoDB, LangChain, ChromaDB, OpenAI API, Prophet, Isolation Forest, scikit-learn, Motor, Pydantic, Axios, Tailwind CSS, and Recharts.",
  },
]


def _slug(value: str) -> str:
  return "".join(ch if ch.isalnum() else "-" for ch in value.lower()).strip("-")


async def _upsert_many(db: AsyncIOMotorDatabase, collection_name: str, docs: list[dict[str, Any]], title_key: str) -> int:
  now = datetime.now(timezone.utc)
  count = 0
  collection = db[collection_name]
  for doc in docs:
    slug = _slug(str(doc[title_key]))
    payload = {**doc, "slug": slug, "updated_at": now}
    await collection.update_one({"slug": slug}, {"$set": payload, "$setOnInsert": {"created_at": now}}, upsert=True)
    count += 1
  return count


async def seed_customer_support_knowledge(db: AsyncIOMotorDatabase) -> dict[str, int]:
  await db.faqs.create_index("slug", unique=True)
  await db.support_knowledge.create_index("slug", unique=True)
  faq_count = await _upsert_many(db, "faqs", FAQS, "question")
  support_count = await _upsert_many(db, "support_knowledge", SUPPORT_KNOWLEDGE, "title")
  return {"faqs": faq_count, "support_knowledge": support_count}
