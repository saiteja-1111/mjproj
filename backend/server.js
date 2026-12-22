import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import Groq from 'groq-sdk';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── AI Clients & Model Config ────────────────────────────────────────────────
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 25000);
const SCRIPT_SHARE_THRESHOLD = Number(process.env.SCRIPT_SHARE_THRESHOLD || 0.55);

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

const groqKeys = [
  process.env.GROQ_API_KEY_1,
  process.env.GROQ_API_KEY_2,
  process.env.GROQ_API_KEY_3,
].filter(Boolean);

const groqClients = groqKeys.map((key) => new Groq({ apiKey: key }));
let currentGroqIndex = 0;

const getGroqClient = () => {
  if (groqClients.length === 0) return null;
  const client = groqClients[currentGroqIndex];
  currentGroqIndex = (currentGroqIndex + 1) % groqClients.length;
  return client;
};

// ─── Provider Health & Cooldown State (Algorithm 1) ───────────────────────────
const providerState = {
  groq: { restingUntil: 0, lastError: null },
  gemini: { restingUntil: 0, lastError: null },
};

let activeFaultStub = null; // e.g. { provider: 'groq', type: '429'|'500'|'timeout', retryAfterSec: 2, remaining: 5 }

// ─── Telemetry & Issue Reports ────────────────────────────────────────────────
const requestLogs = [];
const reportedIssues = [];
const MAX_LOGS = 500;

function recordLog(entry) {
  const logEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  requestLogs.push(logEntry);
  if (requestLogs.length > MAX_LOGS) requestLogs.shift();
  try {
    fs.appendFileSync(path.join(__dirname, 'request_logs.jsonl'), JSON.stringify(logEntry) + '\n');
  } catch {
    // Non-fatal if log file cannot be written
  }
  return logEntry;
}

// ─── Unicode Script-Share Verification (Section III-E, Table IV) ──────────────
const UNICODE_BLOCKS = {
  Hindi: /[\u0900-\u097F]/,
  Marathi: /[\u0900-\u097F]/,
  Bengali: /[\u0980-\u09FF]/,
  Gujarati: /[\u0A80-\u0AFF]/,
  Tamil: /[\u0B80-\u0BFF]/,
  Telugu: /[\u0C00-\u0C7F]/,
  Kannada: /[\u0C80-\u0CFF]/,
  Malayalam: /[\u0D00-\u0D7F]/,
};

export function computeScriptShare(text, language) {
  const blockRegex = UNICODE_BLOCKS[language];
  if (!blockRegex || !text) return { ratio: 1, targetCount: 0, totalLetters: 0, checked: false };

  // Strip fenced code blocks, inline code, block/inline math, URLs, markdown symbols, and digits
  const cleaned = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]*\$/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/SUGGESTIONS_JSON:\{[\s\S]*$/g, ' ')
    .replace(/[0-9\u0966-\u096F\u09E6-\u09EF\u0AE6-\u0AEF\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g, ' ');

  // Count alphabetic / Indic script characters (letters + combining marks inside scripts)
  const chars = [...cleaned].filter((ch) => /\p{L}|\p{M}/u.test(ch));
  const totalLetters = chars.length;
  if (totalLetters === 0) return { ratio: 1, targetCount: 0, totalLetters: 0, checked: true };

  const targetCount = chars.filter((ch) => blockRegex.test(ch)).length;
  const ratio = Number((targetCount / totalLetters).toFixed(3));
  return { ratio, targetCount, totalLetters, checked: true };
}

// ─── Shared Prompt Parts (Section III-C, Table III) ───────────────────────────
const PERSONAS = {
  Friendly:
    'You are a friendly, patient, encouraging STEM tutor named Samud. Use simple everyday Indian analogies and clear step-by-step reasoning.',
  Socratic:
    'You are a Socratic STEM tutor named Samud. Guide the student with targeted leading questions so they discover the answer themselves.',
  Strict:
    'You are a strict, formal, exam-oriented STEM tutor named Samud. Provide concise, rigorous, accurate explanations without unnecessary filler.',
};

