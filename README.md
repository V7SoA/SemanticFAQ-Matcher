# Semantic FAQ Matcher

A Flask-based semantic search application that finds the FAQ closest in meaning to a user's question. It uses Sentence Transformers to create embeddings and cosine similarity to rank the FAQ questions.

## Live demo

Deployment status: not deployed yet. A live URL will be added only after the hosted application has been tested.

## Features

- Semantic matching rather than exact keyword matching.
- Local embeddings with `all-MiniLM-L6-v2`.
- Cosine-similarity scoring.
- JSON API with input validation.
- Static browser interface served by Flask.
- Health-check endpoint for deployment monitoring.
- No paid LLM API required.

## Architecture

```text
Browser
  | GET /
  | POST /match { "query": "..." }
  v
Flask API
  | validate request
  v
Sentence Transformer
  | encode query
  v
Cosine similarity against precomputed FAQ vectors
  |
  v
Return closest FAQ + answer + similarity score
```

FAQ embeddings are computed when the application starts and kept in memory. The similarity value is a ranking score, not a calibrated probability or guaranteed confidence percentage. The current version always returns the closest FAQ; it does not yet reject low-relevance matches.

## Tech stack

| Layer | Technology |
|---|---|
| API and web server | Python, Flask |
| Embeddings | Sentence Transformers |
| Model | `all-MiniLM-L6-v2` |
| Similarity | scikit-learn |
| Numerical operations | NumPy |
| FAQ data | JSON |
| Frontend | HTML, CSS, JavaScript |
| Production server | Gunicorn |

## Run locally

Requires Python 3.10 or newer.

```bash
python -m venv .venv
# Windows
.venv\\Scripts\\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`. The first startup downloads the sentence-transformer model and may take longer than later starts.

## API

### `GET /health`

Returns application health and the number of loaded FAQ records.

### `POST /match`

Request:

```json
{
  "query": "How do neural networks learn?"
}
```

Response:

```json
{
  "matched_question": "Example FAQ question",
  "answer": "The corresponding FAQ answer",
  "similarity": 0.87
}
```

Validation rejects missing/non-string, empty, and over-500-character queries with HTTP 400.

## Deploy

The repository includes a `Procfile` for a Python host that supports build commands and web services:

- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app --bind 0.0.0.0:$PORT`

The service downloads the embedding model during startup, so allow sufficient build/startup time and memory. Configure the host's health-check path as `/health`. No API key is required.

## Security and limitations

- This is a public FAQ demo, not a multi-user application; it has no authentication or authorization.
- It does not store user accounts or personal data.
- The application does not expose internal exception details to API clients.
- Add rate limiting before exposing it to significant public traffic.
- Add a relevance threshold and a safe no-match response before treating results as authoritative.
- Model loading is performed at process startup and requires outbound access to download the model on first run.

## Roadmap

1. Add a configurable relevance threshold and no-match response.
2. Add top-k ranked results.
3. Add automated tests for validation and retrieval behavior.
4. Evaluate retrieval quality with a labelled query set.
5. Add model/index caching and structured request metrics.

## Author

**Vishalakshi Amale**
