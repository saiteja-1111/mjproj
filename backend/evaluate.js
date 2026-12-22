import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 5005;
const BASE = `http://127.0.0.1:${PORT}`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1);
  return s[Math.max(0, idx)];
}

async function post(endpoint, body, headers = {}) {
  const t0 = Date.now();
  const res = await fetch(`${BASE}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, ms: Date.now() - t0 };
}

async function waitForHealth() {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(300);
  }
  throw new Error('Server did not start on port ' + PORT);
}

async function main() {
  const srv = spawn('node', ['server.js'], {
    cwd: __dirname,
    env: { ...process.env, PORT: String(PORT), REQUEST_TIMEOUT_MS: '15000' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    const health = await waitForHealth();
    console.log('Health:', JSON.stringify(health));

    // ── 1. Simulated Fault & Provider Fallback Evaluation (Algorithm 1) ──
    const faultCases = [
      { label: 'Groq 429 -> Gemini', header: { provider: 'groq', type: '429', retryAfterSec: 1 } },
      { label: 'Groq 429 -> Gemini', header: { provider: 'groq', type: '429', retryAfterSec: 1 } },
      { label: 'Groq 500 -> Gemini', header: { provider: 'groq', type: '500' } },
      { label: 'Groq 500 -> Gemini', header: { provider: 'groq', type: '500' } },
      { label: 'Groq timeout -> Gemini', header: { provider: 'groq', type: 'timeout' } },
    ];

    let Nf = 0;
    let Nr = 0;
    const fallbackLatencies = [];
    for (const fc of faultCases) {
      Nf++;
      const r = await post(
        '/api/chat',
        { message: 'State Newton second law in one line.', language: 'English', subject: 'Physics', difficulty: 'Beginner' },
        { 'x-simulate-fault': JSON.stringify(fc.header) }
      );
      if (r.status === 200 && r.data?.meta?.fallbackUsed && r.data?.meta?.provider === 'gemini') {
        Nr++;
        fallbackLatencies.push(r.ms);
      }
      console.log(`[Fault Test] ${fc.label}: status=${r.status}, provider=${r.data?.meta?.provider}, fallback=${r.data?.meta?.fallbackUsed}, ${r.ms}ms`);
    }

    // ── 2. Normal Multilingual Chat + Script Share Check (9 Languages) ──
    const chatQueries = [
      { language: 'Hindi', subject: 'Physics', message: 'न्यूटन का तीसरा नियम क्या है?' },
      { language: 'Tamil', subject: 'Science', message: 'ஒளிச்சேர்க்கை என்றால் என்ன?' },
      { language: 'Telugu', subject: 'Physics', message: 'న్యూటన్ మూడవ నియమం అంటే ఏమిటి?' },
      { language: 'Marathi', subject: 'Physics', message: 'न्यूटनचा तिसरा नियम काय आहे?' },
      { language: 'Bengali', subject: 'Science', message: 'সালোকসংশ্লেষ কী?' },
      { language: 'Gujarati', subject: 'Physics', message: 'ન્યુટનનો ત્રીજો નિયમ શું છે?' },
      { language: 'Kannada', subject: 'Science', message: 'ದ್ಯುತಿಸಂಶ್ಲೇಷಣೆ ಎಂದರೇನು?' },
      { language: 'Malayalam', subject: 'Science', message: 'പ്രകാശസംശ്ലേഷണം എന്നാൽ എന്താണ്?' },
      { language: 'English', subject: 'Physics', message: 'What is Newtons third law of motion?' },
    ];

    const perLangChat = [];
    for (const q of chatQueries) {
      const r = await post('/api/chat', { ...q, persona: 'Friendly', difficulty: 'Intermediate' });
      perLangChat.push({
        language: q.language,
        status: r.status,
        ms: r.ms,
        provider: r.data?.meta?.provider || 'err',
        scriptShare: r.data?.meta?.scriptShare ?? null,
        retriedForScript: r.data?.meta?.retriedForScript ?? false,
        suggestionsCount: r.data?.suggestions?.length ?? 0,
      });
      console.log(`[Chat] ${q.language.padEnd(10)} status=${r.status} provider=${r.data?.meta?.provider} r=${r.data?.meta?.scriptShare} ${r.ms}ms`);
    }

    // ── 3. Phonetic Transliteration Check (8 Indic Languages) ──
    const translitCases = [
      { language: 'Hindi', text: 'nyuton ka teesra niyam kya hai' },
      { language: 'Tamil', text: 'olicherkai endral enna' },
      { language: 'Telugu', text: 'nyuton moodava niyamam ante enti' },
      { language: 'Marathi', text: 'nyutoncha tisra niyam kay aahe' },
      { language: 'Bengali', text: 'saloksanslesh ki' },
      { language: 'Gujarati', text: 'nyutan no trijo niyam shu che' },
      { language: 'Kannada', text: 'dyutisamsleshane endarenu' },
      { language: 'Malayalam', text: 'prakasasamsleshanam ennal enthanu' },
    ];

    const translitResults = [];
    for (const tc of translitCases) {
      const r = await post('/api/transliterate', tc);
      translitResults.push({
        language: tc.language,
        status: r.status,
        ms: r.ms,
        output: r.data?.result || '',
        scriptShare: r.data?.meta?.scriptShare ?? null,
      });
      console.log(`[Translit] ${tc.language.padEnd(10)} status=${r.status} r=${r.data?.meta?.scriptShare} ${r.ms}ms -> ${r.data?.result}`);
    }

    // ── 4. Quiz Schema Validation Check ──
    const quizRes = await post('/api/quiz', { subject: 'Physics', language: 'Telugu', count: 5 });
    console.log(`[Quiz] status=${quizRes.status} validCount=${quizRes.data?.questions?.length || 0} dropped=${quizRes.data?.droppedCount ?? 0} ${quizRes.ms}ms`);

    // ── 5. Multimodal Image Extraction Check (Gemini Vision) ──
    const imgPath = path.resolve(__dirname, '../frontend/src/assets/hero.png');
    let imgRes = { status: 0, ms: 0, data: {} };
    if (fs.existsSync(imgPath)) {
      const b64 = fs.readFileSync(imgPath).toString('base64');
      imgRes = await post('/api/extract-image', {
        image: { inlineData: { data: b64, mimeType: 'image/png' } },
        language: 'English',
        subject: 'Computer Science',
      });
      console.log(`[Image OCR] status=${imgRes.status} provider=${imgRes.data?.meta?.provider} ${imgRes.ms}ms`);
    }

    const allNormal = [...perLangChat, ...translitResults, { status: quizRes.status, ms: quizRes.ms }, ...(imgRes.status ? [{ status: imgRes.status, ms: imgRes.ms }] : [])];
    const normalSuccess = allNormal.filter((x) => x.status === 200).length;
    const chatLatencies = perLangChat.filter((x) => x.status === 200).map((x) => x.ms);
    const translitLatencies = translitResults.filter((x) => x.status === 200).map((x) => x.ms);

    const summary = {
      timestamp: new Date().toISOString(),
      reliability: {
        forcedGroqFaults_Nf: Nf,
        geminiRecoveries_Nr: Nr,
        recoveryRate_RR: Nf ? Number((Nr / Nf).toFixed(3)) : 0,
        fallbackMedianMs: percentile(fallbackLatencies, 50),
        normalRequests_M: allNormal.length,
        normalSuccesses_Ns: normalSuccess,
        normalSuccessRate_SR: Number((normalSuccess / allNormal.length).toFixed(3)),
      },
      chat: {
        medianMs: percentile(chatLatencies, 50),
        p95Ms: percentile(chatLatencies, 95),
        perLanguage: perLangChat,
      },
      transliteration: {
        medianMs: percentile(translitLatencies, 50),
        p95Ms: percentile(translitLatencies, 95),
        perLanguage: translitResults,
      },
      quiz: {
        status: quizRes.status,
        validCount: quizRes.data?.questions?.length || 0,
        droppedCount: quizRes.data?.droppedCount ?? 0,
        ms: quizRes.ms,
      },
    };

    const outPath = path.join(__dirname, 'eval_results.json');
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
    console.log('\nSaved evaluation report to:', outPath);
    console.log(JSON.stringify(summary.reliability, null, 2));
  } finally {
    srv.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
