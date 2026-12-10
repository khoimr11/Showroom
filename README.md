# VHG Showroom · Thanh lý hàng trưng bày

Web công khai cho khách xem 48 sản phẩm trưng bày thanh lý tại Showroom VHG Living Furniture (Thủ Đức), đăng ký giữ hàng qua Zalo/SMS và xem thông tin nhận hàng.

- `index.html`, `assets/app.css`, `assets/app.js`: web tĩnh (GitHub Pages), giao diện Liquid Glass, font hệ thống Apple (SF Pro) với Inter dự phòng.
- `data/store.json`: sản phẩm, giá, tình trạng, thông tin nhận hàng. Admin sửa trực tiếp trên web.
- `data/auth.json`: tài khoản admin (chỉ lưu hash PBKDF2) + GitHub token đã mã hoá AES-GCM bằng mật khẩu.
- `img/full`, `img/thumb`: ảnh thật đã chỉnh sáng/màu, không cắt.

Admin (biểu tượng người trên thanh menu): Bảng giá, Thông tin nhận hàng, Xuất PDF (in → Lưu dưới dạng PDF), Tải ảnh đăng bài (.zip, có giá), Xuất CSV, Đổi mật khẩu.
