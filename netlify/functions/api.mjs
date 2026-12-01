import { getStore } from "@netlify/blobs";
import crypto from "node:crypto";

const json = (d, s = 200) =>
  new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const key = () => crypto.createHash("sha256").update("sdn-bt:" + (process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD)).digest();
const hmac = (p) => crypto.createHmac("sha256", key()).update(p).digest("hex");
const safeEq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();

function authed(req) {
  const [exp, sig] = (req.headers.get("authorization") || "").replace("Bearer ", "").split(".");
  return !!exp && !!sig && safeEq(sig, hmac(exp)) && Number(exp) > Date.now();
}

export default async (req) => {
  if (!process.env.ADMIN_PASSWORD) return json({ error: "ADMIN_PASSWORD belum diatur di Netlify" }, 500);
  const path = new URL(req.url).pathname.replace(/^\/api\//, "");
  const db = getStore({ name: "sekolah", consistency: "strong" });
  const imgs = getStore("gambar");

  // ---- Publik ----
  if (path === "news" && req.method === "GET") return json((await db.get("news", { type: "json" })) ?? null);
  if (path === "gallery" && req.method === "GET") return json((await db.get("gallery", { type: "json" })) ?? null);

  if (path.startsWith("img/") && req.method === "GET") {
    const id = path.slice(4);
    if (!/^[a-f0-9-]{36}$/.test(id)) return json({ error: "Tidak valid" }, 400);
    const r = await imgs.getWithMetadata(id, { type: "arrayBuffer" });
    if (!r) return json({ error: "Tidak ditemukan" }, 404);
    return new Response(r.data, { headers: { "content-type": r.metadata?.type || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" } });
  }

  // ---- Login ----
  if (path === "login" && req.method === "POST") {
    const { password } = await req.json().catch(() => ({}));
    if (!crypto.timingSafeEqual(sha(password || ""), sha(process.env.ADMIN_PASSWORD))) {
      await new Promise((r) => setTimeout(r, 1200));
      return json({ error: "Kata sandi salah" }, 401);
    }
    const exp = String(Date.now() + 12 * 3600 * 1000);
    return json({ token: exp + "." + hmac(exp) });
  }

  // ---- Khusus admin ----
  if (!authed(req)) return json({ error: "Sesi habis, silakan masuk lagi" }, 401);

  if (path === "news" && req.method === "PUT") {
    const { items } = await req.json().catch(() => ({}));
    if (!Array.isArray(items) || items.length > 500) return json({ error: "Data tidak valid" }, 400);
    await db.setJSON("news", items);
    return json({ ok: true });
  }

  if (path === "gallery" && req.method === "PUT") {
    const { items } = await req.json().catch(() => ({}));
    if (!Array.isArray(items) || items.length > 200) return json({ error: "Data tidak valid" }, 400);
    const cats = ["Kegiatan Belajar", "Ekstrakurikuler", "Prestasi", "Acara Sekolah"];
    const clean = [];
    for (const g of items) {
      if (!g || !/^\/api\/img\/[a-f0-9-]{36}$/.test(g.image || "")) return json({ error: "Alamat gambar tidak valid" }, 400);
      clean.push({
        id: Number(g.id) || Date.now(),
        title: String(g.title ?? "").slice(0, 100),
        category: cats.includes(g.category) ? g.category : "Acara Sekolah",
        desc: String(g.desc ?? "").slice(0, 250),
        image: g.image,
      });
    }
    await db.setJSON("gallery", clean);
    return json({ ok: true });
  }

  if (path.startsWith("img/") && req.method === "DELETE") {
    const id = path.slice(4);
    if (!/^[a-f0-9-]{36}$/.test(id)) return json({ error: "Tidak valid" }, 400);
    await imgs.delete(id);
    return json({ ok: true });
  }

  if (path === "img" && req.method === "POST") {
    const { data } = await req.json().catch(() => ({}));
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data || "");
    if (!m) return json({ error: "Format gambar harus JPG, PNG, atau WebP" }, 400);
    const buf = Buffer.from(m[2], "base64");
    if (buf.length > 3 * 1024 * 1024) return json({ error: "Gambar terlalu besar (maks 3 MB)" }, 413);
    const id = crypto.randomUUID();
    await imgs.set(id, buf, { metadata: { type: m[1] } });
    return json({ url: "/api/img/" + id });
  }

  return json({ error: "Tidak ditemukan" }, 404);
};

export const config = { path: "/api/*" };
