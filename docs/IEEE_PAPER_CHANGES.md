# Exact Changes Needed for the 4-Page IEEE Paper (Ready to Send to Claude / Overleaf)

## 1. Fixes to Existing Paper Text & Formatting

1. **Author Emails (Page 1):** Replace all four yellow-highlighted `[email]` placeholders with real institutional email addresses (or omit names/affiliations if submitting to a double-blind track).
2. **Table Font Sizes (Tables I–VII):** Increase table body font from `\scriptsize` (~7pt) to `\footnotesize` (8pt) to meet standard IEEE readability guidelines.
3. **Figure Font Sizes & Diagram Alignment (Figs. 1 & 2):**
   - Increase node label font sizes inside Figs. 1 and 2 so text renders at **$\ge 8\text{pt}$** when scaled to column width.
   - Change `Fig. 1` label `React client` / `Browser localStorage (optional database)` to reflect optional PostgreSQL/Supabase cleanly, and use directional arrows (`->` for request, `<->` for client-server).
4. **Update Table V (Models Layer):** Replace `Google Generative AI SDK` (`@google/generative-ai`, deprecated) with **`Google Gen AI SDK (@google/genai, gemini-3.5-flash-lite)`**, and note `Groq SDK (openai/gpt-oss-120b)`.
5. **Align Teaching-Rule Claim (Section II-C & Table III):** Clarify that the **Socratic** style withholds direct answers and asks guiding questions first, while **Friendly** and **Strict** modes present the underlying principle/hint before walking through the solution.

---

## 2. Measured Preliminary Results (From `backend/eval_results.json`)

You can send these exact measured results to Claude to replace `"Measured results are not reported in this paper"` and fill Page 4 cleanly:

- **Evaluation Run Summary (`backend/evaluate.js`, `2026-12-22`):**
  - **Normal Requests:** $M = 19$ live API requests across 9-language chat (9), 8-language phonetic transliteration (8), Telugu 5-question MCQ quiz (1), and multimodal image OCR extraction (1). **Success Rate: $SR = 19/19 = 100\%$ ($1.000$)**.
  - **Simulated Provider Fallback (Algorithm 1):** $N_f = 5$ forced Groq faults (two HTTP `429` with `Retry-After: 1s`, two HTTP `500`/`503`, and one request timeout). **Recovery Rate to Gemini (`gemini-3.5-flash-lite`): $RR = 5/5 = 100\%$ ($1.000$)**, with median fallback response time **$2840\text{ ms}$** (range $876$–$8417\text{ ms}$).
  - **Chat Latency & Unicode Script Share ($r = n_s / N$):**
    - Median chat latency: **$1835\text{ ms}$**; 95th-percentile (p95) latency: **$2579\text{ ms}$**.
    - Per-language chat `(latency ms, script share r)`: Hindi `(1835 ms, r = 0.831)`, Tamil `(1967 ms, r = 0.901)`, Telugu `(2039 ms, r = 0.868)`, Marathi `(1509 ms, r = 0.925)`, Bengali `(1788 ms, r = 0.923)`, Gujarati `(1744 ms, r = 0.953)`, Kannada `(2275 ms, r = 0.928)`, Malayalam `(2579 ms, r = 0.937)`, English `(1158 ms, r = 1.000)`. *(Note: Hindi and Tamil ran via Gemini during the brief Groq cooldown right after the fault test, then Groq resumed automatically for Telugu–English).*
  - **Phonetic Transliteration (8 Indic Languages):** Median latency **$6591\text{ ms}$**, p95 **$6990\text{ ms}$**, all 8 returned `r = 1.000` target-script output. *(Observed phonetic ambiguity in Tamil: `"olicherkai"` mapped to `"ஒலிச்சேர்க்கை"` instead of `"ஒளிச்சேர்க்கை"`, supporting the paper's recommendation to keep both panes editable).*
  - **Quiz Validation & Image OCR:** Telugu quiz returned **$5/5$ valid MCQs (`dropped = 0`) in $8807\text{ ms}$**; Gemini image OCR extraction succeeded in **$1778\text{ ms}$**.

### What Still Needs Human Volunteers (If Targeting a Full Empirical Paper)
- Word-level transliteration accuracy on a 50-word/language curated ground-truth list.
- Blind teacher scoring (Table VII rubric, 1–5) and student volunteer usability / pre-post normalized gain ($g$).

---

## 3. Application Screenshots Captured for the IEEE Paper

Three live screenshots in clean Light mode (`1280x800`) are saved under `docs/screenshots/`:
1. `docs/screenshots/02_telugu_chat_translation.png` — Telugu Physics reply (`F12 = -F21`), `Copy / Save / Hide EN / Report` actions, expanded `English Translation`, and the dual-pane phonetic bar (`gurutvakarshana ante enti?` -> `గురుత్వాకర్షణ అంటే ఏంటి?`). *(Note: an overlap on the `Convert` button observed in that capture was subsequently fixed in `frontend/src/App.jsx` via `min-w-0` grid/flex constraints.)*
2. `docs/screenshots/03_telugu_quiz_validated.png` — `Quiz Mode` in Telugu (`5/5 · Perfect Score! · +125 XP`), per-question `Report` button, and Telugu `Explanation` box.
3. `docs/screenshots/04_flashcards_telugu.png` — `Flashcards` view (`Card 1 / 12 · Newton's Laws`) flipped to the Telugu answer with `Again` / `Got It` self-rating controls.

### Overleaf LaTeX Snippet (Add `\usepackage{graphicx}`)
Upload the PNGs into an `images/` folder in Overleaf and place them in Section III or IV:

```latex
\begin{figure}[t]
\centering
\includegraphics[width=\columnwidth]{images/03_telugu_quiz_validated.png}
\caption{Validated Telugu Physics quiz view showing scored feedback, native-script explanation, and per-item issue reporting.}
\label{fig:quiz_ui}
\end{figure}
```

