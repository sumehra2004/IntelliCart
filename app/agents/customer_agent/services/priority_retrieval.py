import re
from difflib import SequenceMatcher
from typing import Any

from langchain_core.documents import Document
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.agents.customer_agent.services.knowledge_base import _clean, _document
from app.agents.customer_agent.services.rag import to_source_snippet
from app.agents.customer_agent.schemas import SourceSnippet


FAQ_EXACT_THRESHOLD = 1.0
FAQ_CLOSE_THRESHOLD = 0.72
SUPPORT_MATCH_THRESHOLD = 0.28
PRODUCT_MATCH_THRESHOLD = 0.24
PRODUCT_SUGGESTION_THRESHOLD = 0.32
NAMED_PRODUCT_SUGGESTION_THRESHOLD = 0.62
PRODUCT_QUERY_TERMS = {
  "above", "at", "least", "more", "than", "over",
  "browse", "buy", "catalog", "cheap", "cheapest", "cost", "expensive", "item", "items",
  "low", "lower", "lowest", "name", "price", "prices", "product", "products", "recommend",
  "recommendation", "recommendations", "search", "show", "sort", "suggest", "suggestion",
  "suggestions", "under", "below", "less", "upto", "up", "to", "within",
}
FAQ_INTENT_TERMS = {
  "account", "analytics", "anomaly", "availability", "cancel", "cod", "damage", "delay", "deliver",
  "exchange", "forecast", "payment", "privacy", "recommend", "refund", "return", "security",
  "shipping", "support", "track", "warranty",
}


def normalize_query(value: str) -> str:
  return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", value.lower())).strip()


def _tokens(value: str) -> set[str]:
  stop_words = {
    "a", "an", "and", "are", "can", "do", "does", "for", "from", "how", "i", "in", "is", "it",
    "me", "my", "of", "on", "or", "the", "to", "what", "when", "where", "which", "with", "your",
  }
  tokens = set()
  for token in normalize_query(value).split():
    if not token or token in stop_words:
      continue
    if len(token) > 4 and token.endswith("ing"):
      token = token[:-3]
    elif len(token) > 4 and token.endswith("ed"):
      token = token[:-2]
    elif len(token) > 3 and token.endswith("s"):
      token = token[:-1]
    if token == "fail":
      token = "failed"
    if token == "damag":
      token = "damage"
    if token == "deliveri":
      token = "delivery"
    tokens.add(token)
  return tokens


def _product_search_terms(query: str) -> set[str]:
  return _tokens(query) - PRODUCT_QUERY_TERMS


def _number_from_text(value: str) -> int | None:
  compact = value.replace(",", "")
  match = re.search(r"(\d+(?:\.\d+)?)\s*(k|thousand|lakh|lac)?", compact, flags=re.I)
  if not match:
    return None
  amount = float(match.group(1))
  suffix = (match.group(2) or "").lower()
  if suffix in {"k", "thousand"}:
    amount *= 1000
  elif suffix in {"lakh", "lac"}:
    amount *= 100000
  return int(amount)


def _price_filters(query: str) -> tuple[int | None, int | None]:
  normalized = normalize_query(query)
  min_price = None
  max_price = None

  between = re.search(r"between\s+([\d,.]+(?:\s*(?:k|thousand|lakh|lac))?)\s+(?:and|to)\s+([\d,.]+(?:\s*(?:k|thousand|lakh|lac))?)", normalized)
  if between:
    first = _number_from_text(between.group(1))
    second = _number_from_text(between.group(2))
    if first is not None and second is not None:
      min_price, max_price = sorted((first, second))

  upper = re.search(r"(?:under|below|less than|upto|up to|within)\s+([\d,.]+(?:\s*(?:k|thousand|lakh|lac))?)", normalized)
  if upper:
    max_price = _number_from_text(upper.group(1))

  lower = re.search(r"(?:above|over|more than|at least)\s+([\d,.]+(?:\s*(?:k|thousand|lakh|lac))?)", normalized)
  if lower:
    min_price = _number_from_text(lower.group(1))

  return min_price, max_price


