/**
 * ==========================================================
 * CINECLOUD - FRONTEND INTEGRATION & LOGIC TEST SUITE
 * Chạy với: node --test test/frontend.test.js
 * ==========================================================
 */

const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

class MockLocalStorage {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return Object.prototype.hasOwnProperty.call(this.store, key)
      ? this.store[key]
      : null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

const dispatchedEvents = [];
global.localStorage = new MockLocalStorage();
global.CustomEvent = class CustomEvent {
  constructor(name, opts = {}) {
    this.type = name;
    this.name = name;
    this.detail = opts.detail;
  }
};
global.window = {
  location: {
    protocol: "http:",
    hostname: "localhost",
    port: "3000",
    origin: "http://localhost:3000",
    href: "http://localhost:3000/",
  },
  addEventListener: () => {},
  dispatchEvent: (ev) => {
    dispatchedEvents.push(ev);
    return true;
  },
  CustomEvent: global.CustomEvent,
};

const I18n = require("../public/js/i18n.js");
const Posters = require("../public/js/posters.js");
const CineQR = require("../public/js/qr.js");
const API = require("../public/js/api.js");
const Auth = require("../public/js/auth.js");
const Seats = require("../public/js/seats.js");
const App = require("../public/js/app.js");

global.I18n = I18n;
global.Posters = Posters;
global.CineQR = CineQR;
global.API = API;
global.Auth = Auth;
global.Seats = Seats;
global.App = App;

function makeJwtWithExp(expSeconds) {
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({ id: 7, email: "test@cinecloud.vn", exp: expSeconds }),
  ).toString("base64url");
  return `${header}.${payload}.sig`;
}

