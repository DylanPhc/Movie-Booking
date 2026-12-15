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
(9,  'A Quiet Place: Day One', 'Ngày đầu tiên thế giới chìm vào im lặng khi những sinh vật ngoài hành tinh săn mồi theo âm thanh đổ bộ xuống New York.', 99, 'images/posters/a-quiet-place-day-one.jpg', 'Kinh dị', CURRENT_DATE - 12, 7.3, 78),
(10, 'Deadpool & Wolverine', 'Wade Wilson buộc phải hợp tác bất đắc dĩ cùng Wolverine để giải cứu đa vũ trụ khỏi nguy cơ bị xóa sổ.', 128, 'images/posters/deadpool-and-wolverine.jpg', 'Hành động', CURRENT_DATE - 25, 7.7, 94),
(11, 'Wicked', 'Tình bạn kỳ lạ giữa cô gái da xanh Elphaba đầy tài năng và nàng Glinda kiêu kỳ tại vùng đất Oz nhiệm màu.', 160, 'images/posters/wicked.jpg', 'Tình cảm', CURRENT_DATE - 18, 7.8, 86),
(12, 'Robot Hoang Dã (The Wild Robot)', 'Robot thông minh Roz bị dạt lên hoang đảo và học cách sinh tồn, kết bạn cùng muôn loài khi nhận nuôi chú ngỗng con.', 102, 'images/posters/the-wild-robot.jpg', 'Hoạt hình', CURRENT_DATE - 9, 8.5, 89),
(13, 'Avatar: Dòng Chảy Của Nước', 'Gia tộc Jake Sully rời rừng rậm tìm nơi nương náu bên bộ tộc đại dương Metkayina khi mối đe dọa từ Trái Đất trở lại Pandora.', 192, 'images/posters/avatar-way-of-water.jpg', 'Khoa học viễn tưởng', CURRENT_DATE - 35, 7.6, 88),
(14, 'Gladiator II: Võ Sĩ Giác Đấu II', 'Lucius buộc phải bước vào đấu trường La Mã để đòi lại danh dự và tự do cho đế chế trước hai vị hoàng đế tàn bạo.', 148, 'images/posters/gladiator-ii.jpg', 'Hành động', CURRENT_DATE - 50, 7.0, 84),
(15, 'Godzilla x Kong: Đế Chế Mới', 'Hai siêu quái thú Godzilla và Kong bắt tay đối đầu thế lực khổng lồ ẩn sâu dưới lòng Trái Đất rỗng.', 115, 'images/posters/godzilla-x-kong.jpg', 'Hành động', CURRENT_DATE - 6, 7.1, 83),
(16, 'Kung Fu Panda 4', 'Thần Long Đại Hiệp Po bước vào hành trình tìm người kế nhiệm trước khi đối đầu nữ pháp sư tắc kè hoa Tắc Kè Bông.', 94, 'images/posters/kung-fu-panda-4.jpg', 'Hài', CURRENT_DATE - 14, 7.1, 79),
(17, 'Moana 2: Hành Trình Của Moana 2', 'Nhận được tiếng gọi từ tổ tiên, Moana cùng Maui ra khơi tới những vùng biển xa chưa từng có trên hải đồ.', 100, 'images/posters/moana-2.jpg', 'Hoạt hình', CURRENT_DATE - 40, 7.2, 85),

-- ---------- PHIM SẮP CHIẾU (8) ----------
(18, 'Avatar: Fire and Ash', 'Gia đình Sully chạm trán Bộ Tộc Tro Tàn đầy hiếu chiến tại vùng núi lửa Pandora trong chương sử thi mới nhất.', 188, 'images/posters/avatar-fire-and-ash.jpg', 'Khoa học viễn tưởng', CURRENT_DATE + 7,  NULL, 96),
(19, 'Sinners', 'Hai anh em sinh đôi trở về quê hương để làm lại cuộc đời nhưng vô tình mở cửa đón thế lực hắc ám cổ xưa.', 137, 'images/posters/sinners.jpg', 'Kinh dị', CURRENT_DATE + 14, NULL, 74),
(20, 'We Live in Time', 'Một tai nạn tình cờ đưa đầu bếp tài năng Almut và Tobias đến bên nhau qua mười năm gắn bó đầy thăng trầm.', 108, 'images/posters/we-live-in-time.jpg', 'Tình cảm', CURRENT_DATE + 10, NULL, 72),
(21, 'Mission: Impossible – Nghiệp Báo Cuối Cùng', 'Ethan Hunt và đội IMF bước vào nhiệm vụ sinh tử cuối cùng nhằm ngăn chặn thực thể AI kiểm soát toàn cầu.', 165, 'images/posters/mission-impossible-final-reckoning.jpg', 'Hành động', CURRENT_DATE + 21, NULL, 91),
(22, 'Zootopia 2', 'Cặp bài trùng thỏ Judy và cáo Nick tái xuất truy đuổi một nhân vật bò sát bí ẩn gây náo loạn thành phố động vật.', 104, 'images/posters/zootopia-2.jpg', 'Hoạt hình', CURRENT_DATE + 28, NULL, 89),
(23, 'F1: The Movie', 'Tay đua Công thức 1 kỳ cựu trở lại đường đua đỉnh cao để dìu dắt đồng đội trẻ vực dậy đội đua đang bên bờ giải thể.', 145, 'images/posters/f1-movie.png', 'Tâm lý', CURRENT_DATE + 35, NULL, 82),
(24, 'Lilo & Stitch', 'Cô bé Lilo tại Hawaii nhận nuôi sinh vật ngoài hành tinh tinh nghịch Stitch và học về tình cảm gia đình Ohana.', 108, 'images/posters/lilo-and-stitch.jpg', 'Hài', CURRENT_DATE + 50, NULL, 86),
(25, 'Bộ Tứ Siêu Đẳng: Bước Đi Đầu Tiên', 'Gia đình siêu anh hùng đầu tiên của Marvel đối mặt thực thể ăn hành tinh Galactus trên nền thế giới thập niên 1960.', 132, 'images/posters/fantastic-four-first-steps.jpg', 'Khoa học viễn tưởng', CURRENT_DATE + 70, NULL, 90),

