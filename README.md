# Tây Nguyên Lô Cồ

Bản đồ cà phê Buôn Ma Thuột. Danh bạ ban đầu có 16 địa điểm và 48 ảnh. Ứng dụng dùng React, TypeScript và bản đồ vector vẽ bằng Canvas.

## GitHub Pages

Trang được phục vụ từ thư mục `docs/` của nhánh `main`. Liên kết tới ảnh, phông chữ, dữ liệu bản đồ và các trang chia sẻ dùng đường dẫn tương đối để hoạt động ở thư mục con của kho.

Cần Node.js 22.13 trở lên và npm. Sau khi sửa mã, chạy các lệnh sau và đưa cả mã nguồn lẫn bản dựng cập nhật trong `docs/` vào cùng một commit.

```sh
npm ci
npm run build:pages
npm test
```

Mở thử bằng máy chủ HTTP tĩnh tại `docs/`. Trong GitHub, chọn **Settings → Pages → Deploy from a branch → main → /docs**.

Bản Pages chạy trong trình duyệt. Vị trí chỉ được đọc khi có yêu cầu và được cấp quyền. Hồ sơ, quán cá nhân, check-in, đánh giá, ảnh và hành trình nằm trong IndexedDB của máy. Xóa dữ liệu trang sẽ xóa các mục này. Người nhận liên kết bộ sưu tập hoặc hành trình được xem bản chụp gồm tên, mã quán trong danh bạ và giờ dừng. Việc sửa sau đó không cập nhật liên kết đã gửi.

## Phiên bản có máy chủ

Ứng dụng Vinext dùng D1 cho dữ liệu chung, R2 cho ảnh và danh tính đã xác thực của Sites. Bản này cung cấp quản lý người dùng, phân quyền chủ quán, kiểm duyệt, thống kê, theo dõi thành viên, phản hồi và đồng bộ giữa các thiết bị. GitHub Pages không thực thi các API đó.

Để chạy lần đầu với dữ liệu cục bộ, cài gói bằng `npm ci` rồi thực hiện những lệnh sau.

```sh
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_remarkable_blade.sql
npm run dev
```

Chỉ chạy migration một lần trên mỗi cơ sở dữ liệu mới. Bản phát triển trên loopback dùng đăng nhập mô phỏng của Vinext. Có thể đặt `ADMIN_EMAIL=seedy@sites.test` trong `.dev.vars` riêng cho môi trường thử nghiệm. Trên Sites, đặt biến bí mật `ADMIN_EMAIL` bằng email quản trị viên, kết nối D1 dưới tên `DB` và R2 dưới tên `BUCKET`. Đăng nhập dùng tài khoản ChatGPT. Đăng nhập trực tiếp qua Google và Facebook chưa được tích hợp. Chỉ triển khai phần API với dịch vụ xác thực tin cậy cung cấp các tiêu đề danh tính tương ứng.

## Nội dung và phạm vi

- Danh bạ và đường dẫn tham khảo từng quán ở [app/places.ts](app/places.ts). Dữ liệu tổng hợp từ [Local Vietnam](https://localvietnam.net/vi/c/cafes/dak-lak/buon-ma-thuot), [Tripmap](https://tripmap.vn/) và [Wanderlog](https://wanderlog.com/). Điểm bên ngoài là ảnh chụp tại lúc tổng hợp, được tính cùng đánh giá trên ứng dụng. Chỉ các nhận xét do người dùng gửi mới xuất hiện ở mục nhận xét.
- Giờ, khoảng giá, phân loại, vị trí, món và tiện ích cần được xác nhận với chủ quán. Giá là ước lượng theo nghìn đồng. Các khu vực dùng tên quen thuộc ở địa phương.
- Ảnh và đường dẫn xuất xứ được ghép theo thứ tự tại [app/photographs.ts](app/photographs.ts). Bản quyền thuộc tác giả tương ứng. Quyền tái sử dụng thương mại chưa được xác minh.
- Logo, bảng màu theo tài liệu nhận diện của dự án. Phông chữ tiêu đề Barlow Condensed được phân phối theo [SIL Open Font License](public/Display-LICENSE.txt).
- Dữ liệu bản đồ [OpenFreeMap](https://openfreemap.org/) / [OpenMapTiles](https://openmaptiles.org/) / [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Phần cơ sở dữ liệu địa lý dẫn xuất [map.json](public/map.json) được cung cấp theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Tọa độ vector dùng hệ Web Mercator ở mức 14, gốc ô 13109,7610, mỗi ô 4096 đơn vị.
- Trình lập hành trình tính đường gần nhất trên mạng đường được đơn giản hóa, không xét đường một chiều, đường cấm hay tình hình giao thông. Thời lượng dựa trên tốc độ 20 km/h. Dùng nút chỉ đường để mở Google Maps.
