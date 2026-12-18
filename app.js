(() => {
  "use strict";

  const API = "https://api.themoviedb.org/3";
  const IMG = "https://image.tmdb.org/t/p/";
  const $ = (id) => document.getElementById(id);

  // ---------- chiave API ----------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  let apiKey = (window.TMDB_API_KEY || "").trim() || store.get("tmdb_key") || "";
  if (!apiKey) $("step-key").hidden = false;
  $("key-save").addEventListener("click", () => {
    const v = $("key-input").value.trim();
    if (!v) return;
    apiKey = v;
    store.set("tmdb_key", v);
    $("step-key").hidden = true;
  });

  async function tmdb(path, params = {}) {
    const url = new URL(API + path);
    // le chiavi v4 (lunghe, iniziano con "ey") vanno nell'header
    const isV4 = apiKey.startsWith("ey");
    if (!isV4) url.searchParams.set("api_key", apiKey);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = await fetch(url, isV4 ? { headers: { Authorization: "Bearer " + apiKey } } : {});
    if (!res.ok) throw new Error("TMDB " + res.status);
    return res.json();
  }

  // ---------- stato ----------
  const state = {
    movie: null,
    posters: [],
    posterPath: null,
    posterLang: "all",
    platform: null,
  };

  // ---------- 1. ricerca ----------
  $("search-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = $("search-input").value.trim();
    if (!q) return;
    const box = $("search-results");
    box.innerHTML = '<div class="empty-msg">Cerco…</div>';
    $("search-count").textContent = "";
    try {
      // prendo tutte le pagine di risultati (20 per pagina), fino a 500 film
      const params = { query: q, language: "it-IT", region: "IT", include_adult: "false" };
      const first = await tmdb("/search/movie", { ...params, page: 1 });
      const pages = Math.min(first.total_pages, 25);
      const rest = await Promise.all(
        Array.from({ length: pages - 1 }, (_, i) => tmdb("/search/movie", { ...params, page: i + 2 }).catch(() => ({ results: [] })))
      );
      const seen = new Set();
      const results = [first, ...rest].flatMap((d) => d.results).filter((m) => !seen.has(m.id) && seen.add(m.id));
      if (!results.length) { box.innerHTML = '<div class="empty-msg">Nessun film trovato.</div>'; return; }
      $("search-count").textContent = results.length === 1 ? "1 risultato" : `${results.length} risultati`;
      box.innerHTML = "";
      results.forEach((m) => {
        const b = document.createElement("button");
        b.className = "result";
        b.type = "button";
        const year = (m.release_date || "").slice(0, 4);
        b.innerHTML = `
          ${m.poster_path ? `<img loading="lazy" src="${IMG}w92${m.poster_path}" alt="">` : '<div class="noimg"></div>'}
          <span><b></b><small></small></span>`;
        b.querySelector("b").textContent = m.title;
        b.querySelector("small").textContent = [year, m.original_title !== m.title ? m.original_title : ""].filter(Boolean).join(" · ");
        b.addEventListener("click", () => {
          box.querySelectorAll(".result").forEach((x) => x.classList.remove("active"));
          b.classList.add("active");
          setSummary("step-search", m.title + (year ? ` (${year})` : ""));
          selectMovie(m.id);
        });
        box.appendChild(b);
      });
    } catch (err) {
      box.innerHTML = `<div class="empty-msg">Errore: ${err.message}. Controlla la chiave API.</div>`;
    }
  });

  async function selectMovie(id) {
    const m = await tmdb(`/movie/${id}`, {
      language: "it-IT",
      append_to_response: "credits,release_dates,images",
      include_image_language: "it,en,null",
    });
    // trama di riserva in inglese se manca quella italiana
    m._plotLang = "it";
    if (!m.overview) {
      const en = await tmdb(`/movie/${id}`, { language: "en-US" });
      m.overview = en.overview || "";
      m._plotLang = "en";
    }
    // titoli in alfabeti non latini (giapponese, coreano, cinese, cirillico...) → titolo inglese
    if (/[^\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}]/u.test(m.original_title || "")) {
      const en = await tmdb(`/movie/${id}`, { language: "en-US" }).catch(() => null);
      m._displayTitle = en?.title || m.title;
    } else {
      m._displayTitle = m.original_title || m.title;
    }
    // nomi delle persone in alfabeto latino (la versione inglese dei crediti li traslittera)
    const enCredits = await tmdb(`/movie/${id}/credits`, { language: "en-US" }).catch(() => null);
    if (enCredits) m.credits = enCredits;
    state.movie = m;

    // copertine: prima italiane, poi senza testo, poi inglesi, ognuna per voti
    const rank = { it: 0, null: 1, en: 2 };
    state.posters = (m.images.posters || [])
      .map((p) => ({ ...p, lang: p.iso_639_1 || "null" }))
      .sort((a, b) => (rank[a.lang] ?? 3) - (rank[b.lang] ?? 3) || b.vote_average - a.vote_average);
    if (!state.posters.length && m.poster_path) state.posters = [{ file_path: m.poster_path, lang: "it" }];
    state.posterPath = m.poster_path || state.posters[0]?.file_path || null;

    renderPosters();
    ["step-poster", "step-where"].forEach((s) => ($(s).hidden = false));
    $("print-btn").disabled = false;
    setPosterSummary();
    renderSheet();
    openStep("step-poster");
  }

  // ---------- sezioni a fisarmonica ----------
  const STEPS = ["step-search", "step-poster", "step-where"];

  // apre una sezione e chiude tutte le altre
  // senza id chiude tutto e mostra l'anteprima
  const isMobile = () => matchMedia("(max-width: 900px)").matches;
  function openStep(id) {
    STEPS.forEach((s) => $(s).classList.toggle("collapsed", s !== id));
    if (id) $(id).scrollIntoView({ behavior: "smooth", block: "start" });
    else if (isMobile()) $("stage").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  STEPS.forEach((id) => $(id).querySelector(".step-head").addEventListener("click", () => openStep(id)));

  function setSummary(id, text, thumb) {
    const el = $(id).querySelector(".step-summary");
    el.innerHTML = "";
    if (thumb) { const i = new Image(); i.src = thumb; i.alt = ""; el.appendChild(i); }
    const t = document.createElement("span");
    t.textContent = text;
    el.appendChild(t);
  }
  function setPosterSummary() {
    setSummary("step-poster", "", state.posterPath ? IMG + "w92" + state.posterPath : "");
  }

  // ---------- 2. copertine ----------
  $("poster-filter").addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    state.posterLang = c.dataset.lang;
    $("poster-filter").querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
    renderPosters();
  });

  function renderPosters() {
    const grid = $("poster-grid");
    grid.innerHTML = "";
    const list = state.posters.filter((p) => state.posterLang === "all" || p.lang === state.posterLang);
    if (!list.length) { grid.innerHTML = '<div class="empty-msg">Nessuna copertina in questa lingua.</div>'; return; }
    list.slice(0, 60).forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = p.file_path === state.posterPath ? "active" : "";
      b.innerHTML = `<img loading="lazy" src="${IMG}w185${p.file_path}" alt="">`;
      b.addEventListener("click", () => {
        state.posterPath = p.file_path;
        grid.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
        setPosterSummary();
        renderSheet();
        openStep("step-where");
      });
      grid.appendChild(b);
    });
  }

  // ---------- 3. dove l'ho visto ----------
  // Dimensione dei loghi sul foglio: ogni logo sta dentro LOGO_MAX_W × LOGO_MAX_H
  // e viene scalato perché la sua parte "piena" (né trasparente né bianca) abbia
  // sempre la stessa superficie: così i loghi sottili o vuoti vengono più grandi
  // e quelli compatti più piccoli. LOGO_INK è il 70% della superficie piena che
  // un logo medio avrebbe riempiendo il riquadro.
  const LOGO_MAX_W = 30, LOGO_MAX_H = 12; // mm
  const LOGO_INK = 0.7 * 92;              // mm²

  // ritaglia i bordi vuoti e misura proporzioni e densità del logo
  const logoInfo = new Map();
  function measureLogo(url) {
    if (logoInfo.has(url)) return logoInfo.get(url);
    const p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const k = 1200 / Math.max(img.naturalWidth, img.naturalHeight);
        const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1, ink = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (d[i + 3] <= 24 || (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235)) continue;
          ink++;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
        if (x1 < 0) return resolve({ src: url, aspect: w / h, density: 1 });
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        const out = document.createElement("canvas");
        out.width = bw; out.height = bh;
        out.getContext("2d").drawImage(c, x0, y0, bw, bh, 0, 0, bw, bh);
        resolve({ src: out.toDataURL("image/png"), aspect: bw / bh, density: ink / (bw * bh) });
      };
      img.onerror = reject;
      img.src = url;
    });
    logoInfo.set(url, p);
    return p;
  }

  // altezza in mm per avere superficie piena = LOGO_INK, senza uscire dal riquadro
  function logoHeight({ aspect, density }) {
    let h = Math.sqrt(LOGO_INK / (density * aspect));
    h = Math.min(h, LOGO_MAX_H, LOGO_MAX_W / aspect);
    return h;
  }

  // mette il logo della piattaforma in el; se manca il file scrive il nome
  function fillLogo(el, p) {
    el.innerHTML = "";
    const word = () => {
      el.innerHTML = "";
      const w = document.createElement("span");
      w.className = "word";
      w.textContent = p.nome;
      el.appendChild(w);
    };
    if (!p.logo) return word();
    measureLogo(p.logo).then((info) => {
      if (state.platform !== p) return;
      const img = new Image();
      img.alt = p.nome;
      img.src = info.src;
      img.style.height = logoHeight(info).toFixed(2) + "mm";
      el.innerHTML = "";
      el.appendChild(img);
    }, word);
  }

  function renderPlatforms() {
    const grid = $("platform-grid");
    grid.innerHTML = "";
    (window.PIATTAFORME || []).forEach((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "platform" + (state.platform?.id === p.id ? " active" : "");
      const name = document.createElement("span");
      name.textContent = p.nome;
      if (p.logo) {
        const box = document.createElement("span");
        box.className = "logo-box";
        const img = new Image();
        img.alt = "";
        img.onerror = () => box.remove();
        img.src = p.logo;
        box.appendChild(img);
        b.appendChild(box);
      }
      b.appendChild(name);
      b.addEventListener("click", () => {
        state.platform = p;
        grid.querySelectorAll(".platform").forEach((x) => x.classList.toggle("active", x === b));
        setSummary("step-where", p.nome);
        renderSheet();
        openStep(null);
      });
      grid.appendChild(b);
    });
  }
  renderPlatforms();

  // ---------- stampa ----------
  $("opt-color").addEventListener("input", renderSheet);
  $("print-btn").addEventListener("click", () => window.print());

  // ---------- foglio ----------
  function renderSheet() {
    $("sheet").classList.toggle("bw", !$("opt-color").checked);

    // lo spazio del logo è fisso, così la trama sa subito quanto posto ha
    $("s-where").classList.toggle("on", !!state.platform);
    if (state.platform) fillLogo($("s-where"), state.platform);
    else $("s-where").innerHTML = "";

    const m = state.movie;
    $("s-title").textContent = m ? m._displayTitle : "";
    renderPeople(m);
    fitTitle();
    fitPlot();

    const poster = $("s-poster");
    if (state.posterPath) {
      poster.src = IMG + "w780" + state.posterPath;
      $("s-poster-wrap").classList.add("has-img");
    } else {
      poster.removeAttribute("src");
      $("s-poster-wrap").classList.remove("has-img");
    }
  }

  // rimpicciolisce i titoli lunghi finché stanno in tre righe
  function formatRuntime(min) {
    if (!min) return "";
    const h = Math.floor(min / 60), r = min % 60;
    return h ? `${h}h${r ? ` ${r}min` : ""}` : `${r}min`;
  }

  // scrive un elenco di nomi senza spezzarli a metà riga
  function writeNames(el, names) {
    el.innerHTML = "";
    names.forEach((v, i) => {
      const n = document.createElement("span");
      n.className = "name";
      n.textContent = v + (i < names.length - 1 ? "," : "");
      el.append(n, i < names.length - 1 ? " " : "");
    });
  }

  // regista, anno, durata / attori / generi / trama
  function renderPeople(m) {
    const crew = m?.credits?.crew || [];
    const directors = [...new Set(crew.filter((c) => c.job === "Director").map((c) => c.name))];
    const year = (m?.release_date || "").slice(0, 4);
    writeNames($("s-meta"), m ? [...directors, year, formatRuntime(m.runtime)].filter(Boolean) : []);
    writeNames($("s-cast"), (m?.credits?.cast || []).slice(0, 4).map((c) => c.name));
    writeNames($("s-genres"), (m?.genres || []).map((g) => g.name));
    $("s-plot").textContent = m?.overview || "";
  }

  // la trama riempie lo spazio fino al fondo della locandina: se non ci sta, rimpicciolisco
  function fitPlot() {
    const p = $("s-plot");
    let size = 9.5;
    p.style.fontSize = size + "pt";
    while (size > 6.5 && p.scrollHeight > p.clientHeight + 1) {
      size -= 0.25;
      p.style.fontSize = size + "pt";
    }
  }

  function fitTitle() {
    const t = $("s-title");
    let size = 22;
    t.style.fontSize = size + "pt";
    const maxH = () => 3 * 1.05 * size * 96 / 72 + 2;
    while (size > 14 && (t.scrollHeight > maxH() || t.scrollWidth > t.clientWidth)) {
      size -= 1;
      t.style.fontSize = size + "pt";
    }
  }
  document.fonts.ready.then(() => { fitTitle(); fitPlot(); });

  // riempie lo spazio sotto con righe da circa 7 mm
  function layoutReview() {
    const area = $("s-review");
    area.innerHTML = "";
    const n = Math.floor(area.clientHeight / (7 * 96 / 25.4));
    // distribuisco l'avanzo tra le righe, così l'ultima cade proprio sul margine
    const h = area.clientHeight / n;
    for (let i = 0; i < n; i++) {
      const r = document.createElement("div");
      r.className = "rl";
      r.style.height = h + "px";
      area.appendChild(r);
    }
  }
  layoutReview();
  window.addEventListener("load", layoutReview);

  // ---------- anteprima in scala ----------
  function scaleStage() {
    const stage = $("stage");
    const inner = $("stage-inner");
    const sheetW = $("sheet").offsetWidth;
    const sheetH = $("sheet").offsetHeight;
    const cs = getComputedStyle(stage);
    const avail = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const s = Math.min(1, avail / sheetW);
    // il foglio resta 210 mm e viene rimpicciolito; il contenitore prende la misura visibile
    $("sheet").style.transform = `scale(${s})`;
    inner.style.width = sheetW * s + "px";
    inner.style.height = sheetH * s + "px";
  }
  window.addEventListener("resize", scaleStage);

  renderSheet();
  scaleStage();
})();
