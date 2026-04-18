import { useState, useRef, useEffect } from "react";

// ── Persistence ───────────────────────────────────────────────────────────────
const HISTORY_KEY = "contextops_history";
const HISTORY_MAX = 20;

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]"); }
  catch { return []; }
}
function addToHistory(q, prev) {
  const next = [q, ...prev.filter((h) => h !== q)].slice(0, HISTORY_MAX);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const SOURCES    = ["jira", "confluence"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const STATUSES   = ["Open", "In Progress", "To Do", "Done", "Closed", "Resolved"];

const SUGGESTIONS = [
  "How is overtime calculated for split shifts?",
  "EU rest period compliance rules",
  "Steps to run demand-based auto scheduling",
  "How to onboard a new tenant",
];

function bodyText(text = "") {
  const sep = text.indexOf("\n\n");
  return sep >= 0 ? text.slice(sep + 2).trim() : text;
}

// ── Theme ─────────────────────────────────────────────────────────────────────
function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("contextops_theme");
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("contextops_theme", dark ? "dark" : "light");
  }, [dark]);
  return [dark, setDark];
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const SunIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
  </svg>
);
const MoonIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
  </svg>
);
const SearchIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none">
    <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M13 13l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);
const SendIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
  </svg>
);
const SparkleIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
  </svg>
);
const ClockIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 shrink-0">
    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.4"/>
    <path d="M8 5v3.5l2 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const ChevronIcon = ({ open }) => (
  <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} viewBox="0 0 12 12" fill="none">
    <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);
const WarnIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4 shrink-0">
    <path d="M8 1a7 7 0 100 14A7 7 0 008 1zm0 3.5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 018 4.5zm0 7a1 1 0 110-2 1 1 0 010 2z"/>
  </svg>
);
const UserIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd"/>
  </svg>
);

// ── ScoreBar ──────────────────────────────────────────────────────────────────
function ScoreBar({ value = 0 }) {
  const pct = Math.min(100, Math.round(value * 100));
  const barColor =
    pct >= 60 ? "bg-emerald-400" :
    pct >= 35 ? "bg-amber-400"   :
                "bg-[#D4C9C0] dark:bg-[#484848]";
  return (
    <div className="flex items-center gap-1.5" title={`Score: ${value.toFixed(3)}`}>
      <div className="w-12 h-1.5 rounded-full bg-[#EDE9E4] dark:bg-[#383838] overflow-hidden">
        <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] font-medium tabular-nums text-[#9B8B7E] dark:text-[#8E8EA0] w-6 text-right">{pct}%</span>
    </div>
  );
}

