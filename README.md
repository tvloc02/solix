# HỆ THỐNG WEBSITE BÁN HÀNG & QUẢN LÝ FAST FOOD SOLIX

Dự án được xây dựng hoàn chỉnh với kiến trúc tách biệt **Backend (Express.js + MongoDB)** và **Frontend (React Vite + CSS Electric Gradient theo ảnh mẫu SOLIX)**.

---

## 👥 4 Phân Quyền Trong Hệ Thống

1. **Admin (Quản trị viên tối cao)**:
   - Quản lý tài khoản quản lý, nhân viên và khách hàng.
   - Quản lý vai trò (Roles) và ma trận phân quyền (Permissions).
   - Tùy chỉnh màu sắc & bố cục trang quản lý (Solix Neon, Indigo, Emerald, Rose).
   - Giám sát nhật ký hoạt động hệ thống (Audit Logs).
   - Báo cáo tổng thể hệ thống và tài chính.

2. **Manager (Quản lý cửa hàng)**:
   - Quản lý danh mục món ăn và thực đơn sản phẩm (CRUD món, giá, ảnh, tình trạng).
   - Quản lý đơn hàng, đổi trạng thái và phân công nhân viên phục vụ.
   - Quản lý tồn kho thực phẩm, cảnh báo nguyên liệu sắp hết.
   - Quản lý nhà cung cấp và lập phiếu nhập kho (Purchase Orders).
   - Phát hành và quản lý mã giảm giá (Coupons: SOLIX50, FREESHIP...).
   - Báo cáo doanh số và món bán chạy nhất.

3. **Staff (Nhân viên vận hành)**:
   - Xem danh sách đơn hàng được quản lý phân công riêng cho mình.
   - Bảng chế biến & Bàn giao Shipper (Kanban bếp: Bếp đang nấu -> Shipper đang giao -> Đã giao).
   - Cập nhật nhanh số lượng tồn món ăn trực tiếp tại bếp.
   - Hỗ trợ giải đáp thắc mắc và tiếp quản chat với khách hàng.

4. **Customer (Khách hàng)**:
   - Đăng ký, đăng nhập tài khoản.
   - Xem thực đơn, lọc theo danh mục, tìm kiếm món ăn.
   - Thêm vào giỏ hàng, tùy chỉnh khẩu vị / size, áp mã voucher.
   - Đặt hàng thanh toán COD hoặc Chuyển khoản QR.
   - Theo dõi tiến trình đơn hàng (Timeline trạng thái).
   - Trò chuyện với **Solix AI Chatbot** (tư vấn món, gợi ý combo, kiểm tra mã đơn SLX-...).

---

## 🎨 Giao Diện & Bố Cục

- **Trang Bán Hàng (Storefront)**: Thiết kế đồng bộ hoàn hảo theo phong cách ảnh mẫu **SOLIX**:
  - Tone màu nền: Deep Cosmic Blue Electric Gradient (`radial-gradient(circle at 50% 20%, #1e3a8a 0%, #0c1a4b 45%, #050b24 100%)`).
  - Điểm nhấn: Neon Pink Glow (`#ff2a85` / `#ec4899`), Electric Cyan (`#06b6d4`), Glassmorphism cards.
  - Floating showcase cards với đồng hồ đo Gauge Meter 99%, biểu đồ tốc độ giao hàng 18 phút.
  - Floating Chatbot AI Widget tích hợp trực tiếp.
- **Trang Quản Lý (Management)**:
  - Có tính năng **Theme Customizer**: Cho phép Admin/Manager/Staff tùy chọn phong cách màu (Solix Dark Neon, Indigo Midnight, Emerald Fresh, Rose Pastel).
  - Tùy biến layout thanh điều hướng và hiển thị realtime.

---

## 🔑 Tài Khoản Thử Nghiệm (Mật khẩu mặc định: `123456`)

| Vai trò | Email đăng nhập | Mật khẩu | Chức năng chính |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@solixfood.vn` | `123456` | Quản trị tài khoản, vai trò, quyền, audit log, đổi màu theme |
| **Manager** | `manager@solixfood.vn` | `123456` | Quản lý món, danh mục, đơn hàng, kho bãi, phiếu nhập, coupon |
| **Staff** | `staff@solixfood.vn` | `123456` | Xử lý đơn bếp, giao hàng, cập nhật nhanh kho, hỗ trợ chat |
| **Customer** | `khachhang@gmail.com` | `123456` | Đặt món COD, áp voucher SOLIX50, chat với Solix Bot |

*(Ngoài ra tại trang Đăng nhập có sẵn 4 nút bấm chọn nhanh 1-click để chuyển đổi giữa các tài khoản demo).*

---

## 🚀 Hướng Dẫn Khởi Động

### 1. Khởi động Backend (Port 5000)
```bash
cd backend
npm run dev
# hoặc: node server.js
```
*(Nếu muốn nạp lại dữ liệu mẫu sạch từ đầu: `npm run seed`)*

### 2. Khởi động Frontend (Port 3000)
```bash
cd frontend
npm run dev
```

Mở trình duyệt truy cập: **`http://localhost:3000`**
