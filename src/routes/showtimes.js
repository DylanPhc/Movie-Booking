const router = require("express").Router();
const pool = require("../db");

// GET /api/showtimes/:id/booked-seats
router.get("/:id/booked-seats", async (req, res) => {
  if (!/^\d+$/.test(req.params.id))
    return res.status(400).json({ error: "id không hợp lệ" });
  const showtimeId = parseInt(req.params.id, 10);
  try {
    const r = await pool.query(
      "SELECT seat_label FROM booking_seats WHERE showtime_id = $1",
      [showtimeId],
    );
    res.json({
      showtime_id: showtimeId,
      booked_seats: r.rows.map((x) => x.seat_label),
    });
  } catch (e) {
    console.error("Lỗi lấy ghế đã đặt:", e);
    res.status(500).json({ error: "Lỗi máy chủ khi lấy sơ đồ ghế" });
  }
});

module.exports = router;
