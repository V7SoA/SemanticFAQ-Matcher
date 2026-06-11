# Semantic FAQ Matcher 🔍

A portfolio-ready AI application that uses **sentence embeddings** and **cosine similarity** to match user questions to the most semantically relevant FAQ — powered by Flask, Sentence Transformers, and scikit-learn.

---

## 🚀 Quick Start

### 1. Clone / download the project
```
SemanticFAQMatcher/
├── app.py
├── faq.json
├── requirements.txt
├── static/
│   ├── style.css
│   └── script.js
└── templates/
    └── index.html
```

### 2. Create a virtual environment
```bash
python -m venv venv
source venv/bin/activate          # macOS / Linux
venv\Scripts\activate             # Windows
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```
> On first run, `sentence-transformers` will download the `all-MiniLM-L6-v2` model (~90 MB) and cache it locally.

### 4. Run the server
```bash
python app.py
```

### 5. Open your browser
```
http://localhost:5000
```

---

## 🔑 Getting a Groq API Key (Beginner Guide)

> **Note:** The core semantic matching in this app uses Sentence Transformers locally — no API key is needed to run the app. A Groq key is listed in requirements for optional answer enrichment you can add later.

### Step-by-step for complete beginners:

**Step 1 — Go to the Groq website**
Open your browser and visit: **https://console.groq.com**

**Step 2 — Create a free account**
Click "Sign Up" and register with your Google account or email address. Groq's free tier is generous and requires no credit card.

**Step 3 — Open the API Keys page**
After logging in, look at the left sidebar and click **"API Keys"**.

**Step 4 — Create a new key**
Click the **"Create API Key"** button. Give it a name like `my-faq-matcher`. Click Create.

**Step 5 — Copy your key**
You will see a long string starting with `gsk_...`. **Copy it immediately** — Groq only shows it once.

**Step 6 — Store it safely**
Never hardcode your API key in Python files. Instead, set it as an environment variable:

```bash
# macOS / Linux (add to ~/.bashrc or ~/.zshrc for permanence)
export GROQ_API_KEY="gsk_your_key_here"

# Windows PowerShell
$env:GROQ_API_KEY="gsk_your_key_here"
```

**Step 7 — Read it in Python**
```python
import os
api_key = os.environ.get("GROQ_API_KEY")
```

---

## 🧠 Core Concepts (Educational Deep-Dive)

### What is an Embedding?

An **embedding** is a way of converting text (or images, audio, etc.) into a list of numbers — called a **vector** — so a computer can work with the *meaning* of the text mathematically.

Think of it like coordinates on a map. Words and sentences with similar meanings get coordinates that are close together:

```
"What is machine learning?"  →  [0.12, -0.45, 0.88, 0.03, ..., 0.71]  (384 numbers)
"How do computers learn?"    →  [0.13, -0.44, 0.85, 0.05, ..., 0.69]  (384 numbers)
"What is pizza?"             →  [0.91,  0.32, -0.12, 0.77, ..., -0.3]  (384 numbers)
```

The first two are semantically similar, so their vectors point in nearly the same direction in 384-dimensional space. "What is pizza?" is unrelated, so its vector points in a very different direction.

**The model we use:**
`all-MiniLM-L6-v2` is a pre-trained Sentence Transformer. It was trained on millions of sentence pairs so it understands that "dog" and "canine" are similar, and that "machine learning" and "training a model" are related concepts.

---

### What is Cosine Similarity?

Cosine similarity measures the **angle** between two vectors — not their distance, but the direction they point.

```
cos(θ) = (A · B) / (|A| × |B|)
```

- **Result = 1.0** → Vectors point in the same direction → Highly similar meaning
- **Result = 0.0** → Vectors are perpendicular → Unrelated meaning
- **Result = -1.0** → Vectors point in opposite directions → Opposite meaning

**Why angle instead of distance?**
Two sentences can differ in length (and therefore vector magnitude) but mean the same thing. Using angle instead of distance removes this scaling problem.

Example:
```
query:     "Tell me about neural networks"  →  vector Q
faq #2:    "What is deep learning?"         →  vector F

cos(angle between Q and F) = 0.87  ← high similarity!
```

---

### What is Semantic Search?

Traditional **keyword search** works by finding documents that contain the same words as your query:
- Query: "canine behaviour"
- Keyword search misses: "dog training guide" (no word overlap)

**Semantic search** understands *meaning*, not just words:
- Query: "Tell me about neural networks"
- Matches: "What is deep learning?" — even though zero words overlap!

This is possible because both phrases produce embeddings that point in similar directions in vector space.

---

### How This Project Works — End-to-End Data Flow

