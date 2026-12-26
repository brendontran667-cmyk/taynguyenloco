import { dist, type Cafe } from "./model";
export const gpsNotice =
  "Mỗi lần đăng sẽ check-in công khai tại quán. Vị trí làm tròn chỉ dùng để kiểm tra, không hiển thị công khai. Ứng dụng sẽ yêu cầu xóa vị trí sau khi ghi.";
export const missingPin =
  "Chưa thể check-in GPS vì tọa độ quán chưa được xác nhận. Bạn vẫn có thể đánh dấu Đã ghé.";
export class LocationError extends Error {}
export function validateFix(c: Cafe, p: GeolocationPosition, now = Date.now()) {
  if (c.approx !== false) throw new LocationError(missingPin);
  const { latitude, longitude, accuracy } = p.coords;
  const lat = +latitude.toFixed(4),
    lng = +longitude.toFixed(4);
  if (
    !Number.isFinite(p.timestamp) ||
    now - p.timestamp > 30000 ||
    p.timestamp > now + 5000
  )
    throw new LocationError(
      "Vị trí đã cũ. Hãy kiểm tra giờ thiết bị rồi thử lại.",
    );
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180 ||
    !(accuracy > 0 && accuracy <= 30)
  )
    throw new LocationError(
      "Sai số cần tối đa 30 m. Hãy bật vị trí chính xác hoặc đến gần cửa sổ rồi thử lại.",
    );
  const meters = dist(c, { lat, lng }) * 1000;
  if (!Number.isFinite(meters) || meters + accuracy > 75)
    throw new LocationError(
      "Bạn chưa ở đủ gần điểm quán. Hãy đến gần hơn rồi thử lại (75 m tính cả sai số).",
    );
  return { lat, lng, accuracy, at: Math.floor(p.timestamp) };
}
export async function locateForPost(c?: Cafe) {
  if (!c || c.approx !== false) throw new LocationError(missingPin);
  if (!window.isSecureContext || !navigator.geolocation)
    throw new LocationError(
      "Cần trình duyệt có hỗ trợ định vị và kết nối HTTPS.",
    );
  const fix = await new Promise<GeolocationPosition>((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      resolve,
      (e) =>
        reject(
          new LocationError(
            e.code === 1
              ? "Hãy cho phép truy cập vị trí trong cài đặt trang web rồi thử lại."
              : e.code === 3
                ? "Định vị quá thời gian. Hãy thử lại."
                : "Chưa lấy được vị trí. Kiểm tra GPS và thử lại.",
          ),
        ),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    ),
  );
  return validateFix(c, fix);
}