// ── MetaCheckbox ──────────────────────────────────────────────────────────────
function MetaCheckbox({ label, checked, onChange }) {
  return (
    <label className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer select-none text-xs transition-colors
      ${checked ? "text-[#1A1510] dark:text-[#ECECEC]" : "text-[#9B8B7E] dark:text-[#8E8EA0] hover:bg-[#F5F2EE] dark:hover:bg-[#2A2A2A]"}`}>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span className={`w-3.5 h-3.5 rounded shrink-0 border flex items-center justify-center transition-all
        ${checked ? "bg-[#DA7756] border-[#DA7756]" : "border-[#D4C9C0] dark:border-[#484848] bg-white dark:bg-[#2F2F2F]"}`}>
        {checked && (
          <svg viewBox="0 0 10 8" fill="none" className="w-2.5">
            <path d="M1 3.5l3 3 5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </span>
      {label}
    </label>
  );
}

// ── Chunk card ────────────────────────────────────────────────────────────────
function Chunk({ chunk, index, visible }) {
  const [open, setOpen] = useState(false);
  const isJira = chunk.source === "jira";
  return (
    <div
      className={`chunk-enter ${visible ? "chunk-visible" : ""} bg-white dark:bg-[#2F2F2F] border border-[#E8E4DC] dark:border-[#484848] rounded-xl mb-2 overflow-hidden hover:border-[#F0C4B6] dark:hover:border-[#DA7756]/40 hover:shadow-sm transition-all`}
      style={{ transitionDelay: `${index * 55}ms` }}
    >
      <button className="w-full flex items-center justify-between px-3.5 py-3 text-left" onClick={() => setOpen((o) => !o)}>
        <div className="flex items-center gap-2 min-w-0">
          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide uppercase shrink-0
            ${isJira
              ? "bg-blue-50 dark:bg-[#1E3A5F]/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50"
              : "bg-emerald-50 dark:bg-[#14532D]/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
            }`}>
            {chunk.source}
          </span>
          <span className="text-xs text-[#9B8B7E] dark:text-[#8E8EA0] truncate max-w-[100px]">{chunk.ref}</span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <ScoreBar value={chunk.crossScore || chunk.semanticScore || 0} />
          <span className="text-[#D4C9C0] dark:text-[#484848]"><ChevronIcon open={open} /></span>
        </div>
      </button>
      {open && (
        <div className="px-3.5 pb-3.5">
          <div className="border-t border-[#EDE9E4] dark:border-[#383838] pt-3">
            <p className="text-xs leading-relaxed text-[#6B5D52] dark:text-[#B4B4B4] font-mono whitespace-pre-wrap break-words bg-[#FAF9F7] dark:bg-[#212121] rounded-lg p-3">
              {bodyText(chunk.text)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Dots loader ───────────────────────────────────────────────────────────────
function Dots() {
  return (
    <div className="flex items-center gap-1">
      <span className="w-1.5 h-1.5 rounded-full bg-[#DA7756] dot-1" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#DA7756] dot-2" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#DA7756] dot-3" />
    </div>
  );
}

// ── SearchArea — shared between centered and bottom-pinned positions ──────────
function SearchArea({ query, setQuery, loading, explainOn, setExplainOn, histSuggestions,
  showHist, setShowHist, histIdx, setHistIdx, onRun, onKeyDown, inputRef, inactive = false }) {

  const ti = inactive ? -1 : 0;

  return (
    <div>
      <div className="relative">
        <div className={`flex items-center bg-white dark:bg-[#2F2F2F] border rounded-2xl px-4 shadow-sm transition-all duration-200
          ${showHist && histSuggestions.length > 0 && !inactive ? "rounded-b-none border-b-transparent" : ""}
          border-[#E8E4DC] dark:border-[#484848]
          focus-within:border-[#DA7756]
          focus-within:shadow-[0_0_0_3px_rgba(218,119,86,0.12)]`}>
          <span className="text-[#B4A89E] dark:text-[#8E8EA0] shrink-0 mr-3"><SearchIcon /></span>
          <input
            ref={inputRef}
            tabIndex={ti}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setHistIdx(-1); }}
            onFocus={() => { if (!inactive) setShowHist(true); }}
            onBlur={() => setTimeout(() => setShowHist(false), 150)}
            onKeyDown={onKeyDown}
            placeholder="Ask anything about your knowledge base…"
            className="flex-1 border-none outline-none bg-transparent text-sm text-[#1A1510] dark:text-[#ECECEC] placeholder:text-[#B4A89E] dark:placeholder:text-[#8E8EA0] py-3.5"
          />
          <button
            onClick={() => onRun()}
            disabled={loading || inactive}
            tabIndex={ti}
            className="shrink-0 ml-2 flex items-center justify-center w-9 h-9 bg-[#DA7756] hover:bg-[#C8604A] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-colors"
          >
            {loading
              ? <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              : <SendIcon />
            }
          </button>
        </div>

        {/* History dropdown */}
        {showHist && !inactive && histSuggestions.length > 0 && (
          <ul className="absolute top-full left-0 right-0 z-50 bg-white dark:bg-[#2F2F2F] border border-t-0 border-[#E8E4DC] dark:border-[#484848] rounded-b-2xl shadow-lg overflow-hidden max-h-60 overflow-y-auto">
            {histSuggestions.map((h, i) => (
              <li
                key={h}
                onMouseDown={() => { setQuery(h); onRun(h); }}
                className={`flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer border-b last:border-b-0 border-[#EDE9E4] dark:border-[#383838] transition-colors
                  ${i === histIdx
                    ? "bg-[#FEF5F2] dark:bg-[#DA7756]/10 text-[#C04F35] dark:text-[#DA7756]"
                    : "text-[#1A1510] dark:text-[#ECECEC] hover:bg-[#FAF9F7] dark:hover:bg-[#383838]"
                  }`}
              >
                <span className="text-[#B4A89E] dark:text-[#8E8EA0]"><ClockIcon /></span>
                {h}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Explain toggle */}
      <div className="mt-3">
        <button
          onClick={() => setExplainOn((v) => !v)}
          tabIndex={ti}
          aria-pressed={explainOn}
          className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all
            ${explainOn
              ? "bg-[#FEF5F2] dark:bg-[#DA7756]/10 border-[#F0C4B6] dark:border-[#DA7756]/30 text-[#C04F35] dark:text-[#DA7756]"
              : "bg-white dark:bg-[#2F2F2F] border-[#E8E4DC] dark:border-[#484848] text-[#9B8B7E] dark:text-[#8E8EA0] hover:border-[#D4C9C0] dark:hover:border-[#585858]"
            }`}
        >
          <span className={`relative inline-flex h-4 w-7 items-center rounded-full shrink-0 transition-colors ${explainOn ? "bg-[#DA7756]" : "bg-[#E8E4DC] dark:bg-[#484848]"}`}>
            <span className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform duration-200 ${explainOn ? "translate-x-3.5" : "translate-x-0.5"}`} />
          </span>
          Explain
          <span className="text-[11px] font-normal text-[#B4A89E] dark:text-[#8E8EA0]">
            {explainOn ? "AI will synthesise an answer" : "Returns matched chunks only"}
          </span>
        </button>
      </div>
    </div>
  );
}

// ── FilterSidebar ─────────────────────────────────────────────────────────────
function FilterSidebar({ srcFilter, toggleSource, metaFilter, toggleMeta }) {
  return (
    <aside className="w-56 shrink-0 bg-white dark:bg-[#171717] border-r border-[#E8E4DC] dark:border-[#383838] flex flex-col overflow-y-auto">

      {/* Filter Sources */}
      <div className="px-4 pt-5 pb-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9B8B7E] dark:text-[#8E8EA0] mb-3">Filter Sources</p>
        <div className="space-y-1.5">
          {SOURCES.map((src) => (
            <label key={src} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer select-none transition-all duration-150
              ${srcFilter[src]
                ? "bg-[#FEF5F2] dark:bg-[#DA7756]/10 border-[#F0C4B6] dark:border-[#DA7756]/30 text-[#C04F35] dark:text-[#DA7756]"
                : "bg-[#FAF9F7] dark:bg-[#2A2A2A] border-[#E8E4DC] dark:border-[#383838] text-[#9B8B7E] dark:text-[#8E8EA0] opacity-60"
              }`}>
              <input type="checkbox" checked={srcFilter[src]} onChange={() => toggleSource(src)} className="sr-only" />
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                src === "jira"
                  ? srcFilter[src] ? "bg-blue-500" : "bg-[#D4C9C0] dark:bg-[#484848]"
                  : srcFilter[src] ? "bg-emerald-500" : "bg-[#D4C9C0] dark:bg-[#484848]"
              }`} />
              <span className="flex-1 text-xs font-medium capitalize">{src}</span>
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                srcFilter[src]
                  ? "bg-[#F5C9B8]/40 dark:bg-[#DA7756]/20 text-[#C04F35] dark:text-[#DA7756]"
                  : "bg-[#EDE9E4] dark:bg-[#2A2A2A] text-[#9B8B7E] dark:text-[#8E8EA0]"
              }`}>
                {srcFilter[src] ? "On" : "Off"}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Jira Filters */}
      {srcFilter.jira && (
        <div className="px-4 pb-3">
          <div className="border-t border-[#EDE9E4] dark:border-[#303030] pt-4 mb-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-50 dark:bg-[#1E3A5F]/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50">Jira</span>
              <span className="text-[11px] font-semibold text-[#1A1510] dark:text-[#ECECEC]">Filters</span>
            </div>
            <p className="text-[10px] text-[#9B8B7E] dark:text-[#8E8EA0] mb-3">Pre-filter Jira results</p>

            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9B8B7E] dark:text-[#8E8EA0] mb-1.5">Priority</p>
            <div className="space-y-0.5 mb-3">
              {PRIORITIES.map((p) => (
                <MetaCheckbox key={p} label={p} checked={metaFilter.priority.includes(p)} onChange={() => toggleMeta("priority", p)} />
              ))}
            </div>

            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9B8B7E] dark:text-[#8E8EA0] mb-1.5">Status</p>
            <div className="space-y-0.5">
              {STATUSES.map((s) => (
                <MetaCheckbox key={s} label={s} checked={metaFilter.status.includes(s)} onChange={() => toggleMeta("status", s)} />
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex-1" />
      <div className="border-t border-[#EDE9E4] dark:border-[#303030] mx-4" />

      {/* Engine Stats */}
      <div className="px-4 py-4 shrink-0">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#9B8B7E] dark:text-[#8E8EA0] mb-3">Engine</p>
        <div className="space-y-2">
          {[["Fusion","RRF"],["Weights","Adaptive"],["Re-rank","Cross-enc"],["Diversity","MMR"],["Embed","MiniLM"]].map(([label, val]) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-[11px] text-[#9B8B7E] dark:text-[#8E8EA0]">{label}</span>
              <span className="text-[11px] font-medium text-[#6B5D52] dark:text-[#B4B4B4] bg-[#F5F2EE] dark:bg-[#2A2A2A] px-2 py-0.5 rounded-md">{val}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [dark, setDark] = useTheme();

  const [hasSearched, setHasSearched]   = useState(false);
  const [explainOn, setExplainOn]       = useState(false);
  const [query, setQuery]               = useState("");
  const [loading, setLoading]           = useState(false);
  const [result, setResult]             = useState(null);
  const [lowConfidence, setLowConf]     = useState(false);
  const [error, setError]               = useState(null);
  const [visible, setVisible]           = useState(false);
  const [srcFilter, setSrcFilter]       = useState({ jira: true, confluence: true });
  const [metaFilter, setMetaFilter]     = useState({ priority: [], status: [] });
  const [history, setHistory]           = useState([]);
  const [showHist, setShowHist]         = useState(false);
  const [histIdx, setHistIdx]           = useState(-1);

  const centerInputRef = useRef(null);
  const bottomInputRef = useRef(null);
  const resultsEndRef  = useRef(null);

  useEffect(() => { setHistory(loadHistory()); }, []);

  const histSuggestions = (
    query.trim()
      ? history.filter((h) => h.toLowerCase().includes(query.toLowerCase()))
      : history
  ).slice(0, 8);

  function toggleSource(src) { setSrcFilter((f) => ({ ...f, [src]: !f[src] })); }

  function toggleMeta(key, value) {
    setMetaFilter((f) => {
      const active = f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value];
      return { ...f, [key]: active };
    });
  }

  async function handleRun(q = query) {
    const trimmed = (typeof q === "string" ? q : query).trim();
    if (!trimmed) return;
    setShowHist(false);
    setHistIdx(-1);
    setHistory((prev) => addToHistory(trimmed, prev));
    setLoading(true);
    setResult(null);
    setLowConf(false);
    setError(null);
    setVisible(false);
    if (!hasSearched) setHasSearched(true);

    try {
      const mode = explainOn ? "explain" : "search";
      const res  = await fetch(`/api/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmed,
          k: 5,
          filters: {
            ...(metaFilter.priority.length && { priority: metaFilter.priority }),
            ...(metaFilter.status.length   && { status:   metaFilter.status }),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setResult(data);
      setLowConf(data.lowConfidence ?? false);
      setTimeout(() => setVisible(true), 40);
      setTimeout(() => resultsEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleInputKeyDown(e) {
    if (showHist && histSuggestions.length > 0) {
      if (e.key === "ArrowDown") { e.preventDefault(); setHistIdx((i) => Math.min(i + 1, histSuggestions.length - 1)); return; }
      if (e.key === "ArrowUp")   { e.preventDefault(); setHistIdx((i) => Math.max(i - 1, -1)); return; }
      if (e.key === "Escape")    { setShowHist(false); setHistIdx(-1); return; }
      if (e.key === "Enter" && histIdx >= 0) {
        const sel = histSuggestions[histIdx];
        setQuery(sel);
        handleRun(sel);
        return;
      }
    }
    if (e.key === "Enter") handleRun();
  }

  const allChunks = result?.chunks ?? [];
  const filtered  = allChunks.filter((c) => srcFilter[c.source] !== false);
  const hasResult = result !== null && !loading;

  const searchAreaProps = {
    query, setQuery, loading, explainOn, setExplainOn,
    histSuggestions, showHist, setShowHist, histIdx, setHistIdx,
    onRun: handleRun, onKeyDown: handleInputKeyDown,
  };

  return (
    <div className="flex flex-col h-screen bg-[#FAF9F7] dark:bg-[#212121] text-[#1A1510] dark:text-[#ECECEC] overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* ── Header — always visible ──────────────────────────────────────── */}
      <header className="shrink-0 h-14 flex items-center justify-between px-6 bg-white dark:bg-[#171717] border-b border-[#E8E4DC] dark:border-[#383838] z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#DA7756] to-[#C04F35] flex items-center justify-center text-white text-sm font-bold shadow-sm select-none">
            R
          </div>
          <span className="text-[15px] font-semibold text-[#1A1510] dark:text-[#ECECEC] tracking-tight">RAGify</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="w-8 h-8 rounded-full bg-[#F5F2EE] dark:bg-[#2A2A2A] flex items-center justify-center text-[#9B8B7E] dark:text-[#8E8EA0] hover:bg-[#EDE9E4] dark:hover:bg-[#383838] transition-colors"
            aria-label="User"
          >
            <UserIcon />
          </button>
          <button
            onClick={() => setDark((d) => !d)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9B8B7E] dark:text-[#8E8EA0] hover:bg-[#F5F2EE] dark:hover:bg-[#2A2A2A] hover:text-[#6B5D52] dark:hover:text-[#ECECEC] transition-colors"
            aria-label="Toggle theme"
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">

        {/* ── PRE-SEARCH: centered welcome + search ─────────────────────── */}
        <div
          aria-hidden={hasSearched}
          className={`absolute inset-0 flex items-center justify-center px-6 transition-all duration-500 ease-in-out
            ${hasSearched ? "opacity-0 pointer-events-none -translate-y-8" : "opacity-100 translate-y-0"}`}
        >
          <div className="w-full max-w-2xl">
            {/* Welcome */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#DA7756] to-[#C04F35] flex items-center justify-center text-white text-3xl font-bold shadow-md mx-auto mb-5 select-none">
                R
              </div>
              <h1 className="text-2xl font-semibold text-[#1A1510] dark:text-[#ECECEC] mb-2">
                What can I help you find?
              </h1>
              <p className="text-sm text-[#9B8B7E] dark:text-[#8E8EA0]">
                Search across Jira and Confluence with AI-powered hybrid retrieval
              </p>
            </div>

            {/* Search box */}
            <SearchArea {...searchAreaProps} inputRef={centerInputRef} inactive={hasSearched} />

            {/* Suggestion chips */}
            <div className="mt-5 flex flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  tabIndex={hasSearched ? -1 : 0}
                  onClick={() => { setQuery(s); handleRun(s); }}
                  className="px-3.5 py-1.5 text-xs rounded-full border border-[#E8E4DC] dark:border-[#383838] text-[#6B5D52] dark:text-[#B4B4B4] bg-white dark:bg-[#2F2F2F] hover:border-[#DA7756]/60 hover:text-[#DA7756] dark:hover:text-[#DA7756] transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── POST-SEARCH: sidebar + results + sources ──────────────────── */}
        <div
          aria-hidden={!hasSearched}
          className={`absolute inset-0 flex transition-all duration-500 ease-in-out
            ${hasSearched ? "opacity-100 translate-y-0" : "opacity-0 pointer-events-none translate-y-8"}`}
        >
          {/* Left filter sidebar */}
          <FilterSidebar srcFilter={srcFilter} toggleSource={toggleSource} metaFilter={metaFilter} toggleMeta={toggleMeta} />

          {/* Main: results scroll area + bottom-pinned search */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

            {/* Results scroll area */}
            <div className="flex-1 overflow-y-auto">
              <div className="px-8 py-6 max-w-2xl mx-auto">

                {/* Low confidence warning */}
                {lowConfidence && !loading && (
                  <div className="flex items-center gap-2.5 px-4 py-3 mb-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl text-amber-800 dark:text-amber-400 text-sm">
                    <WarnIcon />
                    Low confidence — results may not be relevant. Try rephrasing your query.
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2.5 px-4 py-3 mb-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 rounded-xl text-red-700 dark:text-red-400 text-sm">
                    <WarnIcon />
                    {error}
                  </div>
                )}

                {/* Loading */}
                {loading && (
                  <div className="flex items-center gap-3 py-4 mb-2">
                    <Dots />
                    <span className="text-sm text-[#9B8B7E] dark:text-[#8E8EA0]">
                      {explainOn ? "Generating answer…" : "Searching…"}
                    </span>
                  </div>
                )}

                {/* AI Answer */}
                {result?.answer && (
                  <div className={`mb-6 transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#DA7756] to-[#C04F35] flex items-center justify-center text-white shrink-0 shadow-sm mt-0.5">
                        <SparkleIcon />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-semibold text-[#1A1510] dark:text-[#ECECEC]">AI Assistant</span>
                          <span className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                            RAG Active
                          </span>
                        </div>
                        <div className="bg-white dark:bg-[#2F2F2F] border border-[#E8E4DC] dark:border-[#484848] rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm">
                          <p className="text-sm leading-relaxed text-[#3D3028] dark:text-[#ECECEC]">{result.answer}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Top match preview (search mode) */}
                {!result?.answer && filtered.length > 0 && (
                  <div className={`mb-6 transition-all duration-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
                    <div className="bg-white dark:bg-[#2F2F2F] border border-[#E8E4DC] dark:border-[#484848] rounded-2xl px-5 py-4 shadow-sm">
                      <div className="flex items-center gap-2 mb-2.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#DA7756]">Top Match</span>
                        <span className="text-[#D4C9C0] dark:text-[#484848]">·</span>
                        <span className="text-xs font-medium text-[#9B8B7E] dark:text-[#8E8EA0]">{filtered[0].ref}</span>
                      </div>
                      <p className="text-sm leading-relaxed text-[#3D3028] dark:text-[#ECECEC]">{bodyText(filtered[0].text)}</p>
                    </div>
                  </div>
                )}

                {/* No results */}
                {hasResult && filtered.length === 0 && (
                  <div className="py-12 text-center">
                    <p className="text-sm text-[#9B8B7E] dark:text-[#8E8EA0]">No results for the active source filters.</p>
                    <p className="text-xs text-[#B4A89E] dark:text-[#686868] mt-1">Enable more sources or rephrase your query.</p>
                  </div>
                )}

                <div ref={resultsEndRef} />
              </div>
            </div>

            {/* ── Bottom-pinned search bar ───────────────────────────────── */}
            <div className="shrink-0 bg-white dark:bg-[#171717] border-t border-[#E8E4DC] dark:border-[#383838] px-8 py-4">
              <div className="max-w-2xl mx-auto">
                <SearchArea {...searchAreaProps} inputRef={bottomInputRef} inactive={!hasSearched} />
              </div>
            </div>
          </div>

          {/* Right sources panel */}
          <aside className="w-72 shrink-0 bg-[#F5F2EE] dark:bg-[#1A1A1A] border-l border-[#E8E4DC] dark:border-[#383838] flex flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-4 py-4 bg-white dark:bg-[#171717] border-b border-[#E8E4DC] dark:border-[#383838]">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#9B8B7E] dark:text-[#8E8EA0]">Sources</span>
              {filtered.length > 0 && (
                <span className="text-[11px] font-semibold bg-[#FEF5F2] dark:bg-[#DA7756]/10 text-[#C04F35] dark:text-[#DA7756] border border-[#F0C4B6] dark:border-[#DA7756]/30 px-2 py-0.5 rounded-full">
                  {filtered.length}
                </span>
              )}
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-3">
              {loading && <div className="flex justify-center py-12"><Dots /></div>}
              {filtered.map((c, i) => (
                <Chunk key={c.id} chunk={c} index={i} visible={visible} />
              ))}
              {hasResult && filtered.length === 0 && allChunks.length > 0 && (
                <p className="text-xs text-[#9B8B7E] dark:text-[#8E8EA0] text-center py-12">All sources filtered out</p>
              )}
              {hasResult && allChunks.length === 0 && (
                <p className="text-xs text-[#9B8B7E] dark:text-[#8E8EA0] text-center py-12">No chunks matched the query</p>
              )}
            </div>
          </aside>
        </div>

      </div>
    </div>
  );
}
