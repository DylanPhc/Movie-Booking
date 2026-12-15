INSERT INTO theaters (name, total_rows, seats_per_row) VALUES
  ('Phòng 1 (Standard)',        8, 10),
  ('Phòng 2 (VIP Dolby Atmos)', 6,  8),
  ('Phòng 3 (IMAX)',           10, 12)
ON CONFLICT (name) DO UPDATE
  SET total_rows = EXCLUDED.total_rows, seats_per_row = EXCLUDED.seats_per_row;

INSERT INTO movies (id, title, description, duration_min, poster_url, genre, release_date, rating, popularity)
VALUES
-- ---------- PHIM ĐANG HOT (12) ----------
(6,  'Dune: Hành Tinh Cát – Phần Hai', 'Paul Atreides hợp lực cùng người Fremen trên hành tinh Arrakis để đòi lại công lý cho gia tộc và định hình tương lai đế chế.', 166, 'images/posters/dune-part-two.jpg', 'Khoa học viễn tưởng', CURRENT_DATE - 45, 8.7, 95),
(7,  'Inside Out 2: Những Mảnh Ghép Cảm Xúc 2', 'Tâm trí tuổi dậy thì của Riley chào đón những cảm xúc mới đầy bất ngờ như Lo Âu, Ghen Tị và Xấu Hổ.', 96, 'images/posters/inside-out-2.jpg', 'Hoạt hình', CURRENT_DATE - 30, 8.2, 90),
(3,  'Minions & Monsters', 'Biệt đội Minions tinh nghịch vô tình đánh thức thế giới quái vật hỗn loạn với hàng loạt tình huống hài hước khó đỡ.', 98, 'images/posters/minions-and-monsters.jpg', 'Hài', CURRENT_DATE - 20, 7.1, 80),
(9,  'Bóng Đêm Cuối Phố', 'Một khu chung cư cũ liên tục xảy ra những cái chết kỳ lạ vào đúng nửa đêm, và cô gái mới chuyển đến dần phát hiện bí mật bị chôn giấu.', 104, NULL, 'Kinh dị', CURRENT_DATE - 12, 6.9, 78),
(10, 'Chuyến Tàu Lúc Nửa Đêm', 'Một nhân viên an ninh phải ngăn chặn nhóm cướp có vũ trang trên chuyến tàu đêm xuyên Việt chỉ với vài giờ ngắn ngủi.', 118, NULL, 'Hành động', CURRENT_DATE - 25, 7.4, 85),
(11, 'Mùa Hè Của Chúng Ta', 'Hai người bạn thuở nhỏ gặp lại nhau sau mười năm tại thị trấn biển và phải đối diện với tình cảm chưa từng nói thành lời.', 112, NULL, 'Tình cảm', CURRENT_DATE - 18, 7.8, 82),
(12, 'Tiệm Bánh Phép Thuật', 'Cô bé thợ làm bánh phát hiện mỗi chiếc bánh mình nướng đều mang một điều ước và phải cứu cả khu phố khỏi lời nguyền.', 92, NULL, 'Hoạt hình', CURRENT_DATE - 9, 7.6, 76),
(13, 'Vùng Đất Quên Lãng', 'Phi hành đoàn tỉnh dậy trên một hành tinh không còn ai nhớ mình là ai và buộc phải lần theo dấu vết để tìm đường về Trái Đất.', 137, NULL, 'Khoa học viễn tưởng', CURRENT_DATE - 35, 8.0, 88),
(14, 'Thám Tử Phố Cổ', 'Viên thám tử về hưu nhận vụ án cuối cùng ở khu phố cổ Hà Nội, nơi mọi nhân chứng đều giữ một lời nói dối.', 126, NULL, 'Tâm lý', CURRENT_DATE - 50, 7.9, 74),
(15, 'Cuộc Đua Sinh Tử', 'Tay đua trẻ bị gài bẫy phải vượt qua giải đua xuyên núi nguy hiểm nhất để minh oan cho người cha quá cố.', 109, NULL, 'Hành động', CURRENT_DATE - 6, 7.0, 72),
(16, 'Ba Má Đi Thi', 'Cả nhà quyết định ôn thi đại học cùng con và biến mỗi buổi tối thành một màn hài kịch khó đỡ.', 101, NULL, 'Hài', CURRENT_DATE - 14, 7.3, 70),
(17, 'Biển Lặng', 'Người ngư dân già trở về làng chài sau nhiều năm xa cách và đối diện với những người thân mà ông đã bỏ lại phía sau.', 123, NULL, 'Tâm lý', CURRENT_DATE - 40, 8.1, 68),

