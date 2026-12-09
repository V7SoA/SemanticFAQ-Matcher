import json
import logging
import os
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO"))
logger = logging.getLogger(__name__)

app = Flask(__name__)
BASE_DIR = Path(__file__).resolve().parent
FAQ_PATH = Path(os.getenv("FAQ_PATH", BASE_DIR / "faq.json"))
MODEL_NAME = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")


def load_faqs(filepath: Path = FAQ_PATH) -> list[dict]:
    """Load and validate the FAQ records used by the matcher."""
    with filepath.open("r", encoding="utf-8") as file:
        faqs = json.load(file)

    if not isinstance(faqs, list) or not faqs:
        raise ValueError("faq.json must contain a non-empty JSON array.")

    for index, item in enumerate(faqs):
        if not isinstance(item, dict) or not item.get("question") or not item.get("answer"):
            raise ValueError(f"FAQ item {index} must contain question and answer.")

    logger.info("Loaded %s FAQs from %s", len(faqs), filepath)
    return faqs


logger.info("Loading sentence-transformer model: %s", MODEL_NAME)
model = SentenceTransformer(MODEL_NAME)
faqs = load_faqs()
faq_questions = [item["question"] for item in faqs]
faq_embeddings = model.encode(faq_questions, convert_to_numpy=True)
logger.info("Prepared FAQ embeddings with shape %s", faq_embeddings.shape)


def find_best_match(user_query: str) -> dict:
    """Return the closest FAQ and its cosine-similarity score."""
    query_embedding = model.encode([user_query], convert_to_numpy=True)
    similarities = cosine_similarity(query_embedding, faq_embeddings)[0]
    best_index = int(similarities.argmax())
    best_score = float(similarities[best_index])
    best_faq = faqs[best_index]

    logger.info("FAQ match score: %.4f", best_score)
    return {
        "matched_question": best_faq["question"],
        "answer": best_faq["answer"],
        "similarity": round(best_score, 4),
    }


@app.get("/")
def index():
    """Serve the static frontend stored in the repository root."""
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/health")
def health():
    return jsonify({"status": "ok", "faq_count": len(faqs)})


@app.post("/match")
def match():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or not isinstance(data.get("query"), str):
        return jsonify({"error": "Request body must contain a string 'query' field."}), 400

    user_query = data["query"].strip()
    if not user_query:
        return jsonify({"error": "Query cannot be empty."}), 400
    if len(user_query) > 500:
        return jsonify({"error": "Query is too long (max 500 characters)."}), 400

    try:
        return jsonify(find_best_match(user_query)), 200
    except Exception:
        logger.exception("FAQ matching failed")
        return jsonify({"error": "Unable to process the query right now."}), 500


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.getenv("PORT", "5000")),
        debug=os.getenv("FLASK_DEBUG", "false").lower() == "true",
    )
