const KEY = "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";
// From a third-party catalog listing dated 2026-12-24 (free endpoint available then).
const MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b";
const URL_ = "https://integrate.api.nvidia.com/v1/chat/completions";
const SYSTEM = "You are Eaglet, a helpful, friendly AI assistant. Answer clearly and concisely in plain text without Markdown.";
const fail = (status, msg) => new Response(msg, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function onRequestPost({ request, env }) {
  const key = KEY, model = MODEL;
  let messages;
  try {
    const raw = await request.text();
    if (raw.length > 100000) throw 0;
    messages = JSON.parse(raw).messages;
    if (!Array.isArray(messages) || !messages.length || messages.length > 21 ||
        !messages.every(m => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content)) throw 0;
  } catch { return fail(400, "Message is invalid or too long. Start a new chat."); }

  const up = await fetch(URL_, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model, stream: true, max_tokens: 4096,
      messages: [{ role: "system", content: SYSTEM }, ...messages.map(({ role, content }) => ({ role, content }))] })
  });
  if (!up.ok) return fail(502, `NVIDIA returned ${up.status}.`);

  const reader = up.body.getReader(), dec = new TextDecoder(), enc = new TextEncoder();
  let buf = "", done = false;
  const stream = new ReadableStream({
    async pull(out) {
      for (;;) {
        const r = await reader.read();
        if (r.done) return done ? out.close() : out.error(new Error("stream ended early"));
        buf += dec.decode(r.value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop();
        let text = "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") done = true;
          else text += JSON.parse(data).choices?.[0]?.delta?.content || "";
        }
        if (text) return out.enqueue(enc.encode(text));
      }
    },
    cancel: () => reader.cancel()
  });
  return new Response(stream, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