def _product_sort(query: str) -> tuple[str, bool]:
  normalized = normalize_query(query)
  if any(term in normalized for term in ("z to a", "name desc", "name descending")):
    return "name", True
  if any(term in normalized for term in ("a to z", "alphabet", "by name", "name")):
    return "name", False
  if any(term in normalized for term in ("high to low", "highest price", "expensive", "price desc", "costly")):
    return "price", True
  if any(term in normalized for term in ("low to high", "lowest price", "cheapest", "cheap", "budget", "under", "below", "price")):
    return "price", False
  return "score", True


def _product_score(query: str, product: dict[str, Any]) -> float:
  name = _clean(product.get("name"))
  category = _clean(product.get("category"))
  brand = _clean(product.get("brand"))
  description = _clean(product.get("description"))
  searchable_terms = " ".join(sorted(_product_search_terms(query)))
  search_query = searchable_terms or query
  return max(
    _score(search_query, name),
    _score(search_query, f"{name} {brand}"),
    _score(search_query, f"{name} {category} {brand}"),
    _score(search_query, f"{name} {category} {brand} {description}") * 0.96,
  )


def _format_price(value: Any) -> str:
  try:
    return f"Rs. {int(value):,}"
  except (TypeError, ValueError):
    return f"Rs. {_clean(value)}"


def _product_document(product: dict[str, Any], score: float) -> Document:
  name = _clean(product.get("name"))
  category = _clean(product.get("category"))
  brand = _clean(product.get("brand")) or "Unbranded"
  description = _clean(product.get("description"))
  content = (
    f"Product: {name}\n"
    f"Category: {category}\n"
    f"Brand: {brand}\n"
    f"Price: {_clean(product.get('price'))}\n"
    f"Rating: {_clean(product.get('rating'))}\n"
    f"Stock: {_clean(product.get('stock'))}\n"
    f"Discount: {_clean(product.get('discount'))}%\n"
    f"Description: {description}"
  )
  return _document(content, source="product", title=name, product_id=product.get("_id"), category=category, direct_score=score)


def _score(query: str, candidate: str) -> float:
  normalized_query = normalize_query(query)
  normalized_candidate = normalize_query(candidate)
  if not normalized_query or not normalized_candidate:
    return 0.0
  if normalized_query == normalized_candidate:
    return FAQ_EXACT_THRESHOLD

  ratio = SequenceMatcher(None, normalized_query, normalized_candidate).ratio()
  query_tokens = _tokens(query)
  candidate_tokens = _tokens(candidate)
  if not query_tokens or not candidate_tokens:
    return ratio

  overlap = len(query_tokens & candidate_tokens)
  coverage = overlap / max(len(query_tokens), 1)
  candidate_coverage = overlap / max(len(candidate_tokens), 1)
  jaccard = overlap / max(len(query_tokens | candidate_tokens), 1)
  intent_overlap = query_tokens & candidate_tokens & FAQ_INTENT_TERMS
  intent_score = 0.74 if intent_overlap and ratio >= 0.38 else 0.0
  return max(ratio, coverage * 0.92, candidate_coverage * 0.82, jaccard, intent_score)


async def find_faq_answer(db: AsyncIOMotorDatabase, query: str) -> tuple[str, SourceSnippet] | None:
  faqs = await db.faqs.find({}).to_list(length=1000)
  best: tuple[float, dict[str, Any]] | None = None
  for faq in faqs:
    question = _clean(faq.get("question") or faq.get("title"))
    score = _score(query, question)
    if best is None or score > best[0]:
      best = (score, faq)

  if not best or best[0] < FAQ_CLOSE_THRESHOLD:
    return None

  faq = best[1]
  answer = _clean(faq.get("answer") or faq.get("content"))
  question = _clean(faq.get("question") or faq.get("title"))
  source = SourceSnippet(source="faq", title=question, content=answer, score=best[0])
  return answer, source


