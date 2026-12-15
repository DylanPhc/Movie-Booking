/**
 * ==========================================================
 * CINECLOUD - SAFE POSTERS & PROCEDURAL EDITORIAL SVG ART
 * (public/js/posters.js)
 * ==========================================================
 */

const Posters = (() => {
  function escapeHtml(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  const LOCAL_POSTER_PATH_RE =
    /^\/?images\/posters\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i;

  const CURATED_POSTER_ENTRIES = [
    { keywords: ["avengers", "endgame", "biệt đội"], path: "images/posters/avengers-endgame.jpg" },
    { keywords: ["spider", "no way home", "người nhện"], path: "images/posters/spiderman-no-way-home.jpg" },
    { keywords: ["minion", "monster", "kẻ cắp mặt trăng"], path: "images/posters/minions-and-monsters.jpg" },
    { keywords: ["la la land", "những kẻ khờ"], path: "images/posters/la-la-land.jpg" },
    { keywords: ["interstellar", "hố đen"], path: "images/posters/interstellar.jpg" },
    { keywords: ["dune", "hành tinh cát"], path: "images/posters/dune-part-two.jpg" },
    { keywords: ["inside out", "mảnh ghép cảm xúc"], path: "images/posters/inside-out-2.jpg" },
    { keywords: ["oppenheimer"], path: "images/posters/oppenheimer.jpg" },
    { keywords: ["a quiet place", "day one", "vùng đất câm lặng"], path: "images/posters/a-quiet-place-day-one.jpg" },
    { keywords: ["deadpool", "wolverine"], path: "images/posters/deadpool-and-wolverine.jpg" },
    { keywords: ["wicked"], path: "images/posters/wicked.jpg" },
    { keywords: ["wild robot", "robot hoang dã"], path: "images/posters/the-wild-robot.jpg" },
    { keywords: ["fire and ash", "lửa và tro"], path: "images/posters/avatar-fire-and-ash.jpg" },
    { keywords: ["way of water", "dòng chảy của nước"], path: "images/posters/avatar-way-of-water.jpg" },
    { keywords: ["gladiator", "võ sĩ giác đấu"], path: "images/posters/gladiator-ii.jpg" },
    { keywords: ["godzilla", "kong"], path: "images/posters/godzilla-x-kong.jpg" },
    { keywords: ["kung fu panda"], path: "images/posters/kung-fu-panda-4.jpg" },
    { keywords: ["moana"], path: "images/posters/moana-2.jpg" },
    { keywords: ["sinners"], path: "images/posters/sinners.jpg" },
    { keywords: ["we live in time"], path: "images/posters/we-live-in-time.jpg" },
    { keywords: ["mission: impossible", "final reckoning", "nghiệp báo cuối cùng"], path: "images/posters/mission-impossible-final-reckoning.jpg" },
    { keywords: ["zootopia"], path: "images/posters/zootopia-2.jpg" },
    { keywords: ["f1:", "f1 the movie", "f1: the movie"], path: "images/posters/f1-movie.png" },
    { keywords: ["lilo", "stitch"], path: "images/posters/lilo-and-stitch.jpg" },
    { keywords: ["fantastic four", "bộ tứ siêu đẳng"], path: "images/posters/fantastic-four-first-steps.jpg" },
    { keywords: ["titanic"], path: "images/posters/titanic.jpg" },
    { keywords: ["inception"], path: "images/posters/inception.jpg" },
    { keywords: ["dark knight", "kỵ sĩ bóng đêm"], path: "images/posters/the-dark-knight.jpg" },
    { keywords: ["spirited away", "vùng đất linh hồn"], path: "images/posters/spirited-away.jpg" },
    { keywords: ["parasite", "ký sinh trùng"], path: "images/posters/parasite.jpg" },
  ];

  const CURATED_POSTER_LIST = CURATED_POSTER_ENTRIES.map((e) => e.path);

  /**
   * Strict URL sanitizer: accepts http:/https: URLs and vetted local poster paths only.
   */
  function isSafePosterUrl(url) {
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (
      !trimmed.includes("..") &&
      !trimmed.startsWith("//") &&
      LOCAL_POSTER_PATH_RE.test(trimmed)
    ) {
      return true;
    }
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  /**
   * Maps movies with blank poster_url (e.g. seed.sql rows) to curated local posters.
   */
  function resolveCuratedPosterUrl(movie) {
    const title = String(movie?.title || "").toLowerCase();
    for (const entry of CURATED_POSTER_ENTRIES) {
      if (entry.keywords.some((kw) => title.includes(kw))) {
        return entry.path;
      }
    }
    return null;
  }

  function hashString(str) {
    let h = 2166136261;
    const s = String(str || "cinecloud");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function getPaletteForMovie(movie) {
    const genre = (movie?.genre || "").toLowerCase();
    if (
      genre.includes("sci-fi") ||
      genre.includes("scifi") ||
      genre.includes("sci fi") ||
      genre.includes("science") ||
      genre.includes("viễn tưởng") ||
      genre.includes("khoa học") ||
      genre.includes("cosmic") ||
      /\bsci\b/.test(genre)
    ) {
      return {
        bg1: "#090d26",
        bg2: "#1e1b4b",
        accent: "#38bdf8",
        accent2: "#a855f7",
        ink: "#ffffff",
        tag: "SCI-FI / COSMIC",
      };
    }
    if (genre.includes("hành động") || genre.includes("action")) {
      return {
        bg1: "#0f172a",
        bg2: "#31102f",
        accent: "#f43f5e",
        accent2: "#f59e0b",
        ink: "#ffffff",
        tag: "ACTION / PREMIERE",
      };
    }
    if (genre.includes("hài") || genre.includes("comedy")) {
      return {
        bg1: "#1e1b4b",
        bg2: "#7c2d12",
        accent: "#fbbf24",
        accent2: "#38bdf8",
        ink: "#ffffff",
        tag: "COMEDY / FEATURE",
      };
    }
    if (
      genre.includes("tình cảm") ||
      genre.includes("romance") ||
      genre.includes("drama")
    ) {
      return {
        bg1: "#1f1638",
        bg2: "#881337",
        accent: "#fb7185",
        accent2: "#fda4af",
        ink: "#ffffff",
        tag: "ROMANCE / CINEMA",
      };
    }
    if (
      genre.includes("kinh dị") ||
      genre.includes("horror") ||
      genre.includes("thriller")
    ) {
      return {
        bg1: "#09090b",
        bg2: "#450a0a",
        accent: "#ef4444",
        accent2: "#a1a1aa",
        ink: "#fafafa",
        tag: "THRILLER / NIGHT",
      };
    }
    if (genre.includes("hoạt hình") || genre.includes("anim")) {
      return {
        bg1: "#0c4a6e",
        bg2: "#312e81",
        accent: "#38bdf8",
        accent2: "#facc15",
        ink: "#ffffff",
        tag: "ANIMATION / FAMILY",
      };
    }
    const fallbacks = [
      {
        bg1: "#0f172a",
        bg2: "#1e293b",
        accent: "#e11d48",
        accent2: "#f59e0b",
        ink: "#ffffff",
        tag: "CINECLOUD SELECT",
      },
      {
        bg1: "#172554",
        bg2: "#3b0764",
        accent: "#f59e0b",
        accent2: "#60a5fa",
        ink: "#ffffff",
        tag: "CINECLOUD FEATURE",
      },
      {
        bg1: "#111827",
        bg2: "#064e3b",
        accent: "#10b981",
        accent2: "#fbbf24",
        ink: "#ffffff",
        tag: "NOW SHOWING",
      },
    ];
    return fallbacks[hashString(movie?.title || movie?.id) % fallbacks.length];
  }

  function wrapTitleLines(title, maxChars = 16, maxLines = 3) {
    const words = String(title || "CineCloud Movie")
      .trim()
      .split(/\s+/);
    const lines = [];
    let current = "";
    for (const w of words) {
      if (!current) {
        current = w;
      } else if ((current + " " + w).length <= maxChars) {
        current += " " + w;
      } else {
        lines.push(current);
        current = w;
        if (lines.length === maxLines - 1) break;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    if (
      lines.length === maxLines &&
      words.join(" ").length > lines.join(" ").length + 2
    ) {
      lines[maxLines - 1] =
        lines[maxLines - 1].slice(0, Math.max(3, maxChars - 1)) + "…";
    }
    return lines;
  }

  /**
   * Generates deterministic 2:3 editorial SVG poster markup (safe escaped text).
   */
  function getProceduralPosterSvg(movie) {
    const title = movie?.title || "CineCloud Movie";
    const genre = movie?.genre || "Cinema";
    const duration = Number(movie?.duration_min) || 120;
    const seed = hashString(`${movie?.id || 0}-${title}`);
    const pal = getPaletteForMovie(movie);
    const gradId = `cg-${seed}`;
    const lines = wrapTitleLines(title, 15, 3);
    const angle = (seed % 40) - 20;
    const cx = 175 + (seed % 60);
    const cy = 140 + (seed % 50);

    const titleTspans = lines
      .map(
        (line, idx) =>
          `<tspan x="24" dy="${idx === 0 ? 0 : 30}">${escapeHtml(line)}</tspan>`,
      )
      .join("");

    return `
      <svg class="procedural-poster-svg" viewBox="0 0 300 450" role="img" aria-label="${escapeHtml(title)}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${pal.bg1}" />
            <stop offset="100%" stop-color="${pal.bg2}" />
          </linearGradient>
        </defs>
        <rect width="300" height="450" fill="url(#${gradId})" />
        <g opacity="0.16" stroke="#ffffff" stroke-width="1">
          <line x1="0" y1="90" x2="300" y2="90" />
          <line x1="0" y1="360" x2="300" y2="360" />
          <line x1="24" y1="0" x2="24" y2="450" />
          <line x1="276" y1="0" x2="276" y2="450" />
        </g>
        <g transform="rotate(${angle} ${cx} ${cy})">
          <circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="${pal.accent}" stroke-width="2" opacity="0.55" />
          <circle cx="${cx}" cy="${cy}" r="66" fill="${pal.accent}" opacity="0.18" />
          <circle cx="${cx - 32}" cy="${cy + 24}" r="38" fill="${pal.accent2}" opacity="0.22" />
          <rect x="${cx - 55}" y="${cy - 8}" width="110" height="16" rx="8" fill="${pal.accent2}" opacity="0.35" />
        </g>
        <rect x="24" y="28" width="12" height="4" rx="2" fill="${pal.accent}" />
        <text x="42" y="34" fill="#cbd5e1" font-family="'JetBrains Mono', monospace" font-size="10" font-weight="700" letter-spacing="2">${escapeHtml(pal.tag)}</text>
        <rect x="24" y="264" width="44" height="4" rx="2" fill="${pal.accent}" />
        <text x="24" y="298" fill="${pal.ink}" font-family="'Be Vietnam Pro', sans-serif" font-size="24" font-weight="800">${titleTspans}</text>
        <text x="24" y="405" fill="${pal.accent2}" font-family="'JetBrains Mono', monospace" font-size="11" font-weight="700">${escapeHtml(genre.toUpperCase())} • ${duration} MIN</text>
        <text x="24" y="426" fill="#94a3b8" font-family="'JetBrains Mono', monospace" font-size="10" letter-spacing="1.5">CINECLOUD TICKETING</text>
      </svg>
    `.trim();
  }

  function getFallbackPosterHtml(title, genre, id = 0, duration = 120) {
    return `<div class="movie-poster-fallback">${getProceduralPosterSvg({ id, title, genre, duration_min: duration })}</div>`;
  }

  function buildPosterHtml(movie) {
    const rawUrl =
      typeof movie?.poster_url === "string" ? movie.poster_url.trim() : "";
    if (rawUrl) {
      if (isSafePosterUrl(rawUrl)) {
        return `<img class="movie-poster-img" src="${escapeHtml(rawUrl)}" alt="${escapeHtml(movie.title || "Poster")}" data-movie-id="${escapeHtml(movie.id)}" loading="lazy">`;
      }
      // Explicitly rejected unsafe/invalid non-empty URL -> always render safe procedural SVG
      return getFallbackPosterHtml(
        movie?.title,
        movie?.genre,
        movie?.id,
        movie?.duration_min,
      );
    }
    const curated = resolveCuratedPosterUrl(movie);
    if (curated && isSafePosterUrl(curated)) {
      return `<img class="movie-poster-img" src="${escapeHtml(curated)}" alt="${escapeHtml(movie?.title || "Poster")}" data-movie-id="${escapeHtml(movie?.id)}" loading="lazy">`;
    }
    return getFallbackPosterHtml(
      movie?.title,
      movie?.genre,
      movie?.id,
      movie?.duration_min,
    );
  }

  /**
   * Attaches safe JS error handlers to poster <img> elements (zero inline onerror attributes).
   */
  function attachPosterFallbacks(rootEl, moviesById) {
    if (!rootEl) return;
    rootEl.querySelectorAll("img.movie-poster-img").forEach((img) => {
      if (img.dataset.fallbackBound === "true") return;
      img.dataset.fallbackBound = "true";
      img.addEventListener(
        "error",
        () => {
          const mid = img.getAttribute("data-movie-id");
          const movie =
            moviesById && moviesById.get ? moviesById.get(Number(mid)) : null;
          const wrap = img.parentElement;
          if (!wrap) return;
          const fallbackDiv = document.createElement("div");
          fallbackDiv.className = "movie-poster-fallback";
          fallbackDiv.innerHTML = getProceduralPosterSvg(
            movie || { id: mid, title: img.alt || "CineCloud Movie" },
          );
          wrap.replaceChild(fallbackDiv, img);
        },
        { once: true },
      );
    });
  }

  return {
    escapeHtml,
    isSafePosterUrl,
    resolveCuratedPosterUrl,
    getProceduralPosterSvg,
    getFallbackPosterHtml,
    buildPosterHtml,
    attachPosterFallbacks,
  };
})();

if (typeof window !== "undefined") {
  window.Posters = Posters;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = Posters;
}
