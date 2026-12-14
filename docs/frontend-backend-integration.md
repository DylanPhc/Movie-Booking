# Hướng Dẫn Tương Thích & Tích Hợp Frontend - Backend

Tài liệu này mô tả kiến trúc giao tiếp giữa **Frontend** (`public/`) và **Backend** (`src/`) của hệ thống **CineCloud**, bảo đảm hoạt động tương thích tuyệt đối cả khi chạy tích hợp với PostgreSQL lẫn khi thử nghiệm Demo Offline độc lập.

---

## 1. Cơ chế kết nối URL động (Base URL Autodetection) & Render Cold-Start

Frontend hoạt động mượt mà trong cả 2 môi trường:
1. **Chế độ Tích hợp (Production / Local Node.js)**:
   - Express phục vụ trực tiếp file tĩnh qua `app.use(express.static('public'))`.
   - Frontend gọi API bằng đường dẫn tương đối (`''` + `/api/movies`, `/api/bookings`, ...).
2. **Chế độ Phát triển Độc lập (Standalone Live Server / Vite / Dev Server / `file://`)**:
   - Khi mở từ `file://` hoặc cổng standalone (`5500`, `5501`, `5502`, `5173`, `63342`, `8080`), `API.getBaseUrl()` tự động trỏ về `http://localhost:3000`.
   - Có thể ghi đè qua `localStorage.custom_api_url` trong modal **Cloud Diagnostics & Concurrency Lab** (`#diagnosticModal`).

### Render Free-Tier Cold-Start Banner & Timeout:
- Mọi request trong `public/js/api.js` đều sử dụng `AbortController` timeout (mặc định `15s`, `/health` `12s`) để tránh treo giao diện khi mạng chậm.
- Nếu `/health` khởi động ban đầu mất quá **2 giây** (trường hợp máy chủ Render Free Tier vừa thức dậy), Frontend hiển thị **Render Cold-Start Wake-Up Banner** kèm đồng hồ đếm giây, đếm ngược tự động thử lại và nút chuyển nhanh sang **Chế độ Demo**.

---

## 2. Phân Tách Tuyệt Đối Chế Độ Online vs Demo Mode

Để tuân thủ nguyên tắc trung thực dữ liệu (Slide 14 & Slide 15):

| Thành phần | Chế độ Online (`/health` 200 OK) | Chế độ Demo (`force_demo_mode` / DB lỗi / Offline) |
| :--- | :--- | :--- |
| `API.getMovies()` | Trả kết quả thật từ `GET /api/movies` (kể cả khi `[]`); báo lỗi thật + nút thử lại nếu lỗi mạng/500. | Trả `MOCK_MOVIES`. |
| `API.getShowtimes(id)` | Trả kết quả thật từ `GET /api/movies/:id/showtimes` (không tự bịa suất chiếu khi `[]`). | Trả `MOCK_SHOWTIMES` hoặc suất chiếu mẫu. |
| `API.getBookedSeats(id)` | Gọi `GET /api/showtimes/:id/booked-seats`; KHÔNG đọc `localStorage.demo_bookings`. | Đọc từ `localStorage.demo_bookings`. |
| `Seats.initSeatMap(...)` | KHÔNG gọi `generateMockOccupiedSeats`; chỉ khóa ghế thật từ server. | Kết hợp `generateMockOccupiedSeats` + `demo_bookings`. |
| `Auth.login` / `register` | Gọi API thật; **không bao giờ** giả lập thành công khi server trả `501` hoặc `0`. | Dùng `API.simulateAuthSuccess` (`mock_jwt_*`). |
| `API.createBooking` / `getMyBookings` | Gọi API thật; **không bao giờ** hiển thị đặt vé thành công giả khi server lỗi `501`/`0`/`500`. | Lưu `demo_bookings` gắn nhãn `[MÔ PHỎNG DEMO]`. |

---

## 3. Quản Lý Xác Thực, JWT Expiry & Lỗi 401

1. Khi đăng nhập/đăng ký thành công, Frontend lưu `auth_token` và `auth_user` trong `localStorage`.
2. **Kiểm tra hạn JWT (`exp`) khi khởi tạo (`Auth.init()`)**: Frontend giải mã payload Base64URL của JWT; nếu token đã quá hạn (`Date.now() >= payload.exp * 1000`), tự động xóa phiên đăng nhập.
3. **Dọn token Demo cũ khi Online**: Khi `/health` xác nhận Backend đang Online (`200 OK`), nếu `auth_token` là token mô phỏng (`mock_jwt_*`), Frontend tự xóa để tránh gửi token giả lên PostgreSQL.
4. **Phân biệt lỗi `401 Unauthorized`**:
   - Trên `/api/auth/login` và `/api/auth/register` (ví dụ sai mật khẩu), `api.js` KHÔNG phát sự kiện `auth:expired` để tránh thông báo trùng lặp (double toast).
   - Trên các route bảo vệ (`/api/bookings`, `/api/bookings/me`), `401` sẽ xóa token và phát `auth:expired` để yêu cầu đăng nhập lại.
5. **Đăng xuất (`Auth.logout()`)**: Xóa `auth_token`, `auth_user` và dọn sạch `demo_bookings` nếu đang ở phiên Demo.

---

## 4. Tương Thích Kiểu Dữ Liệu PostgreSQL & Bảo Mật Giao Diện