async def find_support_knowledge(db: AsyncIOMotorDatabase, query: str, limit: int = 4) -> list[Document]:
  items = await db.support_knowledge.find({}).to_list(length=1000)
  scored: list[tuple[float, Document]] = []
  for item in items:
    title = _clean(item.get("title") or item.get("topic") or item.get("question") or "Support knowledge")
    content = _clean(item.get("content") or item.get("body") or item.get("description") or item.get("answer"))
    searchable = " ".join(
      part
      for part in (
        title,
        content,
        _clean(item.get("question")),
        _clean(item.get("answer")),
        _clean(item.get("keywords")),
      )
      if part
    )
    score = max(_score(query, title), _score(query, searchable))
    if score >= SUPPORT_MATCH_THRESHOLD:
      scored.append((score, _document(f"{title}\n{content}", source="support_knowledge", title=title, direct_score=score)))
  scored.sort(key=lambda item: item[0], reverse=True)
  return [doc for _score_value, doc in scored[:limit]]


async def find_product_context(db: AsyncIOMotorDatabase, query: str, limit: int = 5) -> list[Document]:
  products = await db.products.find({}).to_list(length=1000)
  scored: list[tuple[float, Document]] = []
  for product in products:
    score = _product_score(query, product)
    if score < PRODUCT_MATCH_THRESHOLD:
      continue
    scored.append((score, _product_document(product, score)))
  scored.sort(key=lambda item: item[0], reverse=True)
  return [doc for _score_value, doc in scored[:limit]]


async def find_product_suggestions(db: AsyncIOMotorDatabase, query: str, limit: int = 5) -> tuple[str, list[Document]] | None:
  products = await db.products.find({}).to_list(length=1000)
  sort_key, reverse = _product_sort(query)
  min_price, max_price = _price_filters(query)
  if sort_key == "score" and (min_price is not None or max_price is not None):
    sort_key = "price"
    reverse = False
  product_terms = _product_search_terms(query)
  named_product_terms = {term for term in product_terms if not term.isdigit()}
  has_generic_product_intent = bool(_tokens(query) & PRODUCT_QUERY_TERMS)
  scored: list[tuple[float, dict[str, Any]]] = []

  for product in products:
    price = int(product.get("price") or 0)
    if min_price is not None and price < min_price:
      continue
    if max_price is not None and price > max_price:
      continue

    score = _product_score(query, product)
    if (
      score >= PRODUCT_SUGGESTION_THRESHOLD
      and (has_generic_product_intent or min_price is not None or max_price is not None)
    ):
      scored.append((score, product))
    elif score >= NAMED_PRODUCT_SUGGESTION_THRESHOLD:
      scored.append((score, product))
    elif not named_product_terms and has_generic_product_intent and (sort_key != "score" or min_price is not None or max_price is not None):
      scored.append((score, product))

  if not scored:
    return None

  if sort_key == "price":
    scored.sort(key=lambda item: (int(item[1].get("price") or 0), _clean(item[1].get("name")).lower()), reverse=reverse)
  elif sort_key == "name":
    scored.sort(key=lambda item: _clean(item[1].get("name")).lower(), reverse=reverse)
  else:
    scored.sort(key=lambda item: item[0], reverse=True)

  selected = scored[:limit]
  docs = [_product_document(product, score) for score, product in selected]
  if sort_key == "price":
    intro = "Here are matching products sorted by price:"
  elif sort_key == "name":
    intro = "Here are matching products sorted by name:"
  else:
    intro = "Here are the best matching products I found:"

  lines = [intro]
  for _score_value, product in selected:
    stock = int(product.get("stock") or 0)
    availability = "in stock" if stock > 0 else "out of stock"
    lines.append(
      f"- {_clean(product.get('name'))} - {_format_price(product.get('price'))}, "
      f"{_clean(product.get('rating'))}/5 rating, {availability}"
    )

  return "\n".join(lines), docs


def snippets_from_documents(documents: list[Document]) -> list[SourceSnippet]:
  return [to_source_snippet(doc, float(doc.metadata.get("direct_score") or 1.0)) for doc in documents]
