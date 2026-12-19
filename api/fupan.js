// 老師專用：複盤（存盤、記事、驗證）＋圓桌（四家規則比對、四個 AI 發言）
// 全部 POST，生日只在 body，不進網址；資料只存在 Upstash（不進公開 repo）
const crypto = require("crypto");
const { checkToken } = require("./_token.js");
const { isOwner } = require("./_owner.js");
const { redis } = require("./_redis.js");
const { compute, PROFILE0 } = require("./_liuyue.js");

const SECRET = () => (process.env.LINE_CHANNEL_SECRET || "").trim();
const AREAS = ["財富", "事業", "職場", "人際", "關係家庭", "健康"];
function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise(ok => { let s = ""; req.on("data", c => s += c); req.on("end", () => { try { ok(JSON.parse(s || "{}")) } catch (e) { ok({}) } }); });
}
const J = x => { try { return JSON.parse(x) } catch (e) { return null } };
const pick = (v, ok) => ok.includes(v) ? v : "";
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);

// 盤的輸入（與詳批頁相同欄位）
function inpOf(c, Y) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(c.b || "");
  if (!m || !/^[mf]$/.test(c.s || "")) throw new Error("input");
  return { y: +m[1], m: +m[2], d: +m[3], hour: c.h === "" || c.h == null ? null : Math.max(0, Math.min(23, +c.h)), minute: Math.max(0, Math.min(59, +(c.mi || 0))), sex: c.s,
    lon: c.lon !== undefined && c.lon !== "" && c.lon != null && isFinite(+c.lon) && +c.lon > 100 && +c.lon < 140 ? +c.lon : null, eot: c.eot === "1" || c.eot === true, place: clip(c.pl, 12), year: Math.max(1900, Math.min(2100, +Y || 2027)), st: { mar: pick(c.mar, ["已婚", "未婚", "離異", "喪偶"]), kid: pick(c.kid, ["有", "無"]), fa: pick(c.fa, ["健在", "已故"]), mo: pick(c.mo, ["健在", "已故"]) } };
}
const halfOf = (r, mi, half) => { const m = r.months[mi]; return half === "S" ? m.S : m.Z; };
const verdictOf = s => s >= 1 ? "好" : s > 0 ? "偏吉" : s === 0 ? "平" : s > -1.5 ? "偏糟" : "糟";
const sgn = v => v > 0.05 ? 1 : v < -0.05 ? -1 : 0;
const lean = H => H.plain && H.plain.R ? (H.plain.R.g > 50 ? 1 : H.plain.R.g < 50 ? -1 : 0) : sgn(H.v);

// 四家規則組合（近似；差異點寫在 note，讓老師看得出分歧從哪來）
const SCHOOLS = [
  { k: "老師", name: "風羿老師（現行裁定）", p: {}, note: "城牆、出干、調候、大運干支逐年消長、上下半月干支氣 7.5／2.5" },
  { k: "鄭", name: "鄭文堡", p: { wall: false, tiaohou: false, yun: "avg", mixS: 1, mixZ: 1 }, note: "外氣一律作用（不設城牆）、有出干、不論調候、大運十年平均、上半月只看天干、下半月只看地支" },
  { k: "胡", name: "胡一鳴", p: { yun: "half", mixS: 1, mixZ: 0.5 }, note: "城牆、出干、調候；大運干支各管五年；走天干時看天干，走地支時干支一起看" },
  { k: "黃", name: "黃冠寰", p: { wall: false, chugan: false, tiaohou: false, yun: "avg", mixS: 1, mixZ: 1 }, note: "外氣論命、不設城牆、不論出干與調候、大運平均、干支分論" },
  { k: "司", name: "司螢居士", p: { wall: false, chugan: false, yun: "half", mixS: 1, mixZ: 1 }, note: "並氣各自作用（不設城牆）、重調候、大運干支各占五年、干支分論" }
];
// 逐條切換：找出決定這個半月吉凶的規則
const TOGGLES = [
  ["城牆", { wall: false }], ["出干", { chugan: false }], ["調候", { tiaohou: false }],
  ["大運逐年消長（改十年平均）", { yun: "avg" }], ["干支氣 7.5／2.5（改純干／純支）", { mixS: 1, mixZ: 1 }]
];

