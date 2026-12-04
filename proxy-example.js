/* =========================================================
   proxy-example.js — Proxy Cloud sécurisé (Cloudflare Worker)
   La clé API reste côté serveur : elle n'apparaît jamais dans le navigateur.

   Déploiement :
     1. npm create cloudflare@latest  (ou collez ce fichier dans un Worker)
     2. wrangler secret put GEMINI_API_KEY      ← la NOUVELLE clé (voir note ci-dessous)
     3. Variable ALLOWED_ORIGINS = "https://votre-site.tn,http://localhost:8080"
     4. Dans index.html : apiEndpoint: "https://votre-worker.workers.dev"

   Contrat avec app.js
     Requête  : POST { messages: [{role:"user"|"assistant", content}], lang: "fr"|"en"|"ar" }
     Réponse  : { text: "..." }   (toute erreur → statut ≠ 200, l'app bascule en local)

   Recommandé en production : limitation de débit (Cloudflare Rate Limiting),
   quota journalier, journalisation sans données personnelles.
   ========================================================= */

const SYSTEM = lang => `Tu es l'assistant du Portail National Sobre (Frugal AI 2026).
Réponds en ${lang}, de façon claire, précise et concise, au format Markdown simple.
Tu peux traiter tous les sujets (explications, résumés, traductions, code, idées).
Pour les démarches administratives, universitaires ou de santé en Tunisie, ne prétends pas
connaître les tarifs ou délais exacts : indique de vérifier auprès de l'administration concernée.`;

const LANG_NAMES = { fr: "français", en: "English", ar: "العربية" };

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
    const originOk = allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": originOk ? origin : "",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST" || !originOk) return json({ error: "forbidden" }, 403, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400, cors); }

    const contents = (Array.isArray(body.messages) ? body.messages : [])
      .slice(-16)
      .map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: String(m.content || "").slice(0, 4000) }]
      }));
    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return json({ error: "no_user_message" }, 400, cors);
    }

    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM(LANG_NAMES[body.lang] || "français") }] },
          contents,
          generationConfig: { maxOutputTokens: 1024, temperature: 0.6 }
        })
      }
    );

    if (!upstream.ok) return json({ error: "upstream_" + upstream.status }, 502, cors);
    const data = await upstream.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || "";
    if (!text.trim()) return json({ error: "empty" }, 502, cors);
    return json({ text }, 200, cors);
  }
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, "Content-Type": "application/json" } });
}