-- ---------- PHIM CŨ (10) ----------
(1,  'Avengers: Endgame', 'Các siêu anh hùng còn sống sót tập hợp lần cuối để đảo ngược cú búng tay định mệnh và giải cứu vũ trụ.', 181, 'images/posters/avengers-endgame.jpg', 'Hành động', CURRENT_DATE - 2800, 8.4, 60),
(2,  'Spider-Man: No Way Home', 'Đa vũ trụ rạn nứt khi phép thuật của Doctor Strange bị phá vỡ, buộc Peter Parker đối mặt những kẻ thù từ các chiều không gian khác.', 148, 'images/posters/spiderman-no-way-home.jpg', 'Hành động', CURRENT_DATE - 1800, 8.2, 58),
(4,  'La La Land', 'Bản tình ca rực rỡ giữa chàng nhạc công jazz và cô diễn viên trẻ đang theo đuổi ước mơ dưới ánh đèn Hollywood.', 128, 'images/posters/la-la-land.jpg', 'Tình cảm', CURRENT_DATE - 3700, 8.0, 55),
(5,  'Interstellar', 'Nhóm phi hành gia vượt qua hố sâu vũ trụ nhằm tìm kiếm hành tinh mới có thể duy trì sự sống cho nhân loại.', 169, 'images/posters/interstellar.jpg', 'Khoa học viễn tưởng', CURRENT_DATE - 4400, 8.7, 62),
(8,  'Oppenheimer', 'Câu chuyện sử thi về nhà vật lý lý thuyết J. Robert Oppenheimer và dự án Manhattan đã làm thay đổi lịch sử thế giới.', 180, 'images/posters/oppenheimer.jpg', 'Tâm lý', CURRENT_DATE - 1100, 8.6, 64),
(26, 'Titanic', 'Mối tình bất hủ giữa chàng họa sĩ nghèo Jack và tiểu thư Rose trên chuyến hải trình định mệnh của con tàu RMS Titanic.', 194, 'images/posters/titanic.jpg', 'Tình cảm', CURRENT_DATE - 2200, 8.0, 61),
(27, 'Inception', 'Kẻ đánh cắp bí mật qua giấc mơ Dom Cobb nhận phi vụ ngược đời: cấy ghép một ý niệm vào sâu trong tiềm thức.', 148, 'images/posters/inception.jpg', 'Khoa học viễn tưởng', CURRENT_DATE - 1500, 8.8, 68),
(28, 'Kỵ Sĩ Bóng Đêm (The Dark Knight)', 'Batman đối đầu tên tội phạm thiên tài hỗn loạn Joker đang đẩy cả thành phố Gotham vào vòng xoáy sinh tử.', 152, 'images/posters/the-dark-knight.jpg', 'Hành động', CURRENT_DATE - 1900, 9.0, 71),
(29, 'Vùng Đất Linh Hồn (Spirited Away)', 'Cô bé Chihiro lạc vào thế giới thần linh huyền bí và phải tìm cách giải cứu cha mẹ khỏi lời nguyền của phù thủy Yubaba.', 125, 'images/posters/spirited-away.jpg', 'Hoạt hình', CURRENT_DATE - 2600, 8.6, 59),
(30, 'Ký Sinh Trùng (Parasite)', 'Gia đình nghèo họ Kim khéo léo thâm nhập làm việc trong biệt thự giàu có nhà họ Park, dẫn đến những bi kịch không ngờ.', 132, 'images/posters/parasite.jpg', 'Tâm lý', CURRENT_DATE - 3200, 8.5, 63)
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