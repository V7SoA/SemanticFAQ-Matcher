# Semantic FAQ Matcher

A Flask application that matches a user's question to the closest FAQ using **Sentence Transformers embeddings** and **cosine similarity**.

The FAQ question vectors are generated at startup with `all-MiniLM-L6-v2`. Incoming queries are embedded with the same model, compared against the stored FAQ vectors, and the highest-scoring FAQ is returned.

## Features

- Semantic rather than exact-keyword matching.
- Local sentence embedding generation.
- Cosine similarity scoring.
- JSON request/response API.
- Simple browser interface.
- No external LLM API required for the core matching flow.

## How it works

```text
Startup
faq.json
   |
   v
SentenceTransformer.encode(FAQ questions)
   |
   v
FAQ embedding matrix (kept in memory)

For each query
Browser
   |
   v
POST /match
   |
   v
Validate query
   |
   v
Encode query
   |
   v
Cosine similarity against FAQ vectors
   |
   v
Select highest-scoring FAQ
   |
   v
Return matched question, answer, similarity
```

## Technology

| Layer | Technology |
|---|---|
| Backend | Python, Flask |
| Embeddings | Sentence Transformers |
| Model | `all-MiniLM-L6-v2` |
| Similarity | scikit-learn |
| Numerical operations | NumPy |
| FAQ storage | JSON |
| Frontend | HTML, CSS, JavaScript |

## Run locally

```bash
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install flask sentence-transformers scikit-learn numpy
python app.py
```

Open http://127.0.0.1:5000.

The first run downloads the sentence-transformer model and may take longer than subsequent starts.

## API

### `POST /match`

Request:

```json
{
  "query": "How do neural networks learn?"
}
```

Successful response:

```json
{
  "matched_question": "Example FAQ question",
  "answer": "The corresponding FAQ answer",
  "similarity": 0.87
}
```

The numeric score is a similarity value, not a calibrated probability or guaranteed confidence percentage.

Validation currently rejects missing, empty, and over-500-character queries. The current matching function always returns the highest-scoring FAQ; it does not apply a minimum relevance threshold or return a ranked top-k list.

## Authentication and security status

This is a single-purpose FAQ matching demo. The current source contains **no user authentication or authorization**. It does not create accounts, store passwords, issue sessions, or issue/validate JWTs.

Before deployment:
- Turn off Flask debug mode.
- Use a production WSGI server.
- Add request rate limiting and structured logging.
- Avoid returning internal exception details to clients.
- Add a relevance threshold so unrelated queries can receive a safe “no confident match” response.
- Restrict allowed origins if the frontend is hosted separately.

## Potential improvements

1. Return top-k FAQ matches.
2. Add a configurable similarity threshold.
3. Add tests for empty, invalid, long, and unrelated queries.
4. Cache or version the embedding index.
5. Add an admin workflow to update FAQs and rebuild embeddings.
6. Measure retrieval quality with a small evaluation dataset.

## Author

Vishalakshi Amale
