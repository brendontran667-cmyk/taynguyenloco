import { useDesign } from "./design";
import { useState } from "react";
import { login } from "./cloud";
import { useApp, Modal, Stars } from "./store";
export function Login() {
  const a = useApp(),
    [mode, set] = useState("login"),
    [busy, wait] = useState(false);
  const modes = {
    login: "Đăng nhập",
    register: "Đăng ký",
    reset: "Quên mật khẩu",
  };
  return (
    <Modal title={modes[mode as keyof typeof modes]}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            field = (k: string) => String(f.get(k) || "");
          wait(true);
          try {
            await login(
              field("email").trim(),
              field("password"),
              field("name").trim(),
              mode,
            );
            if (mode === "reset") {
              set("login");
              a.toast(
                "Nếu tài khoản tồn tại, hãy kiểm tra email để đặt lại mật khẩu.",
              );
              return;
            }
            a.reset();
            if (mode === "register")
              a.toast("Hãy mở thư xác minh email, sau đó đăng nhập lại.");
            else if (location.hash === "#admin") a.push("admin");
          } catch (err) {
            if (err instanceof Error && err.message === "verification") {
              a.reset();
              a.toast(
                "Đã tạo tài khoản. Hãy gửi lại thư xác minh trong Tài khoản.",
              );
              return;
            }
            const code = (err as { code: string }).code;
            a.toast(
              code === "auth/email-already-in-use"
                ? "Email đã đăng ký. Hãy đăng nhập."
                : code === "auth/too-many-requests"
                  ? "Vui lòng thử lại sau."
                  : "Chưa hoàn tất. Hãy kiểm tra email, mật khẩu và kết nối.",
            );
          } finally {
            wait(false);
          }
        }}
      >
        {mode === "register" && (
          <label>
            Tên hiển thị
            <input name="name" required maxLength={55} pattern=".*\S.*" />
          </label>
        )}
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        {mode !== "reset" && (
          <label>
            Mật khẩu
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder="Tối thiểu 6 ký tự"
            />
          </label>
        )}
        <button className="solid" disabled={busy}>
          {busy
            ? "Đang xử lý…"
            : mode === "reset"
              ? "Gửi email đặt lại mật khẩu"
              : mode === "login"
                ? "Đăng nhập"
                : "Tạo tài khoản"}
        </button>
        <div className="between">
          {Object.entries(modes).map(
            ([key, label]) =>
              key !== mode && (
                <button
                  type="button"
                  className="text"
                  key={key}
                  onClick={() => set(key)}
                >
                  {label}
                </button>
              ),
          )}
        </div>
      </form>
    </Modal>
  );
}
export function Ranking() {
  const a = useApp(),
    [category, set] = useState("Điểm cao"),
    popular = category === "Phổ biến";
  const minimum = Number(useDesign().minimum);
  const rows = a.cafes
    .filter(
      (c) =>
        c.count >= minimum &&
        (popular || category === "Điểm cao" || c.tags.includes(category)),
    )
    .sort((x, y) =>
      popular ? y.count - x.count : y.rating - x.rating || y.count - x.count,
    )
    .slice(0, 10);
  return (
    <Modal title="Top quán Buôn Ma Thuột">
      <div className="stack">
        <div className="line wrap">
          {[
            "Điểm cao",
            "Phổ biến",
            "Sân vườn",
            "Làm việc",
            "Hẹn hò",
            "Chụp ảnh",
          ].map((x) => (
            <button
              key={x}
              className={"chip " + (category === x ? "chosen" : "")}
              onClick={() => set(x)}
            >
              {x}
            </button>
          ))}
        </div>
        <small>
          Từ {minimum} đánh giá trên trang và nguồn tham khảo.{" "}
          {popular
            ? "Xếp theo số lượt đánh giá."
            : "Xếp theo điểm trung bình, ưu tiên nhiều lượt hơn khi bằng điểm."}
        </small>
        {rows.map((c, i) => (
          <button
            key={c.id}
            className="ranking"
            onClick={() => a.details(c.id)}
          >
            <strong>{i + 1}</strong>
            <img src={c.photos?.[0] || "/hills.svg"} alt="" />
            <div>
              <b>{c.name}</b>
              <p>{c.count.toLocaleString("vi")} đánh giá</p>
            </div>
            <Stars n={c.rating} />
          </button>
        ))}
        {!rows.length && <p>Chưa có quán đủ số lượt đánh giá.</p>}
      </div>
    </Modal>
  );
}

export function Legacy() {
  const a = useApp(),
    [busy, setBusy] = useState(false);
  async function migrate(download: boolean) {
    setBusy(true);
    try {
      const { localData } = await import("./device");
      const data = await localData();
      if (!data.entries.length)
        return a.toast("Không tìm thấy dữ liệu cũ trong trình duyệt này.");
      if (download) {
        const el = document.createElement("a");
        el.href = URL.createObjectURL(
          new Blob([JSON.stringify(data)], { type: "application/json" }),
        );
        el.download = "lo-co-ban-sao.json";
        el.click();
        setTimeout(() => URL.revokeObjectURL(el.href), 5000);
        return;
      }
      let n = 0;
      for (const e of data.entries) {
        if (
          ["favorite", "visited"].includes(e.kind) &&
          a.find(e.ref) &&
          !a.has(e.kind, e.ref)
        ) {
          if (!(await a.post(e.kind, e.ref, true))) return;
          n++;
        }
        if (
          ["tour", "collection"].includes(e.kind) &&
          e.body.ids.every((id: string) => a.find(id)) &&
          !a
            .mine(e.kind)
            .some(
              (x) =>
                x.body.title === e.body.title &&
                JSON.stringify(x.body.ids) === JSON.stringify(e.body.ids),
            )
        ) {
          if (!(await a.post(e.kind, "", { ...e.body, shared: false }))) return;
          n++;
        }
      }
      a.toast("Đã nhập " + n + " mục riêng tư.");
    } catch {
      a.toast("Không đọc được dữ liệu cũ.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <details>
      <summary>Dữ liệu phiên bản cũ</summary>
      <p>
        Nhập quán đã lưu, đã ghé, hành trình và bộ sưu tập chỉ chứa quán trong
        danh bạ. Nhận xét, ảnh và quán cá nhân vẫn nằm trên máy.
      </p>
      <div className="line wrap">
        <button disabled={busy} onClick={() => migrate(false)}>
          Nhập vào tài khoản
        </button>
        <button disabled={busy} onClick={() => migrate(true)}>
          Tải bản sao đầy đủ
        </button>
      </div>
    </details>
  );
}
