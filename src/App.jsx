import React, { useState, useEffect } from 'react';
import {
  Shield,
  Star,
  Search,
  RefreshCw,
  Loader2,
  AlertTriangle,
  Archive,
  Home,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'cves', emoji: '🛡️', name: 'CVEs recientes' },
  { id: 'brechas', emoji: '🕵️', name: 'Brechas de datos' },
  { id: 'malware', emoji: '🦠', name: 'Malware nuevo' },
  { id: 'latam', emoji: '🌎', name: 'Ataques a Latinoamérica' },
  { id: 'general', emoji: '🔐', name: 'Seguridad general' },
];

const CRIT_ORDER = { crítico: 0, alto: 1, medio: 2, bajo: 3 };
const CRIT_STYLES = {
  bajo: { border: 'border-emerald-500', badge: 'bg-emerald-600 text-white' },
  medio: { border: 'border-yellow-500', badge: 'bg-yellow-500 text-black' },
  alto: { border: 'border-orange-500', badge: 'bg-orange-600 text-white' },
  crítico: { border: 'border-red-500', badge: 'bg-red-600 text-white' },
};

function crit(nivel) {
  return CRIT_STYLES[(nivel || '').toLowerCase()] || CRIT_STYLES.medio;
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function extractJson(raw, wantArray) {
  const openChar = wantArray ? '[' : '{';
  const closeChar = wantArray ? ']' : '}';
  const start = raw.indexOf(openChar);
  const end = raw.lastIndexOf(closeChar);
  if (start === -1 || end === -1) throw new Error('no-json');
  return JSON.parse(raw.slice(start, end + 1));
}

async function callClaude({ prompt, useSearch }) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!apiKey) {
    const err = new Error('missing-key');
    err.kind = 'auth';
    throw err;
  }

  const body = {
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    messages: [{ role: 'user', content: prompt }],
  };
  if (useSearch) {
    body.tools = [{ type: 'web_search_20250305', name: 'web_search' }];
  }

  let response;
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
  } catch {
    const err = new Error('network');
    err.kind = 'network';
    throw err;
  }

  if (!response.ok) {
    const err = new Error('http');
    err.kind = response.status === 401 || response.status === 403 ? 'auth' : 'http';
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const textBlocks = data.content.filter((b) => b.type === 'text');
  return textBlocks.map((b) => b.text).join('\n').trim();
}

async function fetchCategoryNews(category) {
  const prompt = `Search the web for the latest real cybersecurity news and threat intelligence relevant to this category: "${category.name}".

Find exactly 3 real, current, relevant items (actual news from the last few days, with real sources).

Return ONLY a JSON array, no markdown, no extra text, with this exact shape:
[
  {"title": "...", "source": "...", "url": "...", "summary": "one sentence summary in Spanish", "criticality": "bajo|medio|alto|crítico", "hoursAgo": 12}
]`;

  const raw = await callClaude({ prompt, useSearch: true });
  return extractJson(raw, true);
}

async function fetchBriefing(allArticles) {
  const digest = allArticles
    .map((a) => `- [${a.categoryName}] ${a.title} (${a.criticality}): ${a.summary}`)
    .join('\n');

  const prompt = `Sos un analista senior de threat intelligence. Acá tenés los titulares de hoy:

${digest}

Elegí los 3 MÁS críticos de todos, y para cada uno explicá en una frase por qué importa (why it matters) y si hay contraste entre fuentes o cobertura repetida en varias categorías.

Devolvé ÚNICAMENTE un JSON array, sin texto adicional:
[
  {"title": "...", "category": "...", "whyItMatters": "...", "criticality": "bajo|medio|alto|crítico"}
]`;

  const raw = await callClaude({ prompt, useSearch: false });
  return extractJson(raw, true);
}