describe("CineCloud Frontend Architecture & Logic Tests", () => {
  beforeEach(() => {
    global.localStorage.clear();
    dispatchedEvents.length = 0;
    global.window.location = {
      protocol: "http:",
      hostname: "localhost",
      port: "3000",
      origin: "http://localhost:3000",
      href: "http://localhost:3000/",
    };
    API.state.isDemoMode = false;
    API.state.serverStatus = "checking";
    API.state.latencyHistory.length = 0;
    I18n.setLang("vi");
    Auth.logout();
  });

  describe("1. Base URL Resolution (Universal Host Compatibility)", () => {
    it('should return relative "" when served by Express on port 3000', () => {
      global.window.location.port = "3000";
      assert.strictEqual(API.getBaseUrl(), "");
    });

    it('should return relative "" when Express runs on custom port 3001', () => {
      global.window.location.port = "3001";
      assert.strictEqual(API.getBaseUrl(), "");
    });

    it('should return relative "" when Express runs on custom port 5000 or 8080', () => {
      global.window.location.port = "5000";
      assert.strictEqual(API.getBaseUrl(), "");
    });

    it('should return relative "" on production custom domains', () => {
      global.window.location.port = "";
      global.window.location.hostname = "cinema.myuniversity.edu.vn";
      assert.strictEqual(API.getBaseUrl(), "");
    });

    it("should fallback to http://localhost:3000 when opened via file:// protocol", () => {
      global.window.location.protocol = "file:";
      global.window.location.port = "";
      assert.strictEqual(API.getBaseUrl(), "http://localhost:3000");
    });

    it("should fallback to http://localhost:3000 when opened via VS Code Live Server (port 5500)", () => {
      global.window.location.protocol = "http:";
      global.window.location.port = "5500";
      assert.strictEqual(API.getBaseUrl(), "http://localhost:3000");
    });

    it("should prioritize custom_api_url from localStorage if set by user", () => {
      global.localStorage.setItem(
        "custom_api_url",
        "https://api.cinecloud.render.com/",
      );
      assert.strictEqual(API.getBaseUrl(), "https://api.cinecloud.render.com");
    });
  });

  describe("2. Health Check, Timeout & Demo Mode Isolation", () => {
    it("should activate Demo Mode when force_demo_mode is enabled", async () => {
      global.localStorage.setItem("force_demo_mode", "true");
      const health = await API.checkHealth();
      assert.strictEqual(health.isDemo, true);
      assert.strictEqual(API.state.isDemoMode, true);
      assert.strictEqual(API.state.serverStatus, "demo");
    });

    it("should activate Demo Mode when /health returns DB error (500)", async () => {
      global.fetch = async () => ({
        ok: false,
        status: 500,
        headers: { get: () => "application/json" },
        json: async () => ({
          status: "error",
          message: "DB connection refused",
        }),
      });

      const health = await API.checkHealth();
      assert.strictEqual(health.isDemo, true);
      assert.strictEqual(API.state.isDemoMode, true);
      assert.strictEqual(API.state.serverStatus, "demo");
    });

    it("should handle offline / network refused and mark isOffline true", async () => {
      global.fetch = async () => {
        throw new Error("fetch failed (ECONNREFUSED)");
      };

      const health = await API.checkHealth();
      assert.strictEqual(health.isDemo, true);
      assert.strictEqual(health.isOffline, true);
      assert.strictEqual(API.state.isDemoMode, true);
      assert.strictEqual(API.state.serverStatus, "offline");
    });

    it("should clear stale mock_jwt_* tokens when Online /health succeeds", async () => {
      global.localStorage.setItem("auth_token", "mock_jwt_stale123");
      global.localStorage.setItem(
        "auth_user",
        JSON.stringify({ email: "demo@cinecloud.vn" }),
      );
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          status: "ok",
          dbTime: "2026-10-26T15:20:00.000Z",
        }),
      });

      const health = await API.checkHealth();
      assert.strictEqual(health.ok, true);
      assert.strictEqual(API.isDemoMode(), false);
      assert.strictEqual(global.localStorage.getItem("auth_token"), null);
      assert.strictEqual(global.localStorage.getItem("auth_user"), null);
    });

    it("should abort hanging fetch requests via AbortController timeout", async () => {
      global.fetch = (_url, opts) =>
        new Promise((_resolve, reject) => {
          opts.signal.addEventListener("abort", () => {
            const err = new Error("The operation was aborted");
            err.name = "AbortError";
            reject(err);
          });
        });

      await assert.rejects(
        () => API.request("/api/movies", { timeoutMs: 25 }),
        (err) => err.status === 0 && err.isTimeout === true,
      );
    });

    it("should record /health latency history samples for Sparkline", async () => {
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          status: "ok",
          dbTime: "2026-10-26T15:20:00.000Z",
        }),
      });

      await API.checkHealth();
      await API.checkHealth();
      assert.strictEqual(API.state.latencyHistory.length, 2);
      assert.strictEqual(API.state.latencyHistory[0].ok, true);
    });
  });

  describe("3. Strict Online vs Demo Data Isolation", () => {
    it("should return 30 mock movies (12 hot / 8 upcoming / 10 classic) in Demo Mode", async () => {
      API.state.isDemoMode = true;
      const movies = await API.getMovies();
      assert.strictEqual(movies.length, 30);
      const count = { hot: 0, upcoming: 0, classic: 0 };
      for (const m of movies) {
        count[App.getMovieSection(m)]++;
        assert.ok(m.poster_url, `Movie ${m.id} (${m.title}) must have a poster_url`);
        assert.strictEqual(App.isSafePosterUrl(m.poster_url), true);
        assert.strictEqual(
          Posters.resolveCuratedPosterUrl({ id: m.id, title: m.title }),
          m.poster_url,
          `Curated keyword collision or missing match for ${m.title}`
        );
        assert.strictEqual(
          fs.existsSync(path.join(__dirname, "..", "public", m.poster_url)),
          true,
          `Missing poster file for ${m.title}: ${m.poster_url}`
        );
      }
      assert.deepStrictEqual(count, { hot: 12, upcoming: 8, classic: 10 });
      const st99 = await API.getShowtimes(99);
      assert.ok(st99.length >= 2);
      assert.strictEqual(st99[0].movie_id, 99);
      const upcoming = movies.find(
        (m) => App.getMovieSection(m) === "upcoming",
      );
      assert.deepStrictEqual(await API.getShowtimes(upcoming.id), []);
    });

    it("should not borrow another poster for an unknown movie", () => {
      const html = Posters.buildPosterHtml({
        id: 999,
        title: "Phim Không Tồn Tại 999",
        genre: "Kinh dị",
        poster_url: null,
      });
      assert.ok(html.includes("<svg"));
      assert.strictEqual(html.includes("<img"), false);
    });

    it("should classify sections by release_date", () => {
      const iso = (off) => {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + off);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      };
      assert.strictEqual(
        App.getMovieSection({ release_date: iso(5) }),
        "upcoming",
      );
      assert.strictEqual(
        App.getMovieSection({ release_date: iso(-364) }),
        "hot",
      );
      assert.strictEqual(
        App.getMovieSection({ release_date: iso(-365) }),
        "classic",
      );
    });

    it("should return empty array [] when Online /api/movies returns [] (no mock fallback)", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => [],
      });

      const movies = await API.getMovies();
      assert.deepStrictEqual(movies, []);
    });

    it("should return empty array [] when Online showtimes endpoint returns []", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => [],
      });

      const sts = await API.getShowtimes(1);
      assert.deepStrictEqual(sts, []);
    });

    it("should NEVER spoof login or booking success when Online backend returns 501 or status 0", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: false,
        status: 501,
        headers: { get: () => "application/json" },
        json: async () => ({ error: "Chưa làm" }),
      });

      await assert.rejects(
        () => Auth.login("real@vku.udn.vn", "secret123"),
        (err) => err.status === 501,
      );
      await assert.rejects(
        () => API.createBooking({ showtime_id: 1, seats: ["A1"] }),
        (err) => err.status === 501,
      );
      assert.strictEqual(Auth.isLoggedIn(), false);

      global.fetch = async () => {
        throw new Error("ECONNREFUSED");
      };
      await assert.rejects(
        () => API.createBooking({ showtime_id: 1, seats: ["A1"] }),
        (err) => err.status === 0,
      );
    });

    it("should isolate localStorage.demo_bookings from Online getBookedSeats", async () => {
      API.state.isDemoMode = true;
      API.simulateBookingSuccess({
        showtime_id: 1,
        seats: ["C4", "C5"],
        movie_title: "Test",
      });
      const demoBooked = await API.getBookedSeats(1);
      assert.ok(demoBooked.includes("C4"));

      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ showtime_id: 1, booked_seats: ["A1"] }),
      });
      const onlineBooked = await API.getBookedSeats(1);
      assert.deepStrictEqual(onlineBooked, ["A1"]);
    });

    it("should NEVER inject generateMockOccupiedSeats in Online initSeatMap", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ showtime_id: 1, booked_seats: [] }),
      });
      await Seats.initSeatMap(
        { id: 1, title: "M1" },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      assert.deepStrictEqual(Seats.getOccupiedSeats(), []);

      API.state.isDemoMode = true;
      await Seats.initSeatMap(
        { id: 1, title: "M1" },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      assert.ok(Seats.getOccupiedSeats().length > 0);
    });

    it("should unwrap both flat and { booking } responses in Online createBooking()", async () => {
      API.state.isDemoMode = false;

      global.fetch = async () => ({
        ok: true,
        status: 201,
        headers: { get: () => "application/json" },
        json: async () => ({
          id: 10,
          booking_code: "BK-10",
          seats: ["A4", "A5"],
          total_price: 180000,
        }),
      });
      const flat = await API.createBooking({
        showtime_id: 1,
        seats: ["A4", "A5"],
      });
      assert.strictEqual(flat.id, 10);
      assert.strictEqual(flat.booking_code, "BK-10");

      global.fetch = async () => ({
        ok: true,
        status: 201,
        headers: { get: () => "application/json" },
        json: async () => ({
          message: "Đặt vé thành công",
          booking: {
            id: 22,
            booking_code: "BK-22",
            seats: ["B1"],
            total_price: 90000,
          },
        }),
      });
      const wrapped = await API.createBooking({
        showtime_id: 1,
        seats: ["B1"],
      });
      assert.strictEqual(wrapped.id, 22);
      assert.strictEqual(wrapped.booking_code, "BK-22");
      assert.deepStrictEqual(wrapped.seats, ["B1"]);

      global.fetch = async () => ({
        ok: true,
        status: 201,
        headers: { get: () => "application/json" },
        json: async () => ({ booking: { id: 33, booking_code: "BK-33" } }),
      });
      const raceRes = await API.runConcurrencyRaceTest({
        showtimeId: 1,
        seat: "C3",
      });
      assert.strictEqual(raceRes[0].bookingCode, "BK-33");
    });

    it("should accept both top-level array and { bookings: [...] } in Online getMyBookings()", async () => {
      API.state.isDemoMode = false;

      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => [{ id: 10, movie_title: "Phim 1", seats: ["A4"] }],
      });
      const arrRes = await API.getMyBookings();
      assert.strictEqual(arrRes.length, 1);
      assert.strictEqual(arrRes[0].id, 10);

      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          bookings: [{ id: 22, movie_title: "Phim 2", seats: ["B1"] }],
        }),
      });
      const wrappedRes = await API.getMyBookings();
      assert.strictEqual(wrappedRes.length, 1);
      assert.strictEqual(wrappedRes[0].id, 22);

      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ unexpected: true }),
      });
      const emptyRes = await API.getMyBookings();
      assert.deepStrictEqual(emptyRes, []);
    });
  });

  describe("4. Authentication, JWT Expiry & 401 Handling", () => {
    it("should simulate login in Demo Mode and clear demo artifacts on logout", async () => {
      API.state.isDemoMode = true;
      const res = await Auth.login("tester@vku.udn.vn", "password123");
      assert.ok(res.token.startsWith("mock_jwt_"));
      assert.strictEqual(Auth.isLoggedIn(), true);

      API.simulateBookingSuccess({
        showtime_id: 1,
        seats: ["D4"],
        movie_title: "Test",
      });
      assert.ok(global.localStorage.getItem("demo_bookings"));

      Auth.logout();
      assert.strictEqual(Auth.isLoggedIn(), false);
      assert.strictEqual(global.localStorage.getItem("auth_token"), null);
      assert.strictEqual(global.localStorage.getItem("demo_bookings"), null);
    });

    it("should auto-logout expired JWT tokens on Auth.init()", () => {
      const expiredToken = makeJwtWithExp(Math.floor(Date.now() / 1000) - 3600);
      assert.strictEqual(Auth.isTokenExpired(expiredToken), true);
      global.localStorage.setItem("auth_token", expiredToken);
      global.localStorage.setItem(
        "auth_user",
        JSON.stringify({ email: "old@cinecloud.vn" }),
      );

      Auth.init();
      assert.strictEqual(Auth.isLoggedIn(), false);
      assert.strictEqual(global.localStorage.getItem("auth_token"), null);
    });

    it("should keep valid unexpired JWT tokens on Auth.init()", () => {
      const validToken = makeJwtWithExp(Math.floor(Date.now() / 1000) + 3600);
      assert.strictEqual(Auth.isTokenExpired(validToken), false);
      global.localStorage.setItem("auth_token", validToken);
      global.localStorage.setItem(
        "auth_user",
        JSON.stringify({
          email: "valid@cinecloud.vn",
          full_name: "Valid User",
        }),
      );

      Auth.init();
      assert.strictEqual(Auth.isLoggedIn(), true);
      assert.strictEqual(Auth.getUser().email, "valid@cinecloud.vn");
    });

    it("should NOT fire auth:expired on 401 from /api/auth/login (no double toast on wrong password)", async () => {
      API.state.isDemoMode = false;
      global.localStorage.setItem("auth_token", "existing_token");
      global.fetch = async () => ({
        ok: false,
        status: 401,
        headers: { get: () => "application/json" },
        json: async () => ({ error: "Email hoặc mật khẩu không chính xác" }),
      });

      await assert.rejects(
        () => API.login({ email: "a@b.com", password: "wrong" }),
        (err) => err.status === 401,
      );
      assert.strictEqual(
        dispatchedEvents.filter((e) => e.type === "auth:expired").length,
        0,
      );
      assert.strictEqual(
        global.localStorage.getItem("auth_token"),
        "existing_token",
      );
    });

    it("should fire auth:expired and clear session on 401 from protected /api/bookings/me", async () => {
      API.state.isDemoMode = false;
      global.localStorage.setItem("auth_token", "bad_token");
      global.localStorage.setItem(
        "auth_user",
        JSON.stringify({ email: "u@b.com" }),
      );
      global.fetch = async () => ({
        ok: false,
        status: 401,
        headers: { get: () => "application/json" },
        json: async () => ({ error: "Token không hợp lệ" }),
      });

      await assert.rejects(
        () => API.getMyBookings(),
        (err) => err.status === 401,
      );
      assert.strictEqual(
        dispatchedEvents.filter((e) => e.type === "auth:expired").length,
        1,
      );
      assert.strictEqual(global.localStorage.getItem("auth_token"), null);
    });

    it("should scope Demo Mode getMyBookings to active demo user email", async () => {
      API.state.isDemoMode = true;
      await Auth.login("alice@cinecloud.vn", "123456");
      API.simulateBookingSuccess({
        showtime_id: 1,
        seats: ["A1"],
        movie_title: "Movie Alice",
      });

      global.localStorage.setItem(
        "auth_user",
        JSON.stringify({ email: "bob@cinecloud.vn", full_name: "Bob" }),
      );
      const bobBookings = await API.getMyBookings();
      assert.strictEqual(bobBookings.length, 0);
    });
  });

  describe("5. Seat Map 2.0, Natural Sort, Pricing & 409 Conflict Recovery", () => {
    it("should compute 8x10 with aisleAfter=5 for Phòng 1 and 6x8 with aisleAfter=4 for Phòng 2", () => {
      const c1 = Seats.computeTheaterConfig({ theater: "Phòng 1 (Standard)" });
      assert.deepStrictEqual(c1.rows, ["A", "B", "C", "D", "E", "F", "G", "H"]);
      assert.strictEqual(c1.seatsPerRow, 10);
      assert.strictEqual(c1.aisleAfter, 5);

      const c2 = Seats.computeTheaterConfig({
        theater: "Phòng 2 (VIP Dolby Atmos)",
      });
      assert.deepStrictEqual(c2.rows, ["A", "B", "C", "D", "E", "F"]);
      assert.strictEqual(c2.seatsPerRow, 8);
      assert.strictEqual(c2.aisleAfter, 4);
    });

    it("should sort seats naturally (A1, A2, A10 instead of lexicographical A1, A10, A2)", () => {
      const sorted = Seats.sortSeatLabels(["B10", "A10", "A2", "B2", "A1"]);
      assert.deepStrictEqual(sorted, ["A1", "A2", "A10", "B2", "B10"]);
    });

    it("should compute honest flat total price from pg string price", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: [] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      Seats.toggleSeat("A1");
      Seats.toggleSeat("E5"); // VIP seat — same showtime flat price
      assert.strictEqual(Seats.getTotalPrice(), 180000);
      assert.ok(
        Seats.formatCurrency(180000).includes("180.000") ||
          Seats.formatCurrency(180000).includes("180,000"),
      );
    });

    it("should enforce max 8 seats per booking", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: [] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      for (let i = 1; i <= 10; i++) Seats.toggleSeat(`A${i}`);
      assert.strictEqual(Seats.getSelectedSeats().length, 8);
    });

    it("should recommend best contiguous VIP center seats", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: ["E4", "E5", "E6", "E7"] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      const picked = Seats.recommendBestSeats(2);
      assert.strictEqual(picked.length, 2);
      assert.ok(Seats.getCurrentConfig().vipRows.includes(picked[0][0]));
    });

    it("should detect 1-seat orphan gaps adjacent to selected seats without cross-aisle false positives", () => {
      const cfg = Seats.computeTheaterConfig({ theater: "Phòng 1" });
      const occupied = new Set(["E1"]);
      assert.deepStrictEqual(
        Seats.findOrphanGaps(cfg, occupied, new Set(["E3", "E4", "E5"])),
        ["E2"],
      );
      assert.deepStrictEqual(
        Seats.findOrphanGaps(cfg, occupied, new Set(["E3", "E4"])),
        ["E2", "E5"],
      );

      // Selecting E4 + E5 right next to aisle does not create an orphan on E6 across the aisle
      const noCrossAisle = Seats.findOrphanGaps(
        cfg,
        new Set(),
        new Set(["E4", "E5"]),
      );
      assert.deepStrictEqual(noCrossAisle, []);
    });

    it("should recover from 409 Conflict by deselecting taken seats and keeping free seats", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: [] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );
      Seats.toggleSeat("A4");
      Seats.toggleSeat("A5");

      const rec = Seats.applyConflictRecovery(["A5"], "Ghế A5 đã được đặt");
      assert.deepStrictEqual(rec.conflictedSeats, ["A5"]);
      assert.deepStrictEqual(rec.remainingSelected, ["A4"]);
      assert.ok(Seats.getOccupiedSeats().includes("A5"));
    });
  });

  describe("6. Security, Catalog Search, Timezone & Booking Code Formatting", () => {
    it("should escape dangerous HTML while preserving numeric 0 in escapeHtml", () => {
      assert.strictEqual(App.escapeHtml(0), "0");
      const raw = "<script>alert(\"XSS\")</script>&foo='bar'";
      const escaped = App.escapeHtml(raw);
      assert.strictEqual(escaped.includes("<script>"), false);
      assert.strictEqual(escaped.includes("&lt;script&gt;"), true);
      assert.strictEqual(escaped.includes("&quot;"), true);
      assert.strictEqual(escaped.includes("&#039;"), true);
    });

    it("should strictly validate poster URLs (http/https & vetted local posters only; reject traversal/svg/javascript:/data:)", () => {
      assert.strictEqual(
        App.isSafePosterUrl("https://cdn.example.com/poster.jpg"),
        true,
      );
      assert.strictEqual(
        App.isSafePosterUrl("http://localhost:3000/img.png"),
        true,
      );
      assert.strictEqual(
        App.isSafePosterUrl("images/posters/avengers-endgame.jpg"),
        true,
      );
      assert.strictEqual(
        App.isSafePosterUrl("/images/posters/la-la-land.jpg"),
        true,
      );
      assert.strictEqual(
        App.isSafePosterUrl("../images/posters/avengers-endgame.jpg"),
        false,
      );
      assert.strictEqual(App.isSafePosterUrl("//evil.com/poster.jpg"), false);
      assert.strictEqual(App.isSafePosterUrl("images/posters/evil.svg"), false);
      assert.strictEqual(App.isSafePosterUrl("javascript:alert(1)"), false);
      assert.strictEqual(
        App.isSafePosterUrl("data:text/html,<script>alert(1)</script>"),
        false,
      );
      assert.strictEqual(App.isSafePosterUrl(""), false);
    });

    it("should fall back malicious poster_url to SVG while mapping blank seed poster_url to curated local posters", () => {
      const maliciousHtml = Posters.buildPosterHtml({
        id: 1,
        title: "Malicious Movie",
        genre: "Action",
        poster_url: "javascript:alert(1)",
      });
      assert.ok(maliciousHtml.includes("<svg"));
      assert.strictEqual(maliciousHtml.includes("<img"), false);

      const blankHtml = Posters.buildPosterHtml({
        id: 5,
        title: "Interstellar",
        genre: "Sci-Fi",
        poster_url: "",
      });
      assert.ok(blankHtml.includes("<img"));
      assert.ok(blankHtml.includes("images/posters/interstellar.jpg"));
    });

    it("should render procedural SVG posters safely for titles with apostrophes and HTML characters", () => {
      const svg = Posters.getProceduralPosterSvg({
        id: 10,
        title: "Ocean's Eleven <script>alert(1)</script>",
        genre: "Action",
        duration_min: 116,
      });
      assert.ok(svg.includes("<svg"));
      assert.ok(svg.includes("&#039;"));
      assert.strictEqual(svg.includes("<script>"), false);
    });

    it("should map Sci-Fi genres to SCI-FI / COSMIC poster tag instead of ACTION / PREMIERE", () => {
      const scifiSvg = Posters.getProceduralPosterSvg({
        id: 11,
        title: "Interstellar Odyssey",
        genre: "Sci-Fi",
        duration_min: 169,
      });
      assert.ok(scifiSvg.includes("SCI-FI / COSMIC"));
      assert.strictEqual(scifiSvg.includes("ACTION / PREMIERE"), false);

      const viScifiSvg = Posters.getProceduralPosterSvg({
        id: 12,
        title: "Du Hành Vũ Trụ",
        genre: "Khoa học viễn tưởng",
        duration_min: 130,
      });
      assert.ok(viScifiSvg.includes("SCI-FI / COSMIC"));

      const actionSvg = Posters.getProceduralPosterSvg({
        id: 13,
        title: "Mission Alpha",
        genre: "Action",
        duration_min: 118,
      });
      assert.ok(actionSvg.includes("ACTION / PREMIERE"));
    });

    it("should search movies by title, genre, description (with Vietnamese diacritic support) and sort properly", () => {
      const sample = [
        {
          id: 1,
          title: "Zebra Mission",
          genre: "Hành động",
          description: "Phiêu lưu",
          duration_min: 140,
        },
        {
          id: 2,
          title: "Alpha Comedy",
          genre: "Hài",
          description: "Vui nhộn",
          duration_min: 95,
        },
        {
          id: 3,
          title: "Beta Love",
          genre: "Tình cảm",
          description: "Lãng mạn",
          duration_min: 115,
        },
      ];

      const byGenreNoAccent = App.filterAndSortMovies(sample, {
        search: "hanh dong",
      });
      assert.strictEqual(byGenreNoAccent.length, 1);
      assert.strictEqual(byGenreNoAccent[0].id, 1);

      const sortedDur = App.filterAndSortMovies(sample, {
        sort: "duration-asc",
      });
      assert.deepStrictEqual(
        sortedDur.map((m) => m.id),
        [2, 3, 1],
      );

      const sortedTitle = App.filterAndSortMovies(sample, {
        sort: "title-asc",
      });
      assert.deepStrictEqual(
        sortedTitle.map((m) => m.id),
        [2, 3, 1],
      );
    });

    it("should unify booking codes to BK-<id> without inconsistent # prefixes", () => {
      assert.strictEqual(App.formatBookingCode({ id: 42 }), "BK-42");
      assert.strictEqual(
        App.formatBookingCode({ id: 42, booking_code: "#BK-42" }),
        "BK-42",
      );
      assert.strictEqual(
        App.formatBookingCode({ booking_code: "BK-999" }),
        "BK-999",
      );
    });

    it("should format UTC timestamps into Asia/Ho_Chi_Minh (+07:00) timezone", () => {
      // 12:30 UTC == 19:30 Asia/Ho_Chi_Minh
      const timeVN = App.formatTimeVN("2026-10-27T12:30:00.000Z");
      assert.ok(timeVN.includes("19:30"), `Expected 19:30 in ${timeVN}`);
    });
  });

  describe("7. Pack A/B/C: i18n, Pure-JS Scannable QR & Concurrency Lab", () => {
    it("should persist VI/EN language switch and match presentation script EN phrases", () => {
      assert.strictEqual(I18n.getLang(), "vi");
      I18n.setLang("en");
      assert.strictEqual(global.localStorage.getItem("cinecloud_lang"), "en");
      assert.ok(
        I18n.t("conflict_toast").includes("Please choose another seat."),
      );
      assert.strictEqual(
        I18n.t("legend_vip"),
        "VIP • Best View Zone (Standard showtime price)",
      );
      assert.strictEqual(I18n.t("btn_my_tickets"), "My tickets");
    });

    it("should generate valid ISO-18004 QR matrix with 3 finder patterns and scannable SVG", () => {
      const payload =
        "CINECLOUD|BK-10|Phim Mau 1|Phong 1|A4, A5|19:30 27/10/2026";
      const qr = CineQR.encode(payload);
      assert.ok(qr.size >= 21 && (qr.size - 17) % 4 === 0);

      // Top-left 7x7 finder outer ring & 3x3 center
      assert.strictEqual(qr.modules[0][0], true);
      assert.strictEqual(qr.modules[1][1], false);
      assert.strictEqual(qr.modules[3][3], true);
      // Top-right finder corner
      assert.strictEqual(qr.modules[0][qr.size - 1], true);
      // Bottom-left finder corner
      assert.strictEqual(qr.modules[qr.size - 1][0], true);
      // Dark module at (size - 8, 8)
      assert.strictEqual(qr.modules[qr.size - 8][8], true);

      const svg = CineQR.toSvg(payload);
      assert.ok(svg.startsWith("<svg"));
      assert.ok(svg.includes("<path"));
    });

    it("should measure min/avg/p95 in API.runLatencyBurst", async () => {
      API.state.isDemoMode = false;
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ status: "ok" }),
      });
      const res = await API.runLatencyBurst(5, "/health");
      assert.strictEqual(res.samples.length, 5);
      assert.strictEqual(res.okCount, 5);
      assert.ok(res.min <= res.avg && res.avg <= res.p95);
    });

    it("should produce exactly 1x 201 Created and 5x 409 Conflict in Demo Concurrency Race Test", async () => {
      API.state.isDemoMode = true;
      const results = await API.runConcurrencyRaceTest({
        showtimeId: 55,
        seat: "A5",
        movieTitle: "Race Movie",
        theaterName: "Phòng 1",
        price: 90000,
      });
      assert.strictEqual(results.length, 6);
      assert.strictEqual(results.filter((r) => r.status === 201).length, 1);
      assert.strictEqual(results.filter((r) => r.status === 409).length, 5);
      assert.ok(results.every((r) => r.isSimulated === true));

      // Pre-occupied seed seat A3 on showtime 1 should produce 6x 409 Conflict
      const occupiedRes = await API.runConcurrencyRaceTest({
        showtimeId: 4, // index 0 seed has A3
        seat: "A3",
        movieTitle: "Race Movie",
        theaterName: "Phòng 1",
        price: 90000,
      });
      assert.strictEqual(occupiedRes.filter((r) => r.status === 409).length, 6);
    });

    it("should NOT overwrite force_demo_mode if enabled while /health is in flight", async () => {
      let resolveFetch;
      global.fetch = () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        });
      const pendingHealth = API.checkHealth();
      global.localStorage.setItem("force_demo_mode", "true");
      resolveFetch({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({
          status: "ok",
          dbTime: "2026-10-27T08:00:00.000Z",
        }),
      });
      const res = await pendingHealth;
      assert.strictEqual(res.isDemo, true);
      assert.strictEqual(API.isDemoMode(), true);
    });

    it("should discard stale Seats.refreshSeatMap responses after showtime switch", async () => {
      API.state.isDemoMode = false;
      let resolveSt1;
      global.fetch = (url) => {
        if (url.includes("/showtimes/1/")) {
          return new Promise((resolve) => {
            resolveSt1 = resolve;
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => "application/json" },
          json: async () => ({ booked_seats: ["B2"] }),
        });
      };

      // Init showtime 1, start slow refresh, then immediately switch to showtime 2
      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: [] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 1, theater: "Phòng 1", price: "90000.00" },
        null,
      );

      global.fetch = () =>
        new Promise((resolve) => {
          resolveSt1 = resolve;
        });
      const staleRefreshPromise = Seats.refreshSeatMap(null);

      global.fetch = async () => ({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: ["B2"] }),
      });
      await Seats.initSeatMap(
        { id: 1 },
        { id: 2, theater: "Phòng 2", price: "90000.00" },
        null,
      );

      resolveSt1({
        ok: true,
        status: 200,
        headers: { get: () => "application/json" },
        json: async () => ({ booked_seats: ["H10"] }),
      });
      const staleRes = await staleRefreshPromise;
      assert.strictEqual(staleRes.stale, true);
      assert.deepStrictEqual(Seats.getOccupiedSeats(), ["B2"]);
    });

    it("should format midnight Asia/Ho_Chi_Minh as 00:xx (not 24:xx) and verify HTML safety hooks", () => {
      const midnight = App.formatTimeVN("2026-10-27T17:15:00.000Z");
      assert.strictEqual(midnight, "00:15");

      const fs = require("node:fs");
      const path = require("node:path");
      const html = fs.readFileSync(
        path.join(__dirname, "../public/index.html"),
        "utf8",
      );
      assert.match(
        html,
        /class="pw-toggle-btn"\s+data-toggle-pw="regConfirmPassword"/,
      );
      assert.strictEqual(/href=["']javascript:/i.test(html), false);
      assert.strictEqual(/\son(error|click)=/i.test(html), false);
    });

    it("should render skeleton cards in #moviesGrid immediately on App.init() before /health resolves", async () => {
      const moviesGrid = { innerHTML: "", addEventListener: () => {} };
      global.document = {
        documentElement: { lang: "vi" },
        title: "",
        head: { appendChild: () => {} },
        createElement: () => ({}),
        getElementById: (id) => (id === "moviesGrid" ? moviesGrid : null),
        querySelectorAll: () => [],
        addEventListener: () => {},
      };

      let resolveHealth;
      global.fetch = (url) => {
        if (String(url).includes("/health")) {
          return new Promise((resolve) => {
            resolveHealth = resolve;
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          headers: { get: () => "application/json" },
          json: async () => [],
        });
      };

      try {
        const initPromise = App.init();
        assert.ok(
          moviesGrid.innerHTML.includes("skeleton-card"),
          "Expected skeleton cards before /health finishes",
        );
        assert.strictEqual(typeof resolveHealth, "function");

        resolveHealth({
          ok: true,
          status: 200,
          headers: { get: () => "application/json" },
          json: async () => ({
            status: "ok",
            dbTime: "2026-10-27T08:00:00.000Z",
          }),
        });
        await initPromise;
        assert.strictEqual(
          moviesGrid.innerHTML.includes("skeleton-card"),
          false,
        );
      } finally {
        delete global.document;
      }
    });
  });
});