| Dữ liệu Backend (PostgreSQL) | Kiểu trả về từ `pg` | Rủi ro nếu không xử lý | Cách Frontend xử lý |
| :--- | :--- | :--- | :--- |
| `price NUMERIC(10,2)` | String (ví dụ `"90000.00"`) | Cộng chuỗi sai lệch | Luôn ép kiểu `Number(showtime.price)` và tính đồng giá `price * seats.length` |
| `start_time TIMESTAMP` | ISO 8601 UTC | Sai múi giờ trên máy quốc tế/CI | Định dạng cố định `timeZone: 'Asia/Ho_Chi_Minh'` trong `Intl.DateTimeFormat` |
| `poster_url TEXT` | Rỗng `""` hoặc URL ngoài | Broken image hoặc XSS `javascript:` | Chỉ chấp nhận `http:`/`https:` hoặc đường dẫn poster nội bộ đã kiểm duyệt (`images/posters/*.jpg|jpeg|png|webp`) qua `isSafePosterUrl()`; chuỗi độc hại rơi về SVG an toàn, chuỗi rỗng map sang 8 poster rạp chuẩn `2:3` với fallback **Procedural Editorial SVG** (`public/js/posters.js`, không dùng `onerror="..."`) |
| Chuỗi người dùng & tên phim | Có dấu nháy `'` hoặc HTML (`Ocean's Eleven`, `<script>`) | XSS hoặc SyntaxError trong attribute | Dùng `escapeHtml()` (giữ đúng giá trị `0`), loại bỏ toàn bộ `onclick="..."` / `href="javascript:void(0)"`, dùng `data-*` + event delegation |
| `seat_label` (`A1..H10`) | Mảng chuỗi chưa sắp xếp | `sort()` thường xếp `A1, A10, A2` | Sắp xếp tự nhiên `Seats.compareSeatLabels()` (`A1, A2, ..., A10`) |
| `booking_code` | `id` số nguyên hoặc `BK-<id>` | Hiển thị lệch giữa Ticket Modal và Wallet | Chuẩn hóa thống nhất dạng `BK-<id>` qua `App.formatBookingCode()` |

---

## 5. Xử Lý Tranh Chấp Ghế (`409 Conflict`) & Các Tính Năng Mở Rộng

### 5.1. Phục hồi `409 Conflict`
Khi nhiều người chọn cùng một ghế, Backend transaction khóa suất chiếu và trả `409 Conflict`:
- Frontend gọi lại `GET /api/showtimes/:id/booked-seats`, tự động bỏ chọn các ghế vừa bị đặt, khóa lại và chạy hiệu ứng rung (`.seat-conflict-shake`) trên sơ đồ.
- Nếu không còn ghế nào được chọn, nút xác nhận giữ trạng thái `disabled`.
- Hiển thị thông báo rõ ràng (`"Please choose another seat."` ở bản EN / `"Vui lòng chọn ghế khác."` ở bản VI).

### 5.2. Kiến trúc Module Frontend (`public/`)
- `public/js/i18n.js`: Hỗ trợ song ngữ **VI (mặc định) / EN** lưu trong `localStorage.cinecloud_lang`.
- `public/js/posters.js`: Kiểm duyệt URL poster và sinh ảnh bìa SVG tỷ lệ `2:3` theo thể loại phim.
- `public/js/qr.js`: Bộ mã hóa **ISO/IEC 18004 QR Code thuần JavaScript** (ECC Level M, không phụ thuộc thư viện ngoài), tạo mã QR quét được cho **Boarding Pass** (`CINECLOUD|BK-<id>|Movie|Room|Seats|Time`) và **QR Chia Sẻ Slide 19** (`window.location.href`), hỗ trợ tải PNG và In/Lưu PDF.
- `public/js/seats.js`: Sơ đồ ghế 2.0 với lối đi trung tâm, phím mũi tên + `Space`/`Enter`, **Gợi ý chỗ đẹp (1–4 ghế)**, cảnh báo ghế trống lẻ 1 chỗ (orphan seat), pill ghế xóa nhanh & tự động làm mới ghế.
- `public/js/app.js`: Spotlight Carousel, Quick Booking Bar, Catalog lọc theo `title`/`genre`/`description` + Watchlist (`♥`) + Sort, Modal Stack Manager (`Escape` chỉ đóng modal trên cùng, khóa cuộn `body`, ARIA đầy đủ), URL Hash Deep-Links (`#movie=1&showtime=2`, `#my-tickets`, `#diagnostics`), Ticket Wallet 2.0 và **Cloud Diagnostics & Concurrency Lab** (Sparkline `/health`, Burst Tester `min/avg/p95`, Visualizer 6 request tranh chấp đồng thời).

---

## 6. Kiểm Thử Tự Động & Phạm Vi File

- Toàn bộ thay đổi Frontend chỉ nằm trong `public/`, `test/`, `doc/`, `docs/` — **không đụng chạm** `src/`, `db/`, `scripts/`, `render.yaml`, `package.json`.
- Chạy kiểm thử tự động:
  ```bash
  npm test
  ```
- Bộ kiểm thử `test/frontend.test.js` bao gồm **49 test cases** bằng `node:test` kiểm chứng Base URL, Online/Demo isolation, JWT expiry, 401/409 recovery, natural seat sort, XSS sanitization, `Asia/Ho_Chi_Minh` timezone, i18n, pure-JS QR matrix và Concurrency Lab.