-- ---------- PHIM SẮP CHIẾU (8) ----------
(18, 'Hành Tinh Thứ Mười Hai', 'Khi một tín hiệu lạ phát ra từ rìa hệ Mặt Trời, một đội thám hiểm được cử đi tìm hiểu hành tinh bí ẩn chưa từng có trong bản đồ.', 142, NULL, 'Khoa học viễn tưởng', CURRENT_DATE + 7,  NULL, 92),
(19, 'Đêm Hội Ma Quái', 'Lễ hội làng mỗi mười năm một lần trở lại, và lần này những vị khách không mời cũng đến dự.', 98, NULL, 'Kinh dị', CURRENT_DATE + 14, NULL, 70),
(20, 'Cô Gái Đến Từ Hôm Qua', 'Một lá thư gửi nhầm từ quá khứ mở ra mối tình lãng mạn giữa hai con người sống cách nhau hai mươi năm.', 115, NULL, 'Tình cảm', CURRENT_DATE + 10, NULL, 66),
(21, 'Đặc Vụ Bóng Mây', 'Nữ đặc vụ bị phản bội phải một mình lần ngược chuỗi âm mưu xuyên ba quốc gia để tìm ra kẻ đứng sau.', 130, NULL, 'Hành động', CURRENT_DATE + 21, NULL, 84),
(22, 'Vương Quốc Gấu Con', 'Chú gấu nhỏ lạc khỏi rừng sâu và gặp những người bạn bất ngờ trong cuộc phiêu lưu trở về nhà.', 94, NULL, 'Hoạt hình', CURRENT_DATE + 28, NULL, 60),
(23, 'Rạp Phim Cuối Cùng', 'Người chủ rạp chiếu bóng cũ quyết tâm giữ lại nơi lưu giữ ký ức của cả một thị trấn trước ngày bị phá bỏ.', 120, NULL, 'Tâm lý', CURRENT_DATE + 35, NULL, 58),
(24, 'Tết Này Ai Về Nhà', 'Ba anh em tranh nhau lý do không về quê ăn Tết, và cuối cùng bị mắc kẹt chung dưới một mái nhà.', 105, NULL, 'Hài', CURRENT_DATE + 50, NULL, 75),
(25, 'Cổng Thời Gian', 'Nhà vật lý trẻ vô tình mở ra một cánh cổng dẫn về ngày hôm qua và phải trả giá cho mỗi lần thay đổi quá khứ.', 148, NULL, 'Khoa học viễn tưởng', CURRENT_DATE + 70, NULL, 80),

