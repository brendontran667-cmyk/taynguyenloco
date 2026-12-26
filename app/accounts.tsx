import { region } from "./region";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { Taste } from "./taste";
import { useDesign } from "./design";
import { useState } from "react";
import {
  login,
  googleLogin,
  facebookLogin,
  verify,
  refreshVerification,
} from "./cloud";
import { useApp, Modal, Stars } from "./store";
export function GoogleButton({ compact = false }: { compact?: boolean } = {}) {
  const a = useApp(),
    [busy, set] = useState(false);
  return (
    <button
      type="button"
      className="outline"
      disabled={busy}
      onClick={async () => {
        set(true);
        try {
          await googleLogin();
          if (a.panel?.key === "admin" || location.hash === "#admin") {
            location.hash = "admin";
            location.reload();
          } else {
            a.reset();
            a.toast("Đã đăng nhập bằng Google.");
          }
        } catch (err) {
          const code = (err as { code: string }).code;
          a.toast(
            code === "auth/popup-blocked"
              ? "Hãy cho phép cửa sổ bật lên rồi thử lại."
              : code === "auth/popup-closed-by-user"
                ? "Bạn đã đóng cửa sổ Google."
                : "Chưa đăng nhập được bằng Google. Hãy thử lại trong Chrome hoặc Safari.",
          );
        } finally {
          set(false);
        }
      }}
    >
      <span aria-hidden="true" className="providerGoogle">
        G
      </span>
      {busy ? "Đang kết nối…" : compact ? "Google" : "Tiếp tục với Google"}
    </button>
  );
}
export function FacebookButton({
  compact = false,
}: { compact?: boolean } = {}) {
  const a = useApp();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await facebookLogin();
          if (a.panel?.key === "admin" || location.hash === "#admin") {
            location.hash = "admin";
            location.reload();
          } else {
            a.reset();
            a.toast("Đã đăng nhập Facebook.");
          }
        } catch (error) {
          const code = (error as { code?: string }).code;
          a.toast(
            code === "auth/operation-not-allowed"
              ? "Đăng nhập Facebook chưa được quản trị viên kích hoạt."
              : code === "auth/account-exists-with-different-credential"
                ? "Email đã dùng phương thức khác. Hãy đăng nhập bằng phương thức ban đầu."
                : code === "auth/popup-closed-by-user"
                  ? "Bạn đã đóng cửa sổ Facebook."
                  : "Chưa đăng nhập được bằng Facebook.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <span aria-hidden="true" className="providerFacebook">
        f
      </span>
      {busy ? "Đang kết nối…" : compact ? "Facebook" : "Tiếp tục với Facebook"}
    </button>
  );
}
export function Verification() {
  const a = useApp(),
    [busy, set] = useState(false),
    [message, show] = useState("");
  async function update(send: boolean) {
    set(true);
    try {
      if (await refreshVerification()) {
        location.reload();
        return;
      }
      if (!send) {
        show(
          "Email vẫn chưa được xác minh. Hãy mở liên kết trong thư mới nhất hoặc tiếp tục với Google.",
        );
        return;
      }
      await verify();
      show(
        "Đã gửi thư mới. Hãy mở liên kết trong thư mới nhất, sau đó quay lại đây và chọn Kiểm tra xác minh.",
      );
    } catch (err) {
      show(
        (err as { code: string }).code === "auth/too-many-requests"
          ? "Firebase đang giới hạn số lần gửi. Hãy thử lại sau hoặc dùng Google."
          : "Không thể kết nối. Hãy đăng nhập lại rồi thử tiếp.",
      );
    } finally {
      set(false);
    }
  }
  return (
    <div className="stack">
      <p>
        Chọn Google với cùng địa chỉ Gmail đã đăng ký, hoặc mở liên kết xác minh
        trong thư mới nhất.
      </p>
      <GoogleButton />
      <button className="outline" disabled={busy} onClick={() => update(false)}>
        Kiểm tra xác minh
      </button>
      <button className="text" disabled={busy} onClick={() => update(true)}>
        Gửi lại thư xác minh
      </button>
      {message && (
        <p role="status" className="note">
          {message}
        </p>
      )}
    </div>
  );
}
export function Login() {
  const a = useApp(),
    [mode, switchMode] = useState("login"),
    [visible, reveal] = useState(false),
    [email, updateEmail] = useState(""),
    [busy, wait] = useState(false);
  function set(value: string) {
    reveal(false);
    switchMode(value);
  }
  const modes = {
    login: "Đăng nhập",
    register: "Đăng ký",
    reset: "Quên mật khẩu",
  };
  return (
    <Modal scenery title={modes[mode as keyof typeof modes]}>
      <div className="authSwitch" role="group" aria-label="Tài khoản">
        {(["login", "register"] as const).map((key) => (
          <button
            key={key}
            disabled={busy}
            aria-pressed={key === mode}
            onClick={() => set(key)}
          >
            {modes[key]}
          </button>
        ))}
      </div>
      <form
        className="stack authForm"
        key={mode}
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
        {mode === "reset" && (
          <p>Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>
        )}
        {mode === "register" && (
          <label>
            Tên hiển thị
            <span className="fieldIcon">
              <UserRound />
              <input
                name="name"
                autoComplete="nickname"
                placeholder="Tên bạn muốn mọi người thấy"
                required
                maxLength={55}
                pattern=".*\S.*"
              />
            </span>
          </label>
        )}
        <label>
          Email
          <span className="fieldIcon">
            <Mail />
            <input
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ban@example.com"
              value={email}
              onChange={(e) => updateEmail(e.target.value)}
              required
            />
          </span>
        </label>
        {mode !== "reset" && (
          <div className="secretField">
            <label htmlFor="memberPassword">Mật khẩu</label>
            {mode === "login" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => set("reset")}
              >
                Quên mật khẩu?
              </button>
            )}
            <div className="fieldIcon">
              <LockKeyhole />
              <input
                id="memberPassword"
                name="password"
                type={visible ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder={
                  mode === "login" ? "Nhập mật khẩu" : "Tối thiểu 6 ký tự"
                }
              />
              <button
                type="button"
                aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => reveal(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
        )}
        <button className="solid" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="spinning" /> Đang xử lý…
            </>
          ) : (
            <>
              {mode === "reset"
                ? "Gửi email đặt lại mật khẩu"
                : mode === "login"
                  ? "Đăng nhập"
                  : "Tạo tài khoản"}
              <ArrowRight />
            </>
          )}
        </button>
        {mode !== "reset" && (
          <>
            <span className="orLine">hoặc tiếp tục với</span>
            <div className="providers">
              <GoogleButton compact />
              <FacebookButton compact />
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
export function Ranking() {
  const a = useApp(),
    [category, set] = useState("Điểm cao"),
    popular = category === "Phổ biến",
    taste = category === "Vị cà phê";
  const minimum = Number(useDesign().minimum);
  const rows = a.cafes
    .filter(
      (c) =>
        (taste ? c.tasteCount || 0 : c.count) >= minimum &&
        (taste ||
          popular ||
          category === "Điểm cao" ||
          c.tags.includes(category)),
    )
    .sort((x, y) =>
      taste
        ? (y.taste || 0) - (x.taste || 0) ||
          (y.tasteCount || 0) - (x.tasteCount || 0)
        : popular
          ? y.count - x.count
          : y.rating - x.rating || y.count - x.count,
    )
    .slice(0, 10);
  return (
    <Modal title={"Top quán " + region.city}>
      <div className="stack">
        <div className="line wrap">
          {[
            "Điểm cao",
            "Vị cà phê",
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
          Từ {minimum} lượt đã đối chiếu hóa đơn trên Lô Cồ.{" "}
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
              <Taste c={c} />
            </div>
            <Stars n={taste ? c.taste || 0 : c.rating} />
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