const DIFFICULTY = {
  Beginner: 'Target learner level: Beginner (ages 10–14). Use very simple words, explain every technical term, and avoid heavy jargon.',
  Intermediate: 'Target learner level: Intermediate (ages 14–18). Balance intuitive explanations with standard school terminology.',
  Advanced: 'Target learner level: Advanced (undergraduate/competitive). Use precise technical terminology, formal derivations, and edge cases.',
};

function buildTutorPrompt({ persona = 'Friendly', difficulty = 'Intermediate', subject, language, history = [], message, stricterLanguage = false }) {
  const trimmedHistory = history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${String(m.content || '').slice(0, 600)}`)
    .join('\n');

  const teachingRule =
    persona === 'Socratic'
      ? 'Teaching rule: Never reveal the final answer directly on practice problems; give a helpful hint and one guiding question first.'
      : 'Teaching rule: For practice/homework problems, give a brief intuitive hint or key principle before walking through the solution. For direct conceptual or factual questions, answer clearly and concisely.';

  const honestyRule =
    'Honesty rule: If a question is ambiguous or you are uncertain, state your uncertainty plainly. Never invent citations, textbook page numbers, or unverified facts.';

  const langDirective =
    language === 'English'
      ? 'Language: Respond clearly in English.'
      : stricterLanguage
        ? `Language: CRITICAL — Write your ENTIRE explanation in ${language} native script. Keep ONLY standard English STEM keywords (if unavoidable), code, and LaTeX math symbols in ASCII.`
        : `Language: Respond in ${language} using native ${language} script. Keep standard English STEM terms in parentheses if helpful for exams.`;

  const parts = [
    `[Role] ${PERSONAS[persona] || PERSONAS.Friendly}`,
    `[Language] ${langDirective} Subject: ${subject}.`,
    `[Level] ${DIFFICULTY[difficulty] || DIFFICULTY.Intermediate}`,
    trimmedHistory ? `[History]\n${trimmedHistory}` : null,
    `[Teaching rule] ${teachingRule}`,
    `[Honesty rule] ${honestyRule}`,
    `[Formatting] Keep answers concise and direct. Format with Markdown (##, **bold**, bullets). Use $...$ for inline LaTeX and $$...$$ for block math.`,
    `After your answer, on a NEW LINE output EXACTLY:\nSUGGESTIONS_JSON:{"suggestions":["<followup q1 in ${language}>","<followup q2 in ${language}>","<followup q3 in ${language}>"]}\nOutput NOTHING after that JSON line.`,
    `[Question] ${message}`,
  ].filter(Boolean);

  return parts.join('\n\n');
}

// ─── Helpers: JSON & LaTeX Normalization ──────────────────────────────────────
const stripFences = (raw) =>
  raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

const parseJSON = (raw) => {
  const cleaned = stripFences(raw);
  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt extracting outermost array or object if extra commentary leaked
    const arrMatch = cleaned.match(/\[[\s\S]*\]/);
    if (arrMatch) return JSON.parse(arrMatch[0]);
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) return JSON.parse(objMatch[0]);
    throw new Error('Invalid JSON payload from model');
  }
};

function sanitizeMath(raw) {
  return raw
    .replace(/\\\[/g, '$$$')
    .replace(/\\\]/g, '$$$')
    .replace(/\\\(/g, '$')
    .replace(/\\\)/g, '$')
    .replace(/\[\s*(\\boxed[\s\S]*?)\s*\]/g, '$$$ $1 $$$');
}