-- ---------- PHIM CŨ (10) ----------
(1,  'Avengers: Endgame', 'Các siêu anh hùng còn sống sót tập hợp lần cuối để đảo ngược cú búng tay định mệnh và giải cứu vũ trụ.', 181, 'images/posters/avengers-endgame.jpg', 'Hành động', CURRENT_DATE - 2800, 8.4, 60),
(2,  'Spider-Man: No Way Home', 'Đa vũ trụ rạn nứt khi phép thuật của Doctor Strange bị phá vỡ, buộc Peter Parker đối mặt những kẻ thù từ các chiều không gian khác.', 148, 'images/posters/spiderman-no-way-home.jpg', 'Hành động', CURRENT_DATE - 1800, 8.2, 58),
(4,  'La La Land', 'Bản tình ca rực rỡ giữa chàng nhạc công jazz và cô diễn viên trẻ đang theo đuổi ước mơ dưới ánh đèn Hollywood.', 128, 'images/posters/la-la-land.jpg', 'Tình cảm', CURRENT_DATE - 3700, 8.0, 55),
(5,  'Interstellar', 'Nhóm phi hành gia vượt qua hố sâu vũ trụ nhằm tìm kiếm hành tinh mới có thể duy trì sự sống cho nhân loại.', 169, 'images/posters/interstellar.jpg', 'Khoa học viễn tưởng', CURRENT_DATE - 4400, 8.7, 62),
(8,  'Oppenheimer', 'Câu chuyện sử thi về nhà vật lý lý thuyết J. Robert Oppenheimer và dự án Manhattan đã làm thay đổi lịch sử thế giới.', 180, 'images/posters/oppenheimer.jpg', 'Tâm lý', CURRENT_DATE - 1100, 8.6, 64),
(26, 'Hoàng Hôn Trên Sông', 'Chuyện tình của đôi trai gái miền sông nước, đi qua chiến tranh, xa cách và những mùa nước nổi.', 118, NULL, 'Tình cảm', CURRENT_DATE - 2200, 7.7, 40),
(27, 'Kẻ Trộm Giấc Mơ Cuối', 'Một tên trộm chuyên đột nhập vào giấc mơ nhận phi vụ cuối cùng: gieo một ý nghĩ vào đầu một tập đoàn khổng lồ.', 129, NULL, 'Khoa học viễn tưởng', CURRENT_DATE - 1500, 8.3, 52),
(28, 'Phố Không Ngủ', 'Một đêm duy nhất, một cảnh sát và một tay trộm phải hợp tác để sống sót giữa thành phố hỗn loạn.', 111, NULL, 'Hành động', CURRENT_DATE - 1900, 7.2, 45),
(29, 'Ông Ngoại Tôi Là Phi Công', 'Người cháu ngoại tình cờ đọc được cuốn nhật ký của ông và bắt đầu hành trình thực hiện giấc mơ bay dang dở của ông.', 99, NULL, 'Hài', CURRENT_DATE - 2600, 7.5, 38),
(30, 'Mưa Trên Cánh Đồng', 'Gia đình nông dân nghèo cố giữ lấy mảnh ruộng cuối cùng giữa những mùa mưa thất thường và cơn bão sắp tới.', 133, NULL, 'Tâm lý', CURRENT_DATE - 3200, 8.0, 35)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title, description = EXCLUDED.description,
  duration_min = EXCLUDED.duration_min, poster_url = EXCLUDED.poster_url,
  genre = EXCLUDED.genre, release_date = EXCLUDED.release_date,
  rating = EXCLUDED.rating, popularity = EXCLUDED.popularity;

SELECT setval(pg_get_serial_sequence('movies', 'id'), (SELECT MAX(id) FROM movies));

-- Suất chiếu: giữ suất đã có vé, tạo lại phần còn lại cho 7 ngày tới
DELETE FROM showtimes s
WHERE NOT EXISTS (SELECT 1 FROM bookings b WHERE b.showtime_id = s.id);

INSERT INTO showtimes (movie_id, theater_id, start_time, price)
SELECT
  m.id, t.id,
  (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + slots.slot_time)
    AT TIME ZONE 'Asia/Ho_Chi_Minh',
  CASE t.total_rows * t.seats_per_row WHEN 120 THEN 120000 WHEN 48 THEN 110000 ELSE 90000 END
FROM movies m
CROSS JOIN generate_series(0, 6) AS d(day)
CROSS JOIN generate_series(0, 2) AS k(n)
CROSS JOIN LATERAL (
  SELECT (ARRAY['10:00','13:30','16:00','18:30','20:15','21:45']::time[])[((m.id + k.n * 2) % 6) + 1] AS slot_time
) AS slots
JOIN LATERAL (
  SELECT id, total_rows, seats_per_row FROM theaters ORDER BY id OFFSET ((m.id + k.n) % 3) LIMIT 1
) AS t ON TRUE
WHERE m.release_date <= CURRENT_DATE
  AND (((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date + d.day) + slots.slot_time)
        AT TIME ZONE 'Asia/Ho_Chi_Minh' > now();