function brief(H) {
  return { s: H.s, v: H.v, lean: lean(H), verdict: H.s === 0 ? (lean(H) > 0 ? "平偏吉" : lean(H) < 0 ? "平偏糟" : "平") : verdictOf(H.s), ratio: H.plain && H.plain.R ? `吉${H.plain.R.g}／凶${H.plain.R.x}` : "", head: H.plain ? H.plain.head : "",
    cats: (H.cats || []).map(c => ({ name: c.name, sym: c.sym, v: c.v })) };
}
function roundtable(c, Y, mi, half) {
  const inp = inpOf(c, Y);
  const base = compute(inp);
  const seats = SCHOOLS.map(sc => Object.assign({ k: sc.k, name: sc.name, note: sc.note }, brief(halfOf(sc.k === "老師" ? base : compute(inp, sc.p), mi, half))));
  const b0 = halfOf(base, mi, half);
  const keys = TOGGLES.map(([name, p]) => { const H = halfOf(compute(inp, p), mi, half); return { name, s: H.s, ratio: H.plain && H.plain.R ? `吉${H.plain.R.g}／凶${H.plain.R.x}` : "", flip: lean(H) !== lean(b0), delta: Math.round((H.v - b0.v) * 10) / 10 }; });
  const cnt = { 吉: seats.filter(x => x.lean > 0).length, 平: seats.filter(x => x.lean === 0).length, 凶: seats.filter(x => x.lean < 0).length };
  const flips = keys.filter(x => x.flip).map(x => x.name);
  const summary = `五席中 ${cnt.吉} 席偏吉、${cnt.凶} 席偏凶${cnt.平 ? "、" + cnt.平 + " 席持平" : ""}。` +
    (flips.length ? `決定這半月吉凶的關鍵規則：${flips.join("、")}（拿掉就翻轉）。` : "逐條拿掉任一規則，吉凶方向都不變，判斷穩定。") +
    ` 影響最大的是「${keys.slice().sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0].name}」。`;
  const m = base.months[mi];
  return { gz: m.gz, from: m.from, to: m.to, half, pillars: base.pillars, sex: inp.sex, age: inp.year - inp.y, yun: m.yun, seats, keys, summary,
    events: (b0.ev || []).filter(e => !e.external).slice(0, 6).map(e => e.core), ext: (b0.ev || []).filter(e => e.external).map(e => e.core) };
}

