import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send, Volume2, VolumeX, Menu, X, Brain,
  Sparkles, User, Globe2, Mic, MicOff, Download,
  Languages, Star, Moon, Sun, ClipboardCheck,
  CheckCircle2, XCircle, Copy, Check, FileText,
  Zap, Image as ImageIcon, Map, ChevronRight,
  PlayCircle, Flame, Award, Layers, Calendar,
  BookMarked, ChevronDown, RotateCcw, Target,
  MessageSquare, Database, CheckSquare, TrendingUp,
  Settings2, BookOpen, Cpu, Lightbulb, BarChart3,
  GraduationCap, Trophy, RefreshCw, Eye, EyeOff, Trash2,
  Flag, History, AlertTriangle
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import './index.css';

// ═══════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════
const API = 'http://localhost:5000';

const SUBJECTS = [
  'Mathematics','Science','History','Computer Science',
  'English Literature','Physics','Chemistry','Biology','Economics'
];
const DIFFICULTIES = ['Beginner','Intermediate','Advanced'];

const PERSONAS = [
  { id:'Friendly', label:'Friendly Guide',  icon: Lightbulb, desc:'Encouraging, uses stories & analogies' },
  { id:'Socratic', label:'Socratic Method', icon: Brain,     desc:'Asks questions to guide discovery' },
  { id:'Strict',   label:'Academic Expert', icon: GraduationCap, desc:'Precise, technical, rigorous' }
];

const LANGUAGES = [
  { name:'Hindi',     code:'hi-IN', flag:'IN', script:'हिन्दी'   },
  { name:'Tamil',     code:'ta-IN', flag:'IN', script:'தமிழ்'    },
  { name:'Telugu',    code:'te-IN', flag:'IN', script:'తెలుగు'   },
  { name:'Marathi',   code:'mr-IN', flag:'IN', script:'मराठी'    },
  { name:'Bengali',   code:'bn-IN', flag:'IN', script:'বাংলা'    },
  { name:'Gujarati',  code:'gu-IN', flag:'IN', script:'ગુજરાતી'  },
  { name:'Kannada',   code:'kn-IN', flag:'IN', script:'ಕನ್ನಡ'    },
  { name:'Malayalam', code:'ml-IN', flag:'IN', script:'മലയാളം'  },
  { name:'English',   code:'en-IN', flag:'GB', script:'English'  },
];

const NAV_ITEMS = [
  { id:'chat',       Icon: MessageSquare,  label:'Chat'       },
  { id:'paths',      Icon: Map,            label:'Paths'      },
  { id:'flashcards', Icon: Layers,         label:'Cards'      },
  { id:'daily',      Icon: Target,         label:'Daily'      },
  { id:'quiz',       Icon: ClipboardCheck, label:'Quiz'       },
  { id:'bookmarks',  Icon: BookMarked,     label:'Saved'      },
];

// ═══════════════════════════════════
// HELPERS
// ═══════════════════════════════════
const load    = (k,d) => { try { const v=localStorage.getItem(k); return v?JSON.parse(v):d; } catch { return d; } };
const save    = (k,v) => { try { localStorage.setItem(k,JSON.stringify(v)); } catch {} };
const b64     = f => new Promise((res,rej)=>{ const r=new FileReader(); r.readAsDataURL(f); r.onload=()=>res(r.result); r.onerror=rej; });
const api     = (path,body) => fetch(`${API}${path}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.json());
const langOf  = name => LANGUAGES.find(l=>l.name===name)||LANGUAGES[0];

// ═══════════════════════════════════
// MICRO COMPONENTS
// ═══════════════════════════════════

const Label = ({ icon: Icon, children }) => (
  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
    {Icon && <Icon size={12} className="text-violet-400 shrink-0"/>}
    {children}
  </div>
);

const Select = ({ value, onChange, children, className='' }) => (
  <select
    value={value} onChange={onChange}
    className={`w-full bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none
      focus:ring-1 focus:ring-violet-500 focus:border-violet-500 cursor-pointer transition-colors
      hover:border-slate-700 appearance-none ${className}`}
  >{children}</select>
);

const StreamText = ({ content, stream=false, dk }) => {
  const [shown, setShown] = useState(stream ? '' : content);
  useEffect(() => {
    if (!stream) { setShown(content); return; }
    setShown(''); let i=0;
    const t = setInterval(()=>{
      i++;
      setShown(content.substring(0, i));
      if(i >= content.length) clearInterval(t);
    }, 8);
    return ()=>clearInterval(t);
  }, [content, stream]);
  return (
    <div className={`prose prose-sm md:prose-base max-w-none leading-relaxed prose-headings:font-bold prose-headings:mt-4 prose-headings:mb-2 ${dk?'prose-invert':'prose-slate'}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{shown}</ReactMarkdown>
    </div>
  );
};

const QuizCard = ({ q, i, answer, submitted, onSelect, onReport, reported, dk }) => {
  const isRight = submitted && answer === q.answer;
  const isWrong = submitted && answer && answer !== q.answer;
  return (
    <div className={`rounded-2xl border p-5 ${dk?'bg-slate-800/60 border-slate-700/60':'bg-white border-slate-200 shadow-sm'}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <p className={`font-semibold text-sm md:text-base leading-relaxed ${dk?'text-slate-100':'text-slate-800'}`}>
          <span className="text-violet-500 font-bold mr-2">Q{i+1}.</span>{q.question}
        </p>
        {onReport && (
          <button type="button" onClick={()=>onReport(q,i)} disabled={reported}
            title="Report issue with this question"
            className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${reported?'text-amber-400 bg-amber-500/10':'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10'}`}>
            <Flag size={12}/>{reported?'Reported':'Report'}
          </button>
        )}
      </div>
      <div className="space-y-2">
        {q.options.map((opt,j)=>{
          const letter=opt.charAt(0);
          const sel=answer===letter;
          const right=submitted&&letter===q.answer;
          const wrong=submitted&&sel&&letter!==q.answer;
          return (
            <button key={j} disabled={submitted} onClick={()=>onSelect(i,letter)}
              className={`w-full text-left px-4 py-3 rounded-xl text-sm border transition-all flex items-center gap-3 font-medium ${
                right?'bg-emerald-500/10 border-emerald-500/40 text-emerald-500':
                wrong?'bg-red-500/10 border-red-500/40 text-red-400':
                sel  ?'bg-violet-500/10 border-violet-500/40 text-violet-400':
                dk   ?'bg-slate-800/40 border-slate-700/60 text-slate-300 hover:border-slate-600 hover:bg-slate-800/70':
                       'bg-slate-50 border-slate-200 text-slate-700 hover:bg-violet-50 hover:border-violet-200'
              }`}>
              {right&&<CheckCircle2 size={15} className="shrink-0 text-emerald-500"/>}
              {wrong&&<XCircle size={15} className="shrink-0 text-red-400"/>}
              {!right&&!wrong&&<span className={`w-6 h-6 rounded-lg text-xs flex items-center justify-center shrink-0 font-bold border ${sel?'bg-violet-600 border-violet-500 text-white':'border-slate-600 text-slate-400'}`}>{letter}</span>}
              <span>{opt.substring(2)}</span>
            </button>
          );
        })}
      </div>
      {submitted && q.explanation && (
        <div className={`mt-3 p-3.5 rounded-xl text-xs md:text-sm border ${isRight?'bg-emerald-500/5 border-emerald-500/20 text-emerald-500':isWrong?'bg-red-500/5 border-red-500/20 text-red-400':'border-slate-700 text-slate-400'}`}>
          <span className="font-bold">Explanation: </span>{q.explanation}
        </div>
      )}
    </div>
  );
};

const XPBar = ({ xp, level, pct, streak }) => (
  <div className="px-4 py-3 border-b border-slate-800/60">
    <div className="flex items-center justify-between mb-2">
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-lg">
          <Trophy size={12} className="text-amber-400"/>
          <span className="text-xs font-bold text-amber-400">Lv {level}</span>
        </div>
        {streak.count > 0 && (
          <div className="flex items-center gap-1 bg-orange-500/10 border border-orange-500/20 px-2 py-1 rounded-lg">
            <Flame size={12} className="text-orange-400"/>
            <span className="text-xs font-bold text-orange-400">{streak.count}d</span>
          </div>
        )}
      </div>
      <span className="text-xs text-slate-400 font-medium">{xp} XP</span>
    </div>
    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-purple-500 transition-all duration-700" style={{width:`${pct}%`}}/>
    </div>
  </div>
);