export default function App() {
  const [tab, setTab] = useState('today');
  const [articlesByCategory, setArticlesByCategory] = useState({});
  const [loadingCategory, setLoadingCategory] = useState({});
  const [activeFilter, setActiveFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [savedIds, setSavedIds] = useState(new Set());
  const [briefing, setBriefing] = useState(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [archiveDates, setArchiveDates] = useState([]);
  const [archiveDate, setArchiveDate] = useState(null);
  const [archiveArticles, setArchiveArticles] = useState([]);
  const [globalError, setGlobalError] = useState('');
  const [savedArticles, setSavedArticles] = useState([]);

  const allArticles = Object.entries(articlesByCategory).flatMap(([catId, items]) =>
    (items || []).map((a) => ({ ...a, categoryId: catId }))
  );

  useEffect(() => {
    loadSavedIds();
    loadTodayFromCacheOrFetch();
  }, []);

  useEffect(() => {
    if (tab !== 'saved') return;
    (async () => {
      try {
        const result = await window.storage.list('saved:');
        const items = await Promise.all(
          (result?.keys || []).map(async (k) => {
            const r = await window.storage.get(k);
            return JSON.parse(r.value);
          })
        );
        setSavedArticles(items);
      } catch {
        setSavedArticles([]);
      }
    })();
  }, [tab, savedIds]);

  async function loadSavedIds() {
    try {
      const result = await window.storage.list('saved:');
      setSavedIds(new Set((result?.keys || []).map((k) => k.replace('saved:', ''))));
    } catch {
      setSavedIds(new Set());
    }
  }

  async function loadTodayFromCacheOrFetch() {
    const key = `articles:${todayKey()}`;
    try {
      const cached = await window.storage.get(key);
      if (cached) {
        const parsed = JSON.parse(cached.value);
        const ageMinutes = (Date.now() - parsed.savedAt) / 60000;
        if (ageMinutes < 20) {
          setArticlesByCategory(parsed.data);
          return;
        }
      }
    } catch {
      // sin cache, seguimos a fetch
    }
    fetchAllCategories();
  }

  async function fetchAllCategories() {
    setGlobalError('');
    CATEGORIES.forEach((c) => setLoadingCategory((prev) => ({ ...prev, [c.id]: true })));

    const results = await Promise.allSettled(CATEGORIES.map((c) => fetchCategoryNews(c)));

    const newData = {};
    const newErrors = {};
    results.forEach((res, i) => {
      const cat = CATEGORIES[i];
      if (res.status === 'fulfilled') {
        newData[cat.id] = res.value.map((item, idx) => ({
          ...item,
          id: `${cat.id}-${todayKey()}-${idx}`,
          categoryId: cat.id,
          categoryName: cat.name,
        }));
      } else {
        newErrors[cat.id] = res.reason;
      }
    });

    setArticlesByCategory(newData);
    CATEGORIES.forEach((c) => setLoadingCategory((prev) => ({ ...prev, [c.id]: false })));

    if (Object.keys(newData).length > 0) {
      try {
        await window.storage.set(
          `articles:${todayKey()}`,
          JSON.stringify({ savedAt: Date.now(), data: newData })
        );
      } catch {
        // no bloqueamos la UI si falla el cache
      }
    }

    if (Object.keys(newData).length === 0 && Object.keys(newErrors).length > 0) {
      const anyAuth = Object.values(newErrors).some((e) => e.kind === 'auth');
      setGlobalError(
        anyAuth
          ? 'Fallo de autenticación. Coloca tu API key de Anthropic en el archivo .env como VITE_ANTHROPIC_API_KEY=...'
          : 'No se pudo cargar ninguna categoría. Probá de nuevo en unos segundos.'
      );
    }
  }

  async function toggleSave(article) {
    const key = `saved:${article.id}`;
    const isSaved = savedIds.has(article.id);
    try {
      if (isSaved) {
        await window.storage.delete(key);
      } else {
        await window.storage.set(key, JSON.stringify(article));
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        isSaved ? next.delete(article.id) : next.add(article.id);
        return next;
      });
    } catch {
      // si falla el storage no rompemos la interacción visual
    }
  }

  async function runBriefing() {
    if (allArticles.length === 0) return;
    setBriefingLoading(true);
    try {
      const top3 = await fetchBriefing(allArticles);
      setBriefing(top3);
    } catch {
      setGlobalError('No se pudo generar el briefing de IA. Probá de nuevo.');
    } finally {
      setBriefingLoading(false);
    }
  }

  async function openArchive() {
    setTab('archive');
    try {
      const result = await window.storage.list('articles:');
      const dates = (result?.keys || [])
        .map((k) => k.replace('articles:', ''))
        .filter((d) => d !== todayKey())
        .sort()
        .reverse();
      setArchiveDates(dates);
    } catch {
      setArchiveDates([]);
    }
  }

  async function loadArchiveDate(date) {
    setArchiveDate(date);
    try {
      const cached = await window.storage.get(`articles:${date}`);
      const parsed = JSON.parse(cached.value);
      const flat = Object.entries(parsed.data).flatMap(([, items]) => items || []);
      setArchiveArticles(flat);
    } catch {
      setArchiveArticles([]);
    }
  }

  function filteredToday() {
    let list = allArticles;
    if (activeFilter !== 'all') list = list.filter((a) => a.categoryId === activeFilter);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((a) => a.title?.toLowerCase().includes(q) || a.summary?.toLowerCase().includes(q));
    }
    return list.sort((a, b) => (CRIT_ORDER[a.criticality?.toLowerCase()] ?? 9) - (CRIT_ORDER[b.criticality?.toLowerCase()] ?? 9));
  }

  return (
    <div className="min-h-screen bg-black text-zinc-100" style={{ fontFamily: 'Inter, sans-serif' }}>
      <div className="sticky top-0 z-10 bg-black border-b border-zinc-800 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="text-cyan-400" size={22} />
            <h1 className="font-bold text-sm tracking-wide" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              THREAT INTEL BRIEFING
            </h1>
          </div>
          <button
            onClick={fetchAllCategories}
            className="p-2 rounded-lg border border-zinc-800 hover:border-cyan-500 transition-colors"
            title="Actualizar"
          >
            <RefreshCw size={16} className="text-zinc-400" />
          </button>
        </div>
        <div className="max-w-4xl mx-auto flex gap-1 mt-3">
          {[
            { id: 'today', label: 'Today', icon: Home, action: () => setTab('today') },
            { id: 'archive', label: 'Archive', icon: Archive, action: openArchive },
            { id: 'saved', label: 'Saved', icon: Bookmark, action: () => setTab('saved') },
          ].map((t) => (
            <button
              key={t.id}
              onClick={t.action}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                tab === t.id ? 'bg-cyan-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              <t.icon size={13} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4">
        {globalError && (
          <div className="mb-4 p-3 rounded-lg border border-orange-800 bg-orange-950/40 flex gap-2 text-sm text-orange-200">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" /> {globalError}
          </div>
        )}

        {tab === 'today' && (
          <>
            <div className="relative mb-3">
              <Search size={15} className="absolute left-3 top-2.5 text-zinc-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar en los titulares..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  activeFilter === 'all' ? 'bg-cyan-600' : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                Todas ({allArticles.length})
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveFilter(c.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    activeFilter === c.id ? 'bg-cyan-600' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {c.emoji} {c.name} ({(articlesByCategory[c.id] || []).length})
                </button>
              ))}
            </div>

            <button
              onClick={runBriefing}
              disabled={briefingLoading || allArticles.length === 0}
              className="flex items-center gap-2 px-4 py-2 mb-4 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 text-black text-sm font-semibold disabled:opacity-40"
            >
              {briefingLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
              Generar Briefing de Hoy
            </button>

            {briefing && (
              <div className="grid md:grid-cols-3 gap-3 mb-6">
                {briefing.map((item, i) => {
                  const s = crit(item.criticality);
                  return (
                    <div key={i} className={`p-3 rounded-lg bg-zinc-900 border-l-4 ${s.border}`}>
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono uppercase font-bold ${s.badge}`}>{item.criticality}</span>
                      <h3 className="text-sm font-semibold mt-1">{item.title}</h3>
                      <p className="text-xs text-zinc-400 mt-1">{item.whyItMatters}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-2 mb-4">
              {CATEGORIES.filter((c) => loadingCategory[c.id]).map((c) => (
                <span key={c.id} className="flex items-center gap-1 text-xs text-zinc-500">
                  <Loader2 size={12} className="animate-spin" /> {c.emoji} {c.name}
                </span>
              ))}
            </div>

            <div className="space-y-3">
              {filteredToday().map((a, i, arr) => {
                const s = crit(a.criticality);
                const isLead = i === 0 || arr[i - 1]?.categoryId !== a.categoryId;
                return (
                  <div key={a.id} className={`p-4 rounded-lg bg-zinc-900 border-l-4 ${s.border} ${isLead ? 'py-5' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono uppercase font-bold ${s.badge}`}>{a.criticality}</span>
                          <span className="text-xs text-zinc-600">·</span>
                          <span className="text-xs text-zinc-500">{a.source}</span>
                          <span className="text-xs text-zinc-600">·</span>
                          <span className="text-xs text-zinc-500">hace {a.hoursAgo}h</span>
                        </div>
                        <h3 className={`font-semibold ${isLead ? 'text-base' : 'text-sm'}`}>{a.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{a.summary}</p>
                        {a.url && (
                          <a href={a.url} target="_blank" rel="noreferrer" className="text-xs text-cyan-400 mt-1 inline-block">
                            Ver fuente →
                          </a>
                        )}
                      </div>
                      <button onClick={() => toggleSave(a)} className="shrink-0">
                        <Star size={16} className={savedIds.has(a.id) ? 'fill-yellow-400 text-yellow-400' : 'text-zinc-600'} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredToday().length === 0 && Object.values(loadingCategory).every((v) => !v) && (
                <p className="text-center text-zinc-600 text-sm py-8">Sin resultados todavía.</p>
              )}
            </div>
          </>
        )}

        {tab === 'archive' && (
          <div>
            {!archiveDate ? (
              <div className="space-y-2">
                <p className="text-sm text-zinc-500 mb-2">Días anteriores guardados:</p>
                {archiveDates.length === 0 && <p className="text-zinc-600 text-sm">Todavía no hay archivo.</p>}
                {archiveDates.map((d) => (
                  <button
                    key={d}
                    onClick={() => loadArchiveDate(d)}
                    className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-sm"
                  >
                    {d} <ChevronRight size={14} />
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <button onClick={() => setArchiveDate(null)} className="flex items-center gap-1 text-sm text-zinc-400 mb-3">
                  <ChevronLeft size={14} /> Volver
                </button>
                <p className="text-xs text-zinc-500 mb-3 font-mono">{archiveDate}</p>
                <div className="space-y-3">
                  {archiveArticles.map((a) => {
                    const s = crit(a.criticality);
                    return (
                      <div key={a.id} className={`p-3 rounded-lg bg-zinc-900 border-l-4 ${s.border}`}>
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono uppercase font-bold ${s.badge}`}>{a.criticality}</span>
                        <h3 className="text-sm font-semibold mt-1">{a.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{a.summary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'saved' && (
          <div className="space-y-3">
            {savedArticles.length === 0 && <p className="text-center text-zinc-600 text-sm py-8">No guardaste nada todavía.</p>}
            {savedArticles.map((a) => {
              const s = crit(a.criticality);
              return (
                <div key={a.id} className={`p-4 rounded-lg bg-zinc-900 border-l-4 ${s.border} flex justify-between gap-3`}>
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono uppercase font-bold ${s.badge}`}>{a.criticality}</span>
                    <h3 className="text-sm font-semibold mt-1">{a.title}</h3>
                    <p className="text-xs text-zinc-400 mt-1">{a.summary}</p>
                  </div>
                  <button onClick={() => toggleSave(a)}>
                    <Star size={16} className="fill-yellow-400 text-yellow-400" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
