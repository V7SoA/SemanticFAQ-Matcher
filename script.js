
"use strict";

/* ── DOM References ─────────────────────────────────────────────────────── */
const queryInput       = document.getElementById("queryInput");
const searchBtn        = document.getElementById("searchBtn");
const clearBtn         = document.getElementById("clearBtn");
const btnText          = searchBtn.querySelector(".btn-text");
const btnSpinner       = searchBtn.querySelector(".btn-spinner");

const resultSection    = document.getElementById("resultSection");
const matchedQuestion  = document.getElementById("matchedQuestion");
const resultAnswer     = document.getElementById("resultAnswer");
const scoreValue       = document.getElementById("scoreValue");
const scoreRingFill    = document.getElementById("scoreRingFill");
const userQueryDisplay = document.getElementById("userQueryDisplay");
const rawScore         = document.getElementById("rawScore");
const confidenceBarFill= document.getElementById("confidenceBarFill");
const confidenceLabel  = document.getElementById("confidenceLabel");

const errorSection     = document.getElementById("errorSection");
const errorMessage     = document.getElementById("errorMessage");
const dismissError     = document.getElementById("dismissError");

const waveCanvas       = document.getElementById("waveCanvas");
const sampleChips      = document.querySelectorAll(".sample-chip");

/* ── Wave Canvas Animation ──────────────────────────────────────────────── */

const ctx         = waveCanvas.getContext("2d");
let   waveOffset  = 0;       // x-phase that advances each frame
let   waveSpeed   = 0.015;   // normal idle speed
let   isSearching = false;   // flips to true while awaiting /match response
let   animFrameId = null;

function resizeCanvas() {
  const rect = waveCanvas.getBoundingClientRect();
  waveCanvas.width  = rect.width  * devicePixelRatio;
  waveCanvas.height = rect.height * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);
}
resizeCanvas();
window.addEventListener("resize", resizeCanvas);

/**
 *
 * @param {number} amplitude  Wave height in pixels
 * @param {number} frequency  Spatial frequency (cycles across canvas width)
 * @param {number} phase      Horizontal offset (advances each frame)
 * @param {number} alpha      Opacity of this harmonic
 * @param {string} color      CSS color string
 */
function drawWave(amplitude, frequency, phase, alpha, color) {
  const W = waveCanvas.getBoundingClientRect().width;
  const H = waveCanvas.getBoundingClientRect().height;
  const midY = H / 2;

  ctx.beginPath();
  ctx.moveTo(0, midY);
  for (let x = 0; x <= W; x += 2) {
    // Standard sine: y = midY + A·sin(2π·f·x/W + phase)
    const y = midY + amplitude * Math.sin((2 * Math.PI * frequency * x) / W + phase);
    ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth   = 1.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function animateWave() {
  const W = waveCanvas.getBoundingClientRect().width;
  const H = waveCanvas.getBoundingClientRect().height;

  ctx.clearRect(0, 0, W, H);

  // Harmonics: [amplitude, frequency, phase-multiplier, alpha, color]
  const harmonics = [
    [10, 1.8, waveOffset * 1.0, 0.5, "#a78bfa"],
    [6,  2.5, waveOffset * 1.3, 0.35, "#7c3aed"],
    [14, 1.2, waveOffset * 0.7, 0.25, "#4f46e5"],
    [4,  3.5, waveOffset * 2.0, 0.2,  "#c4b5fd"],
  ];

  harmonics.forEach(([amp, freq, phase, alpha, color]) => {
    drawWave(amp, freq, phase, alpha, color);
  });

  // Advance phase — faster while a search is in flight
  waveOffset += isSearching ? 0.06 : waveSpeed;
  animFrameId = requestAnimationFrame(animateWave);
}

// Start the loop immediately
animateWave();

/* ── Input / Clear button ────────────────────────────────────────────────── */
queryInput.addEventListener("input", () => {
  // Show or hide the ✕ clear button based on whether input has content
  clearBtn.hidden = queryInput.value.length === 0;
});

clearBtn.addEventListener("click", () => {
  queryInput.value = "";
  clearBtn.hidden  = true;
  queryInput.focus();
  hideResults();
});

/* Enter key triggers search */
queryInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleSearch();
});

/* Search button click */
searchBtn.addEventListener("click", handleSearch);

/* Sample-chip clicks */
sampleChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    queryInput.value = chip.dataset.query;
    clearBtn.hidden  = false;
    handleSearch();
  });
});

/* Dismiss error */
dismissError.addEventListener("click", () => {
  errorSection.hidden = true;
});


async function handleSearch() {
  const query = queryInput.value.trim();

  // Client-side validation — avoids an unnecessary round-trip
  if (!query) {
    queryInput.focus();
    queryInput.style.borderColor = "#f87171";
    setTimeout(() => (queryInput.style.borderColor = ""), 1000);
    return;
  }

  // Enter loading state
  setLoadingState(true);
  hideResults();
  hideError();

  try {
    const response = await fetch("/match", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ query }),
    });

    const data = await response.json();

    if (!response.ok) {
     
      throw new Error(data.error || `Server error ${response.status}`);
    }

    renderResult(query, data);

  } catch (error) {
    
    showError(error.message || "Could not connect to the server. Is Flask running?");
  } finally {
   
    setLoadingState(false);
  }
}

/* ── Loading State ───────────────────────────────────────────────────────── */

function setLoadingState(loading) {
  isSearching      = loading;
  searchBtn.disabled = loading;
  btnText.hidden     = loading;
  btnSpinner.hidden  = !loading;
}

/* ── Render Result ───────────────────────────────────────────────────────── */
/**
 * @param {string} userQuery  The original query the user typed
 * @param {object} data       { matched_question, answer, similarity }
 */
function renderResult(userQuery, data) {
  const { matched_question, answer, similarity } = data;

  // Populate text content
  matchedQuestion.textContent  = matched_question;
  resultAnswer.textContent     = answer;
  userQueryDisplay.textContent = userQuery;
  rawScore.textContent         = similarity.toFixed(4);

  // Convert 0–1 similarity to 0–100%
  const pct = Math.round(similarity * 100);
  scoreValue.textContent = `${pct}%`;

  applyScoreColour(pct);

  confidenceLabel.textContent = getConfidenceLabel(pct);
  resultSection.hidden = false;


  setTimeout(() => {
    confidenceBarFill.style.width = `${pct}%`;
  }, 50);

  
  const circumference = 150.8;
  const dashOffset    = circumference - (pct / 100) * circumference;
  setTimeout(() => {
    scoreRingFill.style.strokeDashoffset = dashOffset;
  }, 100);

  
  resultSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}


function applyScoreColour(pct) {
  let color;
  if (pct >= 70)      color = "#34d399"; // green
  else if (pct >= 45) color = "#fbbf24"; // amber
  else                color = "#f87171"; // red

  scoreRingFill.style.stroke = color;
  scoreValue.style.color     = color;
}


function getConfidenceLabel(pct) {
  if (pct >= 85) return "Excellent match";
  if (pct >= 70) return "Strong match";
  if (pct >= 50) return "Good match";
  if (pct >= 35) return "Possible match";
  return "Weak match — try rephrasing";
}

function showError(message) {
  errorMessage.textContent = message;
  errorSection.hidden      = false;
  errorSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function hideError()   { errorSection.hidden  = true; }
function hideResults() { resultSection.hidden = true; }