```
Step 1: STARTUP
──────────────────────────────────────────────────────────
faq.json                         (22 question+answer pairs)
    │
    ▼
SentenceTransformer.encode()     (runs all-MiniLM-L6-v2)
    │
    ▼
faq_embeddings                   (shape: 22 × 384, stored in RAM)


Step 2: USER QUERY  (each search)
──────────────────────────────────────────────────────────
Browser input: "Tell me about neural networks"
    │
    ▼  (Fetch API POST /match)
Flask receives: {"query": "Tell me about neural networks"}
    │
    ▼
model.encode(["Tell me about neural networks"])
    │
    ▼
query_embedding                  (shape: 1 × 384)
    │
    ▼
cosine_similarity(query_embedding, faq_embeddings)
    │
    ▼
similarity_scores                (shape: 1 × 22)
    │  e.g. [0.31, 0.87, 0.22, 0.18, ...]
    │
    ▼
np.argmax() → index 1  (highest score = 0.87)
    │
    ▼
faqs[1] = { "question": "What is deep learning?", "answer": "..." }
    │
    ▼
JSON response: { matched_question, answer, similarity: 0.87 }
    │
    ▼  (Fetch API response)
JavaScript renders result card + score ring animation
```

---

### Why Semantic Search beats Keyword Search

| Scenario | Keyword Search | Semantic Search |
|---|---|---|
| Query: "Tell me about neural nets" | No match for "neural nets" | ✅ Matches "What is deep learning?" |
| Query: "How do computers learn?" | No match | ✅ Matches "What is machine learning?" |
| Query: "cloud storage services" | Might miss "cloud computing" | ✅ Finds it |
| Typos: "machien leraning" | Completely fails | ✅ Still finds the right FAQ |
| Synonyms: "DB" vs "database" | Misses | ✅ Finds it |

---

## 📁 File-by-File Breakdown

### `app.py` — Flask Backend
**Libraries used:**
| Library | Purpose |
|---|---|
| `flask` | Web framework that handles HTTP routes and serves HTML |
| `sentence_transformers` | Loads the pre-trained embedding model |
| `sklearn.metrics.pairwise` | `cosine_similarity()` function |
| `numpy` | Array math, `np.argmax()` to find the best score |
| `json` | Reads faq.json from disk |
| `os` | Reads environment variables (API keys, config) |

**Key functions:**
- `load_faqs()` — reads faq.json and returns a list of dicts
- `find_best_match(query)` — embeds query, runs cosine similarity, returns best FAQ
- `index()` — GET / → serves the HTML frontend
- `match()` — POST /match → runs semantic search and returns JSON

---

### `faq.json` — FAQ Dataset
22 question-answer pairs covering: Machine Learning, Deep Learning, AI, Cloud Computing, Java, Python, SQL, PostgreSQL, Semantic Search, APIs, Neural Networks, NLP, REST APIs, Docker, Vector Databases, Transfer Learning, Git, Embeddings, Cosine Similarity, LLMs, Overfitting, and Data Pipelines.

---

### `static/style.css` — Styles
Dark glassmorphism design with:
- CSS custom properties (design tokens) for consistent colours
- Animated background blobs using `@keyframes`
- Glass card effect using `backdrop-filter: blur()`
- Animated score ring using SVG `stroke-dashoffset`
- Fully responsive layout with media queries

---

### `static/script.js` — Frontend Logic
**Key functions:**
- `animateWave()` — draws an animated sine-wave signal on the canvas (rAF loop)
- `handleSearch()` — validates input, calls `/match`, handles loading/error states
- `setLoadingState(bool)` — toggles button between normal and spinner modes
- `renderResult(query, data)` — populates the result card and triggers animations
- `applyScoreColour(pct)` — colours the ring green/amber/red based on confidence
- `getConfidenceLabel(pct)` — returns a human-readable match quality label

**Data flow in JS:**
```
User types → handleSearch() → fetch POST /match
  → response.json() → renderResult()
  → animate score ring, confidence bar, slide in card
```

---

### `templates/index.html` — Frontend Markup
- Semantic HTML5 (`<main>`, `<section>`, `<article>`, `<header>`, `<footer>`)
- ARIA attributes for accessibility (`aria-live`, `aria-label`, `aria-hidden`)
- Screen-reader-only labels for inputs
- Google Fonts: Inter + JetBrains Mono

---

## 🛠 Tech Stack Summary

| Layer | Technology | Why |
|---|---|---|
| Backend | Python + Flask | Lightweight, fast to build, Python ecosystem |
| Embeddings | Sentence Transformers | State-of-the-art, runs locally, no API cost |
| Similarity | scikit-learn | Battle-tested, one-line cosine similarity |
| Numerics | NumPy | Fast array operations on embedding matrices |
| Frontend | HTML + CSS + Vanilla JS | No framework overhead, full control |
| LLM (optional) | Groq API | Fastest inference for llama/mixtral models |

---

## 💡 Ideas for Extension

1. **Answer enrichment with Groq** — After finding the best FAQ, send the answer to Groq's LLaMA model to rephrase it in a more conversational tone
2. **Top-3 results** — Return the top 3 matches instead of just the best one
3. **Add your own FAQs** — Just edit `faq.json` — no code changes needed
4. **Feedback loop** — Add 👍/👎 buttons to log match quality for future improvements
5. **Vector database** — Replace numpy arrays with ChromaDB or Qdrant for millions of FAQs

---

## 📜 License
MIT — free to use, modify, and showcase in your portfolio.
