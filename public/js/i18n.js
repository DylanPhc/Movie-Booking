/**
 * ==========================================================
 * CINECLOUD - INTERNATIONALIZATION MODULE (public/js/i18n.js)
 * VI (Mặc định) / EN (Khớp CineCloud-Presentation-Script.md)
 * ==========================================================
 */

const I18n = (() => {
  const STORAGE_KEY = "cinecloud_lang";

  const DICT = {
    vi: {
      page_title: "CineCloud - Đặt Vé Xem Phim Trực Tuyến",
      brand_skip: "Bỏ qua đến danh sách phim",
      search_placeholder: "Tìm tên phim, thể loại, mô tả...",
      search_clear: "Xóa tìm kiếm",
      status_checking: "Đang kiểm tra...",
      status_online: "Backend Online ({ping}ms)",
      status_demo: "Chế độ Demo (Chưa nối DB)",
      status_offline: "Máy chủ Offline (Chế độ Demo)",
      status_pill_title: "Mở Chẩn đoán API & Cloud Lab",
      btn_login: "Đăng nhập",
      btn_register: "Đăng ký",
      btn_my_tickets: "Vé của tôi",
      btn_logout: "Đăng xuất",
      role_admin: "Quản trị",
      role_member: "Thành viên",
      lang_toggle_title: "Chuyển ngôn ngữ (VI / EN)",

      cold_start_title: "Máy chủ Render miễn phí đang khởi động lại...",
      cold_start_desc:
        "Phiên đầu tiên sau thời gian nghỉ có thể mất 15–45 giây ({sec}s). Tự động thử lại sau {retry}s.",
      cold_start_retry: "Thử kết nối ngay",
      cold_start_demo: "Dùng Demo ngay",

      hero_badge: "Đặt vé trực tuyến • PostgreSQL & Render",
      hero_now_showing: "Đang chiếu tại rạp",
      hero_book_now: "Đặt vé ngay",
      hero_view_details: "Chi tiết phim",
      hero_diagnostics: "Cloud & API Lab",
      hero_prev_slide: "Phim nổi bật trước",
      hero_next_slide: "Phim nổi bật sau",
      hero_empty_title: "CineCloud Cinema — Đặt Vé Xem Phim Trực Tuyến",
      hero_empty_desc:
        "Chọn phim, xem suất chiếu theo thời gian thực và chọn ghế ngồi tương tác không lo trùng vé.",

      quick_book_title: "Đặt vé nhanh",
      quick_movie_label: "Chọn phim",
      quick_movie_placeholder: "-- Chọn phim đang chiếu --",
      quick_showtime_label: "Chọn suất chiếu",
      quick_showtime_placeholder: "-- Chọn suất chiếu --",
      quick_no_showtime: "Chưa có suất chiếu",
      quick_book_btn: "Chọn ghế ngay",

      catalog_title: "Khám Phá Phim",
      catalog_count: "{count} phim",
      filter_all: "Tất cả",
      filter_watchlist: "Yêu thích ({count})",
      sort_label: "Sắp xếp",
      sort_default: "Mặc định",
      sort_duration_asc: "Thời lượng: Ngắn → Dài",
      sort_duration_desc: "Thời lượng: Dài → Ngắn",
      sort_title_asc: "Tên phim: A → Z",

      duration_min: "{min} phút",
      watchlist_add: "Thêm vào danh sách yêu thích",
      watchlist_remove: "Bỏ khỏi danh sách yêu thích",
      card_showtimes_label: "Suất chiếu sắp tới:",
      card_no_showtimes: "Chưa có lịch chiếu",
      card_btn_details: "Chi tiết",
      card_btn_book: "Đặt vé",
      row_hot: "Phim đang hot",
      row_upcoming: "Phim sắp chiếu",
      row_classic: "Phim cũ",
      row_view_all: "Xem tất cả",
      row_prev: "Cuộn sang trái",
      row_next: "Cuộn sang phải",
      badge_hot: "HOT",
      card_coming_soon: "Sắp ra mắt",
      card_release_on: "Khởi chiếu {date}",
      viewall_back: "Tất cả phim",
      pager_prev: "Trước",
      pager_next: "Sau",
      pager_page: "Trang {page}/{total}",
      demo_banner_title: "CHẾ ĐỘ DEMO",
      demo_banner_desc:
        "— đang dùng dữ liệu mẫu, vé đặt ở đây không được lưu vào database.",

      loading_movies_title: "Đang tải danh sách phim...",
      loading_movies_desc: "Đang đồng bộ dữ liệu từ PostgreSQL qua REST API",
      error_movies_title: "Không thể tải danh sách phim",
      error_retry: "Thử lại",
      error_switch_demo: "Chuyển sang Chế độ Demo",
      empty_movies_online_title: "Hiện chưa có phim nào trong hệ thống",
      empty_movies_online_desc:
        "Cơ sở dữ liệu chưa có dữ liệu phim đang chiếu.",
      empty_filter_title: "Không tìm thấy phim phù hợp",
      empty_filter_desc:
        "Hãy thử từ khóa khác, tắt bộ lọc yêu thích hoặc chọn tất cả thể loại.",
      empty_filter_reset: "Đặt lại bộ lọc",

      modal_close: "Đóng",
      movie_details_title: "Chi tiết phim",
      movie_details_showtimes: "Lịch chiếu theo ngày",
      movie_details_loading_st: "Đang tải suất chiếu và số ghế trống...",
      movie_details_no_st: "Chưa có suất chiếu sắp tới cho phim này.",
      seats_remaining: "{free}/{total} ghế trống",
      seats_remaining_short: "{free}/{total} trống",
      seats_checking_short: ".../{total}",
      seats_sold_out: "Hết chỗ",

      booking_modal_title: "Đặt vé xem phim",
      step_1_showtime: "1. Suất chiếu",
      step_2_seats: "2. Chọn ghế",
      step_3_ticket: "3. Nhận vé",
      booking_room_prefix: "Phòng:",
      booking_time_prefix: "Suất:",
      booking_switcher_label: "Đổi nhanh suất chiếu:",
      screen_label: "MÀN HÌNH CHIẾU",
      best_seat_label: "Gợi ý chỗ đẹp:",
      best_seat_btn: "{n} ghế",
      best_seat_none: "Không tìm thấy {n} ghế liền nhau còn trống",
      best_seat_picked: "Đã chọn {n} ghế đẹp: {seats}",
      seats_refresh_btn: "Làm mới ghế",
      seats_freshness_at: "Cập nhật {time}",
      seats_auto_refresh: "Tự làm mới: {sec}s",
      seats_auto_off: "Tự làm mới: Tắt",
      seats_loading: "Đang tải sơ đồ ghế trực tiếp...",
      seats_error_load: "Không thể tải trạng thái ghế từ máy chủ: {msg}",
      seats_endpoint_missing:
        "Máy chủ chưa mở API ghế đã đặt; hiển thị sơ đồ mặc định và backend sẽ kiểm tra trùng ghế khi xác nhận.",
      orphan_warning:
        "Lưu ý: Lựa chọn hiện tại có thể để lại 1 ghế trống lẻ ({seats}). Bạn vẫn có thể tiếp tục đặt.",
      conflict_banner:
        "Ghế {seats} vừa được người khác đặt trước. Vui lòng chọn ghế khác.",
      conflict_toast: "Ghế đã được đặt bởi người khác. Vui lòng chọn ghế khác.",

      legend_normal: "Ghế thường",
      legend_vip: "Ghế VIP • Góc nhìn đẹp (Đồng giá suất chiếu)",
      legend_selected: "Đang chọn",
      legend_occupied: "Đã đặt",

      summary_title: "Tóm Tắt Đơn Vé",
      summary_unit_price: "Đơn giá vé:",
      summary_selected_count: "Số ghế đã chọn:",
      summary_seats_label: "Vị trí ghế:",
      summary_no_seats: "Chưa có ghế nào",
      summary_clear_all: "Xóa tất cả",
      summary_total: "Tổng cộng:",
      summary_flat_note: "Đồng giá suất chiếu (không phụ thu VIP)",
      confirm_booking_btn: "Xác nhận đặt vé",
      confirm_booking_loading: "Đang xử lý...",
      max_seats_toast: "Bạn chỉ có thể chọn tối đa 8 ghế cho mỗi đơn đặt",

      ticket_success_title: "Đặt Vé Thành Công!",
      ticket_wallet_title: "Chi Tiết Vé Điện Tử",
      ticket_code_label: "MÃ ĐẶT VÉ ĐIỆN TỬ",
      ticket_movie_label: "Phim",
      ticket_theater_label: "Phòng chiếu",
      ticket_time_label: "Suất chiếu",
      ticket_seats_label: "Ghế",
      ticket_total_label: "Tổng tiền",
      ticket_status_real: "Đã xác nhận (PostgreSQL)",
      ticket_status_demo: "[MÔ PHỎNG DEMO]",
      ticket_copy_code: "Sao chép mã",
      ticket_copied: "Đã sao chép mã vé {code}",
      ticket_download_png: "Tải ảnh PNG",
      ticket_print_pdf: "In / Lưu PDF",
      ticket_view_wallet: "Vé của tôi",

      auth_modal_title: "Tài Khoản CineCloud",
      auth_tab_login: "Đăng nhập",
      auth_tab_register: "Đăng ký mới",
      auth_fullname_label: "Họ và tên",
      auth_fullname_ph: "Nguyễn Văn A",
      auth_email_label: "Email",
      auth_email_ph: "ten@example.com",
      auth_password_label: "Mật khẩu",
      auth_password_ph: "Nhập mật khẩu",
      auth_password_reg_ph: "Tối thiểu 6 ký tự",
      auth_confirm_label: "Xác nhận mật khẩu",
      auth_confirm_ph: "Nhập lại mật khẩu",
      auth_show_pw: "Hiện mật khẩu",
      auth_hide_pw: "Ẩn mật khẩu",
      auth_login_submit: "Đăng nhập ngay",
      auth_register_submit: "Tạo tài khoản",
      auth_submitting: "Đang xử lý...",
      auth_demo_quickfill: "Điền nhanh tài khoản Demo",
      auth_pw_strength_weak: "Mật khẩu yếu (cần ít nhất 6 ký tự)",
      auth_pw_strength_medium: "Độ mạnh: Trung bình",
      auth_pw_strength_strong: "Độ mạnh: Tốt",
      auth_pw_match_ok: "Mật khẩu xác nhận trùng khớp",
      auth_pw_match_fail: "Mật khẩu xác nhận chưa khớp",

      wallet_title: "Vé Của Tôi",
      wallet_stat_orders: "Tổng đơn vé",
      wallet_stat_seats: "Tổng số ghế",
      wallet_stat_spent: "Tổng chi tiêu",
      wallet_tab_all: "Tất cả",
      wallet_tab_upcoming: "Sắp chiếu",
      wallet_tab_past: "Đã chiếu",
      wallet_search_ph: "Tìm mã BK-..., tên phim, ghế...",
      wallet_loading: "Đang tải danh sách vé...",
      wallet_empty_title: "Bạn chưa có vé nào",
      wallet_empty_desc:
        "Hãy chọn một bộ phim yêu thích và đặt vé ngay hôm nay!",
      wallet_filter_empty: "Không có vé nào khớp bộ lọc hiện tại.",
      wallet_open_qr: "Mở thẻ lên rạp QR",

      diag_title: "Cloud Diagnostics & Concurrency Lab",
      diag_tab_health: "Trạng thái & Tốc độ",
      diag_tab_race: "Concurrency Lab (6 Request)",
      diag_tab_share: "QR Chia Sẻ (Slide 19)",
      diag_health_label: "Trạng thái kết nối (/health):",
      diag_api_url_label: "Địa chỉ Backend API (Base URL):",
      diag_api_url_ph:
        "Ví dụ: http://localhost:3000 hoặc https://movie-booking.onrender.com",
      diag_api_url_hint: "Để trống để tự động nhận diện theo máy chủ phục vụ.",
      diag_demo_checkbox:
        "Bật chế độ Demo Offline (Trải nghiệm giao diện với dữ liệu mẫu)",
      diag_save_btn: "Lưu & Kiểm tra lại",
      diag_sparkline_title: "Biểu đồ độ trễ /health (ms)",
      diag_autoping_label: "Tự động ping mỗi 5 giây",
      diag_ping_now: "Ping ngay",
      diag_burst_btn: "Đo Burst 5 Request (min / avg / p95)",
      diag_burst_running: "Đang đo Burst...",
      diag_race_intro:
        "Mô phỏng 6 người cùng bấm đặt 1 ghế tại một thời điểm (Slide 7 & 11). Chỉ 1 request được chấp nhận (201 Created), 5 request còn lại bị từ chối (409 Conflict).",
      diag_race_showtime: "Suất chiếu kiểm thử",
      diag_race_seat: "Ghế tranh chấp",
      diag_race_online_warn:
        "CẢNH BÁO REAL DB: Bạn đang Online và đã đăng nhập. Chạy test này sẽ gửi 6 request POST /api/bookings thật và TẠO 1 ĐƠN ĐẶT VÉ THẬT trong PostgreSQL cho ghế đã chọn!",
      diag_race_need_login:
        "Bạn đang Online nhưng chưa đăng nhập. Hãy đăng nhập trước khi chạy test thật lên PostgreSQL, hoặc bật Demo Mode để chạy mô phỏng.",
      diag_race_demo_badge:
        "[MÔ PHỎNG DEMO] Chạy bộ khóa nguyên tử cục bộ (không ghi vào PostgreSQL).",
      diag_race_run_btn: "Chạy 6 Request Đồng Thời",
      diag_race_running: "Đang gửi 6 request...",
      diag_share_title: "Quét mã QR để mở CineCloud trên điện thoại",
      diag_share_copy: "Sao chép liên kết",
      diag_share_download: "Tải QR PNG",

      toast_login_required: "Vui lòng đăng nhập để tiếp tục",
      toast_select_seat: "Vui lòng chọn ít nhất 1 ghế trước khi tiếp tục",
      toast_session_expired:
        "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại",
      toast_login_ok: "Đăng nhập thành công!",
      toast_login_demo_ok: "Đăng nhập mô phỏng thành công! (Phiên Demo)",
      toast_register_ok: "Đăng ký tài khoản thành công!",
      toast_register_demo_ok: "Đăng ký mô phỏng thành công! (Phiên Demo)",
      toast_logout_ok: "Đã đăng xuất",
      toast_booking_ok: "Đặt vé thành công và đã lưu vào cơ sở dữ liệu!",
      toast_booking_demo_ok: "Đặt vé mô phỏng thành công! (Phiên Demo)",
      toast_url_saved: "Đã lưu URL Backend: {url}",
      toast_url_reset: "Đã khôi phục URL tự động mặc định",
      toast_invalid_api_url:
        "URL Backend không hợp lệ (cần bắt đầu bằng http:// hoặc https://)",
      toast_demo_enabled: "Đã bật chế độ Demo Offline",
      toast_link_copied: "Đã sao chép liên kết trang web!",

      footer_title: "CineCloud Movie Booking",
      footer_subtitle:
        "Đồ án Cloud Computing • Node.js + Express + PostgreSQL + Render",
      footer_team:
        "Thành viên thực hiện: Trần Quốc Phước • Huỳnh Hoàng Lâm • Hồ Minh Nhật • Nguyễn Đình Minh",
    },
    en: {
      page_title: "CineCloud - Online Movie Ticket Booking",
      brand_skip: "Skip to movie list",
      search_placeholder: "Search movie title, genre, description...",
      search_clear: "Clear search",
      status_checking: "Checking...",
      status_online: "Backend Online ({ping}ms)",
      status_demo: "Demo Mode (DB Offline)",
      status_offline: "Server Offline (Demo Mode)",
      status_pill_title: "Open API Diagnostics & Cloud Lab",
      btn_login: "Log in",
      btn_register: "Sign up",
      btn_my_tickets: "My tickets",
      btn_logout: "Log out",
      role_admin: "Admin",
      role_member: "Member",
      lang_toggle_title: "Switch language (VI / EN)",

      cold_start_title: "Free Render server is waking up...",
      cold_start_desc:
        "The first visit after sleep can take 15–45s ({sec}s elapsed). Retrying in {retry}s.",
      cold_start_retry: "Retry now",
      cold_start_demo: "Use Demo Mode",

      hero_badge: "Online Ticketing • PostgreSQL & Render",
      hero_now_showing: "Now Showing",
      hero_book_now: "Book tickets",
      hero_view_details: "Movie details",
      hero_diagnostics: "Cloud & API Lab",
      hero_prev_slide: "Previous spotlight movie",
      hero_next_slide: "Next spotlight movie",
      hero_empty_title: "CineCloud Cinema — Book Movie Tickets Online",
      hero_empty_desc:
        "Browse movies, check real-time showtimes, and pick seats with double-booking protection.",

      quick_book_title: "Quick Booking",
      quick_movie_label: "Choose movie",
      quick_movie_placeholder: "-- Choose a movie --",
      quick_showtime_label: "Choose showtime",
      quick_showtime_placeholder: "-- Choose a showtime --",
      quick_no_showtime: "No showtimes available",
      quick_book_btn: "Choose seats",

      catalog_title: "Explore Movies",
      catalog_count: "{count} movies",
      filter_all: "All",
      filter_watchlist: "Watchlist ({count})",
      sort_label: "Sort",
      sort_default: "Default",
      sort_duration_asc: "Duration: Short → Long",
      sort_duration_desc: "Duration: Long → Short",
      sort_title_asc: "Title: A → Z",

      duration_min: "{min} min",
      watchlist_add: "Add to watchlist",
      watchlist_remove: "Remove from watchlist",
      card_showtimes_label: "Upcoming showtimes:",
      card_no_showtimes: "No upcoming showtimes",
      card_btn_details: "Details",
      card_btn_book: "Book seats",
      row_hot: "Trending now",
      row_upcoming: "Coming soon",
      row_classic: "Classics",
      row_view_all: "See all",
      row_prev: "Scroll left",
      row_next: "Scroll right",
      badge_hot: "HOT",
      card_coming_soon: "Coming soon",
      card_release_on: "Opens {date}",
      viewall_back: "All movies",
      pager_prev: "Prev",
      pager_next: "Next",
      pager_page: "Page {page}/{total}",
      demo_banner_title: "DEMO MODE",
      demo_banner_desc:
        "— using sample data; bookings made here are not saved to the database.",

      loading_movies_title: "Loading movies...",
      loading_movies_desc: "Fetching live data from PostgreSQL via REST API",
      error_movies_title: "Could not load movies",
      error_retry: "Retry",
      error_switch_demo: "Switch to Demo Mode",
      empty_movies_online_title: "No movies currently listed",
      empty_movies_online_desc: "The database currently contains zero movies.",
      empty_filter_title: "No matching movies found",
      empty_filter_desc:
        "Try another keyword, clear your watchlist filter, or show all genres.",
      empty_filter_reset: "Reset filters",

      modal_close: "Close",
      movie_details_title: "Movie Details",
      movie_details_showtimes: "Showtimes by Date",
      movie_details_loading_st: "Loading showtimes and available seats...",
      movie_details_no_st: "No upcoming showtimes for this movie.",
      seats_remaining: "{free}/{total} seats left",
      seats_remaining_short: "{free}/{total} left",
      seats_checking_short: ".../{total}",
      seats_sold_out: "Sold out",

      booking_modal_title: "Book Movie Tickets",
      step_1_showtime: "1. Showtime",
      step_2_seats: "2. Seats",
      step_3_ticket: "3. Ticket",
      booking_room_prefix: "Room:",
      booking_time_prefix: "Showtime:",
      booking_switcher_label: "Switch showtime:",
      screen_label: "SCREEN",
      best_seat_label: "Best seat picker:",
      best_seat_btn: "{n} seat(s)",
      best_seat_none: "Could not find {n} adjacent seats available",
      best_seat_picked: "Picked {n} best seat(s): {seats}",
      seats_refresh_btn: "Refresh seats",
      seats_freshness_at: "Updated {time}",
      seats_auto_refresh: "Auto-refresh: {sec}s",
      seats_auto_off: "Auto-refresh: Off",
      seats_loading: "Loading live seat map...",
      seats_error_load: "Failed to load booked seats from server: {msg}",
      seats_endpoint_missing:
        "Booked-seats endpoint is unavailable; server will verify conflicts on confirmation.",
      orphan_warning:
        "Tip: Current selection leaves a single isolated seat ({seats}). You can still proceed.",
      conflict_banner:
        "Seat(s) {seats} were just taken. Please choose another seat.",
      conflict_toast: "This seat is already taken. Please choose another seat.",

      legend_normal: "Normal",
      legend_vip: "VIP • Best View Zone (Standard showtime price)",
      legend_selected: "Selected",
      legend_occupied: "Taken",

      summary_title: "Order Summary",
      summary_unit_price: "Ticket price:",
      summary_selected_count: "Selected seats:",
      summary_seats_label: "Seat labels:",
      summary_no_seats: "No seats selected",
      summary_clear_all: "Clear all",
      summary_total: "Total:",
      summary_flat_note: "Standard showtime price (all seats same price)",
      confirm_booking_btn: "Confirm",
      confirm_booking_loading: "Booking...",
      max_seats_toast: "You can book at most 8 seats at one time",

      ticket_success_title: "Booking Confirmed!",
      ticket_wallet_title: "Digital Boarding Pass",
      ticket_code_label: "BOOKING CODE",
      ticket_movie_label: "Movie",
      ticket_theater_label: "Theater",
      ticket_time_label: "Showtime",
      ticket_seats_label: "Seats",
      ticket_total_label: "Total",
      ticket_status_real: "Confirmed (PostgreSQL)",
      ticket_status_demo: "[DEMO SIMULATION]",
      ticket_copy_code: "Copy code",
      ticket_copied: "Copied booking code {code}",
      ticket_download_png: "Download PNG",
      ticket_print_pdf: "Print / PDF",
      ticket_view_wallet: "My tickets",

      auth_modal_title: "CineCloud Account",
      auth_tab_login: "Log in",
      auth_tab_register: "Sign up",
      auth_fullname_label: "Full name",
      auth_fullname_ph: "John Doe",
      auth_email_label: "Email",
      auth_email_ph: "you@example.com",
      auth_password_label: "Password",
      auth_password_ph: "Enter password",
      auth_password_reg_ph: "Minimum 6 characters",
      auth_confirm_label: "Confirm password",
      auth_confirm_ph: "Re-enter password",
      auth_show_pw: "Show password",
      auth_hide_pw: "Hide password",
      auth_login_submit: "Log in",
      auth_register_submit: "Create account",
      auth_submitting: "Please wait...",
      auth_demo_quickfill: "Fill Demo Account",
      auth_pw_strength_weak: "Weak password (min 6 characters)",
      auth_pw_strength_medium: "Strength: Medium",
      auth_pw_strength_strong: "Strength: Strong",
      auth_pw_match_ok: "Passwords match",
      auth_pw_match_fail: "Passwords do not match",

      wallet_title: "My tickets",
      wallet_stat_orders: "Bookings",
      wallet_stat_seats: "Total seats",
      wallet_stat_spent: "Total spent",
      wallet_tab_all: "All",
      wallet_tab_upcoming: "Upcoming",
      wallet_tab_past: "Past",
      wallet_search_ph: "Search BK-..., movie, seat...",
      wallet_loading: "Loading your tickets...",
      wallet_empty_title: "No tickets yet",
      wallet_empty_desc: "Choose a movie and book your first seat today!",
      wallet_filter_empty: "No tickets match your current filter.",
      wallet_open_qr: "Open QR Ticket",

      diag_title: "Cloud Diagnostics & Concurrency Lab",
      diag_tab_health: "Health & Latency",
      diag_tab_race: "Concurrency Lab (6 Requests)",
      diag_tab_share: "Share QR (Slide 19)",
      diag_health_label: "Server Health (/health):",
      diag_api_url_label: "Backend API Base URL:",
      diag_api_url_ph:
        "e.g. http://localhost:3000 or https://movie-booking.onrender.com",
      diag_api_url_hint: "Leave empty to auto-detect from host.",
      diag_demo_checkbox: "Force Demo Offline Mode (test UI with sample data)",
      diag_save_btn: "Save & Re-check",
      diag_sparkline_title: "/health Latency Sparkline (ms)",
      diag_autoping_label: "Auto-ping every 5s",
      diag_ping_now: "Ping now",
      diag_burst_btn: "Run 5x Burst Test (min / avg / p95)",
      diag_burst_running: "Testing burst...",
      diag_race_intro:
        'Simulates 6 people pressing "Book" on the exact same seat simultaneously (Slides 7 & 11). Only 1 succeeds (201 Created), 5 get 409 Conflict.',
      diag_race_showtime: "Target showtime",
      diag_race_seat: "Contested seat",
      diag_race_online_warn:
        "LIVE DB WARNING: You are Online and logged in. Running this test sends 6 real POST /api/bookings requests and creates 1 REAL booking in PostgreSQL!",
      diag_race_need_login:
        "You are Online but not logged in. Please log in first to test live PostgreSQL locking, or switch to Demo Mode.",
      diag_race_demo_badge:
        "[DEMO SIMULATION] Uses local atomic lock simulator (does not write to PostgreSQL).",
      diag_race_run_btn: "Fire 6 Concurrent Requests",
      diag_race_running: "Firing 6 requests...",
      diag_share_title: "Scan QR code to open CineCloud",
      diag_share_copy: "Copy link",
      diag_share_download: "Download QR PNG",

      toast_login_required: "Please log in to continue",
      toast_select_seat: "Please select at least 1 seat first",
      toast_session_expired: "Your session has expired. Please log in again.",
      toast_login_ok: "Logged in successfully!",
      toast_login_demo_ok: "Simulated Demo login successful!",
      toast_register_ok: "Account created successfully!",
      toast_register_demo_ok: "Simulated Demo sign-up successful!",
      toast_logout_ok: "Logged out",
      toast_booking_ok: "Booking confirmed and saved to PostgreSQL!",
      toast_booking_demo_ok: "Simulated booking created! (Demo session)",
      toast_url_saved: "Saved Backend URL: {url}",
      toast_url_reset: "Restored automatic Base URL detection",
      toast_invalid_api_url:
        "Invalid Backend URL (must start with http:// or https://)",
      toast_demo_enabled: "Demo Offline Mode enabled",
      toast_link_copied: "Website link copied!",

      footer_title: "CineCloud Movie Booking",
      footer_subtitle:
        "Cloud Computing Project • Node.js + Express + PostgreSQL + Render",
      footer_team:
        "Team: Trần Quốc Phước • Huỳnh Hoàng Lâm • Hồ Minh Nhật • Nguyễn Đình Minh",
    },
  };

  let currentLang = "vi";

  function init() {
    if (typeof localStorage !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "vi" || saved === "en") {
        currentLang = saved;
      }
    }
    applyToDOM();
    return currentLang;
  }

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    if (lang !== "vi" && lang !== "en") return currentLang;
    currentLang = lang;
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, lang);
    }
    applyToDOM();
    if (
      typeof window !== "undefined" &&
      window.dispatchEvent &&
      typeof CustomEvent !== "undefined"
    ) {
      window.dispatchEvent(
        new CustomEvent("lang:changed", { detail: { lang } }),
      );
    }
    return currentLang;
  }

  function t(key, params = {}) {
    const table = DICT[currentLang] || DICT.vi;
    let str =
      table[key] !== undefined
        ? table[key]
        : DICT.vi[key] !== undefined
          ? DICT.vi[key]
          : key;
    if (params && typeof params === "object") {
      Object.keys(params).forEach((k) => {
        const val =
          params[k] === null || params[k] === undefined
            ? ""
            : String(params[k]);
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), val);
      });
    }
    return str;
  }

  function applyToDOM() {
    if (typeof document === "undefined") return;
    if (document.documentElement) {
      document.documentElement.lang = currentLang;
    }
    document.title = t("page_title");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.setAttribute("title", t(key));
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria-label");
      if (key) el.setAttribute("aria-label", t(key));
    });
    const langBtnLabel = document.getElementById("langSwitchLabel");
    if (langBtnLabel) {
      langBtnLabel.textContent = currentLang.toUpperCase();
    }
  }

  return {
    init,
    getLang,
    setLang,
    t,
    applyToDOM,
    DICT,
  };
})();

if (typeof window !== "undefined") {
  window.I18n = I18n;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = I18n;
}
