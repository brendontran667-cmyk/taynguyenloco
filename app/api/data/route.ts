import { env } from "cloudflare:workers";
import { z } from "zod";
import { getChatGPTUser } from "../../chatgpt-auth";
import type { Entry, User } from "../../model";
import { places } from "../../places";

export const dynamic = "force-dynamic";
const str = (n: number) => z.string().trim().min(1).max(n);
const key = str(150).regex(/^[a-z0-9_:-]+$/i);
const photo = str(190).regex(/^\/(api\/photo\?id=[0-9a-f-]+|cafes\/[\w.-]+)$/);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const ids = z.array(key).max(100);
const group = z.object({
  title: str(90),
  ids,
  times: z.array(time).max(10),
  shared: z.boolean(),
});
const cafe = z
  .object({
    name: str(100),
    short: str(50),
    address: str(160),
    area: str(60),
    lat: z.number().min(12.59).max(12.76),
    lng: z.number().min(107.98).max(108.14),
    approx: z.boolean(),
    min: z.number().nonnegative().max(10000),
    max: z.number().nonnegative().max(10000),
    open: time,
    close: time,
    description: z.string().max(2000),
    links: z.array(z.string().url().startsWith("https://").max(350)).max(5),
    photos: z.array(photo).max(15),
    tags: z.array(str(60)).max(60),
    drinks: z.array(str(70)).max(15),
  })
  .refine((c) => c.max >= c.min);
const ok = (r: unknown) =>
  Response.json(r, { headers: { "Cache-Control": "private, no-store" } });
const error = (text: string, status = 403) =>
  Response.json({ error: text }, { status });
const sql = (s: string, ...args: (string | number)[]) =>
  env.DB!.prepare(s).bind(...args);