// ===== AI 圓桌：DeepSeek、GPT、Gemini、Claude（金鑰由老師自己貼在 Vercel 環境變數）=====
const T = (ms, p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("逾時")), ms))]);
async function postJSON(url, headers, body) {
  const r = await fetch(url, { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, headers), body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || ("HTTP " + r.status));
  return j;
}
const AIS = [
  { k: "DeepSeek", env: "DEEPSEEK_API_KEY", model: () => process.env.DEEPSEEK_MODEL || "deepseek-v4-pro",
    call: async (key, model, sys, user) => { const m = (await postJSON("https://api.deepseek.com/chat/completions", { Authorization: "Bearer " + key }, { model, messages: [{ role: "system", content: sys }, { role: "user", content: user }], max_tokens: 6000 })).choices[0].message; return (m.content || "").trim() || "（只有思考過程，沒有寫出結論）\n" + clip(m.reasoning_content, 1500); } },
  { k: "GPT", env: "OPENAI_API_KEY", model: () => process.env.OPENAI_MODEL || "gpt-6.1-sol",
    call: async (key, model, sys, user) => (await postJSON("https://api.openai.com/v1/chat/completions", { Authorization: "Bearer " + key }, { model, messages: [{ role: "system", content: sys }, { role: "user", content: user }], max_completion_tokens: 6000 })).choices[0].message.content },
  { k: "Gemini", env: "GEMINI_API_KEY", model: () => process.env.GEMINI_MODEL || "gemini-4-carbon",
    call: async (key, model, sys, user) => { const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, body = { systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: "user", parts: [{ text: user }] }], store: false, generationConfig: { thinkingConfig: { thinkingLevel: "LOW" } } }; let j; try { j = await postJSON(url, { "x-goog-api-key": key }, body); } catch (e) { if (!/thinking|INVALID_ARGUMENT|Unknown name/i.test(e.message)) throw e; delete body.generationConfig; j = await postJSON(url, { "x-goog-api-key": key }, body); } return ((j.candidates || [])[0] || {}).content.parts.map(p => p.text || "").join(""); } },
  { k: "Claude", env: "ANTHROPIC_API_KEY", model: () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    call: async (key, model, sys, user) => (await postJSON("https://api.anthropic.com/v1/messages", { "x-api-key": key, "anthropic-version": "2023-06-01" }, { model, max_tokens: 3000, system: sys, messages: [{ role: "user", content: user }] })).content.map(x => x.text || "").join("") }
];
const SYS = "你是八字命理研究者，熟悉司螢居士《八字泄天機》、胡一鳴、黃冠寰、鄭文堡（科學八字）四家論法，參加一場八字圓桌討論。用繁體中文回答，不超過 350 字。不要寫疾病名稱或醫療建議，健康只寫保養方向。必須給明確的吉凶比率（例如 吉60／凶40），不可以說好壞參半。不要使用 Markdown 或任何排版符號（不要用 * 、 # 、 ** ），條列請用「①②③」或「・」，純文字即可。";
function promptOf(R, actual) {
  return [`命盤：${R.pillars.join(" ")}（${R.sex === "f" ? "女" : "男"}命，${R.age} 歲）；大運 ${R.yun}`,
    `討論時段：${R.gz}月${R.half === "S" ? "上半月（以干氣為主）" : "下半月（以支氣為主）"}（國曆 ${R.from}～${R.to}）`,
    `系統（老師裁定版）的應事：\n- ${R.events.join("\n- ") || "（無）"}${R.ext.length ? "\n外氣：" + R.ext.join("；") : ""}`,
    `四家規則比對：\n${R.seats.map(x => `- ${x.name}：${x.verdict}（${x.ratio}）｜${x.note}`).join("\n")}`,
    `關鍵規則：${R.summary}`,
    actual ? `實際發生（老師複盤記錄）：${actual}` : "實際發生：尚未記錄",
    "請回答：① 你判這半月吉凶比率與理由（指出哪個十神受傷或得利）；② 你最贊成哪一家、哪條規則，為什麼；③ 若有實際發生的事，系統哪裡判對、哪裡判錯，建議怎麼修正規則。"].join("\n\n");
}
async function aiRound(R, actual, only) {
  const user = promptOf(R, actual);
  const out = await Promise.all(AIS.filter(a => !only || a.k === only).map(async a => {
    const key = (process.env[a.env] || "").trim(), model = a.model();
    if (!key) return { k: a.k, model, ok: false, text: `尚未設定金鑰（Vercel 環境變數 ${a.env}）` };
    try { return { k: a.k, model, ok: true, text: clip(await T(57000, a.call(key, model, SYS, user)), 3000) }; }
    catch (e) { return { k: a.k, model, ok: false, text: "呼叫失敗：" + clip(e.message || e, 200) }; }
  }));
  return out;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.status(405).json({ ok: false }); return; }
  const p = await readBody(req);
  const ok = checkToken(SECRET(), p.t, "teacher");
  if ((!ok || ok.expired) && !(await isOwner(req))) { res.status(403).json({ ok: false, reason: ok && ok.expired ? "expired" : "invalid" }); return; }
  try {
    const id = clip(p.id, 16).replace(/[^a-f0-9]/g, "");
    switch (p.op) {
      case "list": {
        const [h] = await redis([["HGETALL", "fp:charts"]]);
        const L = []; for (let i = 0; i < (h || []).length; i += 2) { const c = J(h[i + 1]); if (c) L.push({ id: c.id, name: c.name, s: c.s, b: c.b, h: c.h, mi: c.mi, lon: c.lon, eot: c.eot, pl: c.pl, mar: c.mar || "", kid: c.kid || "", fa: c.fa || "", mo: c.mo || "", t: c.t }); }
        L.sort((a, b) => (b.t || 0) - (a.t || 0));
        res.status(200).json({ ok: true, list: L }); return;
      }
      case "save": {
        inpOf(p, 2027);
        const nid = id || crypto.randomBytes(4).toString("hex");
        const c = { id: nid, name: clip(p.name, 20) || "未命名", b: p.b, h: p.h == null ? "" : String(p.h), mi: String(p.mi || 0), s: p.s, lon: p.lon || "", eot: p.eot ? "1" : "", pl: clip(p.pl, 12), mar: pick(p.mar, ["已婚", "未婚", "離異", "喪偶"]), kid: pick(p.kid, ["有", "無"]), fa: pick(p.fa, ["健在", "已故"]), mo: pick(p.mo, ["健在", "已故"]), t: Date.now() };
        await redis([["HSET", "fp:charts", nid, JSON.stringify(c)]]);
        res.status(200).json({ ok: true, id: nid }); return;
      }
      case "del": {
        await redis([["HDEL", "fp:charts", id], ["DEL", "fp:ev:" + id]]);
        res.status(200).json({ ok: true }); return;
      }
      case "events": {
        const [h] = await redis([["HGETALL", "fp:ev:" + id]]);
        const L = []; for (let i = 0; i < (h || []).length; i += 2) { const e = J(h[i + 1]); if (e) L.push(Object.assign({ key: h[i] }, e)); }
        res.status(200).json({ ok: true, list: L }); return;
      }
      case "addev": {
        const Y = Math.max(1900, Math.min(2100, +p.Y)), mi = Math.max(0, Math.min(11, +p.mi)), half = p.half === "Z" ? "Z" : "S";
        if (!AREAS.includes(p.area) || !/^[吉凶]$/.test(p.gx)) { res.status(400).json({ ok: false, reason: "input" }); return; }
        const key = `${Y}-${mi}-${half}-${p.area}`;
        await redis([["HSET", "fp:ev:" + id, key, JSON.stringify({ Y, mi, half, area: p.area, gx: p.gx, note: clip(p.note, 200), t: Date.now() })]]);
        res.status(200).json({ ok: true, key }); return;
      }
      case "delev": {
        await redis([["HDEL", "fp:ev:" + id, clip(p.key, 40)]]);
        res.status(200).json({ ok: true }); return;
      }
      case "verify": {
        // 用「現行規則」重算每一筆記事，判斷準不準（規則改了，準確率會跟著更新）
        const [hc] = await redis([["HGETALL", "fp:charts"]]);
        const charts = {}; for (let i = 0; i < (hc || []).length; i += 2) { const c = J(hc[i + 1]); if (c) charts[c.id] = c; }
        const ids = id ? [id] : Object.keys(charts);
        const evs = await redis(ids.map(x => ["HGETALL", "fp:ev:" + x]));
        const rows = [], per = {}, cache = {};
        ids.forEach((cid, k) => {
          const h = evs[k] || [], c = charts[cid]; if (!c) return;
          for (let i = 0; i < h.length; i += 2) {
            const e = J(h[i + 1]); if (!e) continue;
            const ck = cid + ":" + e.Y; if (!cache[ck]) cache[ck] = compute(inpOf(c, e.Y));
            const H = halfOf(cache[ck], e.mi, e.half), cat = (H.cats || []).find(x => x.name === e.area) || { v: 0, sym: "―", t: "" };
            const pred = sgn(cat.v), act = e.gx === "吉" ? 1 : -1;
            const mark = pred === act ? "準" : pred === 0 ? "部分" : "不準";
            rows.push({ id: cid, name: c.name, key: h[i], Y: e.Y, mi: e.mi, gz: cache[ck].months[e.mi].gz, half: e.half, area: e.area, gx: e.gx, note: e.note, sym: cat.sym, pv: cat.v, half_s: H.s, why: clip(cat.t, 160), mark });
            const a = per[e.area] = per[e.area] || { n: 0, hit: 0, part: 0 }; a.n++; if (mark === "準") a.hit++; if (mark === "部分") a.part++;
          }
        });
        const n = rows.length, hit = rows.filter(r => r.mark === "準").length;
        res.status(200).json({ ok: true, rows, per, n, hit, rate: n ? Math.round(hit * 100 / n) : 0 }); return;
      }
      case "round": {
        const c = id ? J((await redis([["HGET", "fp:charts", id]]))[0]) : p;
        if (!c) { res.status(404).json({ ok: false }); return; }
        const R = roundtable(c, p.Y, Math.max(0, Math.min(11, +p.mi)), p.half === "Z" ? "Z" : "S");
        res.status(200).json({ ok: true, R }); return;
      }
      case "ai": {
        const c = id ? J((await redis([["HGET", "fp:charts", id]]))[0]) : p;
        if (!c) { res.status(404).json({ ok: false }); return; }
        const Y = +p.Y, mi = Math.max(0, Math.min(11, +p.mi)), half = p.half === "Z" ? "Z" : "S";
        const R = roundtable(c, Y, mi, half);
        let actual = clip(p.actual, 200);
        if (!actual && id) { const [h] = await redis([["HGETALL", "fp:ev:" + id]]); for (let i = 0; i < (h || []).length; i += 2) { const e = J(h[i + 1]); if (e && e.Y === Y && e.mi === mi && e.half === half) actual += `${e.area}${e.gx}：${e.note}；`; } }
        const only = AIS.some(a => a.k === p.who) ? p.who : null;
        const ai = await aiRound(R, actual, only);
        if (id) await redis([["HSET", "fp:rt:" + id, `${Y}-${mi}-${half}` + (only ? "-" + only : ""), JSON.stringify({ t: Date.now(), ai, summary: R.summary })]]);
        res.status(200).json({ ok: true, R, ai }); return;
      }
      case "rule": {
        const r = { t: Date.now(), id, name: clip(p.name, 20), at: clip(p.at, 40), text: clip(p.text, 500) };
        if (!r.text) { res.status(400).json({ ok: false }); return; }
        await redis([["LPUSH", "fp:rules", JSON.stringify(r)], ["LTRIM", "fp:rules", "0", "499"]]);
        res.status(200).json({ ok: true }); return;
      }
      case "rules": {
        const [L] = await redis([["LRANGE", "fp:rules", "0", "199"]]);
        res.status(200).json({ ok: true, list: (L || []).map(J).filter(Boolean) }); return;
      }
      case "keys": {
        res.status(200).json({ ok: true, ai: AIS.map(a => ({ k: a.k, set: !!(process.env[a.env] || "").trim(), env: a.env, model: a.model() })) }); return;
      }
      default: res.status(400).json({ ok: false, reason: "op" });
    }
  } catch (e) { res.status(e.message === "input" ? 400 : 500).json({ ok: false, reason: String(e.message || e) }); }
};
module.exports.SCHOOLS = SCHOOLS;
module.exports.roundtable = roundtable;
