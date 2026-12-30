"use strict";
(() => {
  const el = id => document.getElementById(id);
  const view = el("view"), input = el("url"), msg = el("perr");

  function channel(proxy) {
    el("proxy").hidden = !proxy;
    el("chat").hidden = proxy;
    el("reset").hidden = proxy;
    el("tabProxy").setAttribute("aria-pressed", proxy);
    el("tabChat").setAttribute("aria-pressed", !proxy);
  }
  el("tabChat").onclick = () => channel(false);
  el("tabProxy").onclick = () => channel(true);

  function browsing(on) {
    view.hidden = el("tools").hidden = !on;
    el("home").hidden = el("spacer").hidden = on;
  }

  function toUrl(text) {
    if (/^https?:\/\//i.test(text)) return text;
    if (/^[^\s]+\.[a-z]{2,}([/:?#].*)?$/i.test(text)) return "https://" + text;
    return "https://duckduckgo.com/?q=" + encodeURIComponent(text);
  }

  let ready;
  async function setup() {
    if (!navigator.serviceWorker) throw new Error("The proxy needs HTTPS or localhost.");
    const reg = await navigator.serviceWorker.register("/uv/sw.js", { scope: __uv$config.prefix });
    const worker = reg.installing || reg.waiting;
    if (!reg.active && worker) {
      await new Promise(done => worker.addEventListener("statechange", () => worker.state === "activated" && done()));
    }
    const wisp = (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/wisp/";
    const connection = new BareMux.BareMuxConnection("/baremux/worker.js");
    await connection.setTransport("/epoxy/index.mjs", [{ wisp }]);
  }

  el("go").onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    msg.textContent = "Loading...";
    try {
      await (ready ||= setup());
      browsing(true);
      view.src = __uv$config.prefix + __uv$config.encodeUrl(toUrl(text));
      msg.textContent = "";
    } catch (err) {
      ready = null;
      msg.textContent = "The proxy didn't start. " + err.message;
    }
  };

  el("back").onclick = () => view.contentWindow.history.back();
  el("fwd").onclick = () => view.contentWindow.history.forward();
  el("reload").onclick = () => view.contentWindow.location.reload();
  el("close").onclick = () => { view.src = "about:blank"; input.value = ""; browsing(false); };
})();