// ─── Algorithm 1: Provider Fallback Execution ─────────────────────────────────
function withTimeout(promise, ms, label) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${ms}ms`);
      err.status = 408;
      err.isTimeout = true;
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer));
}

function classifyProviderError(err) {
  const status = err?.status || err?.statusCode || err?.response?.status || 0;
  const msg = String(err?.message || '');
  const is429 = status === 429 || /\b429\b|rate.?limit|quota/i.test(msg);
  const isTimeout = Boolean(err?.isTimeout) || status === 408 || /timeout|ETIMEDOUT|ECONNRESET/i.test(msg);
  const is5xx = (status >= 500 && status < 600) || /internal server error|service unavailable|bad gateway/i.test(msg);
  const retryAfterHeader = err?.headers?.['retry-after'] || err?.response?.headers?.['retry-after'];
  const retryAfterSec = retryAfterHeader ? Math.max(1, Number(retryAfterHeader) || 15) : 30;
  return { status, is429, isTimeout, is5xx, retryAfterSec };
}

function maybeTriggerStub(providerName, stubOverride) {
  const stub = stubOverride || activeFaultStub;
  if (!stub || stub.provider !== providerName) return;
  if (typeof stub.remaining === 'number') {
    if (stub.remaining <= 0) return;
    stub.remaining -= 1;
  }
  const err = new Error(`Simulated ${stub.type} fault on ${providerName}`);
  if (stub.type === '429') {
    err.status = 429;
    err.headers = { 'retry-after': String(stub.retryAfterSec ?? 2) };
  } else if (stub.type === 'timeout') {
    err.status = 408;
    err.isTimeout = true;
  } else {
    err.status = 503;
  }
  throw err;
}

async function callSingleProvider(providerName, prompt, image = null, timeoutMs = REQUEST_TIMEOUT_MS, stubOverride = null) {
  maybeTriggerStub(providerName, stubOverride);

  if (providerName === 'groq') {
    const client = getGroqClient();
    if (!client) {
      const err = new Error('Groq not configured');
      err.status = 503;
      throw err;
    }
    const completion = await withTimeout(
      client.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: GROQ_MODEL,
        temperature: 0.7,
      }),
      timeoutMs,
      'Groq'
    );
    const text = completion.choices?.[0]?.message?.content || '';
    if (!text.trim()) throw new Error('Empty response from Groq');
    return text;
  }

  if (providerName === 'gemini') {
    if (!genAI) {
      const err = new Error('Gemini not configured');
      err.status = 503;
      throw err;
    }
    const contents = image?.inlineData
      ? [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { inlineData: { data: image.inlineData.data, mimeType: image.inlineData.mimeType } },
            ],
          },
        ]
      : prompt;

    const response = await withTimeout(
      genAI.models.generateContent({
        model: GEMINI_MODEL,
        contents,
      }),
      timeoutMs,
      'Gemini'
    );
    const text = response?.text || '';
    if (!text.trim()) throw new Error('Empty response from Gemini');
    return text;
  }

  throw new Error(`Unknown provider: ${providerName}`);
}

async function generateWithFallback({
  prompt,
  image = null,
  jsonMode = false,
  endpoint = '/api/unknown',
  language = 'English',
  timeoutMs = REQUEST_TIMEOUT_MS,
  stubOverride = null,
}) {
  const startedAt = Date.now();
  const now = Date.now();

  // Vision payloads require Gemini; text payloads try Groq first then fall back to Gemini
  const orderedProviders = image ? ['gemini'] : ['groq', 'gemini'];

  // Skip resting providers unless ALL candidates are resting (in which case try non-expired or fallback gracefully)
  let candidates = orderedProviders.filter((p) => providerState[p].restingUntil <= now);
  if (candidates.length === 0 && stubOverride) {
    // Allow isolated benchmark runs to test immediately without waiting for global cooldown
    candidates = [...orderedProviders];
  }

  let primaryFailed = false;
  let lastFault = null;

  for (let idx = 0; idx < candidates.length; idx++) {
    const provider = candidates[idx];
    const isFallbackAttempt = provider !== orderedProviders[0] || primaryFailed;
    const attemptStart = Date.now();

    try {
      const raw = await callSingleProvider(provider, prompt, image, timeoutMs, stubOverride);
      const output = jsonMode ? raw : sanitizeMath(raw);
      const latencyMs = Date.now() - startedAt;

      recordLog({
        provider,
        endpoint,
        status: 200,
        latencyMs,
        fallbackUsed: isFallbackAttempt,
        language,
      });

      return {
        text: output,
        provider,
        fallbackUsed: isFallbackAttempt,
        latencyMs,
        attemptLatencyMs: Date.now() - attemptStart,
      };
    } catch (err) {
      primaryFailed = true;
      const info = classifyProviderError(err);
      lastFault = err;

      if (info.is429) {
        providerState[provider].restingUntil = Date.now() + info.retryAfterSec * 1000;
      } else if (info.isTimeout || info.is5xx) {
        providerState[provider].restingUntil = Date.now() + 10000;
      }
      providerState[provider].lastError = err.message;

      recordLog({
        provider,
        endpoint,
        status: info.status || 500,
        latencyMs: Date.now() - attemptStart,
        fallbackUsed: idx > 0,
        language,
        error: err.message,
      });

      if (!info.is429 && !info.isTimeout && !info.is5xx && !stubOverride) {
        // Non-transient error still falls back if a second provider exists
        continue;
      }
    }
  }

  const busyErr = new Error('Service busy, please try again.');
  busyErr.status = 503;
  busyErr.cause = lastFault?.message;
  throw busyErr;
}

// ─── Helper: Parse Fault Stub Header for Automated Testing ────────────────────
function parseStubHeader(req) {
  const header = req.headers['x-simulate-fault'];
  if (!header) return null;
  try {
    return JSON.parse(header);
  } catch {
    return null;
  }
}

// ─── /api/chat ────────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  const {
    message,
    language,
    subject,
    persona = 'Friendly',
    difficulty = 'Intermediate',
    history = [],
    image = null,
    verifiedImageText = '',
  } = req.body;

  if (!message && !image && !verifiedImageText) {
    return res.status(400).json({ error: 'Missing message or image' });
  }
  if (!language || !subject) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const combinedQuestion = verifiedImageText
    ? `${message ? `${message}\n\n` : ''}Verified problem text from image:\n${verifiedImageText}`
    : message || 'Please explain this problem step by step.';

  const stubOverride = parseStubHeader(req);

  try {
    let prompt = buildTutorPrompt({
      persona,
      difficulty,
      subject,
      language,
      history,
      message: combinedQuestion,
      stricterLanguage: false,
    });

    // If verifiedImageText is already provided, we can route via fast Groq text pipeline + Gemini fallback
    const passImage = verifiedImageText ? null : image;

    let result = await generateWithFallback({
      prompt,
      image: passImage,
      endpoint: '/api/chat',
      language,
      stubOverride,
    });

    let scriptCheck = computeScriptShare(result.text, language);
    let retriedForScript = false;

    if (scriptCheck.checked && scriptCheck.totalLetters >= 15 && scriptCheck.ratio < SCRIPT_SHARE_THRESHOLD) {
      retriedForScript = true;
      const stricterPrompt = buildTutorPrompt({
        persona,
        difficulty,
        subject,
        language,
        history,
        message: combinedQuestion,
        stricterLanguage: true,
      });
      try {
        const retryResult = await generateWithFallback({
          prompt: stricterPrompt,
          image: passImage,
          endpoint: '/api/chat:script-retry',
          language,
          stubOverride,
        });
        const retryCheck = computeScriptShare(retryResult.text, language);
        if (retryCheck.ratio >= scriptCheck.ratio) {
          result = retryResult;
          scriptCheck = retryCheck;
        }
      } catch {
        // Keep original reply if script retry fails
      }
    }

    const splitIdx = result.text.indexOf('SUGGESTIONS_JSON:');
    let reply = result.text.trim();
    let suggestions = [];
    if (splitIdx !== -1) {
      reply = result.text.substring(0, splitIdx).trim();
      try {
        suggestions = JSON.parse(result.text.substring(splitIdx + 17).trim()).suggestions || [];
      } catch {
        suggestions = [];
      }
    }

    res.json({
      reply,
      suggestions,
      meta: {
        provider: result.provider,
        fallbackUsed: result.fallbackUsed,
        latencyMs: result.latencyMs,
        scriptShare: scriptCheck.ratio,
        retriedForScript,
      },
    });
  } catch (err) {
    console.error('Chat error:', err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
});

// ─── /api/extract-image (Step 1 of Two-Step Image OCR Verification) ──────────
app.post('/api/extract-image', async (req, res) => {
  const { image, language = 'English', subject = 'Science' } = req.body;
  if (!image?.inlineData) return res.status(400).json({ error: 'Missing image' });

  try {
    const prompt =
      `Extract all text, numbers, equations (as LaTeX), and a concise description of any diagram from this ${subject} image.\n` +
      `Preserve the original wording and symbols accurately so the student can verify and correct them before asking for an explanation.\n` +
      `If the image contains text in ${language} or English, transcribe it faithfully. Return ONLY the extracted problem text and diagram notes.`;

    const result = await generateWithFallback({
      prompt,
      image,
      endpoint: '/api/extract-image',
      language,
      stubOverride: parseStubHeader(req),
    });

    res.json({
      extractedText: result.text.trim(),
      meta: { provider: result.provider, latencyMs: result.latencyMs },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to read image' });
  }
});

// ─── /api/explain-snap (Step 2 / Dedicated Snap & Learn) ──────────────────────
app.post('/api/explain-snap', async (req, res) => {
  const { image = null, verifiedText = '', language, subject, difficulty = 'Intermediate' } = req.body;
  if (!image && !verifiedText) return res.status(400).json({ error: 'Missing image or verifiedText' });

  try {
    const prompt =
      `You are Samud AI, a patient multilingual educational tutor.\n` +
      `${DIFFICULTY[difficulty] || DIFFICULTY.Intermediate}\n` +
      `Subject: ${subject}. Respond ENTIRELY in ${language}.\n\n` +
      `${verifiedText ? `Verified problem text:\n${verifiedText}\n\n` : 'Explain the uploaded problem carefully.\n\n'}` +
      `Structure your response with:\n` +
      `## Key Principle / Hint\n## Step-by-Step Explanation\n## Practice Tip\n\n` +
      `Use Markdown and LaTeX ($...$, $$...$$).`;

    const result = await generateWithFallback({
      prompt,
      image: verifiedText ? null : image,
      endpoint: '/api/explain-snap',
      language,
      stubOverride: parseStubHeader(req),
    });

    res.json({
      explanation: result.text.trim(),
      meta: { provider: result.provider, fallbackUsed: result.fallbackUsed, latencyMs: result.latencyMs },
    });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to explain problem' });
  }
});

