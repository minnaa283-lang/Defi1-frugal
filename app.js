/* =========================================================
   app.js — Frugal AI 2026 : Assistant Hybride Cloud + Hors-Ligne
   Aucune clé API ici : le Cloud passe par un proxy serveur
   (voir CONFIG.apiEndpoint dans index.html et proxy-example.js).
   Dépend de kb.js : STOP_WORDS, SYNONYMS, INTENTS, KB_DATA, I18N.
   ========================================================= */
(() => {
  "use strict";

  /* ---------------------------------------------------------
     1. Configuration, état, utilitaires
     --------------------------------------------------------- */
  const CONFIG = Object.assign({
    apiEndpoint: "",
    timeoutMs: 20000,
    historyTurns: 8,
    maxStoredMessages: 60,
    storageKey: "frugal.history.v1"
  }, window.FRUGAL_CONFIG || {});

  const LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
  const DEFAULT_SUGG = ["universite_gestion", "cin", "urgence", "emploi_stage"];
  const KB_BY_ID = Object.fromEntries(KB_DATA.map(i => [i.id, i]));

  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* quota / mode privé */ } },
    del(k) { try { localStorage.removeItem(k); } catch (_) { /* ignore */ } }
  };

  const state = {
    lang: LS.get("frugal.lang") || "fr",
    simulatedOffline: false,
    queryCount: 0,
    messages: [],
    persist: LS.get("frugal.persist") === "1",
    busy: false,
    abort: null,
    epoch: 0,
    cloudFails: 0,
    cloudBlockedUntil: 0,
    lastOnline: null,
    dirty: false,
    typingNode: null,
    auditSizes: null
  };
  if (!I18N[state.lang]) state.lang = "fr";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = (ms, signal) => new Promise(res => {
    if (!ms) return res();
    const id = setTimeout(res, ms);
    signal && signal.addEventListener("abort", () => { clearTimeout(id); res(); }, { once: true });
  });

  function t(key, vars) {
    let s = (I18N[state.lang] && I18N[state.lang][key]) ?? I18N.fr[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(v);
    return s;
  }

  function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach(c => c != null && n.append(c));
    return n;
  }

  const ICON_COPY = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const ICON_REGEN = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>';

  const fmtTime = ts => new Intl.DateTimeFormat(LOCALES[state.lang], { hour: "2-digit", minute: "2-digit" }).format(ts);

  /* ---------------------------------------------------------
     2. Rendu Markdown léger et sûr (échappe tout le HTML)
     --------------------------------------------------------- */
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function inlineMd(s) {
    return s
      .replace(/`([^`\n]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
  }

  function renderMarkdown(src) {
    const lines = String(src).replace(/\r\n?/g, "\n").split("\n");
    let html = "", list = null, para = [], i = 0;
    const flushPara = () => {
      if (para.length) { html += "<p>" + inlineMd(escapeHtml(para.join("\n"))).replace(/\n/g, "<br>") + "</p>"; para = []; }
    };
    const closeList = () => { if (list) { html += `</${list}>`; list = null; } };

    while (i < lines.length) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        flushPara(); closeList();
        const buf = []; i++;
        while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) buf.push(lines[i++]);
        i++;
        html += `<pre><code>${escapeHtml(buf.join("\n"))}</code></pre>`;
        continue;
      }
      const h = line.match(/^#{1,4}\s+(.*)$/);
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (h) { flushPara(); closeList(); html += `<h4>${inlineMd(escapeHtml(h[1]))}</h4>`; }
      else if (ul || ol) {
        flushPara();
        const kind = ul ? "ul" : "ol";
        if (list !== kind) { closeList(); html += `<${kind}>`; list = kind; }
        html += `<li>${inlineMd(escapeHtml((ul || ol)[1]))}</li>`;
      } else if (!line.trim()) { flushPara(); closeList(); }
      else { closeList(); para.push(line); }
      i++;
    }
    flushPara(); closeList();
    return html;
  }

  /* ---------------------------------------------------------
     3. Moteur local : normalisation, TF-IDF, règles, fuzzy
     --------------------------------------------------------- */
  function normalizeText(str) {
    return String(str)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const NSYN = {};
  Object.entries(SYNONYMS).forEach(([k, v]) => { NSYN[normalizeText(k)] = normalizeText(v); });
  const NSTOP = new Set(STOP_WORDS.map(normalizeText));

  function stem(w) {
    if (/^[a-z]+$/.test(w) && w.length > 4 && w.endsWith("s")) return w.slice(0, -1);
    if (/^[\u0600-\u06FF]+$/.test(w) && w.length > 4 && w.startsWith("ال")) return w.slice(2);
    return w;
  }
  const canon = w => { const a = NSYN[w] || w; const s = stem(a); return NSYN[s] || s; };

  function tokenize(str) {
    return normalizeText(str).split(" ")
      .filter(w => w && !NSTOP.has(w))
      .map(canon)
      .filter(w => w.length > 1 && !NSTOP.has(w));
  }

  // Index TF-IDF (les mots-clés comptent double pour renforcer leur poids)
  const docsTokens = KB_DATA.map(item =>
    tokenize([...item.keywords, ...item.keywords, item.fr.q, item.fr.a, item.en.q, item.en.a, item.ar.q, item.ar.a].join(" "))
  );
  const df = {};
  docsTokens.forEach(toks => new Set(toks).forEach(tk => { df[tk] = (df[tk] || 0) + 1; }));
  const idf = {};
  Object.keys(df).forEach(tk => { idf[tk] = Math.log((KB_DATA.length + 1) / (df[tk] + 1)) + 1; });
  const VOCAB = Object.keys(idf);

  const docVectors = docsTokens.map(toks => {
    const tf = {}; toks.forEach(tk => { tf[tk] = (tf[tk] || 0) + 1; });
    const vec = {}; let norm = 0;
    Object.keys(tf).forEach(tk => { const w = (tf[tk] / toks.length) * idf[tk]; vec[tk] = w; norm += w * w; });
    return { vec, norm: Math.sqrt(norm) };
  });
  const kwIndex = KB_DATA.map(item => Array.from(new Set(item.keywords.flatMap(tokenize))));

  // Intentions (salutations, remerciements...) : phrases triées de la plus longue à la plus courte
  const INTENT_PHRASES = Object.entries(INTENTS)
    .flatMap(([intent, list]) => list.map(p => ({ intent, phrase: normalizeText(p) })))
    .filter(x => x.phrase)
    .sort((a, b) => b.phrase.length - a.phrase.length);

  function extractIntents(norm) {
    let rest = ` ${norm} `;
    const found = new Set();
    INTENT_PHRASES.forEach(({ intent, phrase }) => {
      const p = ` ${phrase} `;
      if (rest.includes(p)) { found.add(intent); rest = rest.split(p).join(" "); }
    });
    return { intents: Array.from(found), rest: rest.trim() };
  }

  function levenshtein(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  const fuzzyCache = new Map();
  function correct(tok) {
    if (idf[tok]) return tok;
    if (fuzzyCache.has(tok)) return fuzzyCache.get(tok);
    let res = null;
    if (tok.length >= 4) {
      const cands = VOCAB.filter(v => v.startsWith(tok)).sort((a, b) => a.length - b.length);
      if (cands.length) res = cands[0];
    }
    const max = tok.length <= 3 ? 0 : tok.length <= 6 ? 1 : 2;
    if (!res && max > 0) {
      let best = null, bestD = max + 1;
      for (const v of VOCAB) {
        const d = levenshtein(tok, v, max);
        if (d < bestD) { bestD = d; best = v; }
      }
      if (best && bestD <= max) res = best;
    }
    fuzzyCache.set(tok, res || tok);
    return res || tok;
  }

  function analyzeLocal(query) {
    const t0 = performance.now();
    const { intents, rest } = extractIntents(normalizeText(query));
    const corrections = [];
    const tokens = tokenize(rest).map(tk => {
      const c = correct(tk);
      if (c !== tk) corrections.push(`${tk}→${c}`);
      return c;
    });

    let matches = [];
    if (tokens.length) {
      const qTf = {};
      tokens.forEach(tk => { qTf[tk] = (qTf[tk] || 0) + 1; });
      const qVec = {}; let qNorm = 0;
      Object.keys(qTf).forEach(tk => {
        if (idf[tk]) { const w = (qTf[tk] / tokens.length) * idf[tk]; qVec[tk] = w; qNorm += w * w; }
      });
      qNorm = Math.sqrt(qNorm);

      matches = KB_DATA.map((item, idx) => {
        let cosine = 0;
        const d = docVectors[idx];
        if (qNorm > 0 && d.norm > 0) {
          let dot = 0;
          Object.keys(qVec).forEach(tk => { if (d.vec[tk]) dot += qVec[tk] * d.vec[tk]; });
          cosine = dot / (qNorm * d.norm);
        }
        const kws = kwIndex[idx];
        let hits = 0;
        tokens.forEach(qt => {
          if (kws.some(k => k === qt || (qt.length > 3 && k.startsWith(qt)) || (k.length > 3 && qt.startsWith(k)))) hits++;
        });
        const rule = hits / tokens.length;
        return { item, score: cosine * 0.5 + rule * 0.5, cosine, rule };
      }).sort((a, b) => b.score - a.score);
    }
    return { intents, tokens, corrections, matches, ms: (performance.now() - t0).toFixed(2) };
  }

  function buildLocalReply(a) {
    const L = state.lang;
    const hasGreet = a.intents.includes("greeting");

    // Pas de mot de fond : salutation, merci, présentation, aide ou message incompréhensible
    if (a.tokens.length === 0) {
      const order = ["thanks", "bye", "identity", "help", "howareyou", "greeting"];
      const k = order.find(i => a.intents.includes(i));
      let text = k ? t("r_" + k) : t("r_short");
      if (k === "help" && cloudConfigured()) text += " " + t("r_help_cloud");
      return {
        source: "local", text, ms: a.ms,
        confKey: k ? "conf_high" : "conf_low", pct: null,
        suggestions: (!k || k === "help" || k === "identity") ? DEFAULT_SUGG : [],
        debug: `Moteur Local | Intention: ${k || "aucune"} | ${a.ms} ms`
      };
    }

    const top = a.matches[0];
    const pct = Math.min(99, Math.max(15, Math.round(top.score * 125)));
    const prefix = hasGreet ? t("r_hello_prefix") + "\n\n" : "";
    const dbg = `Moteur Local | Mots-clés: [${a.tokens.join(", ")}]` +
      (a.corrections.length ? ` | Corrections: [${a.corrections.join(", ")}]` : "") +
      ` | Match: ${top.item.id} (${pct}%) | ${a.ms} ms`;

    if (top.score >= 0.14) {
      const also = a.matches.slice(1, 3)
        .filter(m => m.score >= Math.max(0.14, top.score * 0.6)).map(m => m.item.id);
      return {
        source: "local", text: prefix + top.item[L].a, ms: a.ms,
        confKey: top.score >= 0.35 ? "conf_high" : "conf_med", pct,
        itemId: top.item.id, suggestions: also, debug: dbg
      };
    }

    // Hors base locale : on propose des pistes proches
    const kw = a.tokens.slice(0, 5).join(", ");
    const hint = !isOnline() ? t("r_offline_hint") : (cloudConfigured() ? "" : t("r_nocloud_hint"));
    const near = a.matches.filter(m => m.score > 0.04).slice(0, 3).map(m => m.item.id);
    const sugg = Array.from(new Set([...near, ...DEFAULT_SUGG])).slice(0, 3);
    return {
      source: "local", ms: a.ms, confKey: "conf_low", pct, suggestions: sugg,
      text: prefix + t("r_oos", { kw }) + (hint ? "\n\n" + hint : ""),
      debug: dbg
    };
  }

  /* ---------------------------------------------------------
     4. Cloud (via proxy) avec timeout et disjoncteur
     --------------------------------------------------------- */
  const isOnline = () => navigator.onLine && !state.simulatedOffline;
  const cloudConfigured = () => typeof CONFIG.apiEndpoint === "string" && CONFIG.apiEndpoint.trim() !== "";
  const cloudAvailable = () => cloudConfigured() && isOnline() && Date.now() >= state.cloudBlockedUntil;

  async function askCloud(signal) {
    const t0 = performance.now();
    const ctx = state.messages
      .filter(m => m.text)
      .slice(-CONFIG.historyTurns * 2)
      .map(m => ({ role: m.role, content: m.text }));
    while (ctx.length && ctx[0].role !== "user") ctx.shift();

    const ctl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, CONFIG.timeoutMs);
    const onAbort = () => ctl.abort();
    signal.addEventListener("abort", onAbort);

    try {
      const res = await fetch(CONFIG.apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: ctx, lang: state.lang }),
        signal: ctl.signal
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const text = data.text ?? data.reply ?? data.choices?.[0]?.message?.content ??
        data.candidates?.[0]?.content?.parts?.map(p => p.text).join("");
      if (!text || !String(text).trim()) throw new Error("Réponse vide");
      return { text: String(text).trim(), ms: Math.round(performance.now() - t0), ctx: ctx.length };
    } catch (e) {
      if (signal.aborted) throw Object.assign(new Error("aborted"), { userAbort: true });
      if (timedOut) throw new Error("Timeout " + CONFIG.timeoutMs + " ms");
      throw e;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
    }
  }

  async function generateReply(userText, signal) {
    let fallback = false, reason = "";
    if (cloudAvailable()) {
      setTypingStatus(t("typing_cloud"));
      try {
        const r = await askCloud(signal);
        state.cloudFails = 0;
        return {
          source: "cloud", text: r.text, ms: r.ms,
          debug: `Mode Hybride | Réponse Cloud via proxy | contexte: ${r.ctx} messages | ${r.ms} ms`
        };
      } catch (e) {
        if (e.userAbort) throw e;
        fallback = true; reason = e.message;
        if (++state.cloudFails >= 2) { state.cloudBlockedUntil = Date.now() + 30000; state.cloudFails = 0; }
      }
    } else if (cloudConfigured() && isOnline()) {
      fallback = true; reason = "Cloud en pause (disjoncteur 30 s)";
    }

    setTypingStatus(t("typing_local"));
    await sleep(reduceMotion() ? 0 : 260, signal);
    if (signal.aborted) throw Object.assign(new Error("aborted"), { userAbort: true });
    const r = buildLocalReply(analyzeLocal(userText));
    if (fallback) { r.fallback = true; r.debug += ` | Repli: ${reason}`; }
    return r;
  }

  /* ---------------------------------------------------------
     5. Historique, persistance
     --------------------------------------------------------- */
  function persist() {
    if (!state.persist) return;
    LS.set(CONFIG.storageKey, JSON.stringify(state.messages.slice(-CONFIG.maxStoredMessages)));
  }

  function loadHistory() {
    if (!state.persist) return;
    try {
      const raw = JSON.parse(LS.get(CONFIG.storageKey) || "[]");
      if (!Array.isArray(raw)) return;
      state.messages = raw
        .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
        .map(m => ({ id: m.id || uid(), role: m.role, text: m.text, ts: Number(m.ts) || Date.now(), meta: m.meta && typeof m.meta === "object" ? m.meta : undefined }));
    } catch (_) { state.messages = []; }
  }

  /* ---------------------------------------------------------
     6. Rendu du chat
     --------------------------------------------------------- */
  const chatLog = $("#chat-log");
  const scrollBtn = $("#scroll-btn");
  const input = $("#user-input");
  const form = $("#chat-form");
  const sendBtn = $("#send-btn");
  const srStatus = $("#sr-status");

  const nearBottom = () => chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 80;
  function scrollToBottom(smooth = true) {
    chatLog.scrollTo({ top: chatLog.scrollHeight, behavior: smooth && !reduceMotion() ? "smooth" : "auto" });
  }
  function updateScrollBtn() {
    const show = !nearBottom();
    scrollBtn.classList.toggle("show", show);
    scrollBtn.tabIndex = show ? 0 : -1;
    scrollBtn.setAttribute("aria-hidden", String(!show));
    if (!show) scrollBtn.classList.remove("has-new");
  }
  function appendNode(node, forceScroll) {
    const stick = forceScroll || nearBottom();
    chatLog.append(node);
    if (stick) scrollToBottom(!node.classList.contains("msg-bot"));
    else scrollBtn.classList.add("has-new");
    updateScrollBtn();
  }
  function announce(text) {
    srStatus.textContent = "";
    setTimeout(() => { srStatus.textContent = String(text).slice(0, 1500); }, 60);
  }

  function buildWelcome(animate) {
    const body = el("div", { class: "md", text: t(cloudConfigured() ? "welcome" : "welcome_local") });
    return el("div", { class: "msg msg-bot" + (animate ? "" : " no-anim"), "data-welcome": "1" },
      el("span", { class: "avatar", "aria-hidden": "true", text: "F" }),
      el("div", { class: "bubble" }, body));
  }

  function buildUserMessage(m, animate = true) {
    return el("div", { class: "msg msg-user" + (animate ? "" : " no-anim"), "data-id": m.id },
      el("div", { class: "bubble" },
        el("div", { class: "user-text", text: m.text }),
        el("div", { class: "msg-time", text: fmtTime(m.ts) })));
  }

  function buildBotMessage(m, { animate = true, streaming = false } = {}) {
    const body = el("div", { class: "md", html: renderMarkdown(m.text || "") });
    const bubble = el("div", { class: "bubble" + (streaming ? " streaming" : "") }, body);
    const node = el("div", { class: "msg msg-bot" + (animate ? "" : " no-anim"), "data-id": m.id },
      el("span", { class: "avatar", "aria-hidden": "true", text: "F" }), bubble);
    if (!streaming) decorateBot(node, m);
    return node;
  }

  function badge(cls, text) { return el("span", { class: "conf-badge " + cls, text }); }

  function buildFooter(m) {
    const meta = m.meta || {};
    const foot = el("div", { class: "msg-foot" });
    foot.append(el("span", { class: "time", text: fmtTime(m.ts) }));

    if (meta.source === "cloud") {
      foot.append(badge("conf-cloud", t("conf_cloud")));
      if (meta.ms != null) foot.append(el("span", { text: `🌐 ${meta.ms} ms` }));
    } else {
      foot.append(el("span", { class: "src-tag", text: `⚡ ${t("src_local")}` }));
      if (meta.confKey) {
        const cls = { conf_high: "conf-high", conf_med: "conf-med", conf_low: "conf-low" }[meta.confKey] || "conf-high";
        foot.append(badge(cls, t(meta.confKey) + (meta.pct != null ? ` (${meta.pct}%)` : "")));
      }
      if (meta.ms != null) foot.append(el("span", { text: `${meta.ms} ms` }));
    }
    if (meta.fallback) foot.append(el("span", { class: "note", text: t("fallback_note") }));

    const item = meta.itemId && KB_BY_ID[meta.itemId];
    if (item) foot.append(el("button", { type: "button", class: "route-btn", "data-sec": "sec-" + item.category, text: `${t("go_to")} ${item[state.lang].sec}` }));

    const actions = el("div", { class: "msg-actions" },
      el("button", { type: "button", class: "act-btn copy-btn", html: `${ICON_COPY}<span class="lbl">${escapeHtml(t("copy"))}</span>` }),
      el("button", { type: "button", class: "act-btn regen-btn", html: `${ICON_REGEN}<span class="lbl">${escapeHtml(t("regen"))}</span>` }),
      meta.debug ? el("button", { type: "button", class: "act-btn debug-toggle", "aria-controls": "dbg-" + m.id, "aria-expanded": "false", text: t("details") }) : null);
    foot.append(actions);
    return foot;
  }

  function buildSuggestions(ids) {
    const row = el("div", { class: "sugg-row" }, el("span", { class: "sugg-row-label", text: t("also_see") }));
    ids.forEach(id => {
      const item = KB_BY_ID[id];
      if (item) row.append(el("button", { type: "button", class: "sugg-btn", "data-q": item[state.lang].q, text: item[state.lang].q }));
    });
    return row;
  }

  function decorateBot(node, m) {
    const bubble = $(".bubble", node);
    bubble.classList.remove("streaming");
    $$(".sugg-row, .msg-foot, .debug-box", bubble).forEach(n => n.remove());
    const meta = m.meta || {};
    if (meta.suggestions && meta.suggestions.length) bubble.append(buildSuggestions(meta.suggestions));
    bubble.append(buildFooter(m));
    if (meta.debug) bubble.append(el("div", { class: "debug-box", id: "dbg-" + m.id, text: meta.debug }));
  }

  function markLast() {
    $$(".msg.is-last", chatLog).forEach(n => n.classList.remove("is-last"));
    const last = state.messages[state.messages.length - 1];
    if (last && last.role === "assistant") {
      const node = chatLog.querySelector(`.msg[data-id="${last.id}"]`);
      if (node) node.classList.add("is-last");
    }
  }

  function renderAll({ animateWelcome = false } = {}) {
    chatLog.replaceChildren(buildWelcome(animateWelcome));
    state.messages.forEach(m => chatLog.append(m.role === "user" ? buildUserMessage(m, false) : buildBotMessage(m, { animate: false })));
    markLast();
    chatLog.scrollTop = chatLog.scrollHeight;
    updateScrollBtn();
  }

  function addMessage(m) {
    state.messages.push(m);
    persist();
    appendNode(m.role === "user" ? buildUserMessage(m) : buildBotMessage(m), true);
  }

  /* Indicateur de frappe */
  function showTyping(status) {
    hideTyping();
    state.typingNode = el("div", { class: "msg msg-bot msg-typing" },
      el("span", { class: "avatar", "aria-hidden": "true", text: "F" }),
      el("div", { class: "bubble" },
        el("div", { class: "typing-row" },
          el("span", { class: "typing", "aria-hidden": "true" }, el("span"), el("span"), el("span")),
          el("span", { class: "typing-status", text: status }))));
    appendNode(state.typingNode, true);
    announce(status);
  }
  function setTypingStatus(text) {
    const s = state.typingNode && $(".typing-status", state.typingNode);
    if (s) s.textContent = text;
  }
  function hideTyping() {
    if (state.typingNode) { state.typingNode.remove(); state.typingNode = null; }
  }

  /* Streaming progressif (mot à mot, durée plafonnée ≈ 2,6 s) */
  function streamText(text, onUpdate, signal) {
    return new Promise(resolve => {
      if (reduceMotion() || text.length < 40) { onUpdate(text); return resolve(text); }
      const parts = text.split(/(\s+)/);
      const step = Math.max(2, Math.ceil(parts.length / 110));
      let i = 0, timer = null;
      const finish = shown => { clearTimeout(timer); resolve(shown); };
      signal.addEventListener("abort", () => finish(parts.slice(0, i).join("")), { once: true });
      const tick = () => {
        if (signal.aborted) return;
        i = Math.min(parts.length, i + step);
        const shown = parts.slice(0, i).join("");
        onUpdate(shown);
        if (i >= parts.length) return finish(text);
        timer = setTimeout(tick, 24);
      };
      tick();
    });
  }

  /* ---------------------------------------------------------
     7. Envoi, réponse, régénération
     --------------------------------------------------------- */
  function setSendMode(mode) {
    sendBtn.dataset.mode = mode;
    $("#send-label").textContent = t(mode === "stop" ? "btn_stop" : "btn_send");
  }

  function setMetrics(reply) {
    $("#m-last-ms").textContent = reply.source === "cloud" ? `${reply.ms} ms` : `${reply.ms} ms`;
    $("#m-mode-stat").textContent = t(reply.source === "cloud" ? "mode_cloud" : "mode_local");
  }

  function clearHighlights() { $$(".card").forEach(c => c.classList.remove("highlighted")); }

  async function presentReply(reply, ctrl, epoch) {
    const msg = {
      id: uid(), role: "assistant", text: "", ts: Date.now(),
      meta: {
        source: reply.source, ms: reply.ms, confKey: reply.confKey, pct: reply.pct,
        itemId: reply.itemId, suggestions: reply.suggestions, fallback: reply.fallback, debug: reply.debug
      }
    };
    const node = buildBotMessage(msg, { streaming: true });
    appendNode(node, false);
    setMetrics(reply);

    const md = $(".md", node);
    const shown = await streamText(reply.text, part => {
      const stick = nearBottom();
      md.innerHTML = renderMarkdown(part);
      if (stick) chatLog.scrollTop = chatLog.scrollHeight;
    }, ctrl.signal);

    if (epoch !== state.epoch || !shown.trim()) { node.remove(); return; }
    msg.text = shown.trim();
    md.innerHTML = renderMarkdown(msg.text);
    state.messages.push(msg);
    decorateBot(node, msg);
    markLast();
    persist();
    if (nearBottom()) scrollToBottom(false);
    updateScrollBtn();
    announce(msg.text);
  }

  async function send(text, { regen = false } = {}) {
    text = text.trim();
    if (!text || state.busy) return;
    if (!regen) addMessage({ id: uid(), role: "user", text, ts: Date.now() });

    state.busy = true;
    const epoch = state.epoch;
    const ctrl = new AbortController();
    state.abort = ctrl;
    setSendMode("stop");
    clearHighlights();
    state.queryCount++;
    $("#m-queries").textContent = state.queryCount;
    $$(".chip").forEach(c => { c.disabled = true; });

    showTyping(cloudAvailable() ? t("typing_cloud") : t("typing_thinking"));
    let reply = null;
    try { reply = await generateReply(text, ctrl.signal); }
    catch (e) { if (!e.userAbort) console.error(e); }
    hideTyping();

    if (reply && epoch === state.epoch) await presentReply(reply, ctrl, epoch);

    state.busy = false;
    state.abort = null;
    setSendMode("send");
    $$(".chip").forEach(c => { c.disabled = false; });
    if (state.dirty) { state.dirty = false; renderAll(); }
    input.focus({ preventScroll: true });
  }

  function regenerate() {
    if (state.busy) return;
    let i = state.messages.length - 1;
    while (i >= 0 && state.messages[i].role !== "user") i--;
    if (i < 0) return;
    const userMsg = state.messages[i];
    state.messages.splice(i + 1);
    persist();
    renderAll();
    send(userMsg.text, { regen: true });
  }

  function newConversation() {
    if (state.messages.length > 2 && !window.confirm(t("confirm_clear"))) return;
    state.epoch++;
    if (state.busy && state.abort) state.abort.abort();
    state.messages = [];
    LS.del(CONFIG.storageKey);
    clearHighlights();
    renderAll({ animateWelcome: true });
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
      const ta = el("textarea", { style: "position:fixed;opacity:0;top:0" });
      ta.value = text; document.body.append(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) { /* ignore */ }
      ta.remove();
      return ok;
    }
  }

  /* ---------------------------------------------------------
     8. Interface : langue, réseau, thème, onglets, audit
     --------------------------------------------------------- */
  function buildChips() {
    const box = $("#chips-box");
    box.replaceChildren();
    KB_DATA.forEach(item => {
      const q = item[state.lang].q;
      box.append(el("button", { type: "button", class: "chip", title: q, text: q, disabled: state.busy }));
    });
  }

  function updateNetworkBadge() {
    const on = isOnline();
    $("#net-badge").className = "badge " + (on ? "badge-online" : "badge-offline");
    $("#net-text").textContent = on ? t(cloudConfigured() ? "net_hybrid" : "net_localonly") : t("net_offline");
    if (state.lastOnline !== null && state.lastOnline !== on) {
      appendNode(el("div", { class: "sys-note", role: "note", text: t(on ? "sys_online" : "sys_offline") }), false);
    }
    state.lastOnline = on;
  }

  function updateSimButton() {
    const b = $("#toggle-offline-btn");
    b.textContent = t(state.simulatedOffline ? "sim_on" : "sim_off");
    b.setAttribute("aria-pressed", String(state.simulatedOffline));
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const b = $("#theme-btn");
    b.textContent = theme === "dark" ? "☀" : "☾";
    b.setAttribute("aria-label", t(theme === "dark" ? "theme_light" : "theme_dark"));
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#0c1411" : "#0f5132");
  }

  function applyLanguage(newLang) {
    state.lang = newLang;
    LS.set("frugal.lang", newLang);
    document.documentElement.lang = newLang;
    document.documentElement.dir = newLang === "ar" ? "rtl" : "ltr";
    $$(".lang-btn").forEach(b => {
      const on = b.dataset.lang === newLang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    $$("[data-i18n]").forEach(n => { n.textContent = t(n.dataset.i18n); });
    $$("[data-i18n-aria]").forEach(n => n.setAttribute("aria-label", t(n.dataset.i18nAria)));
    input.placeholder = t("placeholder");
    setSendMode(state.busy ? "stop" : "send");
    updateSimButton();
    applyTheme(document.documentElement.dataset.theme || "light");
    buildChips();
    updateNetworkBadge();
    if (state.busy) state.dirty = true; else renderAll();
    renderAuditTable();
    requestAnimationFrame(moveIndicator);
  }

  /* Onglets */
  const tabBtns = $$(".tab-btn");
  const panels = $$(".panel");
  const indicator = $("#tab-indicator");
  function moveIndicator() {
    const a = $(".tab-btn.active");
    if (!a) return;
    indicator.style.width = a.offsetWidth + "px";
    indicator.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  function activateTab(btn, focus) {
    tabBtns.forEach(b => {
      const on = b === btn;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => p.classList.toggle("active", p.id === btn.dataset.tab));
    if (focus) btn.focus();
    moveIndicator();
    if (btn.dataset.tab === "panel-trans") updateTransparencyAudit();
  }

  /* Audit de transparence */
  const AUDIT_FILES = [
    { name: "index.html", role: "a_html" },
    { name: "style.css", role: "a_css" },
    { name: "kb.js", role: "a_kb" },
    { name: "app.js", role: "a_app" }
  ];

  async function getFileSize(filename) {
    try {
      const res = await fetch(filename, { cache: "no-store" });
      if (!res.ok) return null;
      return (await res.blob()).size;
    } catch (_) {
      if (filename === "kb.js") return new Blob([JSON.stringify(KB_DATA) + JSON.stringify(SYNONYMS) + JSON.stringify(I18N)]).size;
      return null;
    }
  }

  function renderAuditTable() {
    const sizes = state.auditSizes;
    const body = $("#audit-body");
    body.replaceChildren();
    let total = 0;
    AUDIT_FILES.forEach((f, i) => {
      const sz = sizes ? sizes[i] : null;
      if (typeof sz === "number") total += sz;
      body.append(el("tr", {},
        el("td", {}, el("code", { text: f.name })),
        el("td", { text: t(f.role) }),
        el("td", {}, typeof sz === "number" ? el("strong", { text: (sz / 1024).toFixed(2) + " Ko" }) : el("em", { text: t("a_local") }))));
    });
    $("#m-size").textContent = total > 0 ? (total / 1024).toFixed(1) + " Ko" : "~40 Ko";
  }

  async function updateTransparencyAudit() {
    state.auditSizes = await Promise.all(AUDIT_FILES.map(f => getFileSize(f.name)));
    renderAuditTable();
  }

  /* ---------------------------------------------------------
     9. Événements
     --------------------------------------------------------- */
  function autosize() {
    input.style.height = "auto";
    input.style.height = Math.min(input.scrollHeight, 160) + "px";
  }

  form.addEventListener("submit", e => {
    e.preventDefault();
    if (state.busy) { if (state.abort) state.abort.abort(); return; }
    const v = input.value;
    if (!v.trim()) return;
    input.value = "";
    autosize();
    send(v);
  });

  input.addEventListener("input", autosize);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
  });

  chatLog.addEventListener("scroll", updateScrollBtn, { passive: true });
  scrollBtn.addEventListener("click", () => { scrollToBottom(); input.focus({ preventScroll: true }); });

  chatLog.addEventListener("click", async e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const msgNode = btn.closest(".msg");
    const id = msgNode && msgNode.dataset.id;

    if (btn.classList.contains("copy-btn")) {
      const m = state.messages.find(x => x.id === id);
      if (!m) return;
      const ok = await copyText(m.text);
      const lbl = $(".lbl", btn);
      if (ok && lbl) {
        lbl.textContent = t("copied");
        btn.classList.add("done");
        setTimeout(() => { lbl.textContent = t("copy"); btn.classList.remove("done"); }, 1600);
      }
    } else if (btn.classList.contains("regen-btn")) {
      regenerate();
    } else if (btn.classList.contains("debug-toggle")) {
      const box = document.getElementById(btn.getAttribute("aria-controls"));
      if (box) {
        const open = box.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(open));
        if (open && nearBottom()) scrollToBottom(false);
      }
    } else if (btn.classList.contains("route-btn")) {
      const card = document.getElementById(btn.dataset.sec);
      if (card) {
        clearHighlights();
        card.classList.add("highlighted");
        card.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "center" });
      }
    } else if (btn.classList.contains("sugg-btn")) {
      send(btn.dataset.q);
    }
  });

  $("#chips-box").addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (chip && !state.busy) send(chip.textContent);
  });

  function openCard(card) {
    const found = KB_DATA.find(item => item.category === card.dataset.cat);
    if (!found || state.busy) return;
    send(found[state.lang].q);
    card.classList.add("highlighted");
  }
  $$(".card").forEach(card => {
    card.addEventListener("click", () => openCard(card));
    card.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCard(card); }
    });
  });

  $$(".lang-btn").forEach(b => b.addEventListener("click", () => applyLanguage(b.dataset.lang)));

  $("#toggle-offline-btn").addEventListener("click", () => {
    state.simulatedOffline = !state.simulatedOffline;
    updateSimButton();
    updateNetworkBadge();
  });

  $("#theme-btn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    LS.set("frugal.theme", next);
    applyTheme(next);
  });

  $("#persist-toggle").addEventListener("change", e => {
    state.persist = e.target.checked;
    LS.set("frugal.persist", state.persist ? "1" : "0");
    if (state.persist) persist(); else LS.del(CONFIG.storageKey);
  });

  $("#new-chat-btn").addEventListener("click", newConversation);

  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => activateTab(btn, false));
    btn.addEventListener("keydown", e => {
      const rtl = document.documentElement.dir === "rtl";
      let next = null;
      if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = tabBtns[(idx + 1) % tabBtns.length];
      else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) next = tabBtns[(idx - 1 + tabBtns.length) % tabBtns.length];
      else if (e.key === "Home") next = tabBtns[0];
      else if (e.key === "End") next = tabBtns[tabBtns.length - 1];
      if (next) { e.preventDefault(); activateTab(next, true); }
    });
  });

  window.addEventListener("online", updateNetworkBadge);
  window.addEventListener("offline", updateNetworkBadge);
  window.addEventListener("resize", moveIndicator);

  /* ---------------------------------------------------------
     10. Démarrage
     --------------------------------------------------------- */
  $("#persist-toggle").checked = state.persist;
  loadHistory();
  applyTheme(LS.get("frugal.theme") === "dark" ? "dark" : "light");
  applyLanguage(state.lang);
  $("#m-queries").textContent = "0";
  setTimeout(() => { moveIndicator(); indicator.classList.add("ready"); }, 50);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  updateTransparencyAudit();
})();
