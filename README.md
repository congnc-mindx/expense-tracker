# zWhisFlow

Quản lý tài chính cá nhân: React + Vite + Firebase (Authentication, Firestore). Cài được lên màn hình chính và dùng được khi mất mạng.

## Chạy trên máy

```bash
npm install            # cần file .env chứa các biến VITE_* (danh sách trong .github/workflows/deploy.yml)
npm run dev
```

`npm run check` chạy lint, kiểm thử và build. Nên chạy trước khi đẩy code.

## Deploy

Đẩy lên `main` là GitHub Actions tự kiểm thử, build và đưa lên GitHub Pages (Settings > Pages > Source: **GitHub Actions**). Các biến `VITE_*` khai báo ở Settings > Secrets and variables > Actions. Nếu đổi tên repository, sửa `base` trong `vite.config.js`.

Deploy web **không** publish Firestore Rules. Rules được sửa trực tiếp trong Firebase Console > Firestore > Rules.

## Quy tắc tính tiền

- **Khoản chi** tính vào tháng của nó ngay từ đầu tháng, kể cả khi ngày chi chưa tới. **Khoản thu** chỉ tính từ đúng ngày nhận.
- **Chi định kỳ** tự cộng mỗi tháng, không tạo bản ghi. **Thu định kỳ** phải bấm “Ghi đã nhận”; chuông thông báo nhắc khi đến hạn.
- **Lịch định kỳ**: đổi số tiền, danh mục, tạm dừng chỉ áp dụng từ tháng hiện tại; đổi tháng bắt đầu/dừng áp dụng cả quá khứ.
- **Sổ mừng**: “Mình gửi” tính vào chi; “Họ gửi” chỉ để ghi nhớ, không tính vào thu nhập. Đọc trực tiếp từ `socialEntries`, không nhân đôi giao dịch.
- **Mẫu nhập nhanh**: lưu ở `preferences/quickTemplates`; gợi ý tự sinh từ khoản giống nhau từ 3 lần trong 90 ngày.
- **Kế hoạch**: đầu việc có chi phí thì mục tiêu = tổng chi phí và “đã chuẩn bị” = các việc đã tick. Không có chi phí thì nhập mục tiêu và ghi tiền để dành (`savedAmount`).
- **Sổ nợ**: tiền gốc vay/cho vay và các lần trả không tính vào thu chi.
- **Lương mindX** (từ 11/2026; tháng trước đó chỉ lấy khi đã có bảng lương; khoản tự nhập luôn được giữ và vẫn cộng) tính theo tháng làm việc, bằng lương **thực nhận sau thuế** của Salary Tracker. Chưa có bảng lương thì chỉ là dự kiến, không cộng vào thu; nhập bảng lương xong mới tính là đã nhận. Tiền hoàn thuế thì tự thêm khoản thu khi nhận được.
- Ô nhập tiền dùng đơn vị nghìn đồng; Firestore luôn lưu số nguyên VND.

## Khi mất mạng

Xem dữ liệu, thêm/sửa/xóa giao dịch, ngân sách, kế hoạch, Sổ mừng: được, tự đồng bộ sau. Sổ nợ, lịch định kỳ, mục tiêu năm, sao lưu/khôi phục: cần mạng. Đăng xuất xóa dữ liệu lưu trên thiết bị.

## Giao diện

- Màu, bo góc, cỡ chữ: khối `@theme` đầu `src/index.css`. Đổi ở đó là đổi cả web, sáng lẫn tối.
- Nút, ô nhập, khung: `src/components/finance/ui.js`.
- Popup: luôn dùng `common/Modal`. Ô tiền: `common/Field` (`MoneyField`). Thanh chọn: `common/Segmented`.
- Font Plus Jakarta Sans nằm sẵn trong `src/assets/fonts` (giấy phép OFL), không tải từ bên ngoài.
