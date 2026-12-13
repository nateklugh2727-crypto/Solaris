// Netlify function: the game's answer judge. Your API key stays here on the server.
export default async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  let prompt;
  try { ({ prompt } = await req.json()); } catch (e) { return new Response("bad request", { status: 400 }); }
  if (typeof prompt !== "string" || prompt.length > 6000) return new Response("bad prompt", { status: 400 });
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, messages: [{ role: "user", content: prompt }] }),
  });
  if (!r.ok) return new Response("upstream error", { status: 502 });
  const d = await r.json();
  const text = (d.content || []).map((c) => c.text || "").join("").replace(/```json|```/g, "").trim();
  try { JSON.parse(text); } catch (e) { return new Response("bad model output", { status: 502 }); }
  return new Response(text, { headers: { "content-type": "application/json" } });
};
export const config = { path: "/api/ask" };
