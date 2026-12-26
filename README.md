# Lô Cồ · Bản đồ cà phê Việt Nam

Trang gốc mở bản đồ địa hình 3D minh họa. Ba trang riêng dùng chung bộ giao diện, tài khoản Firebase và quyền quản trị. Ứng dụng lọc dữ liệu theo vùng ở phía trình duyệt. Các liên kết dạng `#detail/…` cũ tại trang gốc được chuyển về `tay-nguyen/`.

- `tay-nguyen/` có 84 quán ở Buôn Ma Thuột.
- `da-nang/` có 30 điểm và `vung-tau/` có 32 điểm. Trong 62 địa điểm, 52 có hồ sơ bổ sung ngoài bản đồ, 44 có ảnh với nguồn tại `app/coastal-photos.json`, 18 còn thiếu ảnh. Tọa độ và giờ mở cửa chỉ là thông tin tham khảo. Không nhập điểm của dịch vụ khác. Thẻ nổi bật là lựa chọn biên tập.
- Ảnh nền địa danh và giấy phép tương ứng được liệt kê tại [Nguồn ảnh](public/credits.html). Ảnh quán lấy từ các trang giới thiệu công khai. Quyền ảnh thuộc chủ sở hữu tương ứng, chưa xác minh giấy phép tái sử dụng của từng ảnh quán. Cormorant Garamond theo SIL OFL.
- Bề mặt địa hình `public/relief.webp` là lớp tô bóng tính từ ô độ cao Mapzen z8, phủ theo tọa độ của lưới 3D.

