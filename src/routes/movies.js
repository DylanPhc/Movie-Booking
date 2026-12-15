const router = require("express").Router();
const pool = require("../db");

// Điều kiện lọc cố định (whitelist) – không nối chuỗi từ input người dùng
const SECTIONS = {
  hot: {
    where: "release_date <= CURRENT_DATE AND release_date > CURRENT_DATE - 365",
    order: "popularity DESC, id",
  },
  upcoming: {
    where: "release_date > CURRENT_DATE",
    order: "release_date ASC, id",
  },
  classic: {
    where: "release_date <= CURRENT_DATE - 365",
    order: "rating DESC NULLS LAST, id",
  },
};

const SECTION_SQL = `CASE
  WHEN release_date > CURRENT_DATE THEN 'upcoming'
  WHEN release_date <= CURRENT_DATE - 365 THEN 'classic'
  ELSE 'hot' END AS section`;

function clampInt(v, min, max, fallback) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function escapeLike(s) {
  return String(s).replace(/[\\%_]/g, "\\$&");
}

router.get("/", async (req, res) => {
  try {
    const { section, genre, q } = req.query;
    const limit = clampInt(req.query.limit, 1, 100, 100);
    const page = clampInt(req.query.page, 1, 10000, 1);

    const conds = [];
    const params = [];
    let order = "id";

    if (section !== undefined) {
      const s = SECTIONS[section];
      if (!s)
        return res
          .status(400)
          .json({ error: "section không hợp lệ (hot | upcoming | classic)" });
      conds.push(s.where);
      order = s.order;
    }
    if (genre) {
      params.push(String(genre).slice(0, 50));
      conds.push(`genre = $${params.length}`);
    }
    if (q) {
      params.push(`%${escapeLike(String(q).slice(0, 100))}%`);
      const n = params.length;
      conds.push(
        `(title ILIKE $${n} OR description ILIKE $${n} OR genre ILIKE $${n})`,
      );
    }

    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";

    const total = (
      await pool.query(`SELECT COUNT(*)::int AS n FROM movies ${where}`, params)
    ).rows[0].n;

    const rows = (
      await pool.query(
        `SELECT *, ${SECTION_SQL} FROM movies ${where}
       ORDER BY ${order}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, (page - 1) * limit],
      )
    ).rows;

    res.set("X-Total-Count", String(total));
    res.json(rows);
  } catch (e) {
    console.error("Lỗi lấy danh sách phim:", e);
    res.status(500).json({ error: "Lỗi máy chủ khi lấy danh sách phim" });
  }
});

// Phải đặt TRƯỚC '/:id'
router.get("/genres", async (req, res) => {
  try {
    const r = await pool.query(
      "SELECT DISTINCT genre FROM movies ORDER BY genre",
    );
    res.json(r.rows.map((x) => x.genre));
  } catch (e) {
    console.error("Lỗi lấy thể loại:", e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

router.get("/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id))
    return res.status(400).json({ error: "id không hợp lệ" });
  try {
    const r = await pool.query(
      `SELECT *, ${SECTION_SQL} FROM movies WHERE id = $1`,
      [req.params.id],
    );
    if (!r.rows.length)
      return res.status(404).json({ error: "Không tìm thấy phim" });
    res.json(r.rows[0]);
  } catch (e) {
    console.error("Lỗi lấy phim:", e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

router.get("/:id/showtimes", async (req, res) => {
  if (!/^\d+$/.test(req.params.id))
    return res.status(400).json({ error: "id không hợp lệ" });
  try {
    const r = await pool.query(
      `SELECT s.id, s.movie_id, s.start_time, s.price,
              t.name AS theater, t.total_rows, t.seats_per_row
       FROM showtimes s JOIN theaters t ON t.id = s.theater_id
       WHERE s.movie_id = $1 AND s.start_time > NOW()
       ORDER BY s.start_time`,
      [req.params.id],
    );
    res.json(r.rows);
  } catch (e) {
    console.error("Lỗi lấy suất chiếu:", e);
    res.status(500).json({ error: "Lỗi máy chủ" });
  }
});

module.exports = router;
