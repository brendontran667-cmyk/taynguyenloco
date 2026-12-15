import { env } from "cloudflare:workers";
import { identity } from "../data/route";
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id || !/^([a-f0-9-]{36})$/.test(id))
    return new Response(null, { status: 404 });
  const image = await env.BUCKET!.get("photos/" + id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.body as unknown as ReadableStream, {
    headers: {
      "Content-Type": "image/jpeg",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public,max-age=86400",
    },
  });
}
export async function POST(req: Request) {
  const u = await identity();
  if (
    !u ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (await env
      .DB!.prepare("SELECT id FROM entries WHERE id=?")
      .bind("block:" + u.id)
      .first())
  )
    return new Response(null, { status: 403 });
  if (
    req.headers.get("Content-Type") !== "image/jpeg" ||
    Number(req.headers.get("Content-Length")) > 4000000
  )
    return new Response(null, { status: 400 });
  const buf = new Uint8Array(await req.arrayBuffer());
  if (
    buf.length > 4000000 ||
    buf[0] !== 255 ||
    buf[1] !== 216 ||
    buf[2] !== 255
  )
    return new Response(null, { status: 400 });
  const id = crypto.randomUUID();
  await env.BUCKET!.put("photos/" + id, buf, {
    customMetadata: { author: u.id },
  });
  return Response.json("/api/photo?id=" + id);
}
