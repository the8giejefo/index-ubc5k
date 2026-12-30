import { createServer } from "node:http";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import express from "express";
import { uvPath } from "@titaniumnetwork-dev/ultraviolet";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import { onRequestPost } from "./edge-functions/api/chat.js";

// Stop visitors from using the proxy to reach your own machine or private network.
Object.assign(wisp.options, { allow_private_ips: false, allow_loopback_ips: false });

const app = express();

app.post("/api/chat", express.raw({ type: "*/*", limit: "200kb" }), async (req, res) => {
  const abort = new AbortController();
  res.on("close", () => abort.abort());
  try {
    const request = new Request("http://localhost/api/chat", { method: "POST", body: req.body, signal: abort.signal });
    const reply = await onRequestPost({ request, env: process.env });
    res.status(reply.status).set(Object.fromEntries(reply.headers));
    const stream = Readable.fromWeb(reply.body);
    stream.on("error", () => res.destroy());
    res.on("close", () => stream.destroy());
    stream.pipe(res);
  } catch {
    if (!res.headersSent) res.status(502).send("Could not reach NVIDIA.");
  }
});

// Our files come first so public/uv/uv.config.js replaces the packaged one.
app.use(express.static(fileURLToPath(new URL("./public", import.meta.url))));
app.use("/uv", express.static(uvPath));
app.use("/epoxy", express.static(epoxyPath));
app.use("/baremux", express.static(baremuxPath));

const server = createServer(app);
server.on("upgrade", (req, socket, head) => {
  if (req.url.startsWith("/wisp/")) wisp.routeRequest(req, socket, head);
  else socket.destroy();
});
const port = process.env.PORT || 8080;
server.listen(port, () => console.log(`Eaglet running at http://localhost:${port}`));
