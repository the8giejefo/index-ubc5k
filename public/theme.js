"use strict";
(() => {
  const KEY = "eaglet-theme";
  const presets = { Classic: ["#000000", "#ffffff"], Midnight: ["#0a1430", "#cfe0ff"], Crimson: ["#1c0206", "#ff9aa5"], Forest: ["#04170d", "#a8f0c2"], Gold: ["#120d00", "#ffcc4d"], Light: ["#ffffff", "#111111"] };
  const hex = /^#[0-9a-f]{6}$/i;
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  let bg = "#000000", fg = "#ffffff";
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (hex.test(s[0]) && hex.test(s[1])) [bg, fg] = s;
  } catch {}

  document.head.insertAdjacentHTML("beforeend", `<style>
header,#tools,#perr,textarea,#url,button,.bot{background:var(--bg)}
button{color:var(--fg)}
button:hover,button.primary,nav button[aria-pressed="true"],.user{background:var(--fg);color:var(--bg)}
header img,#empty img,#home img{filter:url(#eaglet-tint);mix-blend-mode:normal}
#themePanel{position:fixed;z-index:5;right:12px;top:calc(76px + env(safe-area-inset-top,0px));width:250px;max-height:70vh;overflow:auto;padding:12px;background:var(--bg);border:2px solid var(--fg);border-radius:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#themePanel label{display:flex;align-items:center;justify-content:space-between;gap:6px}
#themePanel input{width:44px;height:32px;padding:0;border:0;background:none}
#themePanel{width:280px;grid-template-columns:repeat(3,minmax(0,1fr));max-height:calc(100vh - 90px);gap:8px;padding:16px;border-width:1px;font-size:14px;align-content:start}
#themePanel h2{grid-column:1/-1;margin:0;font:400 14px Michroma,sans-serif}
#themePanel [data-preset]{font:13px "Exo 2",system-ui,sans-serif;padding:14px 0 6px;border:1px solid var(--line);border-radius:6px}
#themePanel label{grid-column:1/-1}

#themePanel input,#themePanel select{accent-color:var(--fg)}
#themePanel input[type=checkbox]{width:18px;height:18px}
#themePanel select{background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:4px}
#settingsReset{grid-column:1/-1;border:0;text-decoration:underline;font:13px "Exo 2",system-ui,sans-serif}
</style>`);
  document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="eaglet-tint" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter></svg>
<div id="themePanel" hidden>${Object.keys(presets).map(n => `<button type="button" data-preset="${n}">${n}</button>`).join("")}<label>Background<input type="color" id="themeBg"></label><label>Text<input type="color" id="themeFg"></label></div>`);

  const open = document.createElement("button");
  open.type = "button";
  open.textContent = "Settings";
  open.setAttribute("aria-expanded", "false");
  document.querySelector("header nav").append(open);
  document.getElementById("tabChat").textContent = "EagletAI";
  const panel = document.getElementById("themePanel");
  const show = on => { panel.hidden = !on; open.setAttribute("aria-expanded", on); };

  // Recolor the speed lines, which the page always draws in white.
  const sky = document.getElementById("sky"), g = sky.getContext("2d");
  const fill = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, "fillStyle");
  Object.defineProperty(g, "fillStyle", { configurable: true,
    get() { return fill.get.call(g); },
    set(v) { fill.set.call(g, typeof v === "string" ? v.replace("255,255,255", rgb(fg).join(",")) : v); } });

  function apply() {
    const root = document.documentElement.style, b = rgb(bg), f = rgb(fg);
    const mix = t => "rgb(" + b.map((x, i) => Math.round(x + (f[i] - x) * t)) + ")";
    root.setProperty("--bg", bg);
    root.setProperty("--fg", fg);
    root.setProperty("--dim", mix(.66));
    root.setProperty("--line", mix(.33));
    root.colorScheme = b[0] * .3 + b[1] * .6 + b[2] * .1 > 128 ? "light" : "dark";
    // Logo art is white on black: paint it the text color and turn its brightness into opacity.
    document.querySelector("#eaglet-tint feColorMatrix").setAttribute("values",
      f.map(x => `0 0 0 0 ${x / 255}`).join(" ") + " 1 0 0 0 0");
    document.getElementById("themeBg").value = bg;
    document.getElementById("themeFg").value = fg;
    dispatchEvent(new Event("resize"));
    try { localStorage.setItem(KEY, JSON.stringify([bg, fg])); } catch {}
  }

  open.onclick = () => show(panel.hidden);
  panel.onclick = e => { const p = presets[e.target.dataset.preset]; if (p) { [bg, fg] = p; apply(); } };
  panel.oninput = e => { if (e.target.id === "themeBg") bg = e.target.value; else if (e.target.id === "themeFg") fg = e.target.value; else return; apply(); };
  addEventListener("keydown", e => { if (e.key === "Escape") show(false); });
  addEventListener("pointerdown", e => { if (!panel.contains(e.target) && e.target !== open) show(false); });
  apply();

  // Other settings: streaks, text size and search engine.
  const SKEY = "eaglet-settings";
  const engines = { DuckDuckGo: "https://duckduckgo.com/?q=", Google: "https://www.google.com/search?q=", Bing: "https://www.bing.com/search?q=", Brave: "https://search.brave.com/search?q=" };
  const defaults = { anim: "Speed lines", speed: 1, count: 34, size: 16, engine: "DuckDuckGo" };
  let set = { ...defaults };
  try { Object.assign(set, JSON.parse(localStorage.getItem(SKEY))); } catch {}
  const speeds = streaks.map(x => x.v);

  const wide = 'style="grid-column:1/-1"';
  panel.insertAdjacentHTML("beforeend", `<label ${wide}>Animation<select data-set="anim" style="font:inherit">${["Speed lines", "Stars", "Rain", "Snow", "Bubbles", "Off"].map(n => `<option>${n}</option>`).join("")}</select></label>
<label ${wide}>Speed<input type="range" data-set="speed" min="0.25" max="3" step="0.25" style="width:110px"></label>
<label ${wide}>Amount<input type="range" data-set="count" min="10" max="80" step="2" style="width:110px"></label>
<label ${wide}>Text size<input type="range" data-set="size" min="14" max="22" step="1" style="width:110px"></label>
<label ${wide}>Search with<select data-set="engine" style="font:inherit">${Object.keys(engines).map(n => `<option>${n}</option>`).join("")}</select></label>
<button type="button" id="settingsReset" ${wide}>Reset settings</button>`);

  // Extra backgrounds reuse the page's own particles, so speed and amount work for all of them.
  const lines = draw;
  const white = a => `rgba(255,255,255,${a})`;
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  window.draw = dt => {
    if (set.anim === "Speed lines") return lines(dt);
    g.clearRect(0, 0, w, h);
    for (const s of streaks) {
      s.t = (s.t + s.v * dt) % 1;
      const x = (s.lane + 1) / 2 * w, size = 1 + s.v * 6 / set.speed;
      g.fillStyle = white(.35);
      if (set.anim === "Rain") g.fillRect(x, ((s.t * 4) % 1) * (h + 40) - 20, 1.5, 10 + size * 6);
      else if (set.anim === "Snow") dot(x + Math.sin(s.t * 12 + s.lane * 9) * 25, s.t * (h + 20) - 10, size * 1.4);
      else if (set.anim === "Bubbles") {
        g.fillStyle = white(.14);
        dot(x + Math.sin(s.t * 8 + s.lane * 9) * 15, h + 40 - s.t * (h + 80), size * 7);
      } else {
        const angle = s.lane * Math.PI, far = s.t * s.t * Math.hypot(w, h) * .6;
        g.fillStyle = white(.7 * s.t);
        dot(w / 2 + Math.cos(angle) * far, h / 2 + Math.sin(angle) * far, .5 + s.t * 2.5);
      }
    }
  };

  function use() {
    while (streaks.length > set.count) streaks.pop();
    while (streaks.length < set.count) {
      speeds[streaks.length] ??= .08 + Math.random() * .18;
      streaks.push({ t: Math.random(), lane: Math.random() * 2 - 1, v: 0 });
    }
    streaks.forEach((x, i) => { x.v = speeds[i] * set.speed; });
    sky.hidden = set.anim === "Off";
    document.body.style.fontSize = set.size + "px";
    panel.querySelectorAll("[data-set]").forEach(i => {
      if (i.type === "checkbox") i.checked = set[i.dataset.set]; else i.value = set[i.dataset.set];
    });
    dispatchEvent(new Event("resize"));
    try { localStorage.setItem(SKEY, JSON.stringify(set)); } catch {}
  }

  panel.addEventListener("input", e => {
    const i = e.target, k = i.dataset.set;
    if (!k) return;
    set[k] = i.type === "checkbox" ? i.checked : i.type === "range" ? Number(i.value) : i.value;
    use();
  });
  document.getElementById("settingsReset").onclick = () => {
    set = { ...defaults }; [bg, fg] = presets.Classic; apply(); use();
  };

  // Turn plain searches into the chosen engine's address just before proxy.js reads the box.
  addEventListener("submit", e => {
    if (e.target.id !== "go") return;
    const box = document.getElementById("url"), text = box.value.trim();
    if (!text || /^https?:\/\//i.test(text) || /^[^\s]+\.[a-z]{2,}([/:?#].*)?$/i.test(text)) return;
    box.value = (engines[set.engine] || engines.DuckDuckGo) + encodeURIComponent(text);
    setTimeout(() => { box.value = text; });
  }, true);
  // Each preset shows its own colors, and the menu gets two plain headings.
  panel.querySelectorAll("[data-preset]").forEach(b => {
    const [back, text] = presets[b.dataset.preset];
    b.style.cssText = `background:${back};color:${text}`;
  });
  panel.insertAdjacentHTML("afterbegin", "<h2>Colors</h2>");
  panel.querySelector('[data-set="anim"]').parentElement.insertAdjacentHTML("beforebegin", "<h2>Page</h2>");
  use();
})();
