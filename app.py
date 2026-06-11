from flask import Flask, request, jsonify, render_template  
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
import json
import os

app = Flask(__name__)

def load_faqs(filepath: str = "faq.json") -> list[dict]:
    
    with open(filepath, "r", encoding="utf-8") as f:
        faqs = json.load(f)
    print(f"[INFO] Loaded {len(faqs)} FAQs from '{filepath}'")
    return faqs


print("[INFO] Loading sentence transformer model (all-MiniLM-L6-v2)...")
model = SentenceTransformer("all-MiniLM-L6-v2")

faqs = load_faqs()

faq_questions = [item["question"] for item in faqs]

print("[INFO] Computing embeddings for all FAQ questions...")
faq_embeddings = model.encode(faq_questions, convert_to_numpy=True)

print(f"[INFO] Embeddings shape: {faq_embeddings.shape}")  # e.g. (22, 384)

def find_best_match(user_query: str) -> dict:
    
    query_embedding = model.encode([user_query], convert_to_numpy=True)
    
    similarities = cosine_similarity(query_embedding, faq_embeddings)
    
    best_index = int(np.argmax(similarities[0]))
    best_score = float(similarities[0][best_index])
    best_faq = faqs[best_index]

    print(f"[MATCH] Query: '{user_query}'")
    print(f"[MATCH] Best FAQ: '{best_faq['question']}' | Score: {best_score:.4f}")

    return {
        "matched_question": best_faq["question"],
        "answer": best_faq["answer"],
        "similarity": round(best_score, 4)
    }

@app.route("/", methods=["GET"])
def index():
    """
    Serves the frontend HTML page.
    Flask looks for index.html inside the /templates directory.
    """
    return render_template("index.html")

@app.route("/match", methods=["POST"])
def match():
    
    try:
        
        data = request.get_json()

        if not data or "query" not in data:
            return jsonify({"error": "Request body must contain a 'query' field."}), 400

        user_query = data["query"].strip()

        if not user_query:
            return jsonify({"error": "Query cannot be empty."}), 400

        if len(user_query) > 500:
            return jsonify({"error": "Query is too long (max 500 characters)."}), 400

        result = find_best_match(user_query)
        return jsonify(result), 200

    except Exception as e:
        print(f"[ERROR] /match endpoint failed: {e}")
        return jsonify({"error": f"Internal server error: {str(e)}"}), 500

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