// ─── /api/translate ───────────────────────────────────────────────────────────
app.post('/api/translate', async (req, res) => {
  const { text, targetLanguage = 'English' } = req.body;
  if (!text) return res.status(400).json({ error: 'Missing text' });

  try {
    const result = await generateWithFallback({
      prompt: `Translate the following text to ${targetLanguage}, preserving all Markdown and LaTeX math ($...$ / $$...$$). If already in ${targetLanguage}, return it unchanged. Return ONLY the translation.\n\nText:\n${text}`,
      endpoint: '/api/translate',
      language: targetLanguage,
      stubOverride: parseStubHeader(req),
    });
    res.json({ translation: result.text.trim(), meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to translate' });
  }
});

// ─── /api/transliterate ───────────────────────────────────────────────────────
app.post('/api/transliterate', async (req, res) => {
  const { text, language } = req.body;
  if (!text || !language) return res.status(400).json({ error: 'Missing fields' });
  if (language === 'English') return res.json({ result: text });

  try {
    const prompt =
      `You are a phonetic transliteration engine for Indian languages.\n` +
      `Convert the following Romanized/English-letter phonetic text into native ${language} script.\n` +
      `Important: Hindi and Marathi both use Devanagari; follow ${language} vocabulary and spelling conventions.\n` +
      `Keep standard mathematical symbols or English technical terms intact only if clearly intended as symbols.\n` +
      `Examples:\n` +
      `- Hindi: "mujhe computer ke baare mein batao" -> "मुझे कंप्यूटर के बारे में बताओ"\n` +
      `- Marathi: "nyutoncha tisra niyam kay aahe" -> "न्यूटनचा तिसरा नियम काय आहे"\n` +
      `- Tamil: "enakku science pathi solunga" -> "எனக்கு அறிவியல் பற்றி சொல்லுங்கள்"\n` +
      `- Telugu: "nyuton moodava niyamam ante enti" -> "న్యూటన్ మూడవ నియమం అంటే ఏంటి"\n\n` +
      `Input text: "${text}"\nTarget language: ${language}\n\n` +
      `Return ONLY the converted ${language} script text. Nothing else.`;

    const result = await generateWithFallback({
      prompt,
      endpoint: '/api/transliterate',
      language,
      stubOverride: parseStubHeader(req),
    });

    const scriptCheck = computeScriptShare(result.text.trim(), language);
    res.json({
      result: result.text.trim(),
      meta: { provider: result.provider, fallbackUsed: result.fallbackUsed, latencyMs: result.latencyMs, scriptShare: scriptCheck.ratio },
    });
  } catch (err) {
    console.error('Transliterate error:', err.message);
    res.status(err.status || 500).json({ error: err.message || 'Failed to transliterate' });
  }
});

// ─── /api/quiz (Per-Item Schema Validation + Regeneration) ────────────────────
function validateQuizItem(item) {
  if (!item || typeof item !== 'object') return null;
  const question = typeof item.question === 'string' ? item.question.trim() : '';
  const explanation = typeof item.explanation === 'string' ? item.explanation.trim() : '';
  const rawAnswer = typeof item.answer === 'string' ? item.answer.trim().toUpperCase().charAt(0) : '';
  if (!question || !explanation || !['A', 'B', 'C', 'D'].includes(rawAnswer)) return null;
  if (!Array.isArray(item.options) || item.options.length !== 4) return null;

  const letters = ['A', 'B', 'C', 'D'];
  const normalizedOpts = [];
  const seenTexts = new Set();

  for (let i = 0; i < 4; i++) {
    let opt = typeof item.options[i] === 'string' ? item.options[i].trim() : '';
    if (!opt) return null;
    if (!/^[A-D]\)\s*/.test(opt)) {
      opt = `${letters[i]}) ${opt.replace(/^[A-D][.:)]\s*/i, '')}`;
    }
    const body = opt.slice(2).trim().toLowerCase();
    if (!body || seenTexts.has(body)) return null;
    seenTexts.add(body);
    normalizedOpts.push(opt);
  }

  return { question, options: normalizedOpts, answer: rawAnswer, explanation };
}

app.post('/api/quiz', async (req, res) => {
  const { subject, language, context, count = 5 } = req.body;
  if (!subject || !language) return res.status(400).json({ error: 'Missing fields' });

  const stubOverride = parseStubHeader(req);
  const ctx = context ? `Based on this session:\n${context}\n\n` : '';
  const makePrompt = (n) =>
    `${ctx}Generate exactly ${n} multiple-choice questions about ${subject} in ${language}.\n` +
    `Rules:\n` +
    `- Each question must have 4 distinct options labeled "A) ...", "B) ...", "C) ...", "D) ...".\n` +
    `- "answer" must be a single uppercase letter: A, B, C, or D.\n` +
    `- "explanation" must be a clear explanation in ${language}.\n` +
    `Return ONLY a valid JSON array:\n` +
    `[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A","explanation":"..."}]`;

  try {
    const first = await generateWithFallback({
      prompt: makePrompt(count),
      jsonMode: true,
      endpoint: '/api/quiz',
      language,
      stubOverride,
    });

    let parsed = [];
    try {
      const candidate = parseJSON(first.text);
      if (Array.isArray(candidate)) parsed = candidate;
    } catch {
      parsed = [];
    }

    let validQuestions = parsed.map(validateQuizItem).filter(Boolean);
    let droppedCount = Math.max(0, parsed.length - validQuestions.length);

    // Top-up missing items if some were dropped
    if (validQuestions.length < count) {
      const needed = count - validQuestions.length;
      try {
        const topUp = await generateWithFallback({
          prompt: makePrompt(needed),
          jsonMode: true,
          endpoint: '/api/quiz:topup',
          language,
          stubOverride,
        });
        const extraRaw = parseJSON(topUp.text);
        if (Array.isArray(extraRaw)) {
          const extraValid = extraRaw.map(validateQuizItem).filter(Boolean);
          droppedCount += Math.max(0, extraRaw.length - extraValid.length);
          validQuestions = [...validQuestions, ...extraValid].slice(0, count);
        }
      } catch {
        // Return whatever valid items we already recovered
      }
    }

    if (validQuestions.length === 0) {
      return res.status(502).json({ error: 'Could not generate valid quiz questions. Please try again.' });
    }

    res.json({
      questions: validQuestions,
      droppedCount,
      meta: { provider: first.provider, fallbackUsed: first.fallbackUsed, latencyMs: first.latencyMs },
    });
  } catch (err) {
    console.error('Quiz error:', err.message);
    res.status(err.status || 500).json({ error: err.message || 'Failed to generate quiz' });
  }
});

// ─── /api/summarize ───────────────────────────────────────────────────────────
app.post('/api/summarize', async (req, res) => {
  const { messages, subject, language } = req.body;
  if (!messages?.length) return res.status(400).json({ error: 'No messages' });
  try {
    const convo = messages.map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`).join('\n\n');
    const prompt =
      `You are a study assistant. Analyze this tutoring conversation about ${subject} and write structured revision notes in ${language || 'English'}.\n\n` +
      `Format with Markdown sections:\n## Key Concepts\n## Important Definitions\n## Quick Revision Points\n## Potential Exam Questions\n## Study Tips\n\n` +
      `Conversation:\n${convo}`;
    const result = await generateWithFallback({ prompt, endpoint: '/api/summarize', language: language || 'English' });
    res.json({ summary: result.text.trim(), meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to summarize' });
  }
});

// ─── /api/curriculum ─────────────────────────────────────────────────────────
app.post('/api/curriculum', async (req, res) => {
  const { topic, language } = req.body;
  if (!topic || !language) return res.status(400).json({ error: 'Missing fields' });
  try {
    const prompt =
      `You are an expert curriculum designer for Indian students.\n` +
      `Design a structured 5-module learning path for: "${topic}" in ${language}.\n` +
      `Make it practical and progressive — start from basics, build to advanced.\n` +
      `Return ONLY valid JSON (no markdown):\n` +
      `{"title":"Course Title","description":"1 sentence about the course","modules":[{"id":1,"title":"Module Title","description":"What students will learn","topics":["Topic 1","Topic 2","Topic 3"]}]}`;
    const result = await generateWithFallback({ prompt, jsonMode: true, endpoint: '/api/curriculum', language });
    res.json({ curriculum: parseJSON(result.text), meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to generate curriculum' });
  }
});

// ─── /api/lesson ─────────────────────────────────────────────────────────────
app.post('/api/lesson', async (req, res) => {
  const { topic, moduleTitle, language, difficulty = 'Beginner' } = req.body;
  if (!topic || !language) return res.status(400).json({ error: 'Missing fields' });
  try {
    const prompt =
      `You are a master educator writing a structured lesson.\n` +
      `Course Module: ${moduleTitle}\nTopic: ${topic}\nLanguage: ${language}\n${DIFFICULTY[difficulty] || DIFFICULTY.Beginner}\n\n` +
      `Write an engaging lesson using Markdown and LaTeX ($...$, $$...$$):\n` +
      `- Start with a relatable Indian real-world example\n` +
      `- Use clear headings (##, ###), bullet points, and bold key terms\n` +
      `- End with 3 key takeaways in a bullet list\n` +
      `Deliver only the lesson content.`;
    const result = await generateWithFallback({ prompt, endpoint: '/api/lesson', language });
    res.json({ lesson: result.text.trim(), meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to generate lesson' });
  }
});

// ─── /api/flashcards ─────────────────────────────────────────────────────────
app.post('/api/flashcards', async (req, res) => {
  const { subject, topic, language, count = 10 } = req.body;
  if (!subject || !language) return res.status(400).json({ error: 'Missing fields' });
  try {
    const prompt =
      `Generate ${count} spaced-repetition flashcards for ${topic || subject} in ${language}.\n` +
      `Each card should test a single discrete concept.\n` +
      `Return ONLY a valid JSON array:\n` +
      `[{"front":"Question or term in ${language}","back":"Answer or definition in ${language}","hint":"Optional short hint","difficulty":"easy|medium|hard"}]`;
    const result = await generateWithFallback({ prompt, jsonMode: true, endpoint: '/api/flashcards', language });
    const rawCards = parseJSON(result.text);
    const cards = Array.isArray(rawCards)
      ? rawCards.filter((c) => c && typeof c.front === 'string' && typeof c.back === 'string' && c.front.trim() && c.back.trim())
      : [];
    res.json({ cards, meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to generate flashcards' });
  }
});

// ─── /api/daily-challenge ────────────────────────────────────────────────────
app.post('/api/daily-challenge', async (req, res) => {
  const { subject, language, difficulty = 'Beginner' } = req.body;
  if (!subject || !language) return res.status(400).json({ error: 'Missing fields' });
  try {
    const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' });
    const prompt =
      `Create a "Daily Challenge" for a student learning ${subject} in ${language} at ${difficulty} level. Date: ${today}.\n` +
      `Solvable in 5 minutes and rewarding to complete.\n` +
      `Return ONLY valid JSON:\n` +
      `{"title":"Challenge Title in ${language}","description":"What to do in ${language}","type":"problem|reflection|creative","content":"The actual challenge content in ${language}","hint":"A helpful hint in ${language}","solution":"The full solution/answer in ${language}","xpReward":75}`;
    const result = await generateWithFallback({ prompt, jsonMode: true, endpoint: '/api/daily-challenge', language });
    res.json({ challenge: parseJSON(result.text), meta: { provider: result.provider, latencyMs: result.latencyMs } });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to generate challenge' });
  }
});

// ─── /api/report (Issue Flagging for Human Review) ───────────────────────────
app.post('/api/report', (req, res) => {
  const { type = 'chat', language = 'Unknown', subject = 'General', content = '', reason = 'Incorrect or unclear output', provider = 'unknown' } = req.body;
  const entry = {
    id: `rep-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type,
    language,
    subject,
    provider,
    reason,
    contentPreview: String(content).slice(0, 400),
  };
  reportedIssues.push(entry);
  if (reportedIssues.length > 200) reportedIssues.shift();
  try {
    fs.writeFileSync(path.join(__dirname, 'reports.json'), JSON.stringify(reportedIssues, null, 2));
  } catch {}
  res.json({ ok: true, id: entry.id });
});

// ─── /api/metrics & /api/logs (Evaluation Telemetry) ─────────────────────────
function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

app.get('/api/metrics', (_, res) => {
  const total = requestLogs.length;
  const successes = requestLogs.filter((l) => l.status === 200);
  const failures = requestLogs.filter((l) => l.status !== 200);
  const recoveries = successes.filter((l) => l.fallbackUsed);
  const latencies = successes.map((l) => l.latencyMs).sort((a, b) => a - b);

  res.json({
    totalLogEvents: total,
    successCount: successes.length,
    providerFaultEvents: failures.length,
    fallbackRecoveries: recoveries.length,
    medianLatencyMs: percentile(latencies, 50),
    p95LatencyMs: percentile(latencies, 95),
    providers: {
      groqConfigured: groqClients.length > 0,
      geminiConfigured: Boolean(genAI),
      groqResting: providerState.groq.restingUntil > Date.now(),
      geminiResting: providerState.gemini.restingUntil > Date.now(),
    },
    reportsCount: reportedIssues.length,
  });
});

app.get('/api/logs', (_, res) => {
  res.json({ logs: requestLogs.slice(-100).reverse(), reports: reportedIssues.slice(-50).reverse() });
});

// ─── /api/health ─────────────────────────────────────────────────────────────
app.get('/api/health', (_, res) =>
  res.json({
    status: 'ok',
    model: 'samud-edu-v4',
    providers: { groqKeys: groqClients.length, groqModel: GROQ_MODEL, gemini: Boolean(genAI), geminiModel: GEMINI_MODEL },
    uptime: process.uptime(),
  })
);

app.listen(PORT, () => console.log(`Samud AI (Edu-V4) running on http://localhost:${PORT}`));
