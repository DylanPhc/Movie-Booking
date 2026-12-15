/**
 * ==========================================================
 * CINECLOUD - MAIN APPLICATION CONTROLLER (public/js/app.js)
 * Spotlight, Quick Booking, Seat Map 2.0, Boarding Pass QR,
 * Ticket Wallet 2.0, Cloud Diagnostics & Modal Stack Manager
 * ==========================================================
 */

const App = (() => {
  let allMovies = [];
  let filteredMovies = [];
  let selectedMovie = null;
  let selectedShowtime = null;
  let currentMovieShowtimes = [];
  let activeGenre = "all";
  let watchlistOnly = false;
  let sortOrder = "default";
  let spotlightIndex = 0;
  let activeSection = "all"; // 'all' = 3 hàng | 'hot' | 'upcoming' | 'classic' = trang "Xem tất cả"
  let viewAllPage = 1;
  const VIEW_ALL_PAGE_SIZE = 8;
  const SECTION_ORDER = ["hot", "upcoming", "classic"];
  const SECTION_TITLE_KEY = {
    hot: "row_hot",
    upcoming: "row_upcoming",
    classic: "row_classic",
  };

  // Caches
  const showtimesCache = new Map(); // movieId -> showtimes[]
  const bookedSeatsCache = new Map(); // showtimeId -> string[]
  let watchlistIds = new Set();

  // Ticket Wallet state
  let cachedBookings = [];
  let walletTab = "all";
  let walletSearchQuery = "";
  let activeTicketData = null;

  // Modal stack & async guards
  const modalStack = [];
  let lastFocusedEl = null;
  let detailsLoadSeq = 0;
  let bookingLoadSeq = 0;
  let isBookingSubmitting = false;

  // Timers
  let coldStartTimer = null;
  let coldStartTickTimer = null;
  let coldStartStartedAt = 0;
  let coldStartRetryIn = 15;
  let seatAutoRefreshEnabled = true;
  let seatRefreshCountdown = 15;
  let seatRefreshInterval = null;
  let diagAutoPingInterval = null;
  let bootDemoOverride = false;
  let quickShowtimeSeq = 0;
  let preloadShowtimesPromise = null;

  function getApi() {
    if (typeof API !== "undefined") return API;
    if (typeof window !== "undefined" && window.API) return window.API;
    return null;
  }

  function getAuth() {
    if (typeof Auth !== "undefined") return Auth;
    if (typeof window !== "undefined" && window.Auth) return window.Auth;
    return null;
  }

  function getSeats() {
    if (typeof Seats !== "undefined") return Seats;
    if (typeof window !== "undefined" && window.Seats) return window.Seats;
    return null;
  }

  function getI18n() {
    if (typeof I18n !== "undefined") return I18n;
    if (typeof window !== "undefined" && window.I18n) return window.I18n;
    return null;
  }

  function getPosters() {
    if (typeof Posters !== "undefined") return Posters;
    if (typeof window !== "undefined" && window.Posters) return window.Posters;
    return null;
  }

  function getQR() {
    if (typeof CineQR !== "undefined") return CineQR;
    if (typeof window !== "undefined" && window.CineQR) return window.CineQR;
    return null;
  }

  function t(key, params) {
    const i18n = getI18n();
    return i18n ? i18n.t(key, params) : key;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
  // Ưu tiên trường section do server trả; nếu không có thì tính theo release_date (dùng cho Demo)
  function getMovieSection(movie) {
    if (movie && SECTION_ORDER.includes(movie.section)) return movie.section;
    const raw =
      movie && movie.release_date
        ? String(movie.release_date).slice(0, 10)
        : "";
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "hot";
    const release = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.round((release - today) / 86400000);
    if (days > 0) return "upcoming";
    if (days <= -365) return "classic";
    return "hot";
  }

  function formatReleaseDate(movie) {
    const m = String((movie && movie.release_date) || "")
      .slice(0, 10)
      .match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
  }

  function getSectionMovies(sec) {
    const list = filteredMovies.filter((m) => getMovieSection(m) === sec);
    if (sortOrder !== "default") return list; // người dùng đã chọn cách sắp xếp riêng
    const arr = list.slice();
    if (sec === "hot")
      arr.sort(
        (a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0),
      );
    else if (sec === "upcoming")
      arr.sort((a, b) =>
        String(a.release_date).localeCompare(String(b.release_date)),
      );
    else arr.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
    return arr;
  }

  function updateRowArrows(track) {
    const wrap = track.closest(".movie-row-scroller");
    if (!wrap) return;
    const prev = wrap.querySelector(".row-arrow-prev");
    const next = wrap.querySelector(".row-arrow-next");
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next)
      next.disabled =
        track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  }

  function bindRowArrows(track) {
    track.addEventListener("scroll", () => updateRowArrows(track), {
      passive: true,
    });
    updateRowArrows(track);
  }

  function scrollToCatalog() {
    document
      .getElementById("catalogSection")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function isSafePosterUrl(url) {
    const posters = getPosters();
    if (posters && posters.isSafePosterUrl) {
      return posters.isSafePosterUrl(url);
    }
    if (typeof url !== "string") return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (
      !trimmed.includes("..") &&
      !trimmed.startsWith("//") &&
      /^\/?images\/posters\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(trimmed)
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

  function getFallbackPosterHtml(title, genre, id = 0, duration = 120) {
    const posters = getPosters();
    if (posters && posters.getFallbackPosterHtml) {
      return posters.getFallbackPosterHtml(title, genre, id, duration);
    }
    return `
      <div class="movie-poster-fallback">
        <div class="fallback-title">${escapeHtml(title)}</div>
        <div class="fallback-sub">${escapeHtml(genre || "Cinema")} • CineCloud</div>
      </div>
    `;
  }

  function normalizeSearchText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .trim();
  }

  function formatBookingCode(booking) {
    if (!booking) return "BK-000";
    if (booking.booking_code) {
      const clean = String(booking.booking_code).replace(/^#/, "").trim();
      return clean || "BK-000";
    }
    if (booking.id !== undefined && booking.id !== null) {
      return `BK-${booking.id}`;
    }
    return "BK-000";
  }

  function getLocale() {
    const i18n = getI18n();
    return i18n && i18n.getLang() === "en" ? "en-GB" : "vi-VN";
  }

  function formatTimeVN(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "--:--";
    return d.toLocaleTimeString(getLocale(), {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      hourCycle: "h23",
    });
  }

  function formatDateShortVN(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "--/--";
    return d.toLocaleDateString(getLocale(), {
      timeZone: "Asia/Ho_Chi_Minh",
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
    });
  }

  function formatDateTimeVN(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "--";
    return d.toLocaleString(getLocale(), {
      timeZone: "Asia/Ho_Chi_Minh",
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour12: false,
      hourCycle: "h23",
    });
  }

  function formatDateGroupKeyVN(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "unknown";
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  }

  function loadWatchlist() {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = JSON.parse(
        localStorage.getItem("cinecloud_watchlist") || "[]",
      );
      watchlistIds = new Set(
        Array.isArray(raw) ? raw.map(Number).filter((n) => !isNaN(n)) : [],
      );
    } catch (e) {
      watchlistIds = new Set();
    }
    updateWatchlistFilterUI();
  }

  function saveWatchlist() {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(
        "cinecloud_watchlist",
        JSON.stringify(Array.from(watchlistIds)),
      );
    }
    updateWatchlistFilterUI();
  }

  function toggleWatchlist(movieId) {
    const id = Number(movieId);
    if (watchlistIds.has(id)) {
      watchlistIds.delete(id);
    } else {
      watchlistIds.add(id);
    }
    saveWatchlist();
    renderMovieCards();
    if (selectedMovie && Number(selectedMovie.id) === id) {
      updateModalWatchlistBtn(selectedMovie);
    }
  }

  function updateWatchlistFilterUI() {
    if (typeof document === "undefined") return;
    const btn = document.getElementById("watchlistFilterBtn");
    const lbl = document.getElementById("watchlistFilterLabel");
    if (lbl) {
      lbl.textContent = t("filter_watchlist", { count: watchlistIds.size });
    }
    if (btn) {
      btn.classList.toggle("active", watchlistOnly);
      btn.setAttribute("aria-pressed", watchlistOnly ? "true" : "false");
    }
  }

  // ================= COLD-START WAKE-UP BANNER =================
  function startColdStartWatcher() {
    if (typeof document === "undefined") return;
    if (
      typeof localStorage !== "undefined" &&
      localStorage.getItem("force_demo_mode") === "true"
    )
      return;
    stopColdStartWatcher();
    coldStartStartedAt = Date.now();
    coldStartRetryIn = 15;

    coldStartTimer = setTimeout(() => {
      const banner = document.getElementById("coldStartBanner");
      if (!banner) return;
      banner.hidden = false;
      updateColdStartText();
      coldStartTickTimer = setInterval(() => {
        coldStartRetryIn--;
        if (coldStartRetryIn <= 0) {
          coldStartRetryIn = 15;
          checkServerConnection();
        }
        updateColdStartText();
      }, 1000);
    }, 2000);
  }

  function updateColdStartText() {
    const desc = document.getElementById("coldStartDesc");
    if (!desc) return;
    const sec = Math.max(
      2,
      Math.floor((Date.now() - coldStartStartedAt) / 1000),
    );
    desc.textContent = t("cold_start_desc", { sec, retry: coldStartRetryIn });
  }

  function stopColdStartWatcher() {
    if (coldStartTimer) {
      clearTimeout(coldStartTimer);
      coldStartTimer = null;
    }
    if (coldStartTickTimer) {
      clearInterval(coldStartTickTimer);
      coldStartTickTimer = null;
    }
    if (typeof document !== "undefined") {
      const banner = document.getElementById("coldStartBanner");
      if (banner) banner.hidden = true;
    }
  }

  // ================= INITIALIZATION =================
  function loadOptionalWebFonts() {
    if (
      typeof document === "undefined" ||
      (typeof navigator !== "undefined" && navigator.onLine === false)
    )
      return;
    if (document.getElementById("cinecloudWebFonts")) return;
    const link = document.createElement("link");
    link.id = "cinecloudWebFonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700&display=swap";
    document.head.appendChild(link);
  }

  async function init() {
    renderMoviesSkeleton();
    loadOptionalWebFonts();
    const i18n = getI18n();
    if (i18n && i18n.init) i18n.init();

    loadWatchlist();
    const auth = getAuth();
    if (auth && auth.init) auth.init();

    setupEventListeners();

    bootDemoOverride = false;
    startColdStartWatcher();
    await checkServerConnection();
    stopColdStartWatcher();

    if (!bootDemoOverride) {
      await loadMovies();
    }
    handleHashDeepLink();
  }

  async function checkServerConnection() {
    const api = getApi();
    if (!api) return null;

    const health = await api.checkHealth({ timeoutMs: 20000, retries: 2 });
    syncHeaderStatusPill(health);
    syncAuthDemoQuickFill();

    const auth = getAuth();
    if (auth && auth.updateUI) {
      auth.updateUI();
    }

    return health;
  }

  function syncHeaderStatusPill(health) {
    if (typeof document === "undefined") return;
    const dot = document.getElementById("statusDot");
    const text = document.getElementById("statusText");
    const demoBanner = document.getElementById("demoBanner");
    if (demoBanner) {
      const api = getApi();
      demoBanner.hidden = !(api && api.isDemoMode && api.isDemoMode());
    }
    if (!dot || !text) return;

    if (health && health.ok) {
      dot.className = "status-dot online";
      text.textContent = t("status_online", { ping: health.ping });
    } else if (
      health &&
      (health.isOffline || getApi()?.state?.serverStatus === "offline")
    ) {
      dot.className = "status-dot offline";
      text.textContent = t("status_offline");
    } else {
      dot.className = "status-dot demo";
      text.textContent = t("status_demo");
    }
  }

  function syncAuthDemoQuickFill() {
    if (typeof document === "undefined") return;
    const btn = document.getElementById("demoQuickFillBtn");
    const api = getApi();
    if (btn && api) {
      btn.hidden = !(api.isDemoMode && api.isDemoMode());
    }
  }

  // ================= MOVIES, SHOWTIMES CACHE & SPOTLIGHT =================
  function renderMoviesSkeleton() {
    if (typeof document === "undefined") return;
    const grid = document.getElementById("moviesGrid");
    if (!grid) return;
    grid.classList?.remove("movies-rows-mode");
    grid.innerHTML = Array.from(
      { length: 4 },
      () => `
      <div class="movie-card skeleton-card" aria-hidden="true">
        <div class="skeleton-poster shimmer"></div>
        <div class="movie-info">
          <div class="skeleton-line skeleton-line-lg shimmer"></div>
          <div class="skeleton-line shimmer"></div>
          <div class="skeleton-line skeleton-line-sm shimmer"></div>
          <div class="skeleton-chips">
            <span class="skeleton-chip shimmer"></span>
            <span class="skeleton-chip shimmer"></span>
          </div>
        </div>
      </div>
    `,
    ).join("");
  }

  async function loadMovies() {
    const grid =
      typeof document !== "undefined"
        ? document.getElementById("moviesGrid")
        : null;
    if (grid) renderMoviesSkeleton();

    try {
      const api = getApi();
      allMovies = await api.getMovies();
      showtimesCache.clear();
      bookedSeatsCache.clear();
      renderGenreFilters();
      applyFilters();
      renderSpotlightCarousel();

      // Warm showtimes first so Quick Booking Bar doesn't issue duplicate requests
      preloadShowtimesPromise = preloadCardShowtimes();
      populateQuickBookingMovies();
    } catch (e) {
      allMovies = [];
      renderSpotlightCarousel();
      populateQuickBookingMovies();
      updateCatalogCount(0);
      if (grid) {
        grid.innerHTML = `
          <div class="state-box">
            <div class="state-icon">
              <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <div class="state-title">${escapeHtml(t("error_movies_title"))}</div>
            <div class="state-desc">${escapeHtml(e.message)}</div>
            <div class="state-actions">
              <button type="button" class="btn btn-primary" data-action="retry-movies">${escapeHtml(t("error_retry"))}</button>
              <button type="button" class="btn btn-outline" data-action="enable-demo">${escapeHtml(t("error_switch_demo"))}</button>
            </div>
          </div>
        `;
      }
    }
  }

  async function preloadCardShowtimes() {
    const api = getApi();
    if (!api || allMovies.length === 0) return;

    await Promise.allSettled(
      allMovies
        .filter((m) => getMovieSection(m) !== "upcoming")
        .map(async (m) => {
          try {
            const list = await api.getShowtimes(m.id);
            showtimesCache.set(Number(m.id), Array.isArray(list) ? list : []);
          } catch (e) {
            showtimesCache.set(Number(m.id), []);
          }
        }),
    );

    renderCardShowtimeChips();
    const quickMovieSelect = document.getElementById("quickMovieSelect");
    if (quickMovieSelect && quickMovieSelect.value) {
      populateQuickBookingShowtimes(Number(quickMovieSelect.value));
    }
  }

  function renderSpotlightCarousel() {
    if (typeof document === "undefined") return;
    const titleEl = document.getElementById("spotlightTitle");
    const metaEl = document.getElementById("spotlightMeta");
    const descEl = document.getElementById("spotlightDesc");
    const posterEl = document.getElementById("spotlightPoster");
    const bookBtn = document.getElementById("spotlightBookBtn");
    const detailsBtn = document.getElementById("spotlightDetailsBtn");
    const controlsEl = document.getElementById("spotlightControls");
    const dotsEl = document.getElementById("spotlightDots");

    const featured = allMovies
      .filter((m) => getMovieSection(m) === "hot")
      .sort((a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0))
      .slice(0, 5);
    if (featured.length === 0) {
      if (titleEl) titleEl.textContent = t("hero_empty_title");
      if (descEl) descEl.textContent = t("hero_empty_desc");
      if (metaEl) metaEl.innerHTML = "";
      if (posterEl)
        posterEl.innerHTML = getFallbackPosterHtml(
          "CineCloud",
          "Cinema",
          0,
          120,
        );
      if (bookBtn) bookBtn.disabled = true;
      if (detailsBtn) detailsBtn.disabled = true;
      if (controlsEl) controlsEl.hidden = true;
      return;
    }

    if (spotlightIndex >= featured.length) spotlightIndex = 0;
    const movie = featured[spotlightIndex];

    if (titleEl) titleEl.textContent = movie.title;
    if (descEl) descEl.textContent = movie.description || "";
    if (metaEl) {
      metaEl.innerHTML = `
        <span class="spotlight-pill">${escapeHtml(movie.genre || "Cinema")}</span>
        <span class="spotlight-pill mono-val">${escapeHtml(t("duration_min", { min: Number(movie.duration_min) || 120 }))}</span>
        <span class="spotlight-pill spotlight-pill-live">${escapeHtml(t("hero_now_showing"))}</span>
      `;
    }

    const posters = getPosters();
    if (posterEl) {
      posterEl.innerHTML = posters
        ? posters.buildPosterHtml(movie)
        : getFallbackPosterHtml(
            movie.title,
            movie.genre,
            movie.id,
            movie.duration_min,
          );
      if (posters) {
        const map = new Map([[Number(movie.id), movie]]);
        posters.attachPosterFallbacks(posterEl, map);
      }
    }

    if (bookBtn) {
      bookBtn.disabled = false;
      bookBtn.dataset.movieId = String(movie.id);
    }
    if (detailsBtn) {
      detailsBtn.disabled = false;
      detailsBtn.dataset.movieId = String(movie.id);
    }

    if (controlsEl && dotsEl) {
      controlsEl.hidden = featured.length <= 1;
      dotsEl.innerHTML = featured
        .map(
          (m, idx) => `
        <button type="button" class="spotlight-dot ${idx === spotlightIndex ? "active" : ""}" data-spotlight-idx="${idx}" aria-label="${escapeHtml(m.title)}"></button>
      `,
        )
        .join("");
    }
  }

  function populateQuickBookingMovies() {
    if (typeof document === "undefined") return;
    const movieSel = document.getElementById("quickMovieSelect");
    const stSel = document.getElementById("quickShowtimeSelect");
    const bookBtn = document.getElementById("quickBookBtn");
    if (!movieSel) return;

    // Chỉ liệt kê phim đã có suất chiếu (bỏ phim sắp chiếu)
    const bookable = allMovies.filter((m) => getMovieSection(m) !== "upcoming");

    const prev = movieSel.value;
    movieSel.innerHTML =
      `<option value="">${escapeHtml(t("quick_movie_placeholder"))}</option>` +
      bookable
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.title)}</option>`,
        )
        .join("");

    if (prev && bookable.some((m) => String(m.id) === prev)) {
      movieSel.value = prev;
      populateQuickBookingShowtimes(Number(prev));
    } else if (bookable.length > 0) {
      movieSel.value = String(bookable[0].id);
      populateQuickBookingShowtimes(Number(bookable[0].id));
    } else {
      if (stSel) {
        stSel.innerHTML = `<option value="">${escapeHtml(t("quick_showtime_placeholder"))}</option>`;
        stSel.disabled = true;
      }
      if (bookBtn) bookBtn.disabled = true;
    }
  }

  async function populateQuickBookingShowtimes(movieId) {
    const stSel = document.getElementById("quickShowtimeSelect");
    const bookBtn = document.getElementById("quickBookBtn");
    if (!stSel) return;
    const seq = ++quickShowtimeSeq;

    if (!movieId && movieId !== 0) {
      stSel.innerHTML = `<option value="">${escapeHtml(t("quick_showtime_placeholder"))}</option>`;
      stSel.disabled = true;
      if (bookBtn) bookBtn.disabled = true;
      return;
    }

    if (preloadShowtimesPromise && !showtimesCache.has(Number(movieId))) {
      await preloadShowtimesPromise.catch(() => {});
      if (seq !== quickShowtimeSeq) return;
    }

    let list = showtimesCache.get(Number(movieId));
    if (!list) {
      try {
        list = await getApi().getShowtimes(movieId);
        showtimesCache.set(Number(movieId), Array.isArray(list) ? list : []);
      } catch (e) {
        list = [];
      }
    }
    if (seq !== quickShowtimeSeq) return;

    if (!list || list.length === 0) {
      stSel.innerHTML = `<option value="">${escapeHtml(t("quick_no_showtime"))}</option>`;
      stSel.disabled = true;
      if (bookBtn) bookBtn.disabled = true;
      return;
    }

    const seats = getSeats();
    stSel.disabled = false;
    stSel.innerHTML = list
      .map((st) => {
        const timeStr = formatTimeVN(st.start_time);
        const dateStr = formatDateShortVN(st.start_time);
        const price = seats
          ? seats.formatCurrency(Number(st.price) || 90000)
          : `${Number(st.price) || 90000} đ`;
        return `<option value="${escapeHtml(st.id)}">${escapeHtml(timeStr)} (${escapeHtml(dateStr)}) • ${escapeHtml(st.theater || "Phòng 1")} • ${escapeHtml(price)}</option>`;
      })
      .join("");

    if (bookBtn) bookBtn.disabled = false;
  }

  // ================= FILTERS, SORT & MOVIE CARDS =================
  function renderGenreFilters() {
    if (typeof document === "undefined") return;
    const container = document.getElementById("genreFilterPills");
    if (!container) return;

    const genres = [
      "all",
      ...new Set(allMovies.map((m) => m.genre).filter(Boolean)),
    ];
    container.innerHTML = genres
      .map((g) => {
        const label = g === "all" ? t("filter_all") : g;
        const isActive = activeGenre === g ? "active" : "";
        return `<button type="button" class="filter-btn ${isActive}" role="tab" aria-selected="${activeGenre === g ? "true" : "false"}" data-genre="${escapeHtml(g)}">${escapeHtml(label)}</button>`;
      })
      .join("");
  }

  function filterAndSortMovies(
    movies,
    {
      genre = "all",
      search = "",
      onlyWatchlist = false,
      watchlist = watchlistIds,
      sort = "default",
    } = {},
  ) {
    const rawSearch = String(search || "")
      .toLowerCase()
      .trim();
    const normSearch = normalizeSearchText(search);

    const matched = (movies || []).filter((m) => {
      const matchGenre = genre === "all" || m.genre === genre;
      const matchWatchlist = !onlyWatchlist || watchlist.has(Number(m.id));
      if (!matchGenre || !matchWatchlist) return false;
      if (!rawSearch) return true;

      const haystackRaw =
        `${m.title || ""} ${m.genre || ""} ${m.description || ""}`.toLowerCase();
      const haystackNorm = normalizeSearchText(
        `${m.title || ""} ${m.genre || ""} ${m.description || ""}`,
      );
      return (
        haystackRaw.includes(rawSearch) || haystackNorm.includes(normSearch)
      );
    });

    if (sort === "duration-asc") {
      return matched
        .slice()
        .sort(
          (a, b) =>
            (Number(a.duration_min) || 0) - (Number(b.duration_min) || 0),
        );
    }
    if (sort === "duration-desc") {
      return matched
        .slice()
        .sort(
          (a, b) =>
            (Number(b.duration_min) || 0) - (Number(a.duration_min) || 0),
        );
    }
    if (sort === "title-asc") {
      return matched
        .slice()
        .sort((a, b) =>
          String(a.title || "").localeCompare(String(b.title || ""), "vi"),
        );
    }
    return matched;
  }

  function applyFilters() {
    const searchInput = document.getElementById("searchInput");
    const searchClearBtn = document.getElementById("searchClearBtn");
    const searchVal = searchInput ? searchInput.value : "";
    if (searchClearBtn) {
      searchClearBtn.hidden = searchVal.length === 0;
    }

    filteredMovies = filterAndSortMovies(allMovies, {
      genre: activeGenre,
      search: searchVal,
      onlyWatchlist: watchlistOnly,
      watchlist: watchlistIds,
      sort: sortOrder,
    });

    updateCatalogCount(filteredMovies.length);
    renderMovieCards();
  }

  function updateCatalogCount(count) {
    if (typeof document === "undefined") return;
    const badge = document.getElementById("catalogCountBadge");
    if (badge) {
      badge.textContent = t("catalog_count", { count });
    }
  }

  function renderCardShowtimeChips() {
    if (typeof document === "undefined") return;
    const seats = getSeats();
    document
      .querySelectorAll(".card-showtime-chips[data-movie-id]")
      .forEach((slot) => {
        const mid = Number(slot.dataset.movieId);
        const list = showtimesCache.get(mid);
        if (!list) return;
        if (list.length === 0) {
          slot.innerHTML = `<span class="card-no-showtimes">${escapeHtml(t("card_no_showtimes"))}</span>`;
          return;
        }
        slot.innerHTML = list
          .slice(0, 3)
          .map((st) => {
            const timeStr = formatTimeVN(st.start_time);
            const priceK = Math.round((Number(st.price) || 90000) / 1000);
            return `<button type="button" class="card-st-chip" data-action="book-showtime" data-movie-id="${escapeHtml(mid)}" data-showtime-id="${escapeHtml(st.id)}"><span class="mono-val">${escapeHtml(timeStr)}</span><span class="chip-price">${priceK}k</span></button>`;
          })
          .join("");
      });
  }

  function renderMovieCards() {
    const grid = document.getElementById("moviesGrid");
    if (!grid) return;

    if (allMovies.length === 0) {
      grid.innerHTML = `
        <div class="state-box">
          <div class="state-icon">
            <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 4v16M17 4v16"/></svg>
          </div>
          <div class="state-title">${escapeHtml(t("empty_movies_online_title"))}</div>
          <div class="state-desc">${escapeHtml(t("empty_movies_online_desc"))}</div>
          <div class="state-actions">
            <button type="button" class="btn btn-primary" data-action="retry-movies">${escapeHtml(t("error_retry"))}</button>
          </div>
        </div>
      `;
      return;
    }

    if (filteredMovies.length === 0) {
      grid.innerHTML = `
        <div class="state-box">
          <div class="state-icon">
            <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          </div>
          <div class="state-title">${escapeHtml(t("empty_filter_title"))}</div>
          <div class="state-desc">${escapeHtml(t("empty_filter_desc"))}</div>
          <div class="state-actions">
            <button type="button" class="btn btn-secondary" data-action="reset-filters">${escapeHtml(t("empty_filter_reset"))}</button>
          </div>
        </div>
      `;
      return;
    }

    const posters = getPosters();
    const moviesById = new Map(filteredMovies.map((m) => [Number(m.id), m]));

    if (activeSection === "all") {
      grid.classList?.add("movies-rows-mode");
      grid.innerHTML = SECTION_ORDER.map((sec) =>
        renderMovieRowHtml(sec, getSectionMovies(sec), posters),
      ).join("");
      grid.querySelectorAll(".movie-row-track").forEach(bindRowArrows);
    } else {
      grid.classList.remove("movies-rows-mode");
      grid.innerHTML = renderViewAllHtml(activeSection, posters);
    }

    if (posters) posters.attachPosterFallbacks(grid, moviesById);
    renderCardShowtimeChips();
  }
  function buildMovieCardHtml(movie, posters) {
    const mid = Number(movie.id);
    const section = getMovieSection(movie);
    const upcoming = section === "upcoming";
    const isFav = watchlistIds.has(mid);
    const posterHtml = posters
      ? posters.buildPosterHtml(movie)
      : isSafePosterUrl(movie.poster_url)
        ? `<img class="movie-poster-img" src="${escapeHtml(movie.poster_url)}" alt="${escapeHtml(movie.title)}" data-movie-id="${escapeHtml(mid)}">`
        : getFallbackPosterHtml(
            movie.title,
            movie.genre,
            mid,
            movie.duration_min,
          );

    const durText = t("duration_min", {
      min: Number(movie.duration_min) || 120,
    });
    const ratingNum =
      movie.rating === null || movie.rating === undefined || movie.rating === ""
        ? NaN
        : Number(movie.rating);
    const ratingBadge = Number.isNaN(ratingNum)
      ? ""
      : `<span class="badge-rating mono-val">★ ${ratingNum.toFixed(1)}</span>`;

    let stateBadge = "";
    if (upcoming) {
      stateBadge = `<span class="badge-soon">${escapeHtml(t("card_release_on", { date: formatReleaseDate(movie) }))}</span>`;
    } else if (section === "hot" && Number(movie.popularity) >= 80) {
      stateBadge = `<span class="badge-hot">${escapeHtml(t("badge_hot"))}</span>`;
    }

    const showtimesBlock = upcoming
      ? `<div class="card-coming-soon">${escapeHtml(t("card_coming_soon"))}</div>`
      : `<div class="card-showtimes-block">
           <div class="card-showtimes-label">${escapeHtml(t("card_showtimes_label"))}</div>
           <div class="card-showtime-chips" data-movie-id="${escapeHtml(mid)}"></div>
         </div>`;

    const bookBtn = upcoming
      ? `<button type="button" class="btn btn-secondary btn-sm" disabled>${escapeHtml(t("card_coming_soon"))}</button>`
      : `<button type="button" class="btn btn-primary btn-sm" data-action="open-booking" data-movie-id="${escapeHtml(mid)}">${escapeHtml(t("card_btn_book"))}</button>`;

    return `
      <article class="movie-card" data-movie-card-id="${escapeHtml(mid)}">
        <div class="movie-poster-wrap">
          ${posterHtml}
          <div class="movie-poster-scrim" aria-hidden="true"></div>
          <div class="movie-badges">
            ${stateBadge}
            <span class="badge-genre">${escapeHtml(movie.genre || "Cinema")}</span>
            <span class="badge-duration mono-val">${escapeHtml(durText)}</span>
            ${ratingBadge}
          </div>
          <button type="button" class="watchlist-heart-btn ${isFav ? "active" : ""}" data-action="toggle-watchlist" data-movie-id="${escapeHtml(mid)}" aria-pressed="${isFav ? "true" : "false"}" aria-label="${escapeHtml(t(isFav ? "watchlist_remove" : "watchlist_add"))}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="${isFav ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
            </svg>
          </button>
        </div>
        <div class="movie-info">
          <h3 class="movie-title">${escapeHtml(movie.title)}</h3>
          <p class="movie-desc">${escapeHtml(movie.description || "")}</p>
          ${showtimesBlock}
          <div class="movie-actions">
            <button type="button" class="btn btn-outline btn-sm" data-action="open-details" data-movie-id="${escapeHtml(mid)}">${escapeHtml(t("card_btn_details"))}</button>
            ${bookBtn}
          </div>
        </div>
      </article>
    `;
  }

  function renderMovieRowHtml(sec, list, posters) {
    if (list.length === 0) return "";
    const title = t(SECTION_TITLE_KEY[sec]);
    return `
      <section class="movie-row" data-section="${sec}" aria-label="${escapeHtml(title)}">
        <div class="movie-row-head">
          <h3 class="movie-row-title">${escapeHtml(title)}</h3>
          <button type="button" class="movie-row-all" data-action="view-all" data-section="${sec}">${escapeHtml(t("row_view_all"))} →</button>
        </div>
        <div class="movie-row-scroller">
          <button type="button" class="row-arrow row-arrow-prev" data-action="row-scroll" data-dir="-1" aria-label="${escapeHtml(t("row_prev"))}" disabled>‹</button>
          <div class="movie-row-track" tabindex="0">
            ${list.map((m) => buildMovieCardHtml(m, posters)).join("")}
          </div>
          <button type="button" class="row-arrow row-arrow-next" data-action="row-scroll" data-dir="1" aria-label="${escapeHtml(t("row_next"))}">›</button>
        </div>
      </section>
    `;
  }

  function renderViewAllHtml(sec, posters) {
    const list = getSectionMovies(sec);
    const totalPages = Math.max(1, Math.ceil(list.length / VIEW_ALL_PAGE_SIZE));
    if (viewAllPage > totalPages) viewAllPage = totalPages;
    if (viewAllPage < 1) viewAllPage = 1;

    const head = `
      <div class="viewall-head">
        <button type="button" class="btn btn-outline btn-sm" data-action="back-all">← ${escapeHtml(t("viewall_back"))}</button>
        <h3 class="movie-row-title">${escapeHtml(t(SECTION_TITLE_KEY[sec]))}</h3>
        <span class="catalog-count-pill">${escapeHtml(t("catalog_count", { count: list.length }))}</span>
      </div>
    `;

    if (list.length === 0) {
      return (
        head +
        `<div class="state-box viewall-empty"><div class="state-title">${escapeHtml(t("empty_filter_title"))}</div><div class="state-desc">${escapeHtml(t("empty_filter_desc"))}</div></div>`
      );
    }

    const start = (viewAllPage - 1) * VIEW_ALL_PAGE_SIZE;
    const cards = list
      .slice(start, start + VIEW_ALL_PAGE_SIZE)
      .map((m) => buildMovieCardHtml(m, posters))
      .join("");
    const pager =
      totalPages > 1
        ? `
      <nav class="pager" aria-label="Pagination">
        <button type="button" class="btn btn-secondary btn-sm" data-action="page-prev" ${viewAllPage <= 1 ? "disabled" : ""}>${escapeHtml(t("pager_prev"))}</button>
        <span class="pager-info mono-val">${escapeHtml(t("pager_page", { page: viewAllPage, total: totalPages }))}</span>
        <button type="button" class="btn btn-secondary btn-sm" data-action="page-next" ${viewAllPage >= totalPages ? "disabled" : ""}>${escapeHtml(t("pager_next"))}</button>
      </nav>
    `
        : "";

    return head + cards + pager;
  }

  // ================= MOVIE DETAILS MODAL (IMMEDIATE OPEN + DATE GROUPS) =================
  function updateModalWatchlistBtn(movie) {
    const btn = document.getElementById("modalWatchlistBtn");
    const lbl = document.getElementById("modalWatchlistLabel");
    if (!btn || !movie) return;
    const isFav = watchlistIds.has(Number(movie.id));
    btn.classList.toggle("active", isFav);
    btn.setAttribute("aria-pressed", isFav ? "true" : "false");
    btn.dataset.movieId = String(movie.id);
    if (lbl) {
      lbl.textContent = isFav ? t("watchlist_remove") : t("watchlist_add");
    }
  }

  async function openMovieDetails(movieId) {
    const movie = allMovies.find((m) => Number(m.id) === Number(movieId));
    if (!movie) return;
    selectedMovie = movie;
    const seq = ++detailsLoadSeq;

    const titleEl = document.getElementById("modalMovieTitle");
    const genreEl = document.getElementById("modalMovieGenre");
    const durEl = document.getElementById("modalMovieDuration");
    const descEl = document.getElementById("modalMovieDesc");
    const posterWrap = document.getElementById("modalMoviePosterWrap");
    const showtimesEl = document.getElementById("modalShowtimesList");

    if (titleEl) titleEl.textContent = movie.title;
    if (genreEl) genreEl.textContent = movie.genre || "Cinema";
    if (durEl)
      durEl.textContent = t("duration_min", {
        min: Number(movie.duration_min) || 120,
      });
    if (descEl) descEl.textContent = movie.description || "";
    updateModalWatchlistBtn(movie);

    const posters = getPosters();
    if (posterWrap) {
      posterWrap.innerHTML = posters
        ? posters.buildPosterHtml(movie)
        : getFallbackPosterHtml(
            movie.title,
            movie.genre,
            movie.id,
            movie.duration_min,
          );
      if (posters)
        posters.attachPosterFallbacks(
          posterWrap,
          new Map([[Number(movie.id), movie]]),
        );
    }

    if (showtimesEl) {
      showtimesEl.innerHTML = `<div class="modal-inline-loading"><div class="mini-spinner"></div><span>${escapeHtml(t("movie_details_loading_st"))}</span></div>`;
    }

    // Open modal immediately before network calls
    openModal("movieDetailsModal");
    setHashSilent(`#movie=${movie.id}`);

    try {
      const api = getApi();
      const showtimes = await api.getShowtimes(movie.id);
      if (seq !== detailsLoadSeq) return;
      showtimesCache.set(Number(movie.id), showtimes);
      currentMovieShowtimes = showtimes;

      if (!showtimesEl) return;
      if (!showtimes || showtimes.length === 0) {
        showtimesEl.innerHTML = `<div class="empty-inline-msg">${escapeHtml(t("movie_details_no_st"))}</div>`;
        return;
      }

      // Fetch live seat counts per showtime
      const seatsMod = getSeats();
      const isDemo = Boolean(api.isDemoMode && api.isDemoMode());
      const counts = await Promise.all(
        showtimes.map(async (st) => {
          const cfg = seatsMod.computeTheaterConfig(st);
          const total = cfg.rows.length * cfg.seatsPerRow;
          let occupiedList = [];
          try {
            const booked = await api.getBookedSeats(st.id);
            const seed =
              isDemo && seatsMod.getDemoSeedSeats
                ? seatsMod.getDemoSeedSeats(st)
                : [];
            const merged = new Set([
              ...seed,
              ...(Array.isArray(booked)
                ? booked.map((s) => String(s).toUpperCase())
                : []),
            ]);
            occupiedList = Array.from(merged).filter((s) => {
              const m = String(s).match(/^([A-Z]+)(\d+)$/);
              return (
                m &&
                cfg.rows.includes(m[1]) &&
                Number(m[2]) >= 1 &&
                Number(m[2]) <= cfg.seatsPerRow
              );
            });
            bookedSeatsCache.set(Number(st.id), occupiedList);
          } catch (e) {
            occupiedList = [];
          }
          return {
            id: st.id,
            total,
            free: Math.max(0, total - occupiedList.length),
          };
        }),
      );

      if (seq !== detailsLoadSeq) return;
      const countMap = new Map(counts.map((c) => [Number(c.id), c]));

      // Group showtimes by Vietnam date
      const groups = new Map();
      showtimes.forEach((st) => {
        const key = formatDateGroupKeyVN(st.start_time);
        if (!groups.has(key))
          groups.set(key, {
            label: formatDateShortVN(st.start_time),
            items: [],
          });
        groups.get(key).items.push(st);
      });

      showtimesEl.innerHTML = Array.from(groups.values())
        .map(
          (group) => `
        <div class="showtime-date-group">
          <div class="showtime-date-heading">${escapeHtml(group.label)}</div>
          <div class="showtime-grid">
            ${group.items
              .map((st) => {
                const timeStr = formatTimeVN(st.start_time);
                const price = seatsMod.formatCurrency(
                  Number(st.price) || 90000,
                );
                const c = countMap.get(Number(st.id)) || {
                  free: 80,
                  total: 80,
                };
                const seatBadgeText =
                  c.free > 0
                    ? t("seats_remaining", { free: c.free, total: c.total })
                    : t("seats_sold_out");
                return `
                <button type="button" class="showtime-item" data-action="select-showtime-book" data-showtime-id="${escapeHtml(st.id)}">
                  <div class="st-top-row">
                    <span class="st-time mono-val">${escapeHtml(timeStr)}</span>
                    <span class="st-seat-pill ${c.free <= 10 ? "low" : ""}">${escapeHtml(seatBadgeText)}</span>
                  </div>
                  <div class="st-room">${escapeHtml(st.theater || "Phòng 1")}</div>
                  <div class="st-price mono-val">${escapeHtml(price)}</div>
                </button>
              `;
              })
              .join("")}
          </div>
        </div>
      `,
        )
        .join("");
    } catch (e) {
      if (seq !== detailsLoadSeq) return;
      if (showtimesEl) {
        showtimesEl.innerHTML = `<div class="inline-alert inline-alert-danger">${escapeHtml(e.message)}</div>`;
      }
    }
  }

  async function selectShowtimeAndBook(showtimeId) {
    closeModal("movieDetailsModal");
    if (!selectedMovie) return;
    await startBookingProcess(selectedMovie, showtimeId, currentMovieShowtimes);
  }

  // ================= UNIFIED 3-STEP BOOKING & SEAT MAP 2.0 =================
  async function openBookingModal(movieId, preferredShowtimeId = null) {
    const movie = allMovies.find((m) => Number(m.id) === Number(movieId));
    if (!movie) return;
    await startBookingProcess(
      movie,
      preferredShowtimeId,
      showtimesCache.get(Number(movieId)) || null,
    );
  }

  async function startBookingProcess(
    movie,
    showtimeId = null,
    cachedShowtimes = null,
  ) {
    selectedMovie = movie;
    const seq = ++bookingLoadSeq;

    // Immediate Modal Open + Loading State
    const titleEl = document.getElementById("seatModalMovieTitle");
    const roomEl = document.getElementById("seatModalRoom");
    const infoEl = document.getElementById("seatModalShowtimeInfo");
    const switcherEl = document.getElementById("inModalShowtimeSwitcher");
    const container = document.getElementById("seatsGridContainer");

    if (titleEl) titleEl.textContent = movie.title;
    if (roomEl) roomEl.textContent = "...";
    if (infoEl) infoEl.textContent = "...";
    hideBookingAlerts();

    if (container) {
      container.innerHTML = `<div class="modal-inline-loading"><div class="mini-spinner"></div><span>${escapeHtml(t("seats_loading"))}</span></div>`;
    }
    if (switcherEl) {
      switcherEl.innerHTML = "";
    }

    openModal("seatBookingModal");

    try {
      const api = getApi();
      const showtimes =
        Array.isArray(cachedShowtimes) && cachedShowtimes.length > 0
          ? cachedShowtimes
          : await api.getShowtimes(movie.id);

      if (seq !== bookingLoadSeq) return;
      showtimesCache.set(Number(movie.id), showtimes);
      currentMovieShowtimes = showtimes;

      if (!showtimes || showtimes.length === 0) {
        closeModal("seatBookingModal");
        showToast(t("movie_details_no_st"), "info");
        return;
      }

      selectedShowtime = showtimeId
        ? showtimes.find((s) => Number(s.id) === Number(showtimeId)) ||
          showtimes[0]
        : showtimes[0];

      setHashSilent(`#movie=${movie.id}&showtime=${selectedShowtime.id}`);
      await loadShowtimeIntoSeatMap(selectedShowtime, seq);
    } catch (e) {
      if (seq !== bookingLoadSeq) return;
      if (container) {
        container.innerHTML = `<div class="inline-alert inline-alert-danger">${escapeHtml(e.message)}</div>`;
      }
    }
  }

  async function prefetchSiblingShowtimeCounts(seq) {
    const api = getApi();
    const seatsMod = getSeats();
    if (!api || !seatsMod || !currentMovieShowtimes.length) return;
    const isDemo = Boolean(api.isDemoMode && api.isDemoMode());

    const missing = currentMovieShowtimes.filter(
      (st) =>
        (!selectedShowtime || Number(st.id) !== Number(selectedShowtime.id)) &&
        !bookedSeatsCache.has(Number(st.id)),
    );
    if (missing.length === 0) return;

    await Promise.allSettled(
      missing.map(async (st) => {
        try {
          const cfg = seatsMod.computeTheaterConfig(st);
          const booked = await api.getBookedSeats(st.id);
          const seed =
            isDemo && seatsMod.getDemoSeedSeats
              ? seatsMod.getDemoSeedSeats(st)
              : [];
          const merged = new Set([
            ...seed,
            ...(Array.isArray(booked)
              ? booked.map((s) => String(s).toUpperCase())
              : []),
          ]);
          const valid = Array.from(merged).filter((s) => {
            const m = String(s).match(/^([A-Z]+)(\d+)$/);
            return (
              m &&
              cfg.rows.includes(m[1]) &&
              Number(m[2]) >= 1 &&
              Number(m[2]) <= cfg.seatsPerRow
            );
          });
          bookedSeatsCache.set(Number(st.id), valid);
        } catch (e) {
          // Leave uncached on error
        }
      }),
    );

    if (seq === bookingLoadSeq && modalStack.includes("seatBookingModal")) {
      renderInModalShowtimeSwitcher();
    }
  }

  async function loadShowtimeIntoSeatMap(showtime, seq = bookingLoadSeq) {
    selectedShowtime = showtime;
    const roomEl = document.getElementById("seatModalRoom");
    const infoEl = document.getElementById("seatModalShowtimeInfo");
    const container = document.getElementById("seatsGridContainer");
    const loadBanner = document.getElementById("seatLoadBanner");

    if (roomEl) roomEl.textContent = showtime.theater || "Phòng 1";
    if (infoEl)
      infoEl.textContent = `${formatTimeVN(showtime.start_time)} - ${formatDateShortVN(showtime.start_time)}`;
    if (selectedMovie) {
      setHashSilent(`#movie=${selectedMovie.id}&showtime=${showtime.id}`);
    }

    hideBookingAlerts();
    renderInModalShowtimeSwitcher();

    const seatsMod = getSeats();
    const result = await seatsMod.initSeatMap(
      selectedMovie,
      showtime,
      container,
    );
    if (seq !== bookingLoadSeq || result.stale) return;

    bookedSeatsCache.set(Number(showtime.id), seatsMod.getOccupiedSeats());

    if (loadBanner) {
      if (result.error) {
        loadBanner.hidden = false;
        loadBanner.textContent = t("seats_error_load", { msg: result.error });
      } else if (result.endpointMissing) {
        loadBanner.hidden = false;
        loadBanner.textContent = t("seats_endpoint_missing");
      } else {
        loadBanner.hidden = true;
      }
    }

    updateSeatFreshnessUI();
    startSeatAutoRefresh();
    renderInModalShowtimeSwitcher(result);
    prefetchSiblingShowtimeCounts(seq);
  }

  function renderInModalShowtimeSwitcher(activeStats = null) {
    const switcher = document.getElementById("inModalShowtimeSwitcher");
    if (!switcher) return;
    const seatsMod = getSeats();
    const api = getApi();

    switcher.innerHTML = currentMovieShowtimes
      .map((st) => {
        const isSelected =
          selectedShowtime && Number(st.id) === Number(selectedShowtime.id);
        const timeStr = formatTimeVN(st.start_time);
        const dateStr = formatDateShortVN(st.start_time);
        const cfg = seatsMod.computeTheaterConfig(st);
        const total = cfg.rows.length * cfg.seatsPerRow;

        let freeText = "";
        if (isSelected && activeStats) {
          freeText = t("seats_remaining_short", {
            free: activeStats.availableCount,
            total: activeStats.totalSeats,
          });
        } else if (bookedSeatsCache.has(Number(st.id))) {
          const occupied = bookedSeatsCache.get(Number(st.id)).length;
          freeText = t("seats_remaining_short", {
            free: Math.max(0, total - occupied),
            total,
          });
        } else if (
          api &&
          api.isDemoMode &&
          api.isDemoMode() &&
          seatsMod.getDemoSeedSeats
        ) {
          const seedCount = seatsMod.getDemoSeedSeats(st).length;
          freeText = t("seats_remaining_short", {
            free: Math.max(0, total - seedCount),
            total,
          });
        } else {
          freeText = t("seats_checking_short", { total });
        }

        return `
        <button type="button" class="switcher-pill ${isSelected ? "active" : ""}" data-action="switch-modal-showtime" data-showtime-id="${escapeHtml(st.id)}" aria-pressed="${isSelected ? "true" : "false"}">
          <span class="mono-val switcher-time">${escapeHtml(timeStr)}</span>
          <span class="switcher-meta">${escapeHtml(dateStr)} • ${escapeHtml(st.theater || "Phòng 1")} • <strong class="mono-val">${escapeHtml(freeText)}</strong></span>
        </button>
      `;
      })
      .join("");
  }

  function hideBookingAlerts() {
    const conflictBanner = document.getElementById("seatConflictBanner");
    const loadBanner = document.getElementById("seatLoadBanner");
    const orphanBanner = document.getElementById("orphanSeatWarning");
    if (conflictBanner) {
      conflictBanner.hidden = true;
      conflictBanner.textContent = "";
    }
    if (loadBanner) {
      loadBanner.hidden = true;
      loadBanner.textContent = "";
    }
    if (orphanBanner) {
      orphanBanner.hidden = true;
      orphanBanner.textContent = "";
    }
  }

  function updateSeatFreshnessUI() {
    const seatsMod = getSeats();
    const freshnessEl = document.getElementById("seatFreshnessText");
    const autoBtn = document.getElementById("seatAutoRefreshToggle");
    const synced = seatsMod.getLastSyncedAt();
    if (freshnessEl && synced) {
      const timeStr = formatTimeVN(synced.toISOString());
      freshnessEl.textContent = t("seats_freshness_at", { time: timeStr });
    }
    if (autoBtn) {
      autoBtn.setAttribute(
        "aria-pressed",
        seatAutoRefreshEnabled ? "true" : "false",
      );
      autoBtn.classList.toggle("active", seatAutoRefreshEnabled);
      autoBtn.textContent = seatAutoRefreshEnabled
        ? t("seats_auto_refresh", { sec: seatRefreshCountdown })
        : t("seats_auto_off");
    }
  }

  function startSeatAutoRefresh() {
    stopSeatAutoRefresh();
    seatRefreshCountdown = 15;
    updateSeatFreshnessUI();
    if (!seatAutoRefreshEnabled) return;

    seatRefreshInterval = setInterval(async () => {
      if (
        !modalStack.includes("seatBookingModal") ||
        !seatAutoRefreshEnabled ||
        !selectedShowtime
      )
        return;
      seatRefreshCountdown--;
      if (seatRefreshCountdown <= 0) {
        seatRefreshCountdown = 15;
        await manualRefreshSeats(true);
      } else {
        updateSeatFreshnessUI();
      }
    }, 1000);
  }

  function stopSeatAutoRefresh() {
    if (seatRefreshInterval) {
      clearInterval(seatRefreshInterval);
      seatRefreshInterval = null;
    }
  }

  async function manualRefreshSeats(silent = false) {
    if (!selectedShowtime) return;
    const container = document.getElementById("seatsGridContainer");
    const seatsMod = getSeats();
    try {
      const res = await seatsMod.refreshSeatMap(container);
      if (res.stale) return;
      bookedSeatsCache.set(
        Number(selectedShowtime.id),
        seatsMod.getOccupiedSeats(),
      );
      renderInModalShowtimeSwitcher();
      seatRefreshCountdown = 15;
      updateSeatFreshnessUI();
      if (res.removedSelected && res.removedSelected.length > 0) {
        const banner = document.getElementById("seatConflictBanner");
        if (banner) {
          banner.hidden = false;
          banner.textContent = t("conflict_banner", {
            seats: res.removedSelected.join(", "),
          });
        }
        if (!silent) showToast(t("conflict_toast"), "error");
      }
    } catch (e) {
      if (!silent) showToast(e.message, "error");
    }
  }

  async function handleConfirmBooking() {
    if (isBookingSubmitting) return;
    const seatsMod = getSeats();
    const auth = getAuth();
    const api = getApi();
    const seats = seatsMod.getSelectedSeats();

    if (seats.length === 0) {
      showToast(t("toast_select_seat"), "info");
      return;
    }

    if (!auth.isLoggedIn()) {
      showToast(t("toast_login_required"), "info");
      openAuthModal("login");
      return;
    }

    const confirmBtn = document.getElementById("confirmBookingBtn");
    isBookingSubmitting = true;
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = t("confirm_booking_loading");
    }

    try {
      const payload = {
        showtime_id: selectedShowtime.id,
        seats,
        total_price: seatsMod.getTotalPrice(),
        movie_title: selectedMovie.title,
        theater_name: selectedShowtime.theater || "Phòng 1",
        start_time: selectedShowtime.start_time,
      };

      const result = await api.createBooking(payload);

      const nextOccupied = new Set([...seatsMod.getOccupiedSeats(), ...seats]);
      bookedSeatsCache.set(
        Number(selectedShowtime.id),
        Array.from(nextOccupied),
      );

      closeModal("seatBookingModal");
      displayTicketConfirmation(result);
      showToast(
        result.isSimulated ? t("toast_booking_demo_ok") : t("toast_booking_ok"),
        "success",
      );
    } catch (e) {
      if (e.status === 409) {
        let liveSeats = [];
        try {
          liveSeats = await api.getBookedSeats(selectedShowtime.id);
        } catch (fetchErr) {
          liveSeats = [];
        }
        const recovery = seatsMod.applyConflictRecovery(liveSeats, e.message);
        const container = document.getElementById("seatsGridContainer");
        seatsMod.renderSeats(container);
        seatsMod.updateSummary();
        bookedSeatsCache.set(
          Number(selectedShowtime.id),
          seatsMod.getOccupiedSeats(),
        );
        renderInModalShowtimeSwitcher();
        updateSeatFreshnessUI();

        const banner = document.getElementById("seatConflictBanner");
        if (banner) {
          banner.hidden = false;
          const conflictedStr =
            recovery.conflictedSeats.length > 0
              ? recovery.conflictedSeats.join(", ")
              : seats.join(", ");
          banner.textContent = t("conflict_banner", { seats: conflictedStr });
        }
        showToast(t("conflict_toast"), "error");
      } else if (e.status === 401) {
        // api.js already cleared expired token & fired auth:expired toast
        openAuthModal("login");
      } else {
        showToast(e.message || "Booking failed", "error");
      }
    } finally {
      isBookingSubmitting = false;
      if (confirmBtn) {
        confirmBtn.textContent = t("confirm_booking_btn");
        confirmBtn.disabled = seatsMod.getSelectedSeats().length === 0;
      }
    }
  }

  // ================= BOARDING PASS & QR TICKET =================
  function displayTicketConfirmation(booking, fromWallet = false) {
    const seatsMod = getSeats();
    const qrMod = getQR();

    const code = formatBookingCode(booking);
    const movieTitle =
      booking.movie_title || selectedMovie?.title || "CineCloud Movie";
    const theater =
      booking.theater_name || selectedShowtime?.theater || "Phòng 1";
    const timeIso =
      booking.start_time ||
      selectedShowtime?.start_time ||
      new Date().toISOString();
    const timeStr = formatDateTimeVN(timeIso);
    const seatList = Array.isArray(booking.seats)
      ? seatsMod.sortSeatLabels(booking.seats)
      : [String(booking.seats || "")];
    const seatsText = seatList.join(", ");
    const totalText = seatsMod.formatCurrency(Number(booking.total_price) || 0);
    const isSimulated = Boolean(booking.isSimulated);

    const qrPayload = `CINECLOUD|${code}|${movieTitle}|${theater}|${seatsText}|${timeStr}`;
    activeTicketData = {
      code,
      movie: movieTitle,
      theater,
      time: timeStr,
      seats: seatsText,
      total: totalText,
      payload: qrPayload,
      isSimulated,
    };

    const headingEl = document.getElementById("ticketSuccessHeading");
    const statusBadgeEl = document.getElementById("ticketConfirmStatusBadge");
    const codeEl = document.getElementById("ticketConfirmCode");
    const movieEl = document.getElementById("ticketConfirmMovie");
    const theaterEl = document.getElementById("ticketConfirmTheater");
    const timeEl = document.getElementById("ticketConfirmTime");
    const seatsEl = document.getElementById("ticketConfirmSeats");
    const totalEl = document.getElementById("ticketConfirmTotal");
    const qrBox = document.getElementById("ticketQrBox");

    if (headingEl)
      headingEl.textContent = t(
        fromWallet ? "ticket_wallet_title" : "ticket_success_title",
      );
    if (statusBadgeEl) {
      statusBadgeEl.textContent = t(
        isSimulated ? "ticket_status_demo" : "ticket_status_real",
      );
      statusBadgeEl.className = `ticket-status-pill ${isSimulated ? "demo" : "real"}`;
    }
    if (codeEl) codeEl.textContent = code;
    if (movieEl) movieEl.textContent = movieTitle;
    if (theaterEl) theaterEl.textContent = theater;
    if (timeEl) timeEl.textContent = timeStr;
    if (seatsEl) seatsEl.textContent = seatsText;
    if (totalEl) totalEl.textContent = totalText;
    if (qrBox && qrMod) {
      qrBox.innerHTML = qrMod.toSvg(qrPayload, { ariaLabel: `QR ${code}` });
    }

    openModal("ticketSuccessModal");
  }

  // ================= TICKET WALLET 2.0 =================
  async function openMyBookingsModal() {
    const auth = getAuth();
    if (!auth.isLoggedIn()) {
      showToast(t("toast_login_required"), "info");
      openAuthModal("login");
      return;
    }

    cachedBookings = [];
    renderWalletStats([]);
    const listContainer = document.getElementById("myBookingsList");
    if (listContainer) {
      listContainer.innerHTML = `<div class="modal-inline-loading"><div class="mini-spinner"></div><span>${escapeHtml(t("wallet_loading"))}</span></div>`;
    }

    openModal("myBookingsModal");
    setHashSilent("#my-tickets");

    try {
      cachedBookings = await getApi().getMyBookings();
      renderWalletStats(cachedBookings);
      renderWalletList();
    } catch (e) {
      renderWalletStats([]);
      if (e.status === 401) {
        closeModal("myBookingsModal");
        openAuthModal("login");
        return;
      }
      if (listContainer) {
        listContainer.innerHTML = `<div class="inline-alert inline-alert-danger">${escapeHtml(e.message)}</div>`;
      }
    }
  }

  function renderWalletStats(bookings) {
    const seatsMod = getSeats();
    const ordersEl = document.getElementById("walletStatOrders");
    const seatsEl = document.getElementById("walletStatSeats");
    const spentEl = document.getElementById("walletStatSpent");

    const totalOrders = bookings.length;
    const totalSeats = bookings.reduce(
      (sum, b) => sum + (Array.isArray(b.seats) ? b.seats.length : 1),
      0,
    );
    const totalSpent = bookings.reduce(
      (sum, b) => sum + (Number(b.total_price) || 0),
      0,
    );

    if (ordersEl) ordersEl.textContent = String(totalOrders);
    if (seatsEl) seatsEl.textContent = String(totalSeats);
    if (spentEl) spentEl.textContent = seatsMod.formatCurrency(totalSpent);
  }

  function renderWalletList() {
    const listContainer = document.getElementById("myBookingsList");
    if (!listContainer) return;
    const seatsMod = getSeats();

    if (!cachedBookings || cachedBookings.length === 0) {
      listContainer.innerHTML = `
        <div class="state-box state-box-compact">
          <div class="state-title">${escapeHtml(t("wallet_empty_title"))}</div>
          <div class="state-desc">${escapeHtml(t("wallet_empty_desc"))}</div>
        </div>
      `;
      return;
    }

    const now = Date.now();
    const q = normalizeSearchText(walletSearchQuery);
    const filtered = cachedBookings.filter((b) => {
      const startMs = new Date(b.start_time || b.created_at).getTime();
      if (walletTab === "upcoming" && !isNaN(startMs) && startMs < now)
        return false;
      if (walletTab === "past" && !isNaN(startMs) && startMs >= now)
        return false;
      if (!q) return true;
      const code = formatBookingCode(b);
      const seatStr = Array.isArray(b.seats)
        ? b.seats.join(" ")
        : String(b.seats || "");
      return normalizeSearchText(
        `${code} ${b.movie_title || ""} ${b.theater_name || ""} ${seatStr}`,
      ).includes(q);
    });

    if (filtered.length === 0) {
      listContainer.innerHTML = `<div class="empty-inline-msg">${escapeHtml(t("wallet_filter_empty"))}</div>`;
      return;
    }

    listContainer.innerHTML = filtered
      .map((b, idx) => {
        const origIdx = cachedBookings.indexOf(b);
        const code = formatBookingCode(b);
        const seatsArr = Array.isArray(b.seats)
          ? seatsMod.sortSeatLabels(b.seats)
          : [String(b.seats || "")];
        const dateStr = formatDateTimeVN(b.start_time || b.created_at);
        const price = seatsMod.formatCurrency(Number(b.total_price) || 0);
        const isSim = Boolean(b.isSimulated);

        return `
        <button type="button" class="wallet-ticket-card" data-action="open-wallet-ticket" data-booking-idx="${origIdx}">
          <div class="wallet-ticket-main">
            <div class="wallet-ticket-title">${escapeHtml(b.movie_title || "CineCloud Movie")}</div>
            <div class="wallet-ticket-meta">${escapeHtml(b.theater_name || "Phòng 1")} • <span class="mono-val">${escapeHtml(dateStr)}</span></div>
            <div class="wallet-ticket-seats">${escapeHtml(t("ticket_seats_label"))}: <strong class="mono-val">${escapeHtml(seatsArr.join(", "))}</strong></div>
          </div>
          <div class="wallet-ticket-side">
            <div class="wallet-ticket-code mono-val">${escapeHtml(code)}</div>
            <div class="wallet-ticket-price mono-val">${escapeHtml(price)}</div>
            <span class="ticket-status-pill ${isSim ? "demo" : "real"}">${escapeHtml(t(isSim ? "ticket_status_demo" : "ticket_status_real"))}</span>
          </div>
        </button>
      `;
      })
      .join("");
  }

  // ================= CLOUD DIAGNOSTICS & CONCURRENCY LAB (PACK C) =================
  async function openDiagnosticModal(initialTab = "health") {
    const urlInput = document.getElementById("diagApiUrlInput");
    const forceDemoCheck = document.getElementById("diagForceDemoCheckbox");
    const healthEl = document.getElementById("diagHealthResult");

    if (urlInput && typeof localStorage !== "undefined") {
      urlInput.value = localStorage.getItem("custom_api_url") || "";
    }
    if (forceDemoCheck && typeof localStorage !== "undefined") {
      forceDemoCheck.checked =
        localStorage.getItem("force_demo_mode") === "true";
    }
    if (healthEl) healthEl.textContent = t("status_checking");

    switchDiagTab(initialTab);
    populateRaceLabSelectors();
    renderShareQrPanel();
    openModal("diagnosticModal");
    setHashSilent("#diagnostics");

    await runDiagHealthCheck();
  }

  function switchDiagTab(tab) {
    const tabs = ["health", "race", "share"];
    tabs.forEach((name) => {
      const btn = document.querySelector(
        `.diag-tab-btn[data-diag-tab="${name}"]`,
      );
      const panel = document.getElementById(
        `diagPanel${name.charAt(0).toUpperCase() + name.slice(1)}`,
      );
      if (btn) btn.classList.toggle("active", name === tab);
      if (panel) panel.hidden = name !== tab;
    });
    if (tab === "race") updateRaceModeBanner();
    if (tab === "share") renderShareQrPanel();
  }

  async function runDiagHealthCheck() {
    const healthEl = document.getElementById("diagHealthResult");
    const api = getApi();
    const health = await api.checkHealth();
    syncHeaderStatusPill(health);

    if (healthEl) {
      if (health.ok) {
        const dbTimeStr =
          health.data && health.data.dbTime
            ? formatDateTimeVN(health.data.dbTime)
            : "N/A";
        healthEl.innerHTML = `<span class="diag-badge-ok">ONLINE</span> DB Time: <strong class="mono-val">${escapeHtml(dbTimeStr)}</strong> • Ping: <strong class="mono-val">${health.ping}ms</strong>`;
      } else if (health.isOffline) {
        healthEl.innerHTML = `<span class="diag-badge-err">OFFLINE</span> ${escapeHtml(health.error)}`;
      } else {
        healthEl.innerHTML = `<span class="diag-badge-demo">DEMO</span> ${escapeHtml(health.error || "")}`;
      }
    }
    renderSparkline();
    updateRaceModeBanner();
  }

  function renderSparkline() {
    const box = document.getElementById("diagSparklineBox");
    const api = getApi();
    if (!box || !api) return;
    const history = api.state.latencyHistory || [];
    if (history.length === 0) {
      box.innerHTML = `<div class="spark-empty">--</div>`;
      return;
    }

    const maxMs = Math.max(50, ...history.map((h) => h.ms));
    const w = 360;
    const h = 68;
    const step = history.length > 1 ? (w - 20) / (history.length - 1) : 0;
    const pts = history
      .map((item, i) => {
        const x = 10 + i * step;
        const y = h - 10 - (item.ms / maxMs) * (h - 22);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    const latest = history[history.length - 1];
    box.innerHTML = `
      <div class="spark-meta mono-val">Latest: ${latest.ms}ms • Samples: ${history.length}/20</div>
      <svg viewBox="0 0 ${w} ${h}" class="spark-svg" aria-label="Latency sparkline">
        <polyline fill="none" stroke="#d91b42" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
        ${history
          .map((item, i) => {
            const x = 10 + i * step;
            const y = h - 10 - (item.ms / maxMs) * (h - 22);
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="${item.ok ? "#10b981" : "#e11d48"}" />`;
          })
          .join("")}
      </svg>
    `;
  }

  async function saveCustomApiUrl() {
    const input = document.getElementById("diagApiUrlInput");
    const val = (input?.value || "").trim();
    if (val) {
      let valid = false;
      try {
        const parsed = new URL(val);
        valid = parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch (e) {
        valid = false;
      }
      if (!valid) {
        showToast(t("toast_invalid_api_url"), "error");
        if (input && input.focus) input.focus();
        return;
      }
    }

    if (typeof localStorage !== "undefined") {
      if (val) {
        localStorage.setItem("custom_api_url", val.replace(/\/+$/, ""));
        showToast(t("toast_url_saved", { url: val }), "success");
      } else {
        localStorage.removeItem("custom_api_url");
        showToast(t("toast_url_reset"), "info");
      }

      const forceDemoCheck = document.getElementById("diagForceDemoCheckbox");
      if (forceDemoCheck) {
        if (forceDemoCheck.checked) {
          localStorage.setItem("force_demo_mode", "true");
          showToast(t("toast_demo_enabled"), "info");
        } else {
          localStorage.removeItem("force_demo_mode");
        }
      }
    }

    closeModal("diagnosticModal");
    // Properly await health check BEFORE loading movies so API.state.isDemoMode is fresh!
    await checkServerConnection();
    await loadMovies();
  }

  async function populateRaceLabSelectors() {
    const stSelect = document.getElementById("raceShowtimeSelect");
    const seatSelect = document.getElementById("raceSeatSelect");
    if (!stSelect || !seatSelect) return;

    const api = getApi();
    const list = [];
    for (const m of allMovies.slice(0, 3)) {
      let sts = showtimesCache.get(Number(m.id));
      if (!sts) {
        try {
          sts = await api.getShowtimes(m.id);
          showtimesCache.set(Number(m.id), sts);
        } catch (e) {
          sts = [];
        }
      }
      (sts || []).forEach((st) => {
        list.push({ movie: m, showtime: st });
      });
    }

    if (list.length === 0) {
      stSelect.innerHTML = `<option value="">--</option>`;
    } else {
      stSelect.innerHTML = list
        .map(
          (item) =>
            `<option value="${escapeHtml(item.showtime.id)}" data-movie-title="${escapeHtml(item.movie.title)}" data-theater="${escapeHtml(item.showtime.theater || "Phòng 1")}" data-start="${escapeHtml(item.showtime.start_time)}" data-price="${escapeHtml(item.showtime.price)}">${escapeHtml(item.movie.title)} • ${escapeHtml(formatTimeVN(item.showtime.start_time))} (${escapeHtml(item.showtime.theater || "Phòng 1")})</option>`,
        )
        .join("");
    }

    const demoSeats = ["A5", "A6", "B5", "C5", "D5", "E5", "F5"];
    seatSelect.innerHTML = demoSeats
      .map((s) => `<option value="${s}">${s}</option>`)
      .join("");
  }

  function updateRaceModeBanner() {
    const banner = document.getElementById("raceModeBanner");
    const btn = document.getElementById("runRaceTestBtn");
    if (!banner) return;
    const api = getApi();
    const auth = getAuth();
    const isDemo = api && api.isDemoMode && api.isDemoMode();

    if (isDemo) {
      banner.className = "inline-alert inline-alert-info";
      banner.textContent = t("diag_race_demo_badge");
      if (btn) btn.disabled = false;
    } else if (auth && auth.isLoggedIn()) {
      banner.className = "inline-alert inline-alert-warn";
      banner.textContent = t("diag_race_online_warn");
      if (btn) btn.disabled = false;
    } else {
      banner.className = "inline-alert inline-alert-danger";
      banner.textContent = t("diag_race_need_login");
      if (btn) btn.disabled = true;
    }
  }

  async function handleRunRaceTest() {
    const stSelect = document.getElementById("raceShowtimeSelect");
    const seatSelect = document.getElementById("raceSeatSelect");
    const grid = document.getElementById("raceResultsGrid");
    const summaryBar = document.getElementById("raceSummaryBar");
    const btn = document.getElementById("runRaceTestBtn");
    const api = getApi();
    if (!stSelect || !seatSelect || !grid || !stSelect.value) return;

    const opt = stSelect.selectedOptions[0];
    const showtimeId = Number(stSelect.value);
    const seat = seatSelect.value || "A5";

    if (btn) {
      btn.disabled = true;
      btn.textContent = t("diag_race_running");
    }
    grid.innerHTML = "";

    try {
      const results = await api.runConcurrencyRaceTest({
        showtimeId,
        seat,
        movieTitle: opt?.dataset?.movieTitle || "Movie",
        theaterName: opt?.dataset?.theater || "Phòng 1",
        startTime: opt?.dataset?.start || new Date().toISOString(),
        price: opt?.dataset?.price || 90000,
      });

      const okCount = results.filter((r) => r.status === 201 || r.ok).length;
      const conflictCount = results.filter((r) => r.status === 409).length;
      if (summaryBar) {
        summaryBar.hidden = false;
        summaryBar.innerHTML = `
          <span class="race-sum-ok mono-val">${okCount} × 201 Created</span>
          <span class="race-sum-conflict mono-val">${conflictCount} × 409 Conflict</span>
          ${results[0]?.isSimulated ? `<span class="ticket-status-pill demo">${escapeHtml(t("ticket_status_demo"))}</span>` : '<span class="ticket-status-pill real">PostgreSQL Live</span>'}
        `;
      }

      grid.innerHTML = results
        .map(
          (r) => `
        <div class="race-card ${r.ok ? "win" : "conflict"}">
          <div class="race-card-top">
            <strong class="mono-val">Req #${r.index}</strong>
            <span class="race-status-badge mono-val">${r.status}</span>
          </div>
          <div class="race-card-msg">${escapeHtml(r.bookingCode ? `${r.bookingCode} • ${r.message}` : r.message)}</div>
          <div class="race-card-ms mono-val">${r.ms}ms</div>
        </div>
      `,
        )
        .join("");
    } finally {
      if (btn) {
        btn.textContent = t("diag_race_run_btn");
        updateRaceModeBanner();
      }
    }
  }

  function renderShareQrPanel() {
    const qrBox = document.getElementById("shareQrBox");
    const urlText = document.getElementById("shareUrlText");
    const qrMod = getQR();
    const url =
      typeof window !== "undefined" && window.location
        ? window.location.href.split("#")[0]
        : "https://cinecloud.onrender.com";
    if (urlText) urlText.textContent = url;
    if (qrBox && qrMod) {
      qrBox.innerHTML = qrMod.toSvg(url, { ariaLabel: "Share CineCloud QR" });
    }
  }

  // ================= MODAL STACK MANAGER & ACCESSIBILITY =================
  function findVisibleFocusTarget(container) {
    if (!container) return null;
    const isVisible = (node) =>
      !node.disabled && !node.closest("[hidden]") && node.offsetParent !== null;
    for (const node of container.querySelectorAll("input, select, textarea")) {
      if (isVisible(node)) return node;
    }
    for (const node of container.querySelectorAll("button, [tabindex]")) {
      if (!node.classList.contains("modal-close-btn") && isVisible(node))
        return node;
    }
    return container.querySelector(".modal-close-btn");
  }

  function openModal(id) {
    if (typeof document === "undefined") return;
    const el = document.getElementById(id);
    if (!el) return;

    if (modalStack.length === 0) {
      lastFocusedEl = document.activeElement;
    }
    const existingIdx = modalStack.indexOf(id);
    if (existingIdx !== -1) {
      modalStack.splice(existingIdx, 1);
    }
    modalStack.push(id);

    el.style.zIndex = String(1000 + modalStack.length * 20);
    el.classList.add("active");
    document.body.style.overflow = "hidden";

    const focusTarget = findVisibleFocusTarget(el);
    if (focusTarget && focusTarget.focus) {
      setTimeout(() => focusTarget.focus({ preventScroll: true }), 10);
    }
  }

  function closeModal(id) {
    if (typeof document === "undefined") return;
    const targetId = id || modalStack[modalStack.length - 1];
    if (!targetId) return;

    const el = document.getElementById(targetId);
    if (el) {
      el.classList.remove("active");
      el.style.zIndex = "";
    }

    const idx = modalStack.indexOf(targetId);
    if (idx !== -1) modalStack.splice(idx, 1);

    if (targetId === "seatBookingModal") {
      stopSeatAutoRefresh();
    }
    if (targetId === "diagnosticModal") {
      stopDiagAutoPing();
    }

    if (modalStack.length === 0) {
      document.body.style.overflow = "";
      clearHashIfMatchesModal(targetId);
      if (lastFocusedEl && lastFocusedEl.focus) {
        lastFocusedEl.focus({ preventScroll: true });
      }
      lastFocusedEl = null;
    } else {
      const topEl = document.getElementById(modalStack[modalStack.length - 1]);
      const nextFocus =
        topEl && topEl.querySelector("button:not([disabled]), input");
      if (nextFocus && nextFocus.focus)
        nextFocus.focus({ preventScroll: true });
    }
  }

  function stopDiagAutoPing() {
    if (diagAutoPingInterval) {
      clearInterval(diagAutoPingInterval);
      diagAutoPingInterval = null;
    }
    const cb = document.getElementById("diagAutoPingCheckbox");
    if (cb) cb.checked = false;
  }

  // ================= AUTH MODAL & PASSWORD HELPERS =================
  function openAuthModal(tab = "login") {
    const tabLogin = document.getElementById("tabLoginBtn");
    const tabRegister = document.getElementById("tabRegisterBtn");
    const loginFormContainer = document.getElementById("loginFormContainer");
    const registerFormContainer = document.getElementById(
      "registerFormContainer",
    );

    const isReg = tab === "register";
    if (tabLogin) {
      tabLogin.classList.toggle("active", !isReg);
      tabLogin.setAttribute("aria-selected", !isReg ? "true" : "false");
    }
    if (tabRegister) {
      tabRegister.classList.toggle("active", isReg);
      tabRegister.setAttribute("aria-selected", isReg ? "true" : "false");
    }
    if (loginFormContainer) loginFormContainer.hidden = isReg;
    if (registerFormContainer) registerFormContainer.hidden = !isReg;

    syncAuthDemoQuickFill();
    if (modalStack[modalStack.length - 1] === "authModal") {
      const target = findVisibleFocusTarget(
        document.getElementById("authModal"),
      );
      if (target && target.focus) target.focus({ preventScroll: true });
    } else {
      openModal("authModal");
    }
  }

  function updatePasswordStrengthUI() {
    const pw = document.getElementById("regPassword")?.value || "";
    const confirmPw =
      document.getElementById("regConfirmPassword")?.value || "";
    const fill = document.getElementById("regPasswordBarFill");
    const text = document.getElementById("regPasswordStrengthText");
    const matchEl = document.getElementById("regConfirmFeedback");

    if (fill && text) {
      if (!pw) {
        fill.style.width = "0%";
        fill.className = "";
        text.textContent = "";
      } else if (pw.length < 6) {
        fill.style.width = "33%";
        fill.className = "weak";
        text.textContent = t("auth_pw_strength_weak");
      } else if (pw.length >= 10 && /[A-Z]/.test(pw) && /\d/.test(pw)) {
        fill.style.width = "100%";
        fill.className = "strong";
        text.textContent = t("auth_pw_strength_strong");
      } else {
        fill.style.width = "66%";
        fill.className = "medium";
        text.textContent = t("auth_pw_strength_medium");
      }
    }

    if (matchEl) {
      if (!confirmPw) {
        matchEl.textContent = "";
        matchEl.className = "pw-match-feedback";
      } else if (pw === confirmPw) {
        matchEl.textContent = t("auth_pw_match_ok");
        matchEl.className = "pw-match-feedback ok";
      } else {
        matchEl.textContent = t("auth_pw_match_fail");
        matchEl.className = "pw-match-feedback fail";
      }
    }
  }

  // ================= TOASTS =================
  function showToast(message, type = "info") {
    if (typeof document === "undefined") return;
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const iconSvgs = {
      success:
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
      error:
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
      info: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
    };

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${iconSvgs[type] || iconSvgs.info}</span>
      <div class="toast-body">${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("toast-leaving");
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // ================= URL HASH DEEP-LINKS =================
  function setHashSilent(hash) {
    if (
      typeof window === "undefined" ||
      !window.history ||
      !window.history.replaceState
    )
      return;
    try {
      window.history.replaceState(null, "", hash);
    } catch (e) {
      /* ignore */
    }
  }

  function clearHashIfMatchesModal(closedId) {
    if (typeof window === "undefined" || !window.location) return;
    const h = window.location.hash || "";
    if (
      (closedId === "movieDetailsModal" && h.startsWith("#movie=")) ||
      (closedId === "seatBookingModal" && h.includes("showtime=")) ||
      (closedId === "myBookingsModal" && h === "#my-tickets") ||
      (closedId === "diagnosticModal" && h === "#diagnostics")
    ) {
      setHashSilent(window.location.pathname + window.location.search);
    }
  }

  function handleHashDeepLink() {
    if (typeof window === "undefined" || !window.location) return;
    const hash = window.location.hash || "";
    if (!hash || hash === "#catalogSection") return;

    if (hash === "#my-tickets") {
      openMyBookingsModal();
      return;
    }
    if (hash === "#diagnostics") {
      openDiagnosticModal();
      return;
    }
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const mid = params.get("movie");
    const stId = params.get("showtime");
    if (mid && allMovies.some((m) => Number(m.id) === Number(mid))) {
      if (stId) {
        openBookingModal(Number(mid), Number(stId));
      } else {
        openMovieDetails(Number(mid));
      }
    }
  }

  // ================= EVENT LISTENERS =================
  function setupEventListeners() {
    if (typeof document === "undefined") return;

    // Language switcher
    const langBtn = document.getElementById("langSwitchBtn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        const i18n = getI18n();
        if (!i18n) return;
        const next = i18n.getLang() === "vi" ? "en" : "vi";
        i18n.setLang(next);
        syncHeaderStatusPill({
          ok: getApi()?.state?.serverStatus === "online",
          isOffline: getApi()?.state?.serverStatus === "offline",
          ping: getApi()?.state?.lastPing || 0,
        });
        updateWatchlistFilterUI();
        renderGenreFilters();
        applyFilters();
        renderSpotlightCarousel();
        populateQuickBookingMovies();
        updateSeatFreshnessUI();
        if (modalStack.includes("seatBookingModal")) {
          renderInModalShowtimeSwitcher();
          getSeats()?.updateSummary();
        }
        if (modalStack.includes("myBookingsModal")) {
          renderWalletList();
        }
        if (modalStack.includes("diagnosticModal")) {
          updateRaceModeBanner();
        }
      });
    }

    // Header actions
    document
      .getElementById("statusPill")
      ?.addEventListener("click", () => openDiagnosticModal("health"));
    document
      .getElementById("openLoginBtn")
      ?.addEventListener("click", () => openAuthModal("login"));
    document
      .getElementById("openRegisterBtn")
      ?.addEventListener("click", () => openAuthModal("register"));
    document
      .getElementById("openMyBookingsBtn")
      ?.addEventListener("click", openMyBookingsModal);
    document.getElementById("logoutBtn")?.addEventListener("click", () => {
      cachedBookings = [];
      getAuth()?.logout();
      updateRaceModeBanner();
      showToast(t("toast_logout_ok"), "info");
    });

    // Cold-start banner controls
    document
      .getElementById("coldStartRetryBtn")
      ?.addEventListener("click", async () => {
        renderMoviesSkeleton();
        await checkServerConnection();
        stopColdStartWatcher();
        await loadMovies();
      });
    document
      .getElementById("coldStartDemoBtn")
      ?.addEventListener("click", async () => {
        bootDemoOverride = true;
        if (typeof localStorage !== "undefined")
          localStorage.setItem("force_demo_mode", "true");
        stopColdStartWatcher();
        await checkServerConnection();
        await loadMovies();
      });

    // Spotlight controls
    document
      .getElementById("spotlightBookBtn")
      ?.addEventListener("click", (e) => {
        const mid = e.currentTarget.dataset.movieId;
        if (mid) openBookingModal(Number(mid));
      });
    document
      .getElementById("spotlightDetailsBtn")
      ?.addEventListener("click", (e) => {
        const mid = e.currentTarget.dataset.movieId;
        if (mid) openMovieDetails(Number(mid));
      });
    document
      .getElementById("spotlightDiagBtn")
      ?.addEventListener("click", () => openDiagnosticModal("health"));
    document
      .getElementById("spotlightPrevBtn")
      ?.addEventListener("click", () => {
        const len = Math.min(5, allMovies.length);
        if (len <= 1) return;
        spotlightIndex = (spotlightIndex - 1 + len) % len;
        renderSpotlightCarousel();
      });
    document
      .getElementById("spotlightNextBtn")
      ?.addEventListener("click", () => {
        const len = Math.min(5, allMovies.length);
        if (len <= 1) return;
        spotlightIndex = (spotlightIndex + 1) % len;
        renderSpotlightCarousel();
      });
    document.getElementById("spotlightDots")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-spotlight-idx]");
      if (!btn) return;
      spotlightIndex = Number(btn.dataset.spotlightIdx) || 0;
      renderSpotlightCarousel();
    });

    // Quick Booking Bar
    document
      .getElementById("quickMovieSelect")
      ?.addEventListener("change", (e) => {
        populateQuickBookingShowtimes(Number(e.target.value));
      });
    document.getElementById("quickBookBtn")?.addEventListener("click", () => {
      const mid = Number(document.getElementById("quickMovieSelect")?.value);
      const stId = Number(
        document.getElementById("quickShowtimeSelect")?.value,
      );
      if (mid) openBookingModal(mid, stId || null);
    });

    // Search + clear button
    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        viewAllPage = 1;
        applyFilters();
      });
    }
    document.getElementById("searchClearBtn")?.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
        applyFilters();
        searchInput.focus();
      }
    });

    // Watchlist & Sort & Genre filter delegation
    document
      .getElementById("watchlistFilterBtn")
      ?.addEventListener("click", () => {
        watchlistOnly = !watchlistOnly;
        updateWatchlistFilterUI();
        applyFilters();
      });
    document.getElementById("sortSelect")?.addEventListener("change", (e) => {
      sortOrder = e.target.value || "default";
      applyFilters();
    });
    document
      .getElementById("genreFilterPills")
      ?.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-btn");
        if (!btn) return;
        activeGenre = btn.dataset.genre || "all";
        viewAllPage = 1;
        renderGenreFilters();
        applyFilters();
      });

    // Movies Grid delegation
    document.getElementById("moviesGrid")?.addEventListener("click", (e) => {
      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const mid = Number(actionEl.dataset.movieId);
      const stId = Number(actionEl.dataset.showtimeId);

      if (action === "open-details") openMovieDetails(mid);
      else if (action === "open-booking") openBookingModal(mid);
      else if (action === "book-showtime") openBookingModal(mid, stId);
      else if (action === "toggle-watchlist") toggleWatchlist(mid);
      else if (action === "view-all") {
        activeSection = actionEl.dataset.section || "all";
        viewAllPage = 1;
        renderMovieCards();
        scrollToCatalog();
      } else if (action === "back-all") {
        activeSection = "all";
        renderMovieCards();
        scrollToCatalog();
      } else if (action === "page-prev" || action === "page-next") {
        viewAllPage += action === "page-next" ? 1 : -1;
        renderMovieCards();
        scrollToCatalog();
      } else if (action === "row-scroll") {
        const track = actionEl
          .closest(".movie-row-scroller")
          ?.querySelector(".movie-row-track");
        if (track)
          track.scrollBy({
            left: Number(actionEl.dataset.dir) * track.clientWidth * 0.9,
            behavior: "smooth",
          });
      } else if (action === "retry-movies") loadMovies();
      else if (action === "enable-demo") {
        if (typeof localStorage !== "undefined")
          localStorage.setItem("force_demo_mode", "true");
        checkServerConnection().then(() => loadMovies());
      } else if (action === "reset-filters") {
        activeGenre = "all";
        watchlistOnly = false;
        sortOrder = "default";
        if (searchInput) searchInput.value = "";
        const sortSel = document.getElementById("sortSelect");
        if (sortSel) sortSel.value = "default";
        updateWatchlistFilterUI();
        renderGenreFilters();
        applyFilters();
      }
    });

    // Movie Details modal delegation
    document
      .getElementById("modalWatchlistBtn")
      ?.addEventListener("click", (e) => {
        const mid = Number(e.currentTarget.dataset.movieId);
        if (mid) toggleWatchlist(mid);
      });
    document
      .getElementById("modalShowtimesList")
      ?.addEventListener("click", (e) => {
        const btn = e.target.closest('[data-action="select-showtime-book"]');
        if (!btn) return;
        selectShowtimeAndBook(Number(btn.dataset.showtimeId));
      });

    // Booking Modal controls
    document
      .getElementById("stepShowtimeBtn")
      ?.addEventListener("click", () => {
        document
          .getElementById("inModalShowtimeSwitcher")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    document
      .getElementById("inModalShowtimeSwitcher")
      ?.addEventListener("click", async (e) => {
        const btn = e.target.closest('[data-action="switch-modal-showtime"]');
        if (!btn) return;
        const stId = Number(btn.dataset.showtimeId);
        const st = currentMovieShowtimes.find((s) => Number(s.id) === stId);
        if (!st || (selectedShowtime && Number(selectedShowtime.id) === stId))
          return;
        const seq = ++bookingLoadSeq;
        await loadShowtimeIntoSeatMap(st, seq);
      });

    document
      .getElementById("bestSeatRecommender")
      ?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-recommend-count]");
        if (!btn) return;
        const n = Number(btn.dataset.recommendCount) || 2;
        const container = document.getElementById("seatsGridContainer");
        const picked = getSeats().recommendBestSeats(n, container);
        if (picked.length === 0) {
          showToast(t("best_seat_none", { n }), "info");
        } else {
          showToast(
            t("best_seat_picked", {
              n: picked.length,
              seats: picked.join(", "),
            }),
            "success",
          );
        }
      });

    document
      .getElementById("refreshSeatsBtn")
      ?.addEventListener("click", () => manualRefreshSeats(false));
    document
      .getElementById("seatAutoRefreshToggle")
      ?.addEventListener("click", () => {
        seatAutoRefreshEnabled = !seatAutoRefreshEnabled;
        startSeatAutoRefresh();
      });

    document
      .getElementById("selectedSeatsPills")
      ?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-remove-seat]");
        if (!btn) return;
        const container = document.getElementById("seatsGridContainer");
        getSeats().deselectSeat(btn.dataset.removeSeat, container);
      });

    document.getElementById("clearSeatsBtn")?.addEventListener("click", () => {
      const container = document.getElementById("seatsGridContainer");
      getSeats().clearSelectedSeats(container);
    });

    document
      .getElementById("confirmBookingBtn")
      ?.addEventListener("click", handleConfirmBooking);

    // Boarding pass ticket buttons
    document
      .getElementById("ticketCopyCodeBtn")
      ?.addEventListener("click", async () => {
        if (!activeTicketData) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(activeTicketData.code);
          }
          showToast(
            t("ticket_copied", { code: activeTicketData.code }),
            "success",
          );
        } catch (e) {
          showToast(activeTicketData.code, "info");
        }
      });
    document
      .getElementById("ticketDownloadPngBtn")
      ?.addEventListener("click", () => {
        if (!activeTicketData) return;
        const qrMod = getQR();
        const dataUrl = qrMod
          ? qrMod.exportBoardingPassPng(activeTicketData)
          : "";
        if (!dataUrl) return;
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `${activeTicketData.code}.png`;
        a.click();
      });
    document.getElementById("ticketPrintBtn")?.addEventListener("click", () => {
      if (typeof window !== "undefined" && window.print) window.print();
    });
    document
      .getElementById("ticketViewWalletBtn")
      ?.addEventListener("click", () => {
        closeModal("ticketSuccessModal");
        openMyBookingsModal();
      });

    // Ticket Wallet controls
    document.getElementById("walletTabs")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wallet-tab]");
      if (!btn) return;
      walletTab = btn.dataset.walletTab || "all";
      document
        .querySelectorAll("#walletTabs .wallet-tab-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      renderWalletList();
    });
    document
      .getElementById("walletSearchInput")
      ?.addEventListener("input", (e) => {
        walletSearchQuery = e.target.value || "";
        renderWalletList();
      });
    document
      .getElementById("myBookingsList")
      ?.addEventListener("click", (e) => {
        const card = e.target.closest('[data-action="open-wallet-ticket"]');
        if (!card) return;
        const idx = Number(card.dataset.bookingIdx);
        const booking = cachedBookings[idx];
        if (booking) displayTicketConfirmation(booking, true);
      });

    // Diagnostics & Pack C Lab
    document.querySelectorAll(".diag-tab-btn[data-diag-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchDiagTab(btn.dataset.diagTab));
    });
    document
      .getElementById("diagPingNowBtn")
      ?.addEventListener("click", runDiagHealthCheck);
    document
      .getElementById("diagAutoPingCheckbox")
      ?.addEventListener("change", (e) => {
        if (diagAutoPingInterval) {
          clearInterval(diagAutoPingInterval);
          diagAutoPingInterval = null;
        }
        if (e.target.checked) {
          diagAutoPingInterval = setInterval(() => {
            if (modalStack.includes("diagnosticModal")) runDiagHealthCheck();
          }, 5000);
        }
      });
    document
      .getElementById("diagBurstBtn")
      ?.addEventListener("click", async () => {
        const btn = document.getElementById("diagBurstBtn");
        const resEl = document.getElementById("diagBurstResult");
        if (btn) {
          btn.disabled = true;
          btn.textContent = t("diag_burst_running");
        }
        try {
          const res = await getApi().runLatencyBurst(5, "/health");
          renderSparkline();
          if (resEl) {
            resEl.textContent = `min: ${res.min}ms • avg: ${res.avg}ms • p95: ${res.p95}ms (${res.okCount}/5 OK)`;
          }
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = t("diag_burst_btn");
          }
        }
      });
    document
      .getElementById("diagSaveBtn")
      ?.addEventListener("click", saveCustomApiUrl);
    document
      .getElementById("runRaceTestBtn")
      ?.addEventListener("click", handleRunRaceTest);
    document
      .getElementById("shareCopyUrlBtn")
      ?.addEventListener("click", async () => {
        const url =
          document.getElementById("shareUrlText")?.textContent ||
          window.location.href;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(url);
          }
          showToast(t("toast_link_copied"), "success");
        } catch (e) {
          showToast(url, "info");
        }
      });
    document
      .getElementById("shareDownloadQrBtn")
      ?.addEventListener("click", () => {
        const url =
          document.getElementById("shareUrlText")?.textContent ||
          window.location.href;
        const qrMod = getQR();
        const dataUrl = qrMod ? qrMod.toPngDataUrl(url, 400) : "";
        if (!dataUrl) return;
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = "cinecloud-qr.png";
        a.click();
      });

    // Modal stack unified close + backdrop
    document.querySelectorAll(".modal-backdrop").forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal(modal.id);
      });
    });
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    // Auth forms, password toggle, strength, double-submit protection & demo quick-fill
    document
      .querySelectorAll(".pw-toggle-btn[data-toggle-pw]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const input = document.getElementById(btn.dataset.togglePw);
          if (!input) return;
          const isPw = input.type === "password";
          input.type = isPw ? "text" : "password";
          btn.classList.toggle("revealed", isPw);
          btn.setAttribute(
            "aria-label",
            t(isPw ? "auth_hide_pw" : "auth_show_pw"),
          );
        });
      });

    document
      .getElementById("regPassword")
      ?.addEventListener("input", updatePasswordStrengthUI);
    document
      .getElementById("regConfirmPassword")
      ?.addEventListener("input", updatePasswordStrengthUI);

    document
      .getElementById("demoQuickFillBtn")
      ?.addEventListener("click", () => {
        const emailEl = document.getElementById("loginEmail");
        const pwEl = document.getElementById("loginPassword");
        if (emailEl) emailEl.value = "demo.guest@cinecloud.vn";
        if (pwEl) pwEl.value = "DemoPass123";
      });

    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      let loginBusy = false;
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (loginBusy) return;
        const email = document.getElementById("loginEmail")?.value?.trim();
        const password = document.getElementById("loginPassword")?.value;
        const submitBtn = document.getElementById("loginSubmitBtn");

        loginBusy = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = t("auth_submitting");
        }
        try {
          const res = await getAuth().login(email, password);
          closeModal("authModal");
          loginForm.reset();
          updateRaceModeBanner();
          showToast(
            res.isSimulated ? t("toast_login_demo_ok") : t("toast_login_ok"),
            "success",
          );
        } catch (err) {
          showToast(err.message || "Login failed", "error");
        } finally {
          loginBusy = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = t("auth_login_submit");
          }
        }
      });
    }

    const registerForm = document.getElementById("registerForm");
    if (registerForm) {
      let regBusy = false;
      registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (regBusy) return;
        const fullName = document.getElementById("regFullName")?.value?.trim();
        const email = document.getElementById("regEmail")?.value?.trim();
        const password = document.getElementById("regPassword")?.value;
        const confirmPass =
          document.getElementById("regConfirmPassword")?.value;
        const submitBtn = document.getElementById("registerSubmitBtn");

        if (password !== confirmPass) {
          showToast(t("auth_pw_match_fail"), "error");
          return;
        }

        regBusy = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = t("auth_submitting");
        }
        try {
          const res = await getAuth().register(email, password, fullName);
          closeModal("authModal");
          registerForm.reset();
          updatePasswordStrengthUI();
          updateRaceModeBanner();
          showToast(
            res.isSimulated
              ? t("toast_register_demo_ok")
              : t("toast_register_ok"),
            "success",
          );
        } catch (err) {
          showToast(err.message || "Registration failed", "error");
        } finally {
          regBusy = false;
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = t("auth_register_submit");
          }
        }
      });
    }

    document
      .getElementById("tabLoginBtn")
      ?.addEventListener("click", () => openAuthModal("login"));
    document
      .getElementById("tabRegisterBtn")
      ?.addEventListener("click", () => openAuthModal("register"));

    // Footer buttons
    document
      .getElementById("footerDiagBtn")
      ?.addEventListener("click", () => openDiagnosticModal("health"));
    document
      .getElementById("footerTicketsBtn")
      ?.addEventListener("click", openMyBookingsModal);

    // Escape closes ONLY topmost modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalStack.length > 0) {
        e.preventDefault();
        closeModal(modalStack[modalStack.length - 1]);
      }
    });

    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("resize", () => {
        document.querySelectorAll(".movie-row-track").forEach(updateRowArrows);
      });
      window.addEventListener("hashchange", handleHashDeepLink);
      window.addEventListener("auth:expired", () => {
        cachedBookings = [];
      });
      window.addEventListener("auth:cleared", () => {
        cachedBookings = [];
      });
    }
  }

  return {
    init,
    checkServerConnection,
    renderMoviesSkeleton,
    loadMovies,
    filterAndSortMovies,
    openMovieDetails,
    openBookingModal,
    selectShowtimeAndBook,
    openMyBookingsModal,
    openDiagnosticModal,
    openAuthModal,
    saveCustomApiUrl,
    showToast,
    openModal,
    closeModal,
    getModalStack: () => modalStack.slice(),
    getFallbackPosterHtml,
    isSafePosterUrl,
    escapeHtml,
    getMovieSection,
    formatBookingCode,
    formatTimeVN,
    formatDateTimeVN,
  };
})();

if (typeof window !== "undefined") {
  window.App = App;
}
if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", App.init);
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = App;
}