const read = async (id: string) => {
  const e = await sql("SELECT * FROM entries WHERE id=?", id).first<Entry>();
  return e ? { ...e, body: JSON.parse(e.body) } : null;
};
export async function identity(): Promise<User | null> {
  const u = await getChatGPTUser();
  if (!u) return null;
  const id = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(u.userId)),
    ),
  )
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
  const admin =
    !!env.ADMIN_EMAIL &&
    u.email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
  return { id, name: u.fullName || "Bạn cà phê " + id.slice(0, 4), admin };
}
async function snapshot(me: User | null) {
  const { results } = await sql(
    `SELECT * FROM entries WHERE
  kind IN ('profile','cafe','deleted','feature','category','review','like','response','check','owner','follow','hidden')
  OR author=? OR (kind IN ('collection','tour') AND json_extract(body,'$.shared')=1)
  OR (?=1 AND kind IN ('submission','claim','report','block'))
  ORDER BY created DESC`,
    me?.id || "",
    me?.admin ? 1 : 0,
  ).all<Entry>();
  const entries = results.map((r) => ({ ...r, body: JSON.parse(r.body) }));
  const removed = new Set(
    entries.filter((e) => e.kind === "hidden").map((e) => e.ref),
  );
  const stats = me?.admin
    ? (await sql("SELECT * FROM metrics ORDER BY hits DESC LIMIT 2000").all())
        .results
    : [];
  return ok({
    me,
    entries: entries.filter(
      (e) =>
        me?.admin ||
        (!removed.has(e.id) && !removed.has(e.ref) && e.kind !== "hidden"),
    ),
    stats,
  });
}
export async function GET() {
  return snapshot(await identity());
}
export async function POST(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return error("Yêu cầu không hợp lệ.");
  const me = await identity();
  try {
    const {
      op,
      ref = "",
      body,
    } = z
      .object({
        op: str(26),
        ref: key.or(z.literal("")).optional(),
        body: z.unknown(),
      })
      .parse(await req.json());
    if (op === "metric") {
      const k = str(100)
        .regex(/^(view|search):./)
        .parse(body);
      await sql(
        "INSERT INTO metrics(key,hits) VALUES(?,1) ON CONFLICT(key) DO UPDATE SET hits=hits+1",
        k,
      ).run();
      return ok(true);
    }
    if (!me) return error("Vui lòng đăng nhập để tiếp tục.", 401);
    const { id: u, admin } = me;
    if (!admin && (await read("block:" + u)))
      return error("Tài khoản đã bị tạm khóa.");
    const set = (
      kind: string,
      body: unknown,
      ref = "",
      id: string = crypto.randomUUID(),
      author = u,
    ) =>
      sql(
        "INSERT OR REPLACE INTO entries (id,kind,author,ref,body,created) VALUES (?,?,?,?,?,?)",
        id,
        kind,
        author,
        ref,
        JSON.stringify(body),
        Date.now(),
      );
    const del = (id: string) => sql("DELETE FROM entries WHERE id=?", id);
    const no = () => error("Bạn không có quyền thực hiện thao tác này.");
    const save = (kind: string, data: unknown) =>
      set(kind, data, ref, kind + ":" + ref);
    const profile = await read("profile:" + u);
    const changes: D1PreparedStatement[] = [];
    const toggle = (kind: string, id = kind + ":" + u + ":" + ref) =>
      changes.push(
        z.boolean().parse(body) ? set(kind, true, ref, id) : del(id),
      );
    if (!profile && op !== "profile")
      changes.push(
        set("profile", { name: me.name, bio: "" }, "", "profile:" + u),
      );
    const item = ref ? await read(ref) : null;
    const isOwner = async (c: string) => (await read("owner:" + c))?.body === u;
    const existing = async (c: string) =>
      !!places.find((p) => p.id === c) || !!(await read("cafe:" + c));
    if (
      [
        "claim",
        "review",
        "check",
        "feature",
        "delete",
        "visited",
        "favorite",
      ].includes(op) &&
      !(await existing(ref))
    )
      return error("Không tìm thấy quán.", 404);
    switch (op) {
      case "profile":
        changes.push(
          set(
            "profile",
            z
              .object({ name: str(55), bio: z.string().trim().max(250) })
              .parse(body),
            "",
            "profile:" + u,
          ),
        );
        break;
      case "favorite":
      case "visited":
      case "check":
        toggle(op);
        break;
      case "follow":
        if (u === ref || !(await read("profile:" + ref))) return no();
        toggle(op);
        break;
      case "collection":
      case "tour": {
        if (ref && (!item || item.kind !== op || item.author !== u))
          return no();
        const g = group.parse(body);
        if (
          new Set(g.ids).size !== g.ids.length ||
          (op === "tour" &&
            (g.ids.length > 10 || g.ids.length !== g.times.length))
        )
          return error("Điểm dừng không hợp lệ.", 400);
        changes.push(set(op, g, "", ref || undefined));
        break;
      }
      case "remove":
        if (
          !item ||
          item.author !== u ||
          !["tour", "collection", "review", "claim", "submission"].includes(
            item.kind,
          )
        )
          return no();
        changes.push(del(ref));
        break;
      case "review":
        changes.push(
          set(
            op,
            z
              .object({
                scores: z.array(z.number().int().min(1).max(5)).length(5),
                text: str(2500),
                photos: z.array(photo).max(5),
              })
              .parse(body),
            ref,
          ),
        );
        break;
      case "like":
      case "report":
      case "response":
        if (!item || item.kind !== "review") return no();
        if (op === "like") toggle(op);
        if (op === "report")
          changes.push(
            set(op, str(500).parse(body), ref, "report:" + u + ":" + ref),
          );
        if (op === "response") {
          if (!(await isOwner(item.ref))) return no();
          changes.push(save(op, str(1300).parse(body)));
        }
        break;
      case "claim":
        changes.push(
          set(op, str(800).parse(body), ref, "claim:" + u + ":" + ref),
        );
        break;
      case "cafe":
      case "submission": {
        const data = cafe.parse(body);
        if (op === "submission") {
          changes.push(set(op, data));
          break;
        }
        if (!admin && (!ref || !(await isOwner(ref)))) return no();
        const id = ref || crypto.randomUUID();
        if (ref && !(await existing(id))) return no();
        changes.push(set(op, data, id, "cafe:" + id));
        break;
      }
      default: {
        if (!admin) return no();
        switch (op) {
          case "delete":
            changes.push(save("deleted", true));
            break;
          case "category":
            changes.push(
              set(
                "category",
                z.record(str(40), z.array(str(60)).max(60)).parse(body),
                "",
                "categories",
              ),
            );
            break;
          case "feature":
            changes.push(save(op, z.boolean().parse(body)));
            break;
          case "block":
            if (u === ref || !(await read("profile:" + ref))) return no();
            toggle(op, "block:" + ref);
            break;
          case "hidden":
            if (item?.kind !== "review") return no();
            toggle(op, "hidden:" + ref);
            changes.push(
              sql("DELETE FROM entries WHERE kind='report' AND ref=?", ref),
            );
            break;
          case "decide": {
            if (!item || !["submission", "report", "claim"].includes(item.kind))
              return no();
            if (z.boolean().parse(body)) {
              if (item.kind === "submission")
                changes.push(
                  set("cafe", item.body, ref, "cafe:" + ref, item.author),
                );
              if (item.kind === "claim")
                changes.push(
                  set("owner", item.author, item.ref, "owner:" + item.ref),
                );
            }
            changes.push(del(ref));
            break;
          }
          case "revoke":
            changes.push(del("owner:" + ref));
            break;
          default:
            return no();
        }
      }
    }
    await env.DB!.batch(changes);
    return snapshot(me);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return error("Vui lòng kiểm tra lại thông tin vừa nhập.", 400);
    throw e;
  }
}
