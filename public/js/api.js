/**
 * ==========================================================
 * CINECLOUD - API CLIENT (public/js/api.js)
 * Strict Online vs Demo isolation, AbortController timeouts,
 * Safe 401/409/501 handling & Cloud Diagnostics helpers
 * ==========================================================
 */

const API = (() => {
  const MOCK_MOVIES = [
    {
      id: 1,
      title: 'Avengers: Endgame',
      description: 'Các siêu anh hùng còn sống sót tập hợp lần cuối để đảo ngược cú búng tay định mệnh và giải cứu vũ trụ.',
      duration_min: 181,
      poster_url: 'images/posters/avengers-endgame.jpg',
      genre: 'Hành động'
    },
    {
      id: 2,
      title: 'Spider-Man: No Way Home',
      description: 'Đa vũ trụ rạn nứt khi phép thuật của Doctor Strange bị phá vỡ, buộc Peter Parker đối mặt những kẻ thù từ các chiều không gian khác.',
      duration_min: 148,
      poster_url: 'images/posters/spiderman-no-way-home.jpg',
      genre: 'Hành động'
    },
    {
      id: 3,
      title: 'Minions & Monsters',
      description: 'Biệt đội Minions tinh nghịch vô tình đánh thức thế giới quái vật hỗn loạn với hàng loạt tình huống hài hước khó đỡ.',
      duration_min: 98,
      poster_url: 'images/posters/minions-and-monsters.jpg',
      genre: 'Hài'
    },
    {
      id: 4,
      title: 'La La Land',
      description: 'Bản tình ca rực rỡ giữa chàng nhạc công jazz và cô diễn viên trẻ đang theo đuổi ước mơ dưới ánh đèn Hollywood.',
      duration_min: 128,
      poster_url: 'images/posters/la-la-land.jpg',
      genre: 'Tình cảm'
    },
    {
      id: 5,
      title: 'Interstellar',
      description: 'Nhóm phi hành gia vượt qua hố sâu vũ trụ nhằm tìm kiếm hành tinh mới có thể duy trì sự sống cho nhân loại.',
      duration_min: 169,
      poster_url: 'images/posters/interstellar.jpg',
      genre: 'Khoa học viễn tưởng'
    },
    {
      id: 6,
      title: 'Dune: Hành Tinh Cát – Phần Hai',
      description: 'Paul Atreides hợp lực cùng người Fremen trên hành tinh Arrakis để đòi lại công lý cho gia tộc và định hình tương lai đế chế.',
      duration_min: 166,
      poster_url: 'images/posters/dune-part-two.jpg',
      genre: 'Khoa học viễn tưởng'
    },
    {
      id: 7,
      title: 'Inside Out 2: Những Mảnh Ghép Cảm Xúc 2',
      description: 'Tâm trí tuổi dậy thì của Riley chào đón những cảm xúc mới đầy bất ngờ như Lo Âu, Ghen Tị và Xấu Hổ.',
      duration_min: 96,
      poster_url: 'images/posters/inside-out-2.jpg',
      genre: 'Hoạt hình'
    },
    {
      id: 8,
      title: 'Oppenheimer',
      description: 'Câu chuyện sử thi về nhà vật lý lý thuyết J. Robert Oppenheimer và dự án Manhattan đã làm thay đổi lịch sử thế giới.',
      duration_min: 180,
      poster_url: 'images/posters/oppenheimer.jpg',
      genre: 'Tâm lý'
    }
  ];

  function buildDemoDayTime(daysAhead, hour, minute) {
    const d = new Date(Date.now() + daysAhead * 86400000);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  const MOCK_SHOWTIMES = [
    { id: 1, movie_id: 1, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(1, 18, 30), price: '95000.00' },
    { id: 2, movie_id: 1, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(2, 20, 15), price: '110000.00' },
    { id: 3, movie_id: 2, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(1, 19, 15), price: '95000.00' },
    { id: 4, movie_id: 2, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(2, 21, 0), price: '110000.00' },
    { id: 5, movie_id: 3, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(1, 16, 45), price: '85000.00' },
    { id: 6, movie_id: 3, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(2, 18, 0), price: '95000.00' },
    { id: 7, movie_id: 4, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(1, 20, 0), price: '90000.00' },
    { id: 8, movie_id: 4, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(2, 19, 30), price: '85000.00' },
    { id: 9, movie_id: 5, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(1, 20, 30), price: '95000.00' },
    { id: 10, movie_id: 5, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(2, 21, 15), price: '110000.00' },
    { id: 11, movie_id: 6, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(1, 19, 45), price: '105000.00' },
    { id: 12, movie_id: 6, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(2, 20, 45), price: '95000.00' },
    { id: 13, movie_id: 7, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(1, 17, 15), price: '85000.00' },
    { id: 14, movie_id: 7, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(2, 17, 30), price: '95000.00' },
    { id: 15, movie_id: 8, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: buildDemoDayTime(1, 21, 0), price: '100000.00' },
    { id: 16, movie_id: 8, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: buildDemoDayTime(2, 19, 0), price: '90000.00' }
  ];

  const state = {
    serverStatus: 'checking', // 'online' | 'demo' | 'offline' | 'checking'
    dbTime: null,
    isDemoMode: typeof localStorage !== 'undefined' && localStorage.getItem('force_demo_mode') === 'true',
    lastPing: 0,
    latencyHistory: [] // [{ ts, ms, ok }]
  };

  function isDemoMode() {
    return Boolean(state.isDemoMode);
  }

  function recordLatency(ms, ok) {
    state.latencyHistory.push({ ts: Date.now(), ms: Math.max(0, Math.round(ms)), ok: Boolean(ok) });
    if (state.latencyHistory.length > 20) {
      state.latencyHistory.shift();
    }
  }

  function getBaseUrl() {
    if (typeof localStorage !== 'undefined') {
      const custom = localStorage.getItem('custom_api_url');
      if (custom) return custom.trim().replace(/\/$/, '');
    }

    if (typeof window === 'undefined') {
      return 'http://localhost:3000';
    }

    if (window.location.protocol === 'file:') {
      return 'http://localhost:3000';
    }

    const port = String(window.location.port || '');
    const standaloneDevPorts = ['5500', '5501', '5502', '5173', '63342', '8080'];
    if (standaloneDevPorts.includes(port)) {
      return 'http://localhost:3000';
    }

    return '';
  }

  function getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    };
    if (typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return headers;
  }

  function isAuthCredentialEndpoint(endpoint) {
    const path = String(endpoint || '').split('?')[0].replace(/\/+$/, '');
    return path.endsWith('/api/auth/login') || path.endsWith('/api/auth/register');
  }

  /**
   * HTTP request with AbortController timeout and safe 401/501 handling
   */
  async function request(endpoint, options = {}) {
    const baseUrl = getBaseUrl();
    const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;
    const timeoutMs = typeof options.timeoutMs === 'number' ? options.timeoutMs : 15000;

    const { timeoutMs: _ignored, skipAuthExpired, ...fetchOpts } = options;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timerId = null;

    if (controller && timeoutMs > 0) {
      timerId = setTimeout(() => controller.abort(), timeoutMs);
    }

    const config = {
      ...fetchOpts,
      headers: {
        ...getHeaders(),
        ...(fetchOpts.headers || {})
      },
      ...(controller && !fetchOpts.signal ? { signal: controller.signal } : {})
    };

    try {
      const response = await fetch(url, config);
      const contentType = response.headers && response.headers.get ? (response.headers.get('content-type') || '') : '';
      const isJson = contentType.includes('application/json');
      let data = null;
      if (isJson) {
        data = await response.json().catch(() => ({}));
      } else {
        const text = await response.text().catch(() => '');
        try {
          data = text ? JSON.parse(text) : {};
        } catch (e) {
          data = text;
        }
      }

      if (!response.ok) {
        if (response.status === 501) {
          const err = new Error((data && data.error) || 'Tính năng đang được Backend phát triển');
          err.status = 501;
          err.isStub = true;
          err.data = data;
          throw err;
        }

        // Do NOT trigger auth:expired on failed login/register attempts (wrong password returns 401)
        if (
          response.status === 401 &&
          !skipAuthExpired &&
          !isAuthCredentialEndpoint(endpoint) &&
          typeof localStorage !== 'undefined'
        ) {
          const hadToken = Boolean(localStorage.getItem('auth_token'));
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          if (hadToken && typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auth:expired'));
          }
        }

        const msg = (data && (data.error || data.message)) || `Lỗi máy chủ (${response.status})`;
        const err = new Error(msg);
        err.status = response.status;
        err.data = data;
        throw err;
      }

      return data;
    } catch (error) {
      if (error && error.name === 'AbortError') {
        const timeoutErr = new Error(`Hết thời gian chờ kết nối (${Math.round(timeoutMs / 1000)}s)`);
        timeoutErr.status = 0;
        timeoutErr.isTimeout = true;
        throw timeoutErr;
      }
      if (!error.status) {
        const targetHost = baseUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
        const netErr = new Error(`Không thể kết nối đến máy chủ tại ${targetHost}`);
        netErr.status = 0;
        netErr.originalError = error;
        throw netErr;
      }
      throw error;
    } finally {
      if (timerId !== null) clearTimeout(timerId);
    }
  }

  function clearStaleDemoAuthWhenOnline() {
    if (typeof localStorage === 'undefined') return;
    const token = localStorage.getItem('auth_token');
    if (token && token.startsWith('mock_jwt_')) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:cleared', { detail: { reason: 'online_mock_cleanup' } }));
      }
    }
  }

  async function checkHealth(options = {}) {
    if (typeof localStorage !== 'undefined' && localStorage.getItem('force_demo_mode') === 'true') {
      state.isDemoMode = true;
      state.serverStatus = 'demo';
      state.dbTime = null;
      state.lastPing = 0;
      return { ok: false, isDemo: true, isOffline: false, ping: 0, error: 'Chế độ Demo Offline (Không dùng Backend)' };
    }

    const start = Date.now();
    try {
      const res = await request('/health', { timeoutMs: options.timeoutMs ?? 12000 });
      state.lastPing = Date.now() - start;

      // Re-check force_demo_mode in case user switched to Demo while slow /health was in flight
      if (typeof localStorage !== 'undefined' && localStorage.getItem('force_demo_mode') === 'true') {
        state.isDemoMode = true;
        state.serverStatus = 'demo';
        state.dbTime = null;
        state.lastPing = 0;
        return { ok: false, isDemo: true, isOffline: false, ping: 0, error: 'Chế độ Demo Offline (Không dùng Backend)' };
      }

      if (res && res.status === 'ok') {
        state.serverStatus = 'online';
        state.isDemoMode = false;
        state.dbTime = res.dbTime || null;
        recordLatency(state.lastPing, true);
        clearStaleDemoAuthWhenOnline();
        return { ok: true, isDemo: false, isOffline: false, data: res, ping: state.lastPing };
      }

      state.serverStatus = 'demo';
      state.isDemoMode = true;
      state.dbTime = null;
      recordLatency(state.lastPing, false);
      return {
        ok: false,
        isDemo: true,
        isOffline: false,
        data: res,
        ping: state.lastPing,
        error: (res && res.message) || 'Chưa nối database'
      };
    } catch (e) {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('force_demo_mode') === 'true') {
        state.isDemoMode = true;
        state.serverStatus = 'demo';
        state.dbTime = null;
        state.lastPing = 0;
        return { ok: false, isDemo: true, isOffline: false, ping: 0, error: 'Chế độ Demo Offline (Không dùng Backend)' };
      }
      const elapsed = Date.now() - start;
      if (e.status === 500) {
        state.lastPing = elapsed;
        state.serverStatus = 'demo';
        state.isDemoMode = true;
        state.dbTime = null;
        recordLatency(elapsed, false);
        return { ok: false, isDemo: true, isOffline: false, error: e.message, status: 500, ping: elapsed };
      }
      state.lastPing = 0;
      state.serverStatus = 'offline';
      state.isDemoMode = true;
      state.dbTime = null;
      recordLatency(elapsed, false);
      return {
        ok: false,
        isDemo: true,
        isOffline: true,
        error: e.message,
        status: e.status || 0,
        isTimeout: Boolean(e.isTimeout),
        ping: 0
      };
    }
  }

  async function getMovies() {
    if (state.isDemoMode) {
      return MOCK_MOVIES.slice();
    }
    const movies = await request('/api/movies');
    return Array.isArray(movies) ? movies : [];
  }

  async function getMovieById(id) {
    const numId = Number(id);
    if (state.isDemoMode) {
      return MOCK_MOVIES.find(m => m.id === numId) || MOCK_MOVIES[0];
    }
    return await request(`/api/movies/${numId}`);
  }

  async function getShowtimes(movieId) {
    const mid = Number(movieId);
    if (!state.isDemoMode) {
      const list = await request(`/api/movies/${mid}/showtimes`);
      return Array.isArray(list) ? list : [];
    }

    let showtimes = MOCK_SHOWTIMES.filter(s => s.movie_id === mid);
    if (showtimes.length === 0) {
      const tomorrow = new Date(Date.now() + 86400000);
      tomorrow.setHours(19, 30, 0, 0);
      const dayAfter = new Date(Date.now() + 172800000);
      dayAfter.setHours(20, 15, 0, 0);

      showtimes = [
        { id: mid * 10 + 1, movie_id: mid, theater: 'Phòng 1 (Standard)', total_rows: 8, seats_per_row: 10, start_time: tomorrow.toISOString(), price: '90000.00' },
        { id: mid * 10 + 2, movie_id: mid, theater: 'Phòng 2 (VIP Dolby Atmos)', total_rows: 6, seats_per_row: 8, start_time: dayAfter.toISOString(), price: '95000.00' }
      ];
    }
    return showtimes;
  }

  function getDemoBookedSeats(showtimeId) {
    const stId = Number(showtimeId);
    const booked = [];
    if (typeof localStorage !== 'undefined') {
      try {
        const demoBookings = JSON.parse(localStorage.getItem('demo_bookings') || '[]');
        demoBookings
          .filter(b => Number(b.showtime_id) === stId)
          .forEach(b => {
            if (Array.isArray(b.seats)) {
              b.seats.forEach(s => {
                if (!booked.includes(s)) booked.push(s);
              });
            }
          });
      } catch (e) {
        // Ignore parse errors
      }
    }
    return booked;
  }

  async function getBookedSeatsWithMeta(showtimeId) {
    const stId = Number(showtimeId);
    if (state.isDemoMode) {
      return { seats: getDemoBookedSeats(stId), endpointMissing: false, error: null };
    }

    try {
      const res = await request(`/api/showtimes/${stId}/booked-seats`);
      const seats = res && Array.isArray(res.booked_seats)
        ? res.booked_seats
        : (Array.isArray(res) ? res : []);
      return { seats, endpointMissing: false, error: null };
    } catch (e) {
      if (e.status === 404 || e.status === 501) {
        return { seats: [], endpointMissing: true, error: null };
      }
      throw e;
    }
  }

  async function getBookedSeats(showtimeId) {
    const meta = await getBookedSeatsWithMeta(showtimeId);
    return meta.seats;
  }

  async function register(userData) {
    if (state.isDemoMode) {
      return simulateAuthSuccess(userData);
    }
    return await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async function login(credentials) {
    if (state.isDemoMode) {
      return simulateAuthSuccess({
        email: credentials.email,
        full_name: (credentials.email || 'user').split('@')[0]
      });
    }
    return await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  }

  async function createBooking(bookingData) {
    if (state.isDemoMode) {
      return simulateBookingSuccess(bookingData);
    }
    const res = await request('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({
        showtime_id: bookingData.showtime_id,
        seats: bookingData.seats
      })
    });
    return res && res.booking ? res.booking : res;
  }

  async function getMyBookings() {
    if (!state.isDemoMode) {
      const res = await request('/api/bookings/me');
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.bookings)) return res.bookings;
      return [];
    }

    if (typeof localStorage !== 'undefined') {
      try {
        const list = JSON.parse(localStorage.getItem('demo_bookings') || '[]');
        const userStr = localStorage.getItem('auth_user');
        if (userStr) {
          const user = JSON.parse(userStr);
          if (user && user.email) {
            return list.filter(b => !b.user_email || b.user_email === user.email);
          }
        }
        return list;
      } catch (e) {
        return [];
      }
    }
    return [];
  }

  function simulateAuthSuccess(user) {
    const simulatedToken = 'mock_jwt_' + Math.random().toString(36).substring(2);
    const simulatedUser = {
      id: Math.floor(Math.random() * 1000) + 1,
      email: user.email || 'user@cinecloud.vn',
      full_name: user.full_name || 'Khách xem phim',
      role: 'user'
    };
    return { token: simulatedToken, user: simulatedUser, isSimulated: true };
  }

  function simulateBookingSuccess(data) {
    const id = Math.floor(Math.random() * 900000) + 100000;
    const bookingCode = `BK-${id}`;
    let userEmail = null;
    if (typeof localStorage !== 'undefined') {
      try {
        const u = JSON.parse(localStorage.getItem('auth_user') || 'null');
        if (u && u.email) userEmail = u.email;
      } catch (e) { /* ignore */ }
    }

    const booking = {
      id,
      booking_code: bookingCode,
      showtime_id: data.showtime_id,
      seats: Array.isArray(data.seats) ? data.seats.slice() : [],
      total_price: data.total_price || ((Array.isArray(data.seats) ? data.seats.length : 1) * 90000),
      movie_title: data.movie_title || 'Phim đã chọn',
      theater_name: data.theater_name || 'Phòng 1',
      start_time: data.start_time || new Date().toISOString(),
      created_at: new Date().toISOString(),
      user_email: userEmail,
      isSimulated: true
    };

    if (typeof localStorage !== 'undefined') {
      const current = JSON.parse(localStorage.getItem('demo_bookings') || '[]');
      current.unshift(booking);
      localStorage.setItem('demo_bookings', JSON.stringify(current));
    }

    if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent !== 'undefined') {
      window.dispatchEvent(new CustomEvent('booking:created', { detail: booking }));
    }

    return booking;
  }

  /**
   * Pack C: Burst Latency Tester (min / avg / p95 ms)
   */
  async function runLatencyBurst(count = 5, endpoint = '/health') {
    const samples = [];
    for (let i = 0; i < count; i++) {
      const t0 = Date.now();
      if (state.isDemoMode && typeof localStorage !== 'undefined' && localStorage.getItem('force_demo_mode') === 'true') {
        await new Promise(r => setTimeout(r, 8 + Math.floor(Math.random() * 14)));
        samples.push({ idx: i + 1, ms: Date.now() - t0, ok: true, simulated: true });
      } else {
        try {
          await request(endpoint, { timeoutMs: 3500 });
          samples.push({ idx: i + 1, ms: Date.now() - t0, ok: true, simulated: false });
        } catch (e) {
          samples.push({ idx: i + 1, ms: Date.now() - t0, ok: false, status: e.status || 0, error: e.message });
        }
      }
    }
    const sorted = samples.map(s => s.ms).sort((a, b) => a - b);
    const min = sorted[0] || 0;
    const avg = Math.round(sorted.reduce((sum, v) => sum + v, 0) / (sorted.length || 1));
    const p95Idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * 0.95) - 1));
    const p95 = sorted[p95Idx] || 0;
    return {
      samples,
      min,
      avg,
      p95,
      okCount: samples.filter(s => s.ok).length
    };
  }

  /**
   * Pack C: 6-Request Race-Condition Demo Visualizer (1 x 201 vs 5 x 409)
   */
  async function runConcurrencyRaceTest({ showtimeId, seat, movieTitle, theaterName, startTime, price }) {
    const seatsPayload = [seat];

    if (!state.isDemoMode) {
      const tasks = Array.from({ length: 6 }, (_, idx) => {
        const t0 = Date.now();
        return request('/api/bookings', {
          method: 'POST',
          body: JSON.stringify({ showtime_id: Number(showtimeId), seats: seatsPayload }),
          timeoutMs: 12000
        }).then(res => {
          const booking = res && res.booking ? res.booking : res;
          return {
            index: idx + 1,
            status: 201,
            ok: true,
            ms: Date.now() - t0,
            bookingCode: (booking && (booking.booking_code || (booking.id != null ? `BK-${booking.id}` : ''))) || 'BK-OK',
            message: `Booked ${seat}`,
            isSimulated: false
          };
        }).catch(err => ({
          index: idx + 1,
          status: err.status || 0,
          ok: false,
          ms: Date.now() - t0,
          bookingCode: null,
          message: err.message,
          isSimulated: false
        }));
      });
      return await Promise.all(tasks);
    }

    // Demo Mode: deterministic single-winner atomic lock simulation
    const seatsMod = typeof Seats !== 'undefined' ? Seats : (typeof window !== 'undefined' ? window.Seats : null);
    const seedBooked = seatsMod && seatsMod.getDemoSeedSeats
      ? seatsMod.getDemoSeedSeats({ id: showtimeId, theater: theaterName })
      : [];
    let lockedWinnerClaimed = getDemoBookedSeats(showtimeId).includes(seat) || seedBooked.includes(seat);
    const tasks = Array.from({ length: 6 }, (_, idx) => {
      const t0 = Date.now();
      const delay = 10 + Math.floor(Math.random() * 25);
      return new Promise(resolve => {
        setTimeout(() => {
          if (!lockedWinnerClaimed) {
            lockedWinnerClaimed = true;
            const created = simulateBookingSuccess({
              showtime_id: Number(showtimeId),
              seats: seatsPayload,
              total_price: Number(price) || 90000,
              movie_title: movieTitle || 'Demo Movie',
              theater_name: theaterName || 'Phòng 1',
              start_time: startTime || new Date().toISOString()
            });
            resolve({
              index: idx + 1,
              status: 201,
              ok: true,
              ms: Date.now() - t0,
              bookingCode: created.booking_code,
              message: `Booked ${seat}`,
              isSimulated: true
            });
          } else {
            resolve({
              index: idx + 1,
              status: 409,
              ok: false,
              ms: Date.now() - t0,
              bookingCode: null,
              message: `Seat ${seat} is already taken. Please choose another seat.`,
              isSimulated: true
            });
          }
        }, delay);
      });
    });
    return await Promise.all(tasks);
  }

  return {
    state,
    isDemoMode,
    getBaseUrl,
    getHeaders,
    request,
    checkHealth,
    getMovies,
    getMovieById,
    getShowtimes,
    getBookedSeats,
    getBookedSeatsWithMeta,
    register,
    login,
    createBooking,
    getMyBookings,
    simulateAuthSuccess,
    simulateBookingSuccess,
    runLatencyBurst,
    runConcurrencyRaceTest
  };
})();

if (typeof window !== 'undefined') {
  window.API = API;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = API;
}
