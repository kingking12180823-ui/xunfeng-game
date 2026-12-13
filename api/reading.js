// 流年卡斷語：規則只在伺服器端，前端只拿到「這一組生日」的結果，拿不到規則表（反蒸餾）。
// POST {pillars:[年柱,月柱,日柱,時柱|null], sex:"m"|"f"} → {ok,o}
const RD = require("./_reading-lib.js");
let redis;
try { ({ redis } = require("./_redis.js")); } catch (e) { redis = null; }

const ip = (req) => String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "0";

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  if (typeof req.body === "string") { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { /* fallthrough */ } }
  return new Promise((ok) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { ok({}); } }); });
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  // 次數限制：同一 IP 每小時最多 60 次（Redis 不在時退回不限制，不擋正常使用）
  try {
    if (redis) {
      const k = "xf:rl:reading:" + ip(req);
      const [n] = await redis([["INCR", k]]);
      if (Number(n) === 1) await redis([["EXPIRE", k, "3600"]]);
      if (Number(n) > 60) { res.status(429).json({ ok: false, reason: "rate" }); return; }
    }
  } catch (e) { /* 限流失敗不影響正常功能 */ }
  const body = await readBody(req);
  const pillars = body && body.pillars;
  const sex = body && body.sex;
  if (!Array.isArray(pillars) || pillars.length < 3) { res.status(400).json({ ok: false, reason: "bad" }); return; }
  try {
    const o = RD.read(pillars, sex);
    res.status(200).json({ ok: true, o });
  } catch (e) {
    res.status(500).json({ ok: false, reason: String((e && e.message) || e) });
  }
};
