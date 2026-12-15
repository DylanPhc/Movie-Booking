const express = require("express");
const router = express.Router();
const pool = require("../db");
const authMiddleware = require("../middleware/auth");

const SEAT_RE = /^[A-Z][0-9]{1,2}$/; // dạng A1, B12 (hàng là 1 chữ cái)
const MAX_SEATS = 10;

// POST /api/bookings - Đặt vé (transaction + chống đặt trùng ghế)
router.post("/", authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const showtimeId = Number(req.body.showtime_id);
  const rawSeats = req.body.seats;

  // 1. Kiểm tra dữ liệu đầu vào
  if (
    !Number.isInteger(showtimeId) ||
    showtimeId <= 0 ||
    !Array.isArray(rawSeats) ||
    rawSeats.length === 0
  ) {
    return res
      .status(400)
      .json({
        error: "Dữ liệu không hợp lệ: thiếu showtime_id hoặc danh sách seats",
      });
  }
  const seats = [
    ...new Set(rawSeats.map((s) => String(s).trim().toUpperCase())),
  ];
  if (seats.length > MAX_SEATS || !seats.every((s) => SEAT_RE.test(s))) {
    return res
      .status(400)
      .json({
        error: `Ghế không hợp lệ (tối đa ${MAX_SEATS} ghế, dạng A1, B12...)`,
      });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 2. Suất chiếu có tồn tại không, kèm kích thước phòng
    const showtimeRes = await client.query(
      `SELECT s.id, s.price, s.start_time, t.total_rows, t.seats_per_row
       FROM showtimes s JOIN theaters t ON t.id = s.theater_id
       WHERE s.id = $1`,
      [showtimeId],
    );
    if (showtimeRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Suất chiếu không tồn tại" });
    }
    const st = showtimeRes.rows[0];

    // 3. Suất chưa bắt đầu
    if (new Date(st.start_time) <= new Date()) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Suất chiếu đã bắt đầu" });
    }

    // 4. Ghế phải nằm trong phòng (hàng A..., cột 1..seats_per_row)
    const outOfRange = seats.find((label) => {
      const row = label.charCodeAt(0) - 64; // A=1, B=2...
      const col = Number(label.slice(1));
      return row > st.total_rows || col < 1 || col > st.seats_per_row;
    });
    if (outOfRange) {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ error: `Ghế ${outOfRange} không tồn tại trong phòng này` });
    }

    const totalPrice = parseFloat(st.price) * seats.length;

    // 5. Kiểm tra ghế đã bị đặt chưa
    const conflictRes = await client.query(
      `SELECT seat_label FROM booking_seats
       WHERE showtime_id = $1 AND seat_label = ANY($2::text[])`,
      [showtimeId, seats],
    );
    if (conflictRes.rows.length > 0) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        error: `Ghế ${conflictRes.rows[0].seat_label} đã được đặt bởi người khác. Vui lòng chọn ghế khác.`,
      });
    }

    // 6. Ghi đặt vé
    const bookingRes = await client.query(
      `INSERT INTO bookings (user_id, showtime_id, total_price, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING id, created_at`,
      [userId, showtimeId, totalPrice],
    );
    const bookingId = bookingRes.rows[0].id;
    const createdAt = bookingRes.rows[0].created_at;

    for (const seat of seats) {
      await client.query(
        "INSERT INTO booking_seats (booking_id, showtime_id, seat_label) VALUES ($1, $2, $3)",
        [bookingId, showtimeId, seat],
      );
    }

    await client.query("COMMIT");

    return res.status(201).json({
      id: bookingId,
      booking_code: `BK-${bookingId}`,
      showtime_id: showtimeId,
      seats,
      total_price: totalPrice,
      created_at: createdAt,
    });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    // Hai người đặt cùng lúc: UNIQUE (showtime_id, seat_label) chặn người thứ hai
    if (err.code === "23505") {
      return res
        .status(409)
        .json({
          error: "Ghế bạn chọn vừa được người khác đặt. Vui lòng chọn lại.",
        });
    }
    console.error("Lỗi khi đặt vé:", err);
    return res
      .status(500)
      .json({ error: "Lỗi máy chủ trong quá trình đặt vé" });
  } finally {
    client.release();
  }
});

// GET /api/bookings/me - Vé đã đặt của user hiện tại
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         b.id,
         m.title AS movie_title,
         COALESCE(m.poster_url, '') AS poster_url,
         t.name AS theater_name,
         st.start_time,
         b.total_price,
         b.created_at,
         ARRAY_AGG(bs.seat_label ORDER BY bs.seat_label) AS seats
       FROM bookings b
       JOIN showtimes st ON b.showtime_id = st.id
       JOIN theaters t ON st.theater_id = t.id
       JOIN movies m ON st.movie_id = m.id
       JOIN booking_seats bs ON bs.booking_id = b.id
       WHERE b.user_id = $1
       GROUP BY b.id, m.title, m.poster_url, t.name, st.start_time, b.total_price, b.created_at
       ORDER BY b.created_at DESC`,
      [req.user.id],
    );
    return res.status(200).json(result.rows);
  } catch (err) {
    console.error("Lỗi lấy lịch sử vé:", err);
    return res
      .status(500)
      .json({ error: "Lỗi máy chủ khi lấy danh sách vé đã đặt" });
  }
});

module.exports = router;