// ═══════════════════════════════════
// MAIN APP
// ═══════════════════════════════════
export default function App() {

  // ── Core settings ──
  const [language,    setLanguage]    = useState(()=>load('sam_lang','Hindi'));
  const [subject,     setSubject]     = useState(()=>load('sam_subj','Mathematics'));
  const [persona,     setPersona]     = useState(()=>load('sam_per', 'Friendly'));
  const [difficulty,  setDifficulty]  = useState(()=>load('sam_diff','Intermediate'));

  // ── UI state ──
  const [sidebarOpen,  setSidebarOpen]  = useState(true);
  const [darkMode,     setDarkMode]     = useState(()=>load('sam_dark',true));
  const [activePanel,  setActivePanel]  = useState('chat');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // ── Chat ──
  const [messages,       setMessages]       = useState(()=>load('sam_msgs',[]));
  const [chatHistory,    setChatHistory]    = useState(()=>load('sam_history',[]));
  const [showHistory,    setShowHistory]    = useState(false);
  const [input,          setInput]          = useState('');
  const [romanInput,     setRomanInput]     = useState('');
  const [isLoading,      setIsLoading]      = useState(false);
  const [isListening,    setIsListening]    = useState(false);
  const [selImg,         setSelImg]         = useState(null);
  const [extractingImg,  setExtractingImg]  = useState(false);
  const [verifiedImgTxt, setVerifiedImgTxt] = useState('');
  const [copiedIdx,      setCopiedIdx]      = useState(null);
  const [voices,         setVoices]         = useState([]);
  const [reportedMsgs,   setReportedMsgs]   = useState({});
  const [reportedQuiz,   setReportedQuiz]   = useState({});
  const [quizError,      setQuizError]      = useState('');
  const [studyPlan,      setStudyPlan]      = useState(()=>load('sam_study_plan',[]));
  const fileRef   = useRef(null);
  const inputRef  = useRef(null);
  const chatEnd   = useRef(null);
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  // ── Quiz ──
  const [quizQs,    setQuizQs]    = useState([]);
  const [quizAns,   setQuizAns]   = useState({});
  const [quizDone,  setQuizDone]  = useState(false);
  const [genQuiz,   setGenQuiz]   = useState(false);

  // ── Bookmarks & Summary ──
  const [bookmarks,   setBookmarks]   = useState(()=>load('sam_bk',[]));
  const [summary,     setSummary]     = useState('');
  const [summarizing, setSummarizing] = useState(false);

  // ── Paths / Curriculum ──
  const [savedPaths,   setSavedPaths]   = useState(()=>load('sam_paths',[]));
  const [activePathId, setActivePathId] = useState(null);
  const [pathInput,    setPathInput]    = useState('');
  const [genPath,      setGenPath]      = useState(false);
  const [activeLesson, setActiveLesson] = useState(null);
  const [genLesson,    setGenLesson]    = useState(false);

  // ── Flashcards ──
  const [flashTopic,  setFlashTopic]  = useState('');
  const [flashDecks,  setFlashDecks]  = useState(()=>load('sam_decks',[]));
  const [activeDeck,  setActiveDeck]  = useState(null);
  const [flashIdx,    setFlashIdx]    = useState(0);
  const [flipped,     setFlipped]     = useState(false);
  const [genFlash,    setGenFlash]    = useState(false);

  // ── Daily ──
  const [dailyChallenge, setDailyChallenge] = useState(()=>load('sam_daily',null));
  const [dailyDone,      setDailyDone]      = useState(()=>load('sam_daily_done',false));
  const [dailyLoading,   setDailyLoading]   = useState(false);
  const [showSolution,   setShowSolution]   = useState(false);

  // ── Gamification ──
  const [xp,          setXp]      = useState(()=>load('sam_xp',0));
  const [streak,      setStreak]  = useState(()=>load('sam_streak',{count:0,lastDate:null}));
  const [levelUpMsg,  setLevelUp] = useState(false);
  const [stats,       setStats]   = useState(()=>load('sam_stats',{questions:0,languages:[],subjects:[],topicsCompleted:0}));

  const level  = Math.floor(Math.sqrt(xp/50))+1;
  const xpNext = 50*Math.pow(level,2);
  const xpPrev = 50*Math.pow(level-1,2);
  const xpPct  = Math.min(100,((xp-xpPrev)/(xpNext-xpPrev))*100)||0;

  const dk = darkMode;

  // ── Persist ──
  useEffect(()=>save('sam_lang',language),[language]);
  useEffect(()=>save('sam_subj',subject),[subject]);
  useEffect(()=>save('sam_per',persona),[persona]);
  useEffect(()=>save('sam_diff',difficulty),[difficulty]);
  useEffect(()=>save('sam_dark',darkMode),[darkMode]);
  useEffect(()=>save('sam_msgs',messages),[messages]);
  useEffect(()=>save('sam_history',chatHistory),[chatHistory]);
  useEffect(()=>save('sam_study_plan',studyPlan),[studyPlan]);
  useEffect(()=>save('sam_bk',bookmarks),[bookmarks]);
  useEffect(()=>save('sam_paths',savedPaths),[savedPaths]);
  useEffect(()=>save('sam_decks',flashDecks),[flashDecks]);
  useEffect(()=>save('sam_daily',dailyChallenge),[dailyChallenge]);
  useEffect(()=>save('sam_daily_done',dailyDone),[dailyDone]);
  useEffect(()=>save('sam_xp',xp),[xp]);
  useEffect(()=>save('sam_streak',streak),[streak]);
  useEffect(()=>save('sam_stats',stats),[stats]);
  useEffect(()=>{ document.documentElement.classList.toggle('dark',dk); },[dk]);
  useEffect(()=>{ chatEnd.current?.scrollIntoView({behavior:'smooth'}); },[messages,isLoading]);

  useEffect(()=>{
    const today=new Date().toDateString();
    const yest=new Date(); yest.setDate(yest.getDate()-1);
    if(streak.lastDate && streak.lastDate!==today && streak.lastDate!==yest.toDateString())
      setStreak({count:0,lastDate:null});
  },[]);

  useEffect(()=>{
    if(!window.speechSynthesis) return;
    const sync=()=>setVoices(window.speechSynthesis.getVoices()||[]);
    sync();
    window.speechSynthesis.onvoiceschanged=sync;
    return ()=>{ window.speechSynthesis.onvoiceschanged=null; };
  },[]);

  // ═══ XP ENGINE ═══
  const addXp = useCallback((amt)=>{
    setXp(prev=>{
      const oldLv=Math.floor(Math.sqrt(prev/50))+1;
      const newXp=prev+amt;
      const newLv=Math.floor(Math.sqrt(newXp/50))+1;
      if(newLv>oldLv){ setLevelUp(true); setTimeout(()=>setLevelUp(false),3000); }
      return newXp;
    });
    const today=new Date().toDateString();
    setStreak(p=>p.lastDate===today?p:{count:p.count+1,lastDate:today});
  },[]);

  // ═══ TTS (Chunked sentence playback + voice check) ═══
  const hasVoiceForLang = useCallback((langName)=>{
    if(!window.speechSynthesis || voices.length===0) return true; // avoid false warning before voices load
    const code=langOf(langName).code.toLowerCase();
    const prefix=code.split('-')[0];
    return voices.some(v=>{
      const vl=(v.lang||'').toLowerCase();
      return vl===code || vl.startsWith(prefix+'-') || vl===prefix;
    });
  },[voices]);

  const speak = useCallback((text,lang)=>{
    if(!audioEnabled||!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const plain = String(text||'')
      .replace(/```[\s\S]*?```/g,' ')
      .replace(/\$\$[\s\S]*?\$\$/g,' formula ')
      .replace(/\$[^$\n]*\$/g,' formula ')
      .replace(/[*_#`>~]/g,'')
      .replace(/\s+/g,' ')
      .trim();
    if(!plain) return;

    // Split into sentences / clauses under 180 chars so Chromium SpeechSynthesis never cuts off long answers
    const rawParts = plain.split(/(?<=[.!?।॥\n])\s+/);
    const chunks = [];
    for(const part of rawParts){
      if(part.length <= 180){ chunks.push(part); continue; }
      for(let i=0;i<part.length;i+=180) chunks.push(part.slice(i,i+180));
    }
    const targetCode = langOf(lang).code;
    chunks.forEach(chunk=>{
      if(!chunk.trim()) return;
      const u=new SpeechSynthesisUtterance(chunk);
      u.lang=targetCode; u.pitch=1.02; u.rate=0.95;
      window.speechSynthesis.speak(u);
    });
  },[audioEnabled]);

  // ═══ VOICE ═══
  const toggleListen=()=>{
    if(!SpeechRec) return alert('Speech recognition is not supported in this browser.');
    if(isListening){ window._samRec?.stop(); setIsListening(false); return; }
    const rec=new SpeechRec();
    window._samRec=rec; rec.lang=langOf(language).code; rec.start(); setIsListening(true);
    rec.onresult=e=>{ setInput(p=>(p+' '+e.results[0][0].transcript).trim()); setIsListening(false); };
    rec.onerror=rec.onend=()=>setIsListening(false);
  };

  // ═══ IMAGE (Two-step OCR preview & edit) ═══
  const handleImg=async e=>{
    const f=e.target.files[0]; if(!f) return;
    if(f.size>4*1024*1024) return alert('Image too large (max 4MB).');
    const url=await b64(f);
    const imgObj={dataUrl:url,mimeType:f.type,data:url.split(',')[1]};
    setSelImg(imgObj);
    setVerifiedImgTxt('');
    setExtractingImg(true);
    const d=await api('/api/extract-image',{image:{inlineData:{data:imgObj.data,mimeType:imgObj.mimeType}},language,subject}).catch(()=>({extractedText:''}));
    setVerifiedImgTxt(d.extractedText||'');
    setExtractingImg(false);
    inputRef.current?.focus();
  };

  // ═══ REPORT ISSUE ═══
  const reportChatMsg=async(msg,idx)=>{
    setReportedMsgs(p=>({...p,[idx]:true}));
    await api('/api/report',{type:'chat',language,subject,content:msg.content,provider:msg.meta?.provider||'unknown',reason:'User flagged reply for review'}).catch(()=>{});
  };
  const reportQuizItem=async(q,idx)=>{
    setReportedQuiz(p=>({...p,[idx]:true}));
    await api('/api/report',{type:'quiz',language,subject,content:`${q.question} | Answer: ${q.answer}`,reason:'User flagged quiz item for review'}).catch(()=>{});
  };

  // ═══ NEW CHAT (Archive previous session instead of discarding) ═══
  const startNewChat=()=>{
    if(messages.length>0){
      const firstUser=messages.find(m=>m.role==='user')?.content||'Untitled Session';
      const archived={
        id:Date.now().toString(),
        title:firstUser.slice(0,55)+(firstUser.length>55?'…':''),
        subject,
        language,
        date:new Date().toLocaleDateString('en-IN'),
        messages
      };
      setChatHistory(p=>[archived,...p].slice(0,25));
    }
    setMessages([]);
    setReportedMsgs({});
    setShowHistory(false);
  };
  const restoreChat=(session)=>{
    if(messages.length>0 && !confirm('Save current chat to history and open this saved conversation?')) return;
    if(messages.length>0) startNewChat();
    setMessages(session.messages||[]);
    setShowHistory(false);
  };

  // ═══ COPY ═══
  const copyMsg=async(c,i)=>{ await navigator.clipboard.writeText(c); setCopiedIdx(i); setTimeout(()=>setCopiedIdx(null),2000); };

  // ═══ BOOKMARK ═══
  const toggleBk=(msg,idx)=>{
    setMessages(p=>p.map((m,i)=>i===idx?{...m,bookmarked:!m.bookmarked}:m));
    if(msg.bookmarked) setBookmarks(p=>p.filter(b=>b.id!==idx));
    else setBookmarks(p=>[...p,{id:idx,content:msg.content,subject,language,date:new Date().toLocaleDateString('en-IN')}]);
  };

  // ═══ TRANSLATE ═══
  const translate=async(idx,content)=>{
    const msg=messages[idx];
    if(msg.translation){ setMessages(p=>p.map((m,i)=>i===idx?{...m,showTrans:!m.showTrans}:m)); return; }
    setMessages(p=>p.map((m,i)=>i===idx?{...m,isTranslating:true}:m));
    const data=await api('/api/translate',{text:content}).catch(()=>({translation:''}));
    setMessages(p=>p.map((m,i)=>i===idx?{...m,isTranslating:false,translation:data.translation,showTrans:true}:m));
  };

  // ═══ SEND ═══
  const send=async(text)=>{
    const msg=(typeof text==='string'?text:input).trim();
    const hasVerifiedImg=Boolean(verifiedImgTxt.trim());
    if((!msg&&!selImg&&!hasVerifiedImg)||isLoading) return;
    const userObj={role:'user',content:msg||(hasVerifiedImg?'Explain the verified problem from image':'')};
    if(selImg) userObj.imageDataUrl=selImg.dataUrl;
    if(hasVerifiedImg) userObj.verifiedImageText=verifiedImgTxt.trim();
    setMessages(p=>[...p,userObj]); setInput(''); setRomanInput(''); setIsLoading(true);
    if(window.innerWidth<768) setSidebarOpen(false);
    setStats(p=>({...p,questions:p.questions+1,languages:[...new Set([...p.languages,language])],subjects:[...new Set([...p.subjects,subject])]}));
    const payload={message:msg,language,subject,persona,difficulty,history:messages.slice(-6)};
    if(hasVerifiedImg) payload.verifiedImageText=verifiedImgTxt.trim();
    if(selImg){
      if(!hasVerifiedImg) payload.image={inlineData:{data:selImg.data,mimeType:selImg.mimeType}};
      setSelImg(null); setVerifiedImgTxt(''); if(fileRef.current) fileRef.current.value='';
    }
    const data=await api('/api/chat',payload).catch(()=>({error:'Cannot reach the server. Please make sure the backend is running on port 5000.',suggestions:[]}));
    const replyText = data.reply || (data.error ? `⚠️ ${data.error}` : '⚠️ Empty response received. Please try again.');
    setMessages(p=>[...p,{role:'tutor',content:replyText,suggestions:data.suggestions||[],meta:data.meta||null,fresh:true}]);
    setTimeout(()=>setMessages(p=>p.map((m,i)=>i===p.length-1?{...m,fresh:false}:m)), replyText.length*9+2000);
    if(data.reply) speak(replyText,language);
    addXp(10); setIsLoading(false); inputRef.current?.focus();
  };

  // ═══ TRANSLITERATE (Dual-pane: keeps Romanized & converts into native box) ═══
  const [isTransliting, setIsTransliting] = useState(false);
  const doTranslit = async () => {
    const src = (romanInput || input).trim();
    if (!src || isTransliting || language === 'English') return;
    if (!romanInput.trim()) setRomanInput(src);
    setIsTransliting(true);
    try {
      const d = await api('/api/transliterate', { text: src, language });
      if (d.result) setInput(d.result);
    } catch {}
    setIsTransliting(false);
    inputRef.current?.focus();
  };

  // ═══ QUIZ ═══
  const doQuiz=async()=>{
    setGenQuiz(true); setQuizAns({}); setQuizDone(false); setQuizError(''); setReportedQuiz({}); setActivePanel('quiz');
    const ctx=messages.slice(-8).map(m=>`${m.role==='user'?'Student':'Tutor'}: ${m.content}`).join('\n');
    const d=await api('/api/quiz',{subject,language,context:ctx,count:5}).catch(()=>({error:'Network error while generating quiz.',questions:[]}));
    if(d.error && !(d.questions?.length)) setQuizError(d.error);
    setQuizQs(d.questions||[]); setGenQuiz(false);
  };
  const submitQuiz=()=>{
    setQuizDone(true);
    const s=quizQs.reduce((a,q,i)=>a+(quizAns[i]===q.answer?1:0),0);
    addXp(s*25);
    const pct=quizQs.length?Math.round((s/quizQs.length)*100):100;
    if(pct<70){
      const targetDate=new Date(Date.now()+3*86400000).toISOString().split('T')[0];
      setStudyPlan(prev=>{
        const exists=prev.find(x=>x.topic===subject&&x.language===language);
        if(exists) return prev.map(x=>x===exists?{...x,lastScore:pct}:x);
        return [{id:Date.now().toString(),topic:subject,language,lastScore:pct,targetDate,done:false},...prev];
      });
    }
  };

  // ═══ SUMMARY ═══
  const doSummary=async()=>{
    if(!messages.length) return;
    setSummarizing(true); setActivePanel('summary');
    const d=await api('/api/summarize',{messages,subject,language}).catch(()=>({summary:''}));
    setSummary(d.summary||''); setSummarizing(false); addXp(20);
  };

  // ═══ PATHS ═══
  const doPath=async e=>{
    e.preventDefault(); if(!pathInput.trim()||genPath) return;
    setGenPath(true);
    const d=await api('/api/curriculum',{topic:pathInput,language}).catch(()=>null);
    if(d?.curriculum){
      const p={id:Date.now().toString(),title:d.curriculum.title,description:d.curriculum.description||'',language,modules:d.curriculum.modules||[],completedTopics:[]};
      setSavedPaths(prev=>[p,...prev]); setActivePathId(p.id); setPathInput(''); addXp(50);
    }
    setGenPath(false);
  };
  const doLesson=async(path,mod,topicName,topicId)=>{
    setGenLesson(true); setActiveLesson({title:topicName,module:mod.title,content:'',id:topicId,pathId:path.id});
    const d=await api('/api/lesson',{topic:topicName,moduleTitle:mod.title,language:path.language,difficulty}).catch(()=>({lesson:'Failed to load.'}));
    setActiveLesson(l=>({...l,content:d.lesson})); setGenLesson(false);
  };
  const completeLesson=()=>{
    if(!activeLesson?.pathId){ setActiveLesson(null); return; }
    setSavedPaths(p=>p.map(path=>path.id!==activeLesson.pathId?path:{...path,completedTopics:path.completedTopics.includes(activeLesson.id)?path.completedTopics:[...path.completedTopics,activeLesson.id]}));
    setStats(p=>({...p,topicsCompleted:(p.topicsCompleted||0)+1}));
    addXp(100); setActiveLesson(null);
  };

  // ═══ FLASHCARDS ═══
  const doFlash=async e=>{
    e.preventDefault(); if(!flashTopic.trim()||genFlash) return;
    setGenFlash(true);
    const d=await api('/api/flashcards',{subject,topic:flashTopic,language,count:12}).catch(()=>({cards:[]}));
    if(d.cards?.length){
      const deck={id:Date.now().toString(),title:flashTopic,language,subject,cards:d.cards.map(c=>({...c,seen:0,correct:0})),created:new Date().toLocaleDateString('en-IN')};
      setFlashDecks(p=>[deck,...p]); setActiveDeck(deck); setFlashIdx(0); setFlipped(false); addXp(30);
    }
    setFlashTopic(''); setGenFlash(false);
  };
  const rateCard=ok=>{
    const upd={...activeDeck,cards:activeDeck.cards.map((c,i)=>i===flashIdx?{...c,seen:c.seen+1,correct:c.correct+(ok?1:0)}:c)};
    setActiveDeck(upd); setFlashDecks(p=>p.map(d=>d.id===upd.id?upd:d));
    setFlipped(false);
    if(flashIdx+1<activeDeck.cards.length) setFlashIdx(i=>i+1); else addXp(40);
  };

  // ═══ DAILY ═══
  const fetchDaily=async()=>{
    setDailyLoading(true); setShowSolution(false);
    const d=await api('/api/daily-challenge',{subject,language,difficulty}).catch(()=>null);
    if(d?.challenge){ setDailyChallenge(d.challenge); setDailyDone(false); }
    setDailyLoading(false);
  };

  // ═══ DOWNLOAD ═══
  const download=()=>{
    let md=`# Samud AI — Study Notes\n**Subject:** ${subject} | **Language:** ${language} | **Date:** ${new Date().toLocaleDateString('en-IN')}\n\n---\n\n`;
    messages.forEach(m=>{ md+=`### ${m.role==='user'?'You':'Samud AI'}\n${m.content}\n\n`; });
    if(summary) md+=`---\n\n## Summary\n\n${summary}\n`;
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'})); a.download=`SamudAI_${subject}.md`; a.click();
  };

  // ── Derived ──
  const lang      = langOf(language);
  const quizScore = quizDone ? quizQs.reduce((a,q,i)=>a+(quizAns[i]===q.answer?1:0),0) : null;

  // ── Class shortcuts ──
  const card = `rounded-2xl border ${dk?'bg-slate-800/60 border-slate-700/60':'bg-white border-slate-200 shadow-sm'}`;
  const panelWrap = 'flex-1 overflow-y-auto';
  const panelInner = 'max-w-3xl mx-auto px-4 py-8 md:px-8';

  const PanelHeader = ({icon:Icon, title, subtitle, action}) => (
    <div className="flex items-start justify-between mb-8">
      <div>
        <h2 className={`text-2xl font-extrabold flex items-center gap-2.5 ${dk?'text-white':'text-slate-900'}`}>
          <Icon size={22} className="text-violet-500 shrink-0"/>
          {title}
        </h2>
        {subtitle && <p className={`text-sm mt-1 ${dk?'text-slate-400':'text-slate-500'}`}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );

  const BackBtn = ({onClick}) => (
    <button onClick={onClick} className={`text-sm px-4 py-2 rounded-xl border font-medium transition-colors ${dk?'border-slate-700 text-slate-400 hover:bg-slate-800':'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
      ← Back
    </button>
  );

  const EmptyState = ({icon:Icon, title, desc}) => (
    <div className={`text-center py-24 ${dk?'text-slate-500':'text-slate-400'}`}>
      <div className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${dk?'bg-slate-800':'bg-slate-100'}`}>
        <Icon size={28} className="text-violet-400 opacity-60"/>
      </div>
      <p className={`font-semibold text-base mb-1 ${dk?'text-slate-300':'text-slate-600'}`}>{title}</p>
      <p className="text-sm">{desc}</p>
    </div>
  );

  const InputRow = ({value, onChange, onSubmit, placeholder, loading, loadingLabel='Generating…', submitLabel='Generate'}) => (
    <form onSubmit={onSubmit} className={`flex gap-2 p-2 rounded-2xl border mb-6 ${dk?'bg-slate-800/60 border-slate-700':'bg-white border-slate-200 shadow-sm'}`}>
      <input type="text" value={value} onChange={onChange} placeholder={placeholder}
        className={`flex-1 py-2.5 px-3 bg-transparent outline-none text-sm ${dk?'text-slate-100 placeholder:text-slate-500':'text-slate-800 placeholder:text-slate-400'}`}/>
      <button type="submit" disabled={loading||!value.trim()}
        className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm transition-all disabled:opacity-40 shadow-md">
        {loading?loadingLabel:submitLabel}
      </button>
    </form>
  );

  // ═══════════════════════════════════
  // RENDER
  // ═══════════════════════════════════
  return (
    <div className={`flex h-screen overflow-hidden font-sans ${dk?'dark bg-slate-950 text-slate-100':'bg-slate-100 text-slate-900'}`}>

      {/* ── LEVEL UP ── */}
      {levelUpMsg && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="p-[2px] rounded-3xl bg-gradient-to-br from-violet-500 via-purple-600 to-amber-500 animate-in zoom-in-50 duration-500">
            <div className={`px-16 py-12 rounded-[22px] text-center ${dk?'bg-slate-950':'bg-white'}`}>
              <Trophy size={56} className="text-amber-400 mx-auto mb-4"/>
              <p className={`text-5xl font-black mb-1 ${dk?'text-white':'text-slate-900'}`}>Level Up!</p>
              <p className="text-xl text-violet-400 font-bold">You reached Level {level}</p>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════
          SIDEBAR
      ═══════════════════════════════════ */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 flex flex-col
        border-r border-slate-800/80
        transform transition-transform duration-300
        ${sidebarOpen?'translate-x-0':'-translate-x-full'}
        md:relative md:translate-x-0
        ${dk?'bg-slate-950':'bg-slate-900'}
        w-[220px] shrink-0
      `}>

        {/* Logo row */}
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-slate-800/60">
          <button onClick={()=>setActivePanel('chat')} className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-500/20 group-hover:shadow-violet-500/40 transition-shadow">
              <Sparkles size={15} className="text-white"/>
            </div>
            <div>
              <p className="text-sm font-black text-white leading-tight tracking-tight">Samud AI</p>
              <p className="text-[11px] text-violet-400 font-semibold tracking-wider uppercase leading-none">FREE · EDU-V4</p>
            </div>
          </button>
          <button className="md:hidden text-slate-500 hover:text-white p-1 transition-colors" onClick={()=>setSidebarOpen(false)}>
            <X size={18}/>
          </button>
        </div>

        {/* XP bar */}
        <XPBar xp={xp} level={level} pct={xpPct} streak={streak}/>

        {/* Navigation */}
        <nav className="shrink-0 px-3 py-3 border-b border-slate-800/60">
          <div className="space-y-0.5">
            {NAV_ITEMS.map(n=>(
              <button key={n.id} onClick={()=>setActivePanel(n.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-medium ${
                  activePanel===n.id
                    ?'bg-violet-600/20 text-violet-300 border border-violet-500/20'
                    :'text-slate-500 hover:text-slate-300 hover:bg-slate-800/60'
                }`}>
                <n.Icon size={16} className={activePanel===n.id?'text-violet-400':''}/>
                {n.label}
                {activePanel===n.id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-500"/>}
              </button>
            ))}
          </div>
        </nav>

        {/* Settings panel (collapsible) */}
        <div className="flex-1 overflow-y-auto">
          <button onClick={()=>setSettingsOpen(p=>!p)}
            className={`w-full flex items-center justify-between px-4 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${dk?'text-slate-500 hover:text-slate-300':'text-slate-500 hover:text-slate-300'}`}>
            <span className="flex items-center gap-2"><Settings2 size={12} className="text-violet-400"/>Settings</span>
            <ChevronDown size={13} className={`transition-transform ${settingsOpen?'rotate-180':''}`}/>
          </button>

          {settingsOpen && (
            <div className="px-3 pb-4 space-y-4 animate-in slide-in-from-bottom-2">
              {/* Language */}
              <div>
                <Label icon={Globe2}>Language</Label>
                <Select value={language} onChange={e=>setLanguage(e.target.value)}>
                  {LANGUAGES.map(l=><option key={l.name} value={l.name}>{l.name} — {l.script}</option>)}
                </Select>
              </div>

              {/* Subject */}
              <div>
                <Label icon={BookOpen}>Subject</Label>
                <Select value={subject} onChange={e=>setSubject(e.target.value)}>
                  {SUBJECTS.map(s=><option key={s}>{s}</option>)}
                </Select>
              </div>

              {/* Difficulty */}
              <div>
                <Label icon={Zap}>Difficulty</Label>
                <div className="flex gap-1">
                  {DIFFICULTIES.map(d=>(
                    <button key={d} onClick={()=>setDifficulty(d)}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider border transition-all ${
                        difficulty===d
                          ?'bg-violet-600 border-violet-500 text-white'
                          :'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                      }`}>{d.substring(0,3)}</button>
                  ))}
                </div>
              </div>

              {/* Persona */}
              <div>
                <Label icon={Brain}>Tutor Style</Label>
                <div className="space-y-1">
                  {PERSONAS.map(p=>(
                    <button key={p.id} onClick={()=>setPersona(p.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all ${
                        persona===p.id
                          ?'bg-violet-500/10 border-violet-500/30 text-violet-300'
                          :'bg-slate-900/60 border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:border-slate-700'
                      }`}>
                      <div className="flex items-center gap-2">
                        <p.icon size={13} className={persona===p.id?'text-violet-400':'text-slate-500'}/>
                        <span className="text-xs font-semibold">{p.label}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 ml-5 leading-relaxed">{p.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Stats */}
              <div>
                <Label icon={BarChart3}>Stats</Label>
                <div className={`rounded-xl p-3 border space-y-1.5 ${dk?'bg-slate-900/50 border-slate-800':'bg-slate-800 border-slate-700'}`}>
                  {[['Questions',stats.questions],['Lessons Done',stats.topicsCompleted||0],['Languages',stats.languages.length]].map(([k,v])=>(
                    <div key={k} className="flex justify-between text-xs">
                      <span className="text-slate-500">{k}</span>
                      <span className="font-bold text-violet-400">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom toolbar */}
        <div className="shrink-0 px-3 py-3 border-t border-slate-800/60 space-y-1.5">
          <div className="grid grid-cols-3 gap-1">
            {[
              {label:'Quiz', icon:ClipboardCheck, action:doQuiz},
              {label:'Notes', icon:FileText, action:doSummary},
              {label:'Export', icon:Download, action:download},
            ].map(b=>(
              <button key={b.label} onClick={b.action}
                className="flex flex-col items-center gap-1 py-2.5 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 transition-all text-[11px] font-medium">
                <b.icon size={15}/>
                {b.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <button onClick={()=>setAudioEnabled(p=>!p)}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-all ${audioEnabled?'bg-violet-500/10 text-violet-400 border border-violet-500/20':'bg-slate-800/60 text-slate-600 border border-slate-800'}`}>
              {audioEnabled?<Volume2 size={13}/>:<VolumeX size={13}/>}
              {audioEnabled?'Voice On':'Muted'}
            </button>
            <button onClick={()=>setDarkMode(p=>!p)}
              className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium bg-slate-800/60 text-slate-400 hover:bg-slate-800 border border-slate-800 transition-colors">
              {dk?<Sun size={13}/>:<Moon size={13}/>}
              {dk?'Light':'Dark'}
            </button>
          </div>
        </div>
      </aside>

      {/* ═══════════════════════════════════
          MAIN CONTENT
      ═══════════════════════════════════ */}
      <main className={`flex-1 flex flex-col min-w-0 overflow-hidden ${dk?'bg-slate-900':'bg-slate-50'}`}>

        {/* Mobile topbar */}
        <header className={`shrink-0 flex items-center gap-3 px-4 py-3 border-b md:hidden ${dk?'bg-slate-950/90 border-slate-800 backdrop-blur-md':'bg-white border-slate-200'}`}>
          <button onClick={()=>setSidebarOpen(true)} className="text-slate-500 hover:text-white transition-colors"><Menu size={21}/></button>
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center">
            <Sparkles size={12} className="text-white"/>
          </div>
          <span className="font-extrabold text-sm">Samud AI</span>
          <div className="ml-auto flex items-center gap-2">
            <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Trophy size={11}/> Lv {level}
            </span>
            {streak.count>0 && (
              <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold bg-orange-500/10 border border-orange-500/20 text-orange-400">
                <Flame size={11}/> {streak.count}d
              </span>
            )}
          </div>
        </header>

        {/* ═══ CHAT ═══ */}
        {activePanel==='chat' && (
          <>
            <div className={`${panelWrap} pb-36 px-4 pt-6 md:px-8`}>
              <div className="max-w-3xl mx-auto space-y-6">

                {/* Chat Header Controls: History + New Chat */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    {chatHistory.length > 0 && (
                      <button onClick={()=>setShowHistory(p=>!p)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${dk?'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700':'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'}`}>
                        <History size={13}/> Past Chats ({chatHistory.length})
                      </button>
                    )}
                    {audioEnabled && language!=='English' && !hasVoiceForLang(language) && (
                      <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ${dk?'bg-amber-950/40 text-amber-300 border border-amber-800/40':'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                        <AlertTriangle size={13}/> No native {language} TTS voice installed in this browser/OS
                      </span>
                    )}
                  </div>
                  {messages.length > 0 && (
                    <button onClick={startNewChat}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${dk?'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700':'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'}`}>
                      <Trash2 size={13}/> New Chat
                    </button>
                  )}
                </div>

                {/* Saved Chat History List */}
                {showHistory && chatHistory.length > 0 && (
                  <div className={`${card} p-4 space-y-2 animate-in slide-in-from-bottom-2`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-xs font-bold uppercase tracking-wider ${dk?'text-slate-300':'text-slate-700'}`}>Saved Conversations</span>
                      <button onClick={()=>setShowHistory(false)} className="text-slate-400 hover:text-white p-1"><X size={14}/></button>
                    </div>
                    <div className="max-h-52 overflow-y-auto space-y-1.5">
                      {chatHistory.map(s=>(
                        <div key={s.id} className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${dk?'bg-slate-900/60 border-slate-700/60':'bg-slate-50 border-slate-200'}`}>
                          <button onClick={()=>restoreChat(s)} className="text-left flex-1 min-w-0">
                            <p className={`text-xs font-semibold truncate ${dk?'text-slate-200':'text-slate-800'}`}>{s.title}</p>
                            <p className="text-[11px] text-slate-400">{s.subject} · {s.language} · {s.date} · {s.messages?.length||0} msgs</p>
                          </button>
                          <button onClick={()=>setChatHistory(p=>p.filter(x=>x.id!==s.id))} className="text-slate-400 hover:text-red-400 p-1"><X size={13}/></button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Welcome */}
                {messages.length===0 && (
                  <div className="flex flex-col items-center justify-center min-h-[52vh] gap-7 text-center">
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 rounded-full border border-dashed border-violet-400/30 animate-[spin_15s_linear_infinite]"/>
                      <div className={`absolute inset-3 rounded-full flex items-center justify-center ${dk?'bg-slate-800':'bg-violet-50'}`}>
                        <Cpu size={28} className="text-violet-500"/>
                      </div>
                    </div>
                    <div>
                      <h2 className={`text-3xl font-black tracking-tight mb-2 ${dk?'text-white':'text-slate-900'}`}>
                        Welcome to Samud AI
                      </h2>
                      <p className={`text-base ${dk?'text-slate-400':'text-slate-500'}`}>
                        Free multilingual education for every student in India.
                      </p>
                      <p className={`text-xs mt-1 font-medium ${dk?'text-violet-400':'text-violet-600'}`}>
                        Powered by Samud-Edu-V4 · {language} · {subject}
                      </p>
                    </div>

                    {/* Feature cards */}
                    <div className="grid grid-cols-2 gap-3 w-full max-w-md text-left">
                      {[
                        {icon:ImageIcon, label:'Snap & Learn',    desc:'Upload any problem photo',   action:()=>fileRef.current?.click()},
                        {icon:Map,       label:'Learning Paths',  desc:'AI-structured curriculum',   action:()=>setActivePanel('paths')},
                        {icon:Layers,    label:'Flashcards',      desc:'Spaced repetition memory',   action:()=>setActivePanel('flashcards')},
                        {icon:Target,    label:'Daily Challenge', desc:'5-min challenge, earn XP',   action:()=>setActivePanel('daily')},
                      ].map(f=>(
                        <button key={f.label} onClick={f.action}
                          className={`p-4 rounded-2xl border text-left transition-all hover:scale-[1.02] hover:shadow-md ${dk?'bg-slate-800/60 border-slate-700/60 hover:border-violet-500/40':'bg-white border-slate-200 hover:border-violet-300'}`}>
                          <f.icon size={20} className="text-violet-500 mb-2"/>
                          <p className={`font-bold text-sm ${dk?'text-slate-100':'text-slate-800'}`}>{f.label}</p>
                          <p className={`text-xs mt-0.5 ${dk?'text-slate-400':'text-slate-500'}`}>{f.desc}</p>
                        </button>
                      ))}
                    </div>

                    {/* Starter chips */}
                    <div className="flex flex-wrap justify-center gap-2">
                      {[`Explain ${subject} simply`,`Give a real-world example`,`Quiz me on ${subject}`].map(q=>(
                        <button key={q} onClick={()=>send(q)}
                          className={`px-4 py-2 rounded-xl text-sm border font-medium transition-all ${dk?'bg-slate-800/60 border-slate-700 text-slate-400 hover:border-violet-500/50 hover:text-violet-300':'bg-white border-slate-200 text-slate-600 hover:border-violet-300 hover:text-violet-700 shadow-sm'}`}>
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Messages */}
                {messages.map((msg,idx)=>(
                  <div key={idx} className={`flex gap-3 ${msg.role==='user'?'justify-end':'justify-start'}`}>

                    {msg.role==='tutor' && (
                      <div className="w-8 h-8 shrink-0 mt-1 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-md shadow-violet-500/20">
                        <Cpu size={14} className="text-white"/>
                      </div>
                    )}

                    <div className="flex flex-col gap-2 max-w-[84%] md:max-w-[76%]">
                      {msg.role==='tutor' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${dk?'bg-slate-800 text-slate-300':'bg-slate-100 text-slate-600'}`}>
                            {lang.name}
                          </span>
                          <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${dk?'bg-violet-900/40 text-violet-300 border border-violet-900':'bg-violet-50 text-violet-600 border border-violet-100'}`}>
                            Edu-V4{msg.meta?.provider ? ` · ${msg.meta.provider}` : ''}
                          </span>
                          {msg.meta?.fallbackUsed && (
                            <span className={`text-[11px] px-2 py-0.5 rounded font-semibold ${dk?'bg-amber-900/30 text-amber-300 border border-amber-800/40':'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                              Fallback
                            </span>
                          )}
                          {typeof msg.meta?.scriptShare === 'number' && language !== 'English' && (
                            <span className={`text-[11px] px-2 py-0.5 rounded ${dk?'bg-slate-800 text-slate-400':'bg-slate-100 text-slate-500'}`}>
                              Script {Math.round(msg.meta.scriptShare*100)}%
                            </span>
                          )}
                        </div>
                      )}

                      <div className={`px-5 py-4 rounded-2xl text-sm md:text-base leading-relaxed ${
                        msg.role==='user'
                          ?'bg-slate-800 text-white rounded-br-sm'
                          :`rounded-bl-sm border ${dk?'bg-slate-800/70 border-slate-700/60':'bg-white border-slate-200'}`
                      }`}>
                        {msg.imageDataUrl && <img src={msg.imageDataUrl} alt="upload" className="max-h-52 rounded-xl mb-3 object-contain w-full"/>}
                        {msg.verifiedImageText && (
                          <p className="text-xs text-violet-300 bg-violet-950/50 border border-violet-700/40 rounded-lg px-3 py-2 mb-2 whitespace-pre-wrap">
                            <strong className="block text-[11px] uppercase tracking-wider text-violet-400 mb-0.5">Verified Problem Text</strong>
                            {msg.verifiedImageText}
                          </p>
                        )}
                        {msg.content && (
                          msg.role==='tutor'
                            ? <StreamText content={msg.content} dk={dk} stream={!!msg.fresh}/>
                            : <p className="whitespace-pre-wrap">{msg.content}</p>
                        )}
                      </div>

                      {/* Tutor actions */}
                      {msg.role==='tutor' && (
                        <div className="flex flex-wrap gap-1.5 ml-0.5">
                          <button onClick={()=>copyMsg(msg.content,idx)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${copiedIdx===idx?'text-emerald-500 bg-emerald-500/10':'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'}`}>
                            {copiedIdx===idx?<><Check size={12}/>Copied</>:<><Copy size={12}/>Copy</>}
                          </button>
                          <button onClick={()=>toggleBk(msg,idx)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${msg.bookmarked?'text-amber-400 bg-amber-500/10':'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10'}`}>
                            <Star size={12} fill={msg.bookmarked?'currentColor':'none'}/>
                            {msg.bookmarked?'Saved':'Save'}
                          </button>
                          {language!=='English' && (
                            <button onClick={()=>translate(idx,msg.content)}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${msg.showTrans?'text-violet-400 bg-violet-500/10':'text-slate-400 hover:text-violet-400 hover:bg-violet-500/10'}`}>
                              <Languages size={12}/>
                              {msg.isTranslating?'Translating…':msg.showTrans?'Hide EN':'Translate'}
                            </button>
                          )}
                          <button onClick={()=>reportChatMsg(msg,idx)} disabled={reportedMsgs[idx]}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${reportedMsgs[idx]?'text-amber-400 bg-amber-500/10':'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10'}`}>
                            <Flag size={12}/>
                            {reportedMsgs[idx]?'Reported':'Report'}
                          </button>
                        </div>
                      )}

                      {/* Translation */}
                      {msg.showTrans && msg.translation && (
                        <div className={`slide-down ml-0.5 p-4 rounded-xl border text-sm ${dk?'bg-amber-900/10 border-amber-700/30':'bg-amber-50 border-amber-200'}`}>
                          <p className={`text-[11px] font-black uppercase tracking-widest mb-2 ${dk?'text-amber-400':'text-amber-600'}`}>English Translation</p>
                          <div className={`prose prose-sm max-w-none ${dk?'prose-invert text-amber-100':'text-slate-700'}`}>
                            <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{msg.translation}</ReactMarkdown>
                          </div>
                        </div>
                      )}

                      {/* Suggestion chips */}
                      {msg.role==='tutor' && msg.suggestions?.length>0 && (
                        <div className="flex flex-wrap gap-1.5 ml-0.5 mt-1">
                          {msg.suggestions.map((s,si)=>(
                            <button key={si} onClick={()=>send(s)}
                              className={`text-xs px-3 py-1.5 rounded-full border transition-all ${dk?'border-slate-700 bg-slate-800/60 text-slate-400 hover:border-violet-500/50 hover:text-violet-300':'border-slate-200 bg-white text-slate-500 hover:border-violet-300 hover:text-violet-700 shadow-sm'}`}>
                              {s}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {msg.role==='user' && (
                      <div className={`w-8 h-8 shrink-0 mt-1 rounded-xl flex items-center justify-center ${dk?'bg-slate-700':'bg-slate-200'}`}>
                        <User size={14} className={dk?'text-slate-400':'text-slate-500'}/>
                      </div>
                    )}
                  </div>
                ))}

                {/* Loading */}
                {isLoading && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 shrink-0 mt-1 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-md shadow-violet-500/20">
                      <Database size={13} className="text-white animate-pulse"/>
                    </div>
                    <div className={`rounded-2xl rounded-bl-sm px-5 py-4 border flex flex-col gap-2 ${dk?'bg-slate-800/70 border-slate-700':'bg-white border-slate-200'}`}>
                      <div className="flex items-center gap-2">
                        <Cpu size={13} className="text-violet-400"/>
                        <span className={`text-[11px] font-bold uppercase tracking-widest ${dk?'text-violet-400':'text-violet-600'}`}>Samud-Edu-V4</span>
                      </div>
                      <div className={`text-xs flex items-center gap-1.5 ${dk?'text-slate-400':'text-slate-500'}`}>
                        <CheckSquare size={12} className="text-emerald-500"/>
                        Querying multilingual knowledge base…
                      </div>
                      <div className="flex gap-1 mt-0.5">
                        <div className="w-1.5 h-1.5 bg-violet-400 rounded-full typing-dot"/>
                        <div className="w-1.5 h-1.5 bg-violet-400 rounded-full typing-dot"/>
                        <div className="w-1.5 h-1.5 bg-violet-400 rounded-full typing-dot"/>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEnd}/>
              </div>
            </div>

            {/* Input bar */}
            <div className="shrink-0 px-4 py-4 md:px-8 relative">
              <div className="max-w-3xl mx-auto">
                <div className={`absolute inset-x-0 -top-16 h-16 pointer-events-none bg-gradient-to-t ${dk?'from-slate-900':'from-slate-50'} to-transparent`}/>
                {selImg && (
                  <div className={`mb-3 p-3 rounded-2xl border flex flex-col sm:flex-row gap-3 items-start animate-in slide-in-from-bottom-2 ${dk?'bg-slate-800/80 border-slate-700':'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="relative shrink-0">
                      <img src={selImg.dataUrl} alt="preview" className="h-20 w-20 rounded-xl object-cover border border-slate-700"/>
                      <button type="button" onClick={()=>{setSelImg(null);setVerifiedImgTxt('');if(fileRef.current)fileRef.current.value='';}}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-slate-800 text-white rounded-full flex items-center justify-center hover:bg-red-500 transition-colors shadow-sm">
                        <X size={11}/>
                      </button>
                    </div>
                    <div className="flex-1 w-full">
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-bold ${dk?'text-violet-300':'text-violet-700'}`}>
                          {extractingImg ? 'Reading problem text from image…' : 'Verify & edit recognized text before explaining:'}
                        </span>
                      </div>
                      <textarea rows={2} value={verifiedImgTxt} onChange={e=>setVerifiedImgTxt(e.target.value)}
                        placeholder={extractingImg ? 'Extracting text and equations…' : 'Edit any misread symbols or numbers here…'}
                        className={`w-full rounded-xl p-2 text-xs md:text-sm border outline-none resize-y ${dk?'bg-slate-900/70 border-slate-700 text-slate-100':'bg-slate-50 border-slate-200 text-slate-800'}`}/>
                    </div>
                  </div>
                )}

                {/* Dual-pane Phonetic Input (visible for non-English languages) */}
                {language !== 'English' && (
                  <div className={`mb-2 grid sm:grid-cols-2 gap-2 p-2.5 rounded-2xl border overflow-hidden ${dk?'bg-slate-800/60 border-slate-700/80':'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-2 min-w-0">
                      <input type="text" value={romanInput} onChange={e=>setRomanInput(e.target.value)}
                        onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();doTranslit();}}}
                        placeholder={`Phonetic (Romanized ${language}, e.g. "mujhe batao")`}
                        className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl text-xs md:text-sm outline-none bg-transparent ${dk?'text-slate-200 placeholder:text-slate-500':'text-slate-700 placeholder:text-slate-400'}`}/>
                      <button type="button" onClick={doTranslit} disabled={!(romanInput||input).trim() || isTransliting}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-35 transition-colors flex items-center gap-1 shrink-0">
                        {isTransliting ? <RefreshCw size={12} className="animate-spin"/> : <Languages size={12}/>}
                        Convert
                      </button>
                    </div>
                    <div className={`flex items-center min-w-0 px-2.5 py-1.5 rounded-xl border text-xs ${dk?'bg-slate-900/60 border-slate-700/60 text-slate-300':'bg-slate-50 border-slate-200 text-slate-600'}`}>
                      <span className="font-semibold text-violet-400 mr-2 shrink-0">{language} preview:</span>
                      <span className="truncate">{input || 'Converted script appears below (editable)'}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={e=>{e.preventDefault();send();}}
                  className={`flex items-center gap-1 rounded-2xl border shadow-xl transition-colors ${dk?'bg-slate-800/90 border-slate-700 focus-within:border-violet-500/50':'bg-white border-slate-300 focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/15'}`}>
                  <button type="button" onClick={()=>fileRef.current?.click()}
                    className={`ml-2 p-2.5 rounded-xl transition-all ${selImg?'text-violet-400 bg-violet-500/10':'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'}`}>
                    <ImageIcon size={18}/>
                  </button>
                  <input type="file" accept="image/*" className="hidden" ref={fileRef} onChange={handleImg}/>
                  <input ref={inputRef} type="text" value={input} onChange={e=>setInput(e.target.value)}
                    placeholder={
                      selImg ? `Ask about this image or press Send to explain…` :
                      language !== 'English' ? `Edit converted ${language} text here or ask directly…` :
                      `Ask anything in ${language}…`
                    }
                    className={`flex-1 py-4 text-sm md:text-base outline-none bg-transparent ${dk?'text-slate-100 placeholder:text-slate-400':'text-slate-800 placeholder:text-slate-400'}`}/>

                  <button type="button" onClick={toggleListen}
                    className={`p-2.5 rounded-xl transition-all ${isListening?'bg-red-500 text-white animate-pulse':'text-slate-400 hover:text-slate-200 hover:bg-slate-700/60'}`}>
                    {isListening?<Mic size={18}/>:<MicOff size={18}/>}
                  </button>
                  <button type="submit" disabled={isLoading||extractingImg||(!input.trim()&&!selImg&&!verifiedImgTxt.trim())}
                    className="mr-2 p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-30 transition-all transform hover:scale-105 active:scale-95 shadow-md shadow-violet-500/20">
                    <Send size={18}/>
                  </button>
                </form>

                {/* Hint row */}
                {language !== 'English' && (
                  <div className={`mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium ${dk?'text-slate-400':'text-slate-500'}`}>
                    <span className="flex items-center gap-1"><Mic size={11}/> Voice input in {language}</span>
                    <span className="opacity-30">·</span>
                    <span className="flex items-center gap-1"><Languages size={11}/> Both Romanized & {language} script stay editable</span>
                    <span className="opacity-30">·</span>
                    <span className="flex items-center gap-1"><ImageIcon size={11}/> Photo OCR preview</span>
                  </div>
                )}
                {language === 'English' && (
                  <p className={`text-center text-[11px] mt-2 font-medium ${dk?'text-slate-500':'text-slate-400'}`}>
                    Samud AI · Free for all students · Edu-V4
                  </p>
                )}
              </div>
            </div>
          </>
        )}

        {/* ═══ LEARNING PATHS ═══ */}
        {activePanel==='paths' && (
          <div className={panelWrap}>
            <div className={panelInner}>
              <PanelHeader icon={Map} title="Learning Paths"
                subtitle="AI-generated structured curriculum · earn 100 XP per lesson"
                action={activePathId&&<BackBtn onClick={()=>{setActivePathId(null);setActiveLesson(null);}}/>}/>

              {activeLesson ? (
                <div className={`${card} p-6 md:p-8`}>
                  <div className="pb-5 mb-6 border-b border-slate-700/40">
                    <p className="text-violet-400 text-xs font-bold uppercase tracking-wider mb-1">{activeLesson.module}</p>
                    <h1 className={`text-xl font-bold ${dk?'text-white':'text-slate-900'}`}>{activeLesson.title}</h1>
                  </div>
                  {genLesson ? (
                    <div className="py-16 text-center"><Sparkles size={28} className="text-violet-500 animate-pulse mx-auto mb-3"/><p className={dk?'text-slate-400':'text-slate-500'}>Preparing your lesson…</p></div>
                  ) : (
                    <>
                      <div className={`prose prose-sm md:prose-base max-w-none ${dk?'prose-invert':'prose-slate'}`}><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{activeLesson.content}</ReactMarkdown></div>
                      <div className="mt-8 pt-6 border-t border-slate-700/40 flex justify-end">
                        <button onClick={completeLesson} className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold shadow-md shadow-violet-500/20 transition-all hover:scale-105">
                          <CheckCircle2 size={17}/> Complete · +100 XP
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : activePathId ? (() => {
                const path=savedPaths.find(p=>p.id===activePathId); if(!path) return null;
                const total=path.modules.reduce((a,m)=>a+m.topics.length,0);
                const done=path.completedTopics.length;
                const pct=Math.round((done/total)*100)||0;
                return (
                  <>
                    <div className={`${card} p-5 mb-6`}>
                      <h3 className={`text-lg font-bold mb-1 ${dk?'text-white':'text-slate-900'}`}>{path.title}</h3>
                      {path.description && <p className={`text-sm mb-3 ${dk?'text-slate-400':'text-slate-500'}`}>{path.description}</p>}
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-700 overflow-hidden">
                          <div className="h-full bg-violet-500 rounded-full transition-all duration-700" style={{width:`${pct}%`}}/>
                        </div>
                        <span className="text-sm font-bold text-violet-400">{pct}%</span>
                      </div>
                    </div>
                    <div className="space-y-4 relative before:absolute before:inset-y-0 before:left-5 before:w-px before:bg-slate-800">
                      {path.modules.map((m,mi)=>(
                        <div key={m.id} className="relative pl-14">
                          <div className={`absolute left-0 top-1.5 w-10 h-10 rounded-xl flex items-center justify-center z-10 border text-sm font-bold ${dk?'bg-slate-800 border-slate-700 text-violet-400':'bg-white border-slate-200 text-violet-600 shadow-sm'}`}>{mi+1}</div>
                          <div className={`${card} p-5`}>
                            <h4 className={`font-bold mb-1 ${dk?'text-slate-100':'text-slate-800'}`}>{m.title}</h4>
                            <p className={`text-xs mb-4 ${dk?'text-slate-400':'text-slate-500'}`}>{m.description}</p>
                            <div className="space-y-2">
                              {m.topics.map((t,ti)=>{
                                const tId=`M${m.id}_T${ti}`;
                                const done2=path.completedTopics.includes(tId);
                                return (
                                  <button key={tId} onClick={()=>doLesson(path,m,t,tId)}
                                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-left group transition-all ${
                                      done2?(dk?'bg-emerald-900/10 border-emerald-800/40 text-emerald-400':'bg-emerald-50 border-emerald-200 text-emerald-700')
                                           :(dk?'bg-slate-800/40 border-slate-700/50 text-slate-300 hover:border-violet-500/40':'bg-slate-50 border-slate-200 text-slate-700 hover:border-violet-300 hover:bg-white')
                                    }`}>
                                    <div className="flex items-center gap-2.5">
                                      {done2?<CheckCircle2 size={15} className="text-emerald-500 shrink-0"/>:<PlayCircle size={15} className="text-violet-400 opacity-40 group-hover:opacity-100 shrink-0"/>}
                                      <span className="text-sm">{t}</span>
                                    </div>
                                    <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all text-violet-500"/>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })() : (
                <>
                  <InputRow value={pathInput} onChange={e=>setPathInput(e.target.value)} onSubmit={doPath}
                    placeholder="What do you want to learn? (e.g. Class 10 Physics)" loading={genPath} loadingLabel="Designing…" submitLabel="Generate Path"/>

                  {/* Weak-Topic Study Plan (populated from Quiz scores < 70%) */}
                  {studyPlan.length > 0 && (
                    <div className={`${card} p-5 mb-6`}>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className={`text-sm font-bold flex items-center gap-2 ${dk?'text-white':'text-slate-900'}`}>
                          <Calendar size={16} className="text-amber-400"/> Recommended Study Plan (Weak Topics)
                        </h3>
                        <span className="text-xs text-slate-400">{studyPlan.filter(s=>!s.done).length} pending</span>
                      </div>
                      <div className="space-y-2">
                        {studyPlan.map(item=>(
                          <div key={item.id} className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border ${dk?'bg-slate-900/50 border-slate-700/60':'bg-slate-50 border-slate-200'}`}>
                            <div>
                              <p className={`text-sm font-semibold ${item.done?'line-through opacity-50':''} ${dk?'text-slate-100':'text-slate-800'}`}>
                                {item.topic} <span className="text-xs text-violet-400 font-medium">({item.language})</span>
                              </p>
                              <p className="text-xs text-slate-400">Last quiz score: {item.lastScore}%</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <input type="date" value={item.targetDate}
                                onChange={e=>setStudyPlan(p=>p.map(x=>x.id===item.id?{...x,targetDate:e.target.value}:x))}
                                className={`text-xs px-2.5 py-1.5 rounded-lg border outline-none ${dk?'bg-slate-800 border-slate-700 text-slate-200':'bg-white border-slate-300 text-slate-700'}`}/>
                              <button onClick={()=>{setSubject(item.topic);setLanguage(item.language);setActivePanel('chat');}}
                                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white transition-colors">
                                Revise
                              </button>
                              <button onClick={()=>setStudyPlan(p=>p.map(x=>x.id===item.id?{...x,done:!x.done}:x))}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${item.done?'border-emerald-500/40 text-emerald-400 bg-emerald-500/10':'border-slate-600 text-slate-400'}`}>
                                {item.done?'Done':'Mark Done'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {savedPaths.length===0
                    ? <EmptyState icon={Map} title="No paths yet" desc="Enter a topic above to generate your first learning path"/>
                    : <div className="grid sm:grid-cols-2 gap-4">
                        {savedPaths.map(p=>{
                          const total=p.modules.reduce((a,m)=>a+m.topics.length,0);
                          const done=p.completedTopics.length;
                          return (
                            <button key={p.id} onClick={()=>setActivePathId(p.id)} className={`text-left p-5 ${card} transition-all hover:scale-[1.02]`}>
                              <div className="flex justify-between items-start mb-2">
                                <h3 className={`font-bold leading-tight ${dk?'text-slate-100':'text-slate-800'}`}>{p.title}</h3>
                                <span className="text-[11px] font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-md ml-2 shrink-0">{p.language}</span>
                              </div>
                              <div className="flex justify-between text-xs text-slate-500 mb-2"><span>{p.modules.length} modules</span><span>{Math.round((done/total)*100)||0}%</span></div>
                              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden"><div className="h-full bg-violet-500 rounded-full" style={{width:`${(done/total)*100}%`}}/></div>
                            </button>
                          );
                        })}
                      </div>
                  }
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══ FLASHCARDS ═══ */}
        {activePanel==='flashcards' && (
          <div className={panelWrap}>
            <div className={`${panelInner} max-w-2xl`}>
              <PanelHeader icon={Layers} title="Flashcards" subtitle="Spaced repetition for deep long-term memory · +40 XP per deck"
                action={activeDeck&&<BackBtn onClick={()=>{setActiveDeck(null);setFlashIdx(0);setFlipped(false);}}/>}/>

              {activeDeck ? (
                <>
                  <div className="flex items-center justify-between mb-5">
                    <span className={`text-sm ${dk?'text-slate-400':'text-slate-500'}`}>Card {Math.min(flashIdx+1,activeDeck.cards.length)} / {activeDeck.cards.length}</span>
                    <div className="flex-1 mx-4 h-1 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full transition-all" style={{width:`${(flashIdx/activeDeck.cards.length)*100}%`}}/>
                    </div>
                    <span className={`text-xs font-bold text-violet-400`}>{activeDeck.title}</span>
                  </div>

                  {flashIdx < activeDeck.cards.length ? (
                    <>
                      <div className="perspective-1000 mb-5">
                        <div onClick={()=>setFlipped(p=>!p)} style={{transformStyle:'preserve-3d',minHeight:'220px'}}
                          className={`relative w-full cursor-pointer transition-transform duration-500 ${flipped?'[transform:rotateY(180deg)]':''}`}>
                          {/* Front */}
                          <div className={`absolute inset-0 ${card} p-8 flex flex-col items-center justify-center text-center backface-hidden`}>
                            <p className={`text-xs font-bold uppercase tracking-widest mb-5 ${dk?'text-violet-400':'text-violet-600'}`}>Question</p>
                            <p className={`text-xl font-bold ${dk?'text-white':'text-slate-800'}`}>{activeDeck.cards[flashIdx]?.front}</p>
                            {activeDeck.cards[flashIdx]?.hint && <p className={`mt-4 text-xs italic ${dk?'text-slate-400':'text-slate-500'}`}>Hint: {activeDeck.cards[flashIdx].hint}</p>}
                            <p className={`mt-5 text-xs ${dk?'text-slate-500':'text-slate-400'}`}>Click to reveal answer</p>
                          </div>
                          {/* Back */}
                          <div className={`absolute inset-0 ${card} p-8 flex flex-col items-center justify-center text-center [transform:rotateY(180deg)] backface-hidden`}>
                            <p className={`text-xs font-bold uppercase tracking-widest mb-5 ${dk?'text-emerald-400':'text-emerald-600'}`}>Answer</p>
                            <p className={`text-xl font-semibold ${dk?'text-white':'text-slate-800'}`}>{activeDeck.cards[flashIdx]?.back}</p>
                          </div>
                        </div>
                      </div>
                      {flipped && (
                        <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-bottom-3">
                          <button onClick={()=>rateCard(false)} className="py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 font-bold text-sm hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2">
                            <RotateCcw size={15}/> Again
                          </button>
                          <button onClick={()=>rateCard(true)} className="py-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 font-bold text-sm hover:bg-emerald-500/20 transition-colors flex items-center justify-center gap-2">
                            <CheckCircle2 size={15}/> Got It
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className={`${card} p-10 text-center`}>
                      <Trophy size={44} className="text-amber-400 mx-auto mb-4"/>
                      <h3 className={`text-xl font-bold mb-2 ${dk?'text-white':'text-slate-800'}`}>Deck Complete!</h3>
                      <p className={`text-sm mb-5 ${dk?'text-slate-400':'text-slate-500'}`}>
                        Accuracy: {Math.round((activeDeck.cards.reduce((a,c)=>a+(c.correct/Math.max(1,c.seen)),0)/activeDeck.cards.length)*100)}% · +40 XP earned
                      </p>
                      <button onClick={()=>{setFlashIdx(0);setFlipped(false);}} className="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-all flex items-center gap-2 mx-auto">
                        <RefreshCw size={14}/> Review Again
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <InputRow value={flashTopic} onChange={e=>setFlashTopic(e.target.value)} onSubmit={doFlash}
                    placeholder={`Topic to memorize (e.g. Newton's Laws)`} loading={genFlash} loadingLabel="Generating…" submitLabel="Create Deck"/>
                  {flashDecks.length===0
                    ? <EmptyState icon={Layers} title="No flashcard decks yet" desc="Enter a topic above to create your first deck"/>
                    : <div className="grid sm:grid-cols-2 gap-4">
                        {flashDecks.map(d=>(
                          <button key={d.id} onClick={()=>{setActiveDeck(d);setFlashIdx(0);setFlipped(false);}} className={`text-left p-5 ${card} transition-all hover:scale-[1.02]`}>
                            <div className="flex justify-between items-start mb-1">
                              <h3 className={`font-bold ${dk?'text-slate-100':'text-slate-800'}`}>{d.title}</h3>
                              <span className="text-[11px] font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-md">{d.language}</span>
                            </div>
                            <p className={`text-xs mt-1 ${dk?'text-slate-500':'text-slate-400'}`}>{d.cards.length} cards · {d.created}</p>
                          </button>
                        ))}
                      </div>
                  }
                </>
              )}
            </div>
          </div>
        )}

        {/* ═══ DAILY CHALLENGE ═══ */}
        {activePanel==='daily' && (
          <div className={panelWrap}>
            <div className={`${panelInner} max-w-2xl`}>
              <PanelHeader icon={Target} title="Daily Challenge"
                subtitle="5-minute daily practice to maintain your streak"
                action={
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold ${streak.count>0?'bg-orange-500/10 border border-orange-500/20 text-orange-400':'bg-slate-800 border border-slate-700 text-slate-500'}`}>
                    <Flame size={14}/> {streak.count} Day Streak
                  </div>
                }/>

              {!dailyChallenge || dailyLoading ? (
                <div className={`${card} p-10 text-center`}>
                  {dailyLoading
                    ? <><Sparkles size={36} className="text-violet-500 animate-pulse mx-auto mb-4"/><p className={dk?'text-slate-400':'text-slate-500'}>Crafting your challenge…</p></>
                    : <><Target size={44} className="text-violet-400 mx-auto mb-4 opacity-60"/>
                        <h3 className={`text-lg font-bold mb-2 ${dk?'text-white':'text-slate-800'}`}>No Challenge Yet</h3>
                        <p className={`text-sm mb-6 ${dk?'text-slate-400':'text-slate-500'}`}>Get a personalized 5-minute challenge for {subject} in {language}.</p>
                        <button onClick={fetchDaily} className="px-8 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold shadow-md transition-all hover:scale-105">
                          Get Today's Challenge
                        </button></>
                  }
                </div>
              ) : dailyDone ? (
                <div className={`${card} p-10 text-center`}>
                  <CheckCircle2 size={44} className="text-emerald-400 mx-auto mb-4"/>
                  <h3 className={`text-2xl font-bold mb-2 ${dk?'text-white':'text-slate-800'}`}>Challenge Complete!</h3>
                  <p className={`text-sm mb-1 ${dk?'text-slate-400':'text-slate-500'}`}>You earned <strong className="text-amber-400">+{dailyChallenge.xpReward} XP</strong> today</p>
                  <p className={`text-sm mb-6 ${dk?'text-slate-400':'text-slate-500'}`}>Come back tomorrow to keep your streak alive.</p>
                  <button onClick={fetchDaily} className={`px-6 py-2.5 rounded-xl font-bold border text-sm transition-all ${dk?'border-slate-700 text-slate-400 hover:bg-slate-800':'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                    Another Challenge
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className={`${card} p-6 md:p-8`}>
                    <div className="flex items-center justify-between mb-5">
                      <span className={`text-[11px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-lg ${dk?'bg-violet-900/40 text-violet-400 border border-violet-900/60':'bg-violet-50 text-violet-600 border border-violet-100'}`}>{dailyChallenge.type}</span>
                      <span className="flex items-center gap-1.5 text-sm font-bold text-amber-400"><Award size={15}/>+{dailyChallenge.xpReward} XP</span>
                    </div>
                    <h3 className={`text-xl font-bold mb-2 ${dk?'text-white':'text-slate-900'}`}>{dailyChallenge.title}</h3>
                    <p className={`text-sm mb-5 ${dk?'text-slate-400':'text-slate-500'}`}>{dailyChallenge.description}</p>
                    <div className={`rounded-xl p-5 border mb-4 ${dk?'bg-slate-900/60 border-slate-700':'bg-slate-50 border-slate-200'}`}>
                      <div className={`prose prose-sm max-w-none ${dk?'prose-invert':'prose-slate'}`}><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{dailyChallenge.content}</ReactMarkdown></div>
                    </div>
                    <button onClick={()=>setShowSolution(p=>!p)}
                      className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg mb-4 transition-colors ${dk?'text-slate-400 hover:bg-slate-800':'text-slate-500 hover:bg-slate-100'}`}>
                      {showSolution?<EyeOff size={13}/>:<Eye size={13}/>}
                      {showSolution?'Hide':'Show'} Hint & Solution
                      <ChevronDown size={12} className={`transition-transform ${showSolution?'rotate-180':''}`}/>
                    </button>
                    {showSolution && (
                      <div className="space-y-3 animate-in slide-in-from-bottom-2">
                        {dailyChallenge.hint && <div className={`p-4 rounded-xl border text-sm ${dk?'bg-amber-900/10 border-amber-700/30 text-amber-200':'bg-amber-50 border-amber-200 text-amber-800'}`}><strong>Hint: </strong>{dailyChallenge.hint}</div>}
                        {dailyChallenge.solution && (
                          <div className={`p-4 rounded-xl border text-sm ${dk?'bg-emerald-900/10 border-emerald-700/30':'bg-emerald-50 border-emerald-200'}`}>
                            <strong className={dk?'text-emerald-400':'text-emerald-700'}>Solution</strong>
                            <div className={`mt-2 prose prose-sm max-w-none ${dk?'prose-invert text-emerald-100':'text-emerald-900'}`}><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{dailyChallenge.solution}</ReactMarkdown></div>
                          </div>
                        )}
                      </div>
                    )}
                    <button onClick={()=>{setDailyDone(true);addXp(dailyChallenge?.xpReward||75);}}
                      className="w-full mt-2 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm shadow-md transition-all hover:scale-[1.01] flex items-center justify-center gap-2">
                      <CheckCircle2 size={16}/> Mark as Complete · +{dailyChallenge.xpReward} XP
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══ QUIZ ═══ */}
        {activePanel==='quiz' && (
          <div className={panelWrap}>
            <div className={`${panelInner} max-w-2xl`}>
              <PanelHeader icon={ClipboardCheck} title="Quiz Mode"
                subtitle="Context-aware quiz · 25 XP per correct answer · with explanations"
                action={<button onClick={doQuiz} disabled={genQuiz} className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold disabled:opacity-40 transition-colors">{genQuiz?'Generating…':'New Quiz'}</button>}/>

              {genQuiz && <div className="py-20 text-center"><Sparkles size={28} className="text-violet-500 animate-pulse mx-auto mb-3"/><p className={dk?'text-slate-400':'text-slate-500'}>Generating 5 questions in {language}…</p></div>}
              {!genQuiz && quizError && <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm mb-4">⚠️ {quizError}</div>}
              {!genQuiz && quizQs.length===0 && <EmptyState icon={ClipboardCheck} title="No quiz yet" desc="Click 'New Quiz' above to generate questions based on your session"/>}

              {!genQuiz && quizQs.length>0 && (
                <div className="space-y-4">
                  {quizDone && (
                    <div className={`p-6 rounded-2xl border text-center ${quizScore>=3?(dk?'bg-emerald-900/20 border-emerald-700/30':'bg-emerald-50 border-emerald-200'):(dk?'bg-red-900/20 border-red-700/30':'bg-red-50 border-red-200')}`}>
                      <p className={`text-5xl font-black mb-1 ${quizScore>=3?'text-emerald-500':'text-red-400'}`}>{quizScore}/{quizQs.length}</p>
                      <p className={`font-semibold ${dk?'text-slate-300':'text-slate-600'}`}>{quizScore===quizQs.length?'Perfect Score!':quizScore>=3?'Great Work!':'Keep Studying!'}</p>
                      {quizScore>0 && <p className="text-sm text-amber-400 font-bold mt-1 flex items-center justify-center gap-1"><Award size={13}/>+{quizScore*25} XP earned</p>}
                      <button onClick={doQuiz} className="mt-4 px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold text-sm transition-colors">Try Again</button>
                    </div>
                  )}
                  {quizQs.map((q,i)=>(
                    <QuizCard key={i} q={q} i={i} answer={quizAns[i]} submitted={quizDone}
                      onSelect={(idx,l)=>setQuizAns(p=>({...p,[idx]:l}))}
                      onReport={reportQuizItem} reported={Boolean(reportedQuiz[i])} dk={dk}/>
                  ))}
                  {!quizDone && (
                    <button onClick={submitQuiz} disabled={Object.keys(quizAns).length<quizQs.length}
                      className="w-full py-4 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-base shadow-lg disabled:opacity-30 disabled:cursor-not-allowed transition-all">
                      Submit Answers
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══ BOOKMARKS ═══ */}
        {activePanel==='bookmarks' && (
          <div className={panelWrap}>
            <div className={panelInner}>
              <PanelHeader icon={BookMarked} title="Saved Explanations"
                subtitle={`${bookmarks.length} saved · click the star icon on any AI response to save it`}/>
              {!bookmarks.length
                ? <EmptyState icon={Star} title="Nothing saved yet" desc="Star any AI message during a chat to bookmark it here"/>
                : <div className="space-y-4">
                    {bookmarks.map((b,i)=>(
                      <div key={i} className={`${card} p-5`}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-violet-400 uppercase tracking-wider">{b.subject}</span>
                            <span className={`text-[11px] ${dk?'text-slate-400':'text-slate-500'}`}>{b.language} · {b.date}</span>
                          </div>
                          <button onClick={()=>setBookmarks(p=>p.filter((_,j)=>j!==i))} className="text-slate-500 hover:text-red-400 transition-colors p-1"><X size={14}/></button>
                        </div>
                        <div className={`prose prose-sm max-w-none ${dk?'prose-invert':'prose-slate'}`}><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{b.content}</ReactMarkdown></div>
                      </div>
                    ))}
                  </div>
              }
            </div>
          </div>
        )}

        {/* ═══ SUMMARY ═══ */}
        {activePanel==='summary' && (
          <div className={panelWrap}>
            <div className={panelInner}>
              <PanelHeader icon={FileText} title="Session Summary"
                subtitle="AI-generated structured revision notes from your session"
                action={<BackBtn onClick={()=>setActivePanel('chat')}/>}/>
              {summarizing
                ? <div className="py-20 text-center"><Sparkles size={28} className="text-violet-500 animate-pulse mx-auto mb-3"/><p className={dk?'text-slate-400':'text-slate-500'}>Generating revision notes…</p></div>
                : summary
                  ? <div className={`${card} p-6 md:p-8`}>
                      <div className={`prose prose-sm md:prose-base max-w-none ${dk?'prose-invert':'prose-slate'}`}><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{summary}</ReactMarkdown></div>
                      <button onClick={download} className="mt-6 flex items-center gap-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-sm rounded-xl font-bold shadow-md transition-colors">
                        <Download size={15}/> Download Notes
                      </button>
                    </div>
                  : <EmptyState icon={FileText} title="No summary yet" desc="Click 'Notes' in the sidebar after a conversation to generate revision notes"/>
              }
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
