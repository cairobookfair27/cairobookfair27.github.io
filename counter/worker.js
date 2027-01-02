/* عدّاد زوار «بوصلة المعرض» (Cloudflare Worker + Durable Object بـSQLite).
   الخصوصية (قرار عمر 2-1-2027):
   - العدّ بالجهاز مش بالـIP: الموقع بيبعت كود عشوائي (32 حرف hex) متخزّن على الموبايل بس، ومالوش أي علاقة بالشخص.
   - الكود ده مابيقراش ولا بيخزّن الـIP ولا User-Agent ولا Referer ولا أي هيدر تاني، ولا بيكتب logs.
   - بيتخزّن بس: بصمة SHA-256 للكود العشوائي (مش الكود نفسه)، ويوم أول ظهور، ووقت آخر إشارة (عشان «فاتح دلوقتي»).
   - بيقبل الطلبات من الموقع بس (ALLOWED).
   الطلبات:
   POST /hit   {"id":"<32 hex>"}  → بيسجّل الجهاز (أول مرة بيزوّد الإجمالي) ويحدّث «فاتح دلوقتي»، وبيرجّع الأرقام
   GET  /stats                    → {"total":N,"live":M}
   «فاتح دلوقتي» = الأجهزة اللي بعتت إشارة في آخر LIVE_MS (الموقع بيبعت كل دقيقة والصفحة مفتوحة قدام الزائر). */

const ALLOWED = ["https://cairobookfair27.github.io"];
const LIVE_MS = 150 * 1000;
const ID_RX = /^[0-9a-f]{32}$/;

function cors(origin) {
  const h = { "Vary": "Origin", "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  if (ALLOWED.includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "Content-Type";
    h["Access-Control-Max-Age"] = "86400";
  }
  return h;
}
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: cors(origin) });

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("cibf27:" + s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
    if (!ALLOWED.includes(origin)) return json({ error: "forbidden" }, 403, origin);
    const stub = env.COUNTER.get(env.COUNTER.idFromName("main"));
    if (url.pathname === "/stats" && request.method === "GET") return json(await stub.stats(), 200, origin);
    if (url.pathname === "/hit" && request.method === "POST") {
      const len = +(request.headers.get("Content-Length") || 0);
      if (len > 200) return json({ error: "too large" }, 413, origin);
      let body; try { body = JSON.parse((await request.text()).slice(0, 200)); } catch { return json({ error: "bad json" }, 400, origin); }
      const id = body && typeof body.id === "string" ? body.id.toLowerCase() : "";
      if (!ID_RX.test(id)) return json({ error: "bad id" }, 400, origin);
      return json(await stub.hit(await sha(id)), 200, origin);
    }
    return json({ error: "not found" }, 404, origin);
  }
};

import { DurableObject } from "cloudflare:workers";

export class Counter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS dev(h TEXT PRIMARY KEY, first INTEGER NOT NULL, last INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS dev_last ON dev(last);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v INTEGER NOT NULL);
      INSERT OR IGNORE INTO meta(k, v) VALUES ('total', 0);`);
  }
  counts(now) {
    const total = this.sql.exec("SELECT v FROM meta WHERE k='total'").one().v;
    const live = this.sql.exec("SELECT COUNT(*) AS n FROM dev WHERE last > ?", now - LIVE_MS).one().n;
    return { total, live };
  }
  async hit(h) {
    const now = Date.now();
    const had = this.sql.exec("SELECT 1 AS x FROM dev WHERE h = ?", h).toArray().length > 0;
    if (had) this.sql.exec("UPDATE dev SET last = ? WHERE h = ?", now, h);
    else {
      this.sql.exec("INSERT INTO dev(h, first, last) VALUES (?, ?, ?)", h, Math.floor(now / 864e5) * 864e5, now);
      this.sql.exec("UPDATE meta SET v = v + 1 WHERE k = 'total'");
    }
    return this.counts(now);
  }
  async stats() { return this.counts(Date.now()); }
}
