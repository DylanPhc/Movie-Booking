CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name     TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movies (
  id           SERIAL PRIMARY KEY,
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  duration_min INTEGER NOT NULL CHECK (duration_min > 0),
  poster_url   TEXT,
  genre        TEXT NOT NULL DEFAULT 'Khác',
  release_date DATE NOT NULL DEFAULT CURRENT_DATE,
  rating       NUMERIC(3,1) CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
  popularity   INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS theaters (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  total_rows    INTEGER NOT NULL CHECK (total_rows > 0),
  seats_per_row INTEGER NOT NULL CHECK (seats_per_row > 0)
);

CREATE TABLE IF NOT EXISTS showtimes (
  id         SERIAL PRIMARY KEY,
  movie_id   INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  theater_id INTEGER NOT NULL REFERENCES theaters(id) ON DELETE RESTRICT,
  start_time TIMESTAMPTZ NOT NULL,
  price      NUMERIC(10,2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS bookings (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE RESTRICT,
  total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS booking_seats (
  id          SERIAL PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  showtime_id INTEGER NOT NULL REFERENCES showtimes(id) ON DELETE RESTRICT,
  seat_label  TEXT NOT NULL,
  CONSTRAINT uq_showtime_seat UNIQUE (showtime_id, seat_label)
);

CREATE INDEX IF NOT EXISTS idx_movies_release     ON movies (release_date);
CREATE INDEX IF NOT EXISTS idx_movies_popularity  ON movies (popularity DESC);
CREATE INDEX IF NOT EXISTS idx_movies_genre       ON movies (genre);
CREATE INDEX IF NOT EXISTS idx_showtimes_movie    ON showtimes (movie_id, start_time);
CREATE INDEX IF NOT EXISTS idx_bookings_user      ON bookings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_booking_seats_book ON booking_seats (booking_id);