Dữ liệu đường và địa điểm ven biển từ [OpenFreeMap](https://openfreemap.org/) và OpenMapTiles, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Các cơ sở dữ liệu dẫn xuất trong `app/{da-nang,vung-tau}.json` và `public/{da-nang,vung-tau}.json` được chia sẻ theo ODbL. Tâm bản đồ và màu sắc đặt tại `app/region.ts`.

Mô hình trong `app/terrain.json` dùng đường bờ [Natural Earth](https://www.naturalearthdata.com/) và độ cao [Mapzen Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Độ cao được phóng đại, các cụm đảo được biểu diễn bằng ký hiệu. Chỉ dùng để chọn vùng.

## GitHub Pages

Trang được phục vụ từ thư mục `docs/` của nhánh `main`. Liên kết tới ảnh, phông chữ, dữ liệu bản đồ và các trang chia sẻ dùng đường dẫn tương đối để hoạt động ở thư mục con của kho.

Cần Node.js 22.13 trở lên và npm. Sau khi sửa mã, chạy các lệnh sau và đưa cả mã nguồn lẫn bản dựng cập nhật trong `docs/` vào cùng một commit.

```sh
npm ci
npm run build:pages
npm test
```

Mở thử bằng máy chủ HTTP tĩnh tại `docs/`. Trong GitHub, chọn **Settings → Pages → Deploy from a branch → main → /docs**.

## Firebase trên GitHub Pages

Dự án `taynguyenloco-bmt-667` dùng Firebase Authentication với Google hoặc email và mật khẩu, Firestore Standard tại Singapore. Chọn Tiếp tục với Google bằng Gmail quản trị, hoặc đăng ký với mật khẩu, mở thư xác minh và chọn Kiểm tra xác minh. Email quản trị được lưu riêng trong tài liệu `admin/access`. Vào [Quản trị](https://brendontran667-cmyk.github.io/taynguyenloco/#admin) → Giao diện. Thay đổi được xem thử trước khi xuất bản. Quyền quản trị được kiểm tra trong Firestore Rules.

- `catalog/base.json` là trường JSON trong tài liệu `catalog/base` chứa danh bạ gốc. Bản đóng gói dùng khi tải trang. Các chỉnh sửa, đánh dấu nổi bật, gỡ quán và giao diện nằm ở `public`. Đánh giá ẩn bị loại khỏi giao diện và điểm, bản ghi gốc vẫn thuộc dữ liệu công khai.
- Hồ sơ, đánh giá, ảnh đánh giá, check-in và danh sách được bật chia sẻ là công khai. Ảnh nén nằm trong tài liệu Firestore, tối đa khoảng 940.000 ký tự ảnh cho một tài liệu. Dữ liệu cá nhân ở `users/{uid}/private`. Yêu cầu xét duyệt ở `queue`. Thống kê hiển thị 1.000 sự kiện gần nhất trong `metrics`, bao gồm từ khóa tìm kiếm.
- Bản cũ lưu trong IndexedDB. Đăng nhập rồi chọn Tài khoản → Dữ liệu phiên bản cũ để nhập các mục riêng tư có quán trong danh bạ hoặc tải toàn bộ bản sao.
- Bảng Top mặc định yêu cầu 30 lượt đánh giá. Điểm cao dùng trung bình năm tiêu chí của từng khách, Phổ biến dùng số lượt. Các nhóm theo nhu cầu chỉ xét quán có nhãn tương ứng.
- Đăng nhập Google được bật trong Firebase Authentication với tên miền được phép `brendontran667-cmyk.github.io`. Cập nhật quyền bằng `firebase deploy --project taynguyenloco-bmt-667 --only firestore:rules`. Cấu hình Web công khai trong `app/firebase-config.json`. Không lưu khóa dịch vụ trong kho. Khi triển khai quy mô lớn cần phân trang dữ liệu công khai, tách ảnh sang kho tệp và giới hạn tần suất ghi thống kê.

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

- Danh bạ và đường dẫn tham khảo từng quán ở [app/places.ts](app/places.ts). Dữ liệu tổng hợp từ [Local Vietnam](https://localvietnam.net/vi/c/cafes/dak-lak/buon-ma-thuot), [Tripmap](https://tripmap.vn/) và [Wanderlog](https://wanderlog.com/). Điểm bên ngoài là ảnh chụp tại lúc tổng hợp, được trình bày riêng, không tham gia xếp hạng. Chỉ các nhận xét do người dùng gửi mới xuất hiện ở mục nhận xét.
- Giờ, khoảng giá, phân loại, vị trí, món và tiện ích cần được xác nhận với chủ quán. Giá là ước lượng theo nghìn đồng. Các khu vực dùng tên quen thuộc ở địa phương.
- Ảnh và đường dẫn xuất xứ được ghép theo thứ tự tại [app/photographs.ts](app/photographs.ts). Bản quyền thuộc tác giả tương ứng. Quyền tái sử dụng thương mại chưa được xác minh.
- Logo, bảng màu theo tài liệu nhận diện của dự án. Phông chữ tiêu đề Barlow Condensed được phân phối theo [SIL Open Font License](public/Display-LICENSE.txt).
- Dữ liệu bản đồ [OpenFreeMap](https://openfreemap.org/) / [OpenMapTiles](https://openmaptiles.org/) / [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Phần cơ sở dữ liệu địa lý dẫn xuất [map.json](public/map.json) được cung cấp theo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Tọa độ vector dùng hệ Web Mercator ở mức 14, gốc ô 13109,7610, mỗi ô 4096 đơn vị.
- Trình lập hành trình tính đường gần nhất trên mạng đường được đơn giản hóa, không xét đường một chiều, đường cấm hay tình hình giao thông. Thời lượng ước tính theo phương tiện đã chọn. Dùng nút chỉ đường hoặc mở từng chặng trên Google Maps để xem điều kiện thực tế. Bản đồ nội bộ chưa có dữ liệu giao thông trực tiếp và chưa xét đường một chiều, đường cấm.


## Vận hành danh bạ trên Firebase

40 điểm bổ sung được lọc từ lớp POI OpenStreetMap của OpenFreeMap. Nhãn gần đường là ước tính theo đoạn đường có tên gần nhất, không phải địa chỉ chính xác. Dữ liệu địa lý dẫn xuất dùng giấy phép ODbL. Người dùng có thể gửi cập nhật trong chi tiết địa điểm. Xem Quản trị → Chờ duyệt để đối chiếu góp ý, quán mới và yêu cầu quản lý. Chủ quán cập nhật ảnh, menu, ưu đãi có hạn và phản hồi khách trong Tài khoản → Quản lý quán của tôi.

Mỗi tài khoản đã xác minh có một đánh giá đang chờ hoặc đã đăng cho mỗi quán. Quản trị viên và chủ quán của địa điểm không tham gia chấm điểm. Khách chỉ đính kèm hóa đơn đã che dữ liệu riêng tư trong mục riêng. Quản trị → Đánh giá yêu cầu đối chiếu ngày, mã đơn, quán, món, kiểm tra ảnh công khai, loại bỏ hóa đơn mờ hoặc trùng. Khi duyệt, giao dịch Firestore giữ mã băm SHA-256 của ảnh và bộ quán/ngày/mã đơn trong receipts, xóa yêu cầu và chỉ đăng nội dung công khai. Khi từ chối hay rút yêu cầu, ảnh hóa đơn bị xóa. Đánh giá bị ẩn và tài khoản bị khóa không được tính điểm. Chỉ điểm tiêu chí đầu tiên của lượt có uống cà phê được tính vào thanh vị. Quy trình thủ công không xác nhận được mọi trường hợp giả mạo hay nhiều tài khoản.

Quản trị → Google Places hỗ trợ tra cứu thủ công theo tên trong khung địa lý của thành phố. Cần bật thanh toán, Maps JavaScript API và Places API (New), đặt hạn mức và dùng khóa trình duyệt riêng giới hạn hai API và tên miền GitHub Pages. Nhập khóa ở trang quản trị, đối chiếu tên và địa chỉ trước khi liên kết. Chỉ Place ID được lưu để mở Google Maps, không chép nội dung Google lên bản đồ OSM. Không đưa khóa riêng của máy chủ vào trình duyệt. Tham khảo [Google Maps Platform](https://developers.google.com/maps/documentation/javascript/usage-and-billing).

## Quản trị và đăng nhập Facebook

- Quản trị → Tổng quan hiển thị biểu đồ lượt xem và tìm kiếm theo ngày, chọn 7, 30 hoặc 90 ngày. Truy vấn giới hạn 5.000 sự kiện gần nhất. Các số tổng hợp cũ dùng 1.000 sự kiện gần nhất.
- Quản trị → Quán → Ảnh và Quán của tôi → Quản lý ảnh cho phép sắp xếp, chọn ảnh đại diện, xóa khỏi bộ ảnh và thêm ảnh. Ảnh tải lên hiện được nén và lưu trong tài liệu Firestore, giới hạn kích thước tài liệu vẫn áp dụng.
- Nút Facebook đã tích hợp với Firebase Authentication. Để sử dụng, quản trị viên cần tạo ứng dụng tại Meta for Developers, thêm OAuth redirect URI `https://taynguyenloco-bmt-667.firebaseapp.com/__/auth/handler`, rồi nhập App ID và App Secret trong Firebase Console → Authentication → Sign-in method → Facebook. Chỉ nhập App Secret trong bảng điều khiển, tránh lưu vào mã nguồn. Kiểm tra chế độ và quyền của ứng dụng Meta trước khi mở cho công chúng. Xem [hướng dẫn Firebase](https://firebase.google.com/docs/auth/web/facebook-login).
- Firebase Storage yêu cầu gói Blaze theo [thông báo của Firebase](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024). Dự án hiện dùng Firestore cho ảnh. Việc bật thanh toán và chuyển ảnh sang bucket cần được cấu hình riêng.
- Giờ mở cửa của 10 quán bổ sung được đối chiếu từ trang nguồn tại từng địa điểm trên ToiDiDau. Hai quán có lịch nhiều khung giờ vẫn để chưa rõ giờ vì mô hình hiện chỉ hỗ trợ một khung giờ mỗi ngày.
