const hits = new Map();
export default async function handler(req, res) {
  const key = process.env.GEMINI_API_KEY;
  if (req.method === "GET") return res.status(200).json({ enabled: Boolean(key) });
  if (req.method !== "POST" || !key) return res.status(404).json({ error: "Not available" });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0],
    now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3600000); // best effort: per server instance
  if (recent.length >= 5) return res.status(429).json({ error: "Try again later" });
  hits.set(ip, [...recent, now]);
  const { ads, unallocated } = req.body || {};
  if (!Array.isArray(ads) || !ads.length || ads.length > 15)
    return res.status(400).json({ error: "Bad request" });
  const n = (v) => (Number.isFinite(v) && v >= 0 ? v : 0);
  const safe = ads.map((a, i) => ({
    ad: "Ad " + String.fromCharCode(65 + i),
    decision: ["fund", "test", "stop"].includes(a?.status) ? a.status : "test",
    amount: n(a?.amount),
    spend: n(a?.spend),
    results: n(a?.results),
  }));
  const prompt =
    "Explain this ad budget plan to a small business owner in under 120 words, plain English. Use only these numbers, call ads 'Ad A' etc, do not change any decision.\n" +
    JSON.stringify({ ads: safe, unallocated: n(unallocated) });
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        signal: AbortSignal.timeout(9000),
      },
    );
    const text = (await r.json())?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
    if (!r.ok || !text) throw new Error();
    return res.status(200).json({ text });
  } catch {
    return res.status(502).json({ error: "AI unavailable" });
  }
}
