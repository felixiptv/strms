// ============================================================
//  STRMS CLONE — app.js
//  Replace YOUR_TMDB_API_KEY with your key from:
//  https://www.themoviedb.org/settings/api
// ============================================================

const CFG = {
  KEY:    "YOUR_TMDB_API_KEY",   // ← REPLACE THIS
  BASE:   "https://api.themoviedb.org/3",
  IMG:    "https://image.tmdb.org/t/p",

  embedMovie: (id) => `https://vidsrc.to/embed/movie/${id}`,
  embedTV:    (id, s=1, e=1) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  embedMovie2:(id) => `https://www.2embed.cc/embed/${id}`,
  embedTV2:   (id, s=1, e=1) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`,
  embedMovie3:(id) => `https://embed.su/embed/movie/${id}`,
  embedTV3:   (id, s=1, e=1) => `https://embed.su/embed/tv/${id}/${s}/${e}`,

  sources: ["VidSrc","2Embed","EmbedSu"],
};

// ─── TMDB fetch ───────────────────────────────────────────
async function tmdb(path, params={}) {
  const u = new URL(`${CFG.BASE}${path}`);
  u.searchParams.set("api_key", CFG.KEY);
  Object.entries(params).forEach(([k,v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

const API = {
  trending:      ()      => tmdb("/trending/all/week"),
  trendingMovies:()      => tmdb("/trending/movie/week"),
  trendingTV:    ()      => tmdb("/trending/tv/week"),
  popular:       ()      => tmdb("/movie/popular"),
  popularTV:     ()      => tmdb("/tv/popular"),
  topRated:      ()      => tmdb("/movie/top_rated"),
  topRatedTV:    ()      => tmdb("/tv/top_rated"),
  nowPlaying:    ()      => tmdb("/movie/now_playing"),
  upcoming:      ()      => tmdb("/movie/upcoming"),
  airingToday:   ()      => tmdb("/tv/airing_today"),
  onTheAir:      ()      => tmdb("/tv/on_the_air"),
  anime:         ()      => tmdb("/discover/tv", {with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}),
  animeMovies:   ()      => tmdb("/discover/movie",{with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}),
  movieGenres:   ()      => tmdb("/genre/movie/list"),
  tvGenres:      ()      => tmdb("/genre/tv/list"),
  discoverMovie: (g)     => tmdb("/discover/movie",{with_genres:g,sort_by:"popularity.desc"}),
  discoverTV:    (g)     => tmdb("/discover/tv",{with_genres:g,sort_by:"popularity.desc"}),
  movieDetail:   (id)    => tmdb(`/movie/${id}`,{append_to_response:"credits,similar,videos"}),
  tvDetail:      (id)    => tmdb(`/tv/${id}`,{append_to_response:"credits,similar,videos"}),
  season:        (id, s) => tmdb(`/tv/${id}/season/${s}`),
  search:        (q)     => tmdb("/search/multi",{query:q,include_adult:"false"}),
};

// ─── Helpers ──────────────────────────────────────────────
const img    = (p, s="w500")  => p ? `${CFG.IMG}/${s}${p}` : "https://placehold.co/300x450/181818/444?text=No+Image";
const back   = (p, s="w1280") => p ? `${CFG.IMG}/${s}${p}` : "";
const title  = (x) => x.title  || x.name  || "Unknown";
const year   = (x) => (x.release_date || x.first_air_date || "").slice(0,4);
const type   = (x) => x.media_type || (x.first_air_date !== undefined ? "tv" : "movie");
const rating = (x) => x.vote_average ? `${Math.round(x.vote_average*10)}%` : null;
const isPerson=(x) => x.media_type === "person";

// ─── State ─────────────────────────────────────────────────
let currentRoute = "home";
let heroItems = [], heroIdx = 0, heroTimer = null;
let watchState = { id:null, type:null, detail:null, season:1, episode:1, srcIdx:0 };
let searchOpen = false;

// ─── Router ────────────────────────────────────────────────
function route(name, params={}) {
  currentRoute = name;
  window.scrollTo(0,0);
  setNavActive(name);

  const root = document.getElementById("appRoot");
  root.innerHTML = "";

  closeSearch();
  closeMobileMenu();

  if (name === "home")   renderHome(root);
  else if (name === "movies") renderMovies(root, params);
  else if (name === "tv")     renderTV(root, params);
  else if (name === "anime")  renderAnime(root, params);
  else if (name === "search") renderSearch(root, params.q || "");
}

function setNavActive(name) {
  document.querySelectorAll(".nav-links a[data-route]").forEach(a => {
    a.classList.toggle("active", a.dataset.route === name);
  });
}

// ─── NAV scroll ────────────────────────────────────────────
window.addEventListener("scroll", () => {
  document.getElementById("nav").classList.toggle("solid", window.scrollY > 40);
});

// ─── Search toggle ─────────────────────────────────────────
function toggleSearch() {
  searchOpen = !searchOpen;
  document.getElementById("navSearch").classList.toggle("open", searchOpen);
  if (searchOpen) setTimeout(() => document.getElementById("searchInput").focus(), 50);
}
function closeSearch() {
  searchOpen = false;
  document.getElementById("navSearch").classList.remove("open");
  document.getElementById("searchInput").value = "";
}
function doSearch() {
  const q = document.getElementById("searchInput").value.trim();
  if (!q) return;
  closeSearch();
  route("search", {q});
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeSearch();
  if (e.key === "Enter" && searchOpen) doSearch();
});
document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") doSearch();
});

// mobile menu
function toggleMobileMenu() {
  const m = document.getElementById("mobileMenu");
  const b = document.querySelector(".hamburger");
  m.classList.toggle("open");
  b.classList.toggle("open");
}
function closeMobileMenu() {
  document.getElementById("mobileMenu").classList.remove("open");
  document.querySelector(".hamburger").classList.remove("open");
}

// ─── Card builder ──────────────────────────────────────────
function makeCard(item, forceType) {
  if (isPerson(item)) return null;
  const t = forceType || type(item);
  const r = rating(item);
  const div = document.createElement("div");
  div.className = "card";
  div.innerHTML = `
    <img class="card-poster" src="${img(item.poster_path)}" alt="${title(item)}" loading="lazy"/>
    <div class="card-overlay">
      <div class="card-play-btn">
        <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
      </div>
      ${r ? `<span class="card-rating">★ ${item.vote_average?.toFixed(1)}</span>` : ""}
    </div>
    <div class="card-footer">
      <p class="card-name">${title(item)}</p>
      <p class="card-sub">${year(item)}${year(item) && t ? " · " : ""}${t==="tv"?"TV":"Movie"}</p>
    </div>
  `;
  div.addEventListener("click", () => openWatch(item.id, t));
  return div;
}

function fillRow(el, items, forceType) {
  el.innerHTML = "";
  items.filter(x => !isPerson(x)).slice(0,24).forEach(x => {
    const c = makeCard(x, forceType);
    if (c) el.appendChild(c);
  });
}
function fillGrid(el, items, forceType) {
  el.innerHTML = "";
  items.filter(x => !isPerson(x)).forEach(x => {
    const c = makeCard(x, forceType);
    if (c) el.appendChild(c);
  });
}

// ─── Skeleton ──────────────────────────────────────────────
function skeleton(root, rows=3) {
  for (let i=0; i<rows; i++) {
    const t = document.createElement("div");
    t.className = "skeleton-title";
    root.appendChild(t);
    const r = document.createElement("div");
    r.className = "skeleton-row";
    for (let j=0; j<8; j++) {
      const c = document.createElement("div");
      c.className = "skeleton-card";
      r.appendChild(c);
    }
    root.appendChild(r);
  }
}

// ─── Section builder ───────────────────────────────────────
function makeSection(titleText, isGrid=false) {
  const s = document.createElement("div");
  s.className = "section";
  s.innerHTML = `<div class="section-title">${titleText}</div>`;
  const row = document.createElement("div");
  row.className = isGrid ? "cards-grid" : "cards-row";
  s.appendChild(row);
  return { section: s, row };
}

// ─── Hero ──────────────────────────────────────────────────
function buildHero(items) {
  heroItems = items.filter(x => x.backdrop_path && x.overview).slice(0,8);
  heroIdx = 0;
  const hero = document.createElement("div");
  hero.className = "hero";
  hero.innerHTML = `
    <div class="hero-bg" id="heroBg"></div>
    <div class="hero-gradient"></div>
    <div class="hero-content" id="heroContent">
      <p class="hero-title" id="heroTitle"></p>
      <div class="hero-meta" id="heroMeta"></div>
      <p class="hero-desc" id="heroDesc"></p>
      <div class="hero-btns" id="heroBtns"></div>
    </div>
    <div class="hero-dots" id="heroDots"></div>
  `;
  return hero;
}
function showHero(idx) {
  const item = heroItems[idx];
  if (!item) return;
  const t = type(item);
  document.getElementById("heroBg").style.cssText = `background-image:url('${back(item.backdrop_path)}'); background-size:cover; background-position:center 20%;`;
  document.getElementById("heroTitle").textContent = title(item);
  const r = rating(item);
  document.getElementById("heroMeta").innerHTML = `
    ${r ? `<span class="hero-match">${r} Match</span>` : ""}
    ${year(item) ? `<span class="hero-year">${year(item)}</span>` : ""}
    <span class="hero-type">${t==="tv"?"SERIES":"FILM"}</span>
  `;
  document.getElementById("heroDesc").textContent = (item.overview||"").slice(0,200) + ((item.overview||"").length>200?"…":"");
  document.getElementById("heroBtns").innerHTML = `
    <button class="btn-play" onclick="openWatch(${item.id},'${t}')">
      <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
      Play
    </button>
    <button class="btn-more" onclick="openWatch(${item.id},'${t}')">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
      More Info
    </button>
  `;
  document.querySelectorAll(".hero-dot").forEach((d,i) => d.classList.toggle("active", i===idx));
}
function buildDots() {
  const dots = document.getElementById("heroDots");
  if (!dots) return;
  dots.innerHTML = heroItems.map((_,i) => `<button class="hero-dot${i===0?" active":""}" onclick="jumpHero(${i})"></button>`).join("");
}
function jumpHero(i) {
  heroIdx = i; showHero(i);
  clearInterval(heroTimer);
  heroTimer = setInterval(() => { heroIdx=(heroIdx+1)%heroItems.length; showHero(heroIdx); }, 7000);
}

// ─── HOME ──────────────────────────────────────────────────
async function renderHome(root) {
  skeleton(root, 4);
  const [trending, movies, tv, topRated] = await Promise.all([
    API.trending(), API.popular(), API.popularTV(), API.topRated(),
  ]).catch(() => [null,null,null,null]);

  root.innerHTML = "";

  if (!trending) {
    root.innerHTML = `<div style="padding:6rem 4vw;text-align:center;color:#666">
      <p style="font-size:1.1rem;margin-bottom:.5rem">⚠️ API Key Required</p>
      <p style="font-size:.85rem">Open <code>app.js</code> and replace <strong>YOUR_TMDB_API_KEY</strong> with your free key from <a href="https://www.themoviedb.org/settings/api" style="color:#e50914" target="_blank">TMDB</a></p>
    </div>`;
    return;
  }

  // Hero
  const hero = buildHero(trending.results);
  root.appendChild(hero);
  buildDots();
  showHero(0);
  clearInterval(heroTimer);
  heroTimer = setInterval(() => { heroIdx=(heroIdx+1)%heroItems.length; showHero(heroIdx); }, 7000);

  const content = document.createElement("div");
  content.className = "page-content";
  root.appendChild(content);

  const rows = [
    { title: "Trending Now",       items: trending.results,  type: null },
    { title: "Popular Movies",     items: movies.results,    type: "movie" },
    { title: "Popular TV Shows",   items: tv.results,        type: "tv" },
    { title: "Top Rated Movies",   items: topRated.results,  type: "movie" },
  ];
  for (const { title: t, items, type: ft } of rows) {
    const { section, row } = makeSection(t);
    fillRow(row, items, ft);
    content.appendChild(section);
  }
  content.appendChild(makeFooter());
}

// ─── MOVIES ────────────────────────────────────────────────
async function renderMovies(root, params={}) {
  root.innerHTML = `
    <div class="page-hero">
      <h1>Movies</h1>
      <p>Popular, top-rated, and now-playing films</p>
    </div>
    <div class="pills" id="genrePills"><div class="pill active" data-id="">All</div></div>
  `;
  skeleton(root, 3);

  const [popular, topRated, nowPlaying, upcoming, genreData] = await Promise.all([
    API.popular(), API.topRated(), API.nowPlaying(), API.upcoming(), API.movieGenres(),
  ]).catch(()=>[]);

  // rebuild after skeleton
  const after = root.querySelector(".page-hero");
  // remove skeletons
  root.querySelectorAll(".skeleton-title,.skeleton-row").forEach(e=>e.remove());

  // genre pills
  const pills = root.querySelector("#genrePills");
  genreData?.genres?.forEach(g => {
    const btn = document.createElement("div");
    btn.className = "pill";
    btn.dataset.id = g.id;
    btn.textContent = g.name;
    btn.onclick = () => filterMovieGenre(g.id, btn, root);
    pills.appendChild(btn);
  });
  pills.querySelector("[data-id='']").onclick = () => filterMovieGenre("", pills.querySelector("[data-id='']"), root);

  const content = document.createElement("div");
  content.className = "page-content";
  content.id = "movieContent";
  root.appendChild(content);

  [
    ["Now Playing", nowPlaying?.results, "movie"],
    ["Popular Movies", popular?.results, "movie"],
    ["Top Rated", topRated?.results, "movie"],
    ["Coming Soon", upcoming?.results, "movie"],
  ].forEach(([t,items,ft]) => {
    if (!items) return;
    const { section, row } = makeSection(t);
    fillRow(row, items, ft);
    content.appendChild(section);
  });
  content.appendChild(makeFooter());
}

async function filterMovieGenre(id, btn, root) {
  document.querySelectorAll("#genrePills .pill").forEach(p=>p.classList.remove("active"));
  btn.classList.add("active");
  const content = document.getElementById("movieContent");
  if (!content) return;
  content.innerHTML = `<div class="skeleton-row">${Array(8).fill('<div class="skeleton-card"></div>').join("")}</div>`;
  const data = id ? await API.discoverMovie(id) : await API.popular();
  content.innerHTML = "";
  const { section, row } = makeSection(id ? btn.textContent : "All Movies", true);
  fillGrid(row, data?.results || [], "movie");
  content.appendChild(section);
  content.appendChild(makeFooter());
}

// ─── TV ────────────────────────────────────────────────────
async function renderTV(root, params={}) {
  root.innerHTML = `
    <div class="page-hero">
      <h1>TV Shows</h1>
      <p>Popular series, airing today, and more</p>
    </div>
    <div class="pills" id="genrePills"><div class="pill active" data-id="">All</div></div>
  `;
  skeleton(root, 3);

  const [popular, topRated, airing, onAir, genreData] = await Promise.all([
    API.popularTV(), API.topRatedTV(), API.airingToday(), API.onTheAir(), API.tvGenres(),
  ]).catch(()=>[]);

  root.querySelectorAll(".skeleton-title,.skeleton-row").forEach(e=>e.remove());

  const pills = root.querySelector("#genrePills");
  genreData?.genres?.forEach(g => {
    const btn = document.createElement("div");
    btn.className = "pill";
    btn.dataset.id = g.id;
    btn.textContent = g.name;
    btn.onclick = () => filterTVGenre(g.id, btn, root);
    pills.appendChild(btn);
  });
  pills.querySelector("[data-id='']").onclick = () => filterTVGenre("", pills.querySelector("[data-id='']"), root);

  const content = document.createElement("div");
  content.className = "page-content";
  content.id = "tvContent";
  root.appendChild(content);

  [
    ["Airing Today", airing?.results, "tv"],
    ["On The Air", onAir?.results, "tv"],
    ["Popular Series", popular?.results, "tv"],
    ["Top Rated Series", topRated?.results, "tv"],
  ].forEach(([t,items,ft]) => {
    if (!items) return;
    const { section, row } = makeSection(t);
    fillRow(row, items, ft);
    content.appendChild(section);
  });
  content.appendChild(makeFooter());
}

async function filterTVGenre(id, btn, root) {
  document.querySelectorAll("#genrePills .pill").forEach(p=>p.classList.remove("active"));
  btn.classList.add("active");
  const content = document.getElementById("tvContent");
  if (!content) return;
  content.innerHTML = `<div class="skeleton-row">${Array(8).fill('<div class="skeleton-card"></div>').join("")}</div>`;
  const data = id ? await API.discoverTV(id) : await API.popularTV();
  content.innerHTML = "";
  const { section, row } = makeSection(id ? btn.textContent : "All Shows", true);
  fillGrid(row, data?.results || [], "tv");
  content.appendChild(section);
  content.appendChild(makeFooter());
}

// ─── ANIME ─────────────────────────────────────────────────
async function renderAnime(root) {
  root.innerHTML = `<div class="page-hero"><h1>Anime</h1><p>Japanese animation — movies & series</p></div>`;
  skeleton(root, 2);

  const [series, movies, trending] = await Promise.all([
    API.anime(), API.animeMovies(), API.trendingTV(),
  ]).catch(()=>[]);

  root.querySelectorAll(".skeleton-title,.skeleton-row").forEach(e=>e.remove());

  const trendingAnime = (trending?.results||[]).filter(x => x.original_language==="ja");
  const content = document.createElement("div");
  content.className = "page-content";
  root.appendChild(content);

  [
    ["Trending Anime", trendingAnime, "tv"],
    ["Popular Anime Series", series?.results, "tv"],
    ["Anime Movies", movies?.results, "movie"],
  ].forEach(([t,items,ft]) => {
    if (!items?.length) return;
    const { section, row } = makeSection(t);
    fillRow(row, items, ft);
    content.appendChild(section);
  });
  content.appendChild(makeFooter());
}

// ─── SEARCH ────────────────────────────────────────────────
async function renderSearch(root, q) {
  root.innerHTML = `
    <div class="search-page">
      <h2>Results for "<em>${q}</em>"</h2>
      <div class="skeleton-row" id="searchSkeletons">
        ${Array(8).fill('<div class="skeleton-card"></div>').join("")}
      </div>
      <div class="cards-grid" id="searchGrid"></div>
    </div>
  `;
  const data = await API.search(q).catch(()=>null);
  document.getElementById("searchSkeletons")?.remove();
  const grid = document.getElementById("searchGrid");
  if (!grid) return;
  const results = (data?.results||[]).filter(x=>!isPerson(x));
  if (!results.length) {
    grid.innerHTML = `<div class="search-empty">
      <svg width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
      <p>No results for "<strong>${q}</strong>"</p>
    </div>`;
    return;
  }
  fillGrid(grid, results);
}

// ─── WATCH ─────────────────────────────────────────────────
async function openWatch(id, t) {
  watchState = { id, type: t, detail: null, season: 1, episode: 1, srcIdx: 0 };
  const modal = document.getElementById("watchModal");
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
  document.getElementById("watchTitle").textContent = "";
  document.getElementById("embedContainer").innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#000;color:#555;font-size:.9rem;">Loading player…</div>`;
  document.getElementById("watchDetails").innerHTML = "";
  document.getElementById("relatedRow").innerHTML = "";
  document.getElementById("episodeControls").style.display = "none";
  document.getElementById("sourceBtns").innerHTML = "";

  try {
    const detail = t === "tv" ? await API.tvDetail(id) : await API.movieDetail(id);
    watchState.detail = detail;
    renderWatchUI(detail, t);
  } catch(e) {
    document.getElementById("embedContainer").innerHTML = `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#111;color:#888">Failed to load. Check API key.</div>`;
  }
}

function renderWatchUI(detail, t) {
  const name = title(detail);
  document.getElementById("watchTitle").textContent = name;

  // iframe
  updateIframe();

  // source buttons
  const bar = document.getElementById("sourceBtns");
  bar.innerHTML = `<span class="source-label">Source:</span>`;
  CFG.sources.forEach((s, i) => {
    const btn = document.createElement("button");
    btn.className = `src-btn${i===0?" active":""}`;
    btn.textContent = s;
    btn.onclick = () => {
      watchState.srcIdx = i;
      document.querySelectorAll(".src-btn").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      updateIframe();
    };
    bar.appendChild(btn);
  });

  // TV episode controls
  if (t === "tv" && detail.number_of_seasons) {
    const ctrl = document.getElementById("episodeControls");
    ctrl.style.display = "block";
    const sSel = document.getElementById("seasonSel");
    sSel.innerHTML = Array.from({length: detail.number_of_seasons}, (_,i) =>
      `<option value="${i+1}">Season ${i+1}</option>`
    ).join("");
    sSel.value = 1;
    loadEpisodes(detail.id, 1);
  }

  // Details
  const genres = (detail.genres||[]).map(g=>`<span class="wd-genre">${g.name}</span>`).join("");
  const runtime = detail.runtime ? `${detail.runtime} min` : (detail.episode_run_time?.[0] ? `~${detail.episode_run_time[0]} min/ep` : "");
  const cast = (detail.credits?.cast||[]).slice(0,8).map(c=>c.name).join(", ");
  const r = rating(detail);

  document.getElementById("watchDetails").innerHTML = `
    <p class="wd-title">${name}</p>
    <div class="wd-meta">
      ${r ? `<span class="wd-match">${r} Match</span>` : ""}
      ${year(detail) ? `<span class="wd-year">${year(detail)}</span>` : ""}
      ${runtime ? `<span class="wd-runtime">${runtime}</span>` : ""}
      ${detail.status ? `<span class="wd-badge">${detail.status}</span>` : ""}
    </div>
    <div class="wd-genres">${genres}</div>
    <p class="wd-overview">${detail.overview||""}</p>
    ${cast ? `<p class="wd-cast"><strong>Cast:</strong> ${cast}</p>` : ""}
  `;

  // Related
  const related = document.getElementById("relatedRow");
  const similar = detail.similar?.results?.filter(x=>!isPerson(x)).slice(0,18) || [];
  if (similar.length) {
    const { section, row } = makeSection("More Like This");
    fillRow(row, similar, t);
    related.appendChild(section);
  }
}

function updateIframe() {
  const { id, type: t, season, episode, srcIdx } = watchState;
  let url;
  if (t === "tv") {
    url = srcIdx===0 ? CFG.embedTV(id,season,episode) :
          srcIdx===1 ? CFG.embedTV2(id,season,episode) :
                       CFG.embedTV3(id,season,episode);
  } else {
    url = srcIdx===0 ? CFG.embedMovie(id) :
          srcIdx===1 ? CFG.embedMovie2(id) :
                       CFG.embedMovie3(id);
  }
  const container = document.getElementById("embedContainer");
  container.innerHTML = `<iframe id="playerIframe" src="${url}" allowfullscreen allow="autoplay;fullscreen" frameborder="0"></iframe>`;
}

async function loadEpisodes(showId, season) {
  const sel = document.getElementById("episodeSel");
  if (!sel) return;
  sel.innerHTML = `<option>Loading…</option>`;
  try {
    const data = await API.season(showId, season);
    sel.innerHTML = (data.episodes||[]).map(ep =>
      `<option value="${ep.episode_number}">Ep ${ep.episode_number}: ${ep.name}</option>`
    ).join("");
  } catch {
    sel.innerHTML = Array.from({length:24},(_,i)=>`<option value="${i+1}">Episode ${i+1}</option>`).join("");
  }
  sel.value = 1;
  watchState.episode = 1;
}

async function onSeasonChange() {
  watchState.season = +document.getElementById("seasonSel").value;
  watchState.episode = 1;
  await loadEpisodes(watchState.id, watchState.season);
  updateIframe();
}
function onEpisodeChange() {
  watchState.episode = +document.getElementById("episodeSel").value;
  updateIframe();
}

function closeWatch() {
  document.getElementById("watchModal").classList.remove("open");
  document.body.style.overflow = "";
  document.getElementById("playerIframe")?.remove();
  document.getElementById("embedContainer").innerHTML = "";
}

// ─── FOOTER ────────────────────────────────────────────────
function makeFooter() {
  const f = document.createElement("footer");
  f.className = "footer";
  f.innerHTML = `
    <span class="footer-logo">STRMS</span>
    Content data provided by <a href="https://www.themoviedb.org" target="_blank">TMDB</a>.
    Videos embedded from third-party sources — no video is hosted by STRMS.
  `;
  return f;
}

// ─── TOAST ─────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2800);
}

// ─── INIT ──────────────────────────────────────────────────
route("home");
