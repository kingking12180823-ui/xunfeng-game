// 老師專用：丁未年流月逐半月詳批（供複核手工批命）
const B = require("../bazi-engine.js");
const C = require("../bazi-calendar.js");
global.XFBazi = B;
const R = require("./_reading-lib.js");
const HU = require("./_hu.js");

const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
const GWX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4], ZWX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const BENQI = "癸己甲乙戊丙丁己庚辛戊壬", WXN = ["木", "火", "土", "金", "水"];
const LIUHE = { 子: "丑", 丑: "子", 寅: "亥", 亥: "寅", 卯: "戌", 戌: "卯", 辰: "酉", 酉: "辰", 巳: "申", 申: "巳", 午: "未", 未: "午" };
const CHONG = { 子: "午", 午: "子", 丑: "未", 未: "丑", 寅: "申", 申: "寅", 卯: "酉", 酉: "卯", 辰: "戌", 戌: "辰", 巳: "亥", 亥: "巳" };
const POS = ["年柱（長輩、祖業）", "月柱（事業、兄弟同輩）", "日柱（自己、配偶）", "時柱（子女、部屬、晚運）"];
const GUP = { 比劫: "同輩競爭、合夥與人情開銷增加", 食傷: "表現、口才與創意發揮", 財星: "進財機會、務實收穫", 官殺: "壓力、考核、規範與責任加重", 印星: "貴人、進修、文書資格有利" };
const GDN = { 比劫: "自主力弱、體力透支", 食傷: "表達受阻、心情鬱悶", 財星: "財務吃緊、留意破耗", 官殺: "工作動力不足、約束鬆散", 印星: "判斷失準、文書合約要細看" };

function shishen(dg, ch) {
  let g = GAN.indexOf(ch); if (g < 0) g = GAN.indexOf(BENQI[ZHI.indexOf(ch)]);
  const r = (GWX[g] - GWX[dg] + 5) % 5, same = (dg % 2) === (g % 2);
  return [["比肩", "劫財"], ["食神", "傷官"], ["偏財", "正財"], ["七殺", "正官"], ["偏印", "正印"]][r][same ? 0 : 1];
}
const r5 = v => Math.round(v * 2) / 2;
const sgn = v => (v > 0 ? "+" : "") + r5(v);
const md = d => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
const score = v => Math.max(-2, Math.min(2, Math.round(v / 2.5) / 2));
const sym = s => s >= 1 ? "◎ 好" : s > 0 ? "○ 平偏吉" : s === 0 ? "― 平" : s > -1.5 ? "☆ 平偏糟" : "★ 糟";

// ===== 白話層：給客人看得懂 =====
const PN = { 比劫: "朋友同輩", 食傷: "表現與口才", 財星: "錢財", 官殺: "工作壓力", 印星: "貴人靠山" };
// [事件, 比喻]，依「增／減」與「對你有利／不利」
const PLAIN = {
  比劫: { up: { g: ["朋友、同事會幫你一把，自己也比較有底氣", "一個人搬重物，旁邊有人搭把手"], b: ["身邊競爭的人變多，人情開銷、合夥分錢容易起摩擦", "本來就擠的電梯，又進來一群人"] },
          dn: { g: ["少了跟人搶的壓力，做事比較順", "擠的電梯走掉一些人，終於能轉身"], b: ["體力和自信偏弱，容易覺得孤軍奮戰", "一個人扛東西，幫手又走了"] } },
  食傷: { up: { g: ["點子多、表現好，說話做事有人聽", "水庫滿了開閘放水，壓力有了出口"], b: ["說太多、做太多，容易累，也容易說錯話", "手機電量不多，還同時開一堆程式"] },
          dn: { g: ["少說多做，專心把手上的事做好", "關掉多餘的程式，手機反而跑得順"], b: ["想法卡住、表達不順，心裡悶", "水管堵住，水出不去"] } },
  財星: { up: { g: ["有賺錢、接案的機會，努力看得到回報", "田裡的作物熟了，可以收成"], b: ["看起來有錢賺，但花費、應酬也多，容易左手進右手出", "桌上菜很多，胃口卻不好，吃多了反而不舒服"] },
          dn: { g: ["物質誘惑少，花錢比較節制", "少逛街，錢包自然守得住"], b: ["收入偏緊，留意破財和不必要的支出", "水龍頭水量變小，水桶要省著用"] } },
  官殺: { up: { g: ["有人給你機會和舞台，壓力也是升級的磨練", "教練加重訓練，練完功力會上一層"], b: ["工作壓力、考核、上司要求變多，容易累或遇到是非", "背包已經很重，又被塞進幾塊石頭"] },
          dn: { g: ["束縛少了，比較能照自己的步調做事", "卸下背包裡多餘的石頭"], b: ["少了目標和規範，容易鬆散、提不起勁", "沒有鬧鐘，早上就容易睡過頭"] } },
  印星: { up: { g: ["貴人、長輩、靠山出現，適合進修、考證照、辦文書", "冷天有人幫你披上外套"], b: ["想太多、太依賴別人，行動慢半拍", "外套穿太多，熱得走不動"] },
          dn: { g: ["少些顧慮，做決定比較果斷", "脫掉太厚的外套，動作輕快"], b: ["判斷容易失準，簽約、文件要多看兩遍", "出門忘了帶地圖，容易走錯路"] } }
};
const verdict = s => s >= 1 ? "好" : s > 0 ? "偏吉" : s === 0 ? "平" : s > -1.5 ? "偏糟" : "糟";
// 吉凶比率：由計算值換算，不給「各半」的模糊答案
function ratio(v) {
  if (Math.abs(v) < 0.05) return { g: 50, x: 50, flat: true };
  let g = Math.round(Math.max(10, Math.min(90, 50 + v * 6)) / 5) * 5;
  if (g === 50) g = v > 0 ? 55 : 45;
  return { g, x: 100 - g };
}
function plainOf(dg, W, d, v, s, prot) {
  const es = [0, 1, 2, 3, 4].filter(e => Math.abs(d[e]) > 0.25).sort((a, b) => Math.abs(d[b] * W[b]) - Math.abs(d[a] * W[a]));
  const R_ = ratio(v);
  const items = es.slice(0, 2).map(e => { const g = B.groupOf(dg, e), good = d[e] * W[e] > 0; const t = PLAIN[g][d[e] > 0 ? "up" : "dn"][good ? "g" : "b"]; return { e, g, good, ev: t[0], an: t[1] }; });
  if (!items.length) return { R: R_, head: "平順：這段時間外來的氣對你沒有明顯作用，照原本步調即可", an: "像無風的湖面，沒有浪，也沒有推力", short: "平順，照原步調" };
  // 有變化但正負剛好抵消：以影響最大的那股氣定吉凶，不給「各半」
  if (R_.flat) { R_.g = items[0].good ? 55 : 45; R_.x = 100 - R_.g; R_.flat = false; }
  const vd = s === 0 ? (R_.g > 50 ? "平偏吉" : "平偏糟") : verdict(s);
  const head = `${vd}（吉${R_.g}／凶${R_.x}）：${items.map(x => x.ev).join("；")}`;
  let an = `就像${items[0].an}。${items[0].good ? "這股變化正是你需要的，所以算吉" : "這股變化不是你需要的，所以算凶"}`;
  // 司螢居士：天干有食傷、印星，是遇事時的保護力量
  if (!items[0].good && items[0].g === "官殺" && prot && prot.length) an += `。好在你命中天干有${prot.map(g => g === "印星" ? "貴人靠山" : "真本事").join("和")}可以擋，事情不至於失控`;
  return { R: R_, head, an, short: `${vd}，${items[0].ev.split("，")[0]}` };
}

const POSN = { 年干: "年干", 月干: "月干", 時干: "時干", 年支: "年支", 月支: "月支", 日支: "日支", 時支: "時支" };
function noteText(x) {
  switch (x.t) {
    case "破化": return `${x.a}來生${x.pos}${x.b}的本氣，原本的合化被打破，${x.b}還原為${WXN[x.to]}（司螢居士：逢運還原）`;
    case "外合": return `${x.a}${x.la ? "（" + x.la + "）" : ""}與${x.b}${x.lb ? "（" + x.lb + "）" : ""}相合，彼此牽絆，不再作用到命盤`;
    case "外剋": return `${x.a}${x.la ? "（" + x.la + "）" : ""}剋掉${x.b}${x.lb ? "（" + x.lb + "）" : ""}，兩股外氣在外圍就互相抵消`;
    case "合": return x.again ? `${x.a}也被${x.pos}${x.b}合住` : `${x.a}合走${x.pos}${x.b}，${x.b}暫時不作用，命盤重新流通`;
    case "拆合": return `${x.a}剋${x.pos}${x.b}，拆開原本的合${x.mate ? "，" + x.mate + "被放出來" : ""}`;
    case "一拍即合": return `原本隔開的${x.a}、${x.b}，因中間的字被帶走而相合`;
    case "放出": return `${x.pos}${x.a}脫離原本的合，重新作用`;
    case "出干": return `本命${x.pos}${x.b}出干（與外氣${x.b}同字），外氣${x.b}被${x.a}${x.how}，本命這個字跟著${x.how === "剋" ? "受傷" : "被綁住"}`;
    case "日主出干": return x.how === "在" ? `日主出干：外氣${x.b}就是日主，站上城牆，運勢不穩` : `日主出干${x.how === "剋" ? "受剋" : "被合"}：外氣${x.b}被${x.a}${x.how}，等於日主本身受傷`;
    case "城牆": return `流年的${x.b}還在，流月${x.a}進不了本命，只跟${x.b}作用（${x.rel}）`;
    case "力量": return `${x.a}（${x.lab}）力量${Math.round(x.w * 10)}/10`;
    case "新": return `${x.a}為本命所缺之${WXN[x.e]}`;
    case "助": return `${x.a}助${WXN[x.e]}`;
    default: return `${x.a}${x.t}${WXN[x.e]}${x.v ? "（" + r5(x.v) + "）" : ""}`;
  }
}


// 六大面向（財富、事業、職場、人際、關係家庭、健康）：取相關十神的增減 × 喜忌
const CAT = [ // 每項：[增強且喜, 減弱且忌, 增強但忌, 減弱但喜]
  ["財富", { 財星: ["進財機會增加，正財穩、偏財也有機會", "收入偏緊，留意破財和不必要的支出", "錢來得多、花得也多，量力承接", "花錢的事變少，守得住"], 食傷: ["靠專長、點子賺錢的機會多", "賺錢的點子卡住，產出變慢", "忙著表現、花心思，不一定換得到錢", "少一點瞎忙，專心做眼前的事"], 比劫: ["有朋友、合夥人幫你一起賺", "少了幫手，賺錢要靠自己", "人情、合夥開銷變多，錢容易被分走", "少了跟人搶錢的壓力，守得住"] }],
  ["事業", { 食傷: ["作品、提案、表現容易被看見", "想法多卻推不動，先蹲後跳", "想表現容易出鋒頭惹議，先穩住", "少衝動，專心把手上的事做好"], 財星: ["努力容易變成看得到的成果", "成果打折扣，先求穩再求快", "接的事情太多，容易忙不過來", "事情變少，可以喘口氣"], 官殺: ["舞台變大，責任也跟著加重", "發揮空間小，適合低調累積實力", "責任壓力加重，容易被事情追著跑", "壓力減輕，做事比較自在"] }],
  ["職場", { 官殺: ["上司重用、考核有利，有升遷或接重任的機會", "主管看不到你，或對工作提不起勁", "主管要求變多、考核嚴，壓力大", "管束變少，工作比較自在"], 印星: ["公司給資源、訓練，考證照、取得資格有利", "支援變少，文件合約要逐條看", "等指示、靠別人，行動變慢", "少依賴，自己做決定更果斷"] }],
  ["人際", { 比劫: ["朋友、同輩往來多，人脈活絡", "同輩支援少，凡事靠自己", "同輩競爭、比較心變多，容易起摩擦", "少了跟人搶的壓力，人際單純"], 食傷: ["說話有人聽，人緣變好", "話說出口容易被誤會，先聽再說", "話多容易得罪人，說話留三分", "少說多聽，關係反而好"] }],
  ["關係家庭", { 伴侶: ["感情升溫，異性緣佳；有伴的相處融洽", "另一半步調跟你不同，多花心思溝通", "感情事變多，容易牽扯不清", "感情單純，少些是非"], 印星: ["長輩、家人支持多，家裡安穩", "長輩需要多關心，家中事情早規劃", "家人關心變管束，容易嫌嘮叨", "少了家裡的牽絆，比較自由"] }],
  ["健康", { 比劫: ["體力精神充足", "體力容易透支，少熬夜、別逞強", "精力旺、容易硬撐過頭", "放慢腳步，身體反而輕鬆"], 印星: ["作息穩，睡得比較好", "休息不夠、想太多，安排固定放空", "想太多、懶得動，記得活動筋骨", "精神比較清爽"], 食傷: ["活動量大、有精神", "悶、懶得動，多出門走走", "活動太多，注意別過勞", "身心比較安定"] }]
];
const catSym = v => v >= 1.5 ? "◎" : v >= 0.5 ? "○" : v > -0.5 ? "―" : v > -1.5 ? "☆" : "★";
const catWord = v => v >= 1.5 ? "好" : v >= 0.5 ? "偏吉" : v > -0.5 ? "平" : v > -1.5 ? "偏糟" : "糟";
function cats(dg, W, d, sex) {
  const eOf = g => [0, 1, 2, 3, 4].find(e => B.groupOf(dg, e) === g);
  return CAT.map(([name, M]) => {
    let v = 0; const comp = [];
    Object.keys(M).forEach(k => {
      const g = k === "伴侶" ? (sex === "f" ? "官殺" : "財星") : k, e = eOf(g), x = d[e] * W[e];
      v += x; if (Math.abs(d[e]) > 0.25) comp.push({ k, dd: d[e], x });
    });
    const top = comp.filter(c => c.x * v > 0).sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0];
    if (!top || Math.abs(v) < 0.5) return { name, sym: "―", word: "平", v: 0, t: "這方面沒有明顯變化，照原本步調" };
    const txt = M[top.k][top.dd > 0 ? (top.x > 0 ? 0 : 2) : (top.x > 0 ? 3 : 1)];
    return { name, sym: catSym(v), word: catWord(v), v: Math.round(v * 10) / 10, t: txt };
  });
}

// 十神 ↔ 六親（老師講義《六親關係與量子思維》六親與十神關係表；女命食神依標準為女兒）
const KIN = {
  m: { 正官: "女兒", 七殺: "兒子", 正印: "母親", 比肩: "兄弟", 劫財: "姐妹", 正財: "妻子", 偏財: "父親、異性緣" },
  f: { 正官: "丈夫", 七殺: "男友、異性緣", 正印: "母親", 比肩: "姐妹", 劫財: "兄弟", 食神: "女兒", 傷官: "兒子", 正財: "父親" }
};
const SOC = { 正官: "上司、師長", 七殺: "小人、競爭對手、嚴厲的上司", 正印: "貴人、提攜你的師長", 偏印: "長輩、非正式的靠山", 比肩: "朋友、同輩", 劫財: "朋友、同輩", 食神: "晚輩、學生、下屬", 傷官: "晚輩、下屬" };
const PALACE = { 年干: "長輩", 年支: "長輩、祖上", 月干: "兄弟同輩", 月支: "兄弟同輩、工作環境", 日支: "配偶", 時干: "子女、部屬", 時支: "子女、部屬" };
const LABN = l => (l || "").replace(/\d+\/10/, "").replace(/^月干$/, "流月干").replace(/^月支$/, "流月支").replace("年干氣", "流年干").replace("年支氣", "流年支");
const EVW = { 受剋: "受到壓力、事情不順", 合走: "被別的事牽住，比較顧不到你", 拆合: "原本的牽絆被拆開，關係有變動", 得生: "運勢好、狀態佳", 比助: "力量變強、存在感變大", 被洩: "付出多、比較累", 放出: "重新活躍起來", 一拍即合: "被新的牽絆綁住" };
// 逐字：外氣讓某個字受傷或得利 → 這個字代表的人怎麼了、對命主是助力還是壓力
function relCards(dg, W, hits, sex, labels) {
  const out = { 家: [], 人: [] };
  hits.forEach(h => {
    const ss = shishen(dg, h.ch), kin = (KIN[sex === "f" ? "f" : "m"])[ss], soc = SOC[ss], pal = PALACE[h.pos];
    const gs = h.by ? shishen(dg, h.by) : "";
    const xi = W[h.e] > 0, x = h.dir * h.s * W[h.e];
    const eff = h.dir > 0 ? (xi ? "對你是助力" : "對你的要求或干擾會變多") : (xi ? "這份助力變弱，多關心他" : "對你的壓力反而減輕");
    const src = h.by ? `（${h.pos}${h.ch}${ss}${h.ev === "受剋" ? "被" : h.ev === "得生" ? "得" : h.ev === "被洩" ? "生" : h.ev === "比助" ? "得" : "被"}${LABN(h.byLab)}${h.by}${gs}${h.ev === "得生" ? "生" : h.ev === "受剋" ? "剋" : h.ev === "被洩" ? "" : h.ev === "比助" ? "助" : h.ev === "合走" ? "合走" : "拆合"}）` : `（${h.pos}${h.ch}${ss}${h.ev}）`;
    const guard = h.guard ? `；好在${h.guard}，不至於嚴重` : "";
    const fam = [];
    if (kin) fam.push(kin);
    if (h.pos === "日支" && !/妻子|丈夫/.test(kin || "")) fam.push("配偶");
    if (fam.length) out.家.push({ x, t: `${fam.join("／")}${EVW[h.ev]}，${eff}${guard}`, src: src.slice(1, -1), who: fam[0] });
    if (soc) out.人.push({ x, t: `${soc}${EVW[h.ev]}，${eff}${guard}`, src: src.slice(1, -1), who: soc });
  });
  const mk = (name, L) => {
    if (!L.length) return null;
    const by = {}; L.forEach(r => { by[r.who] = by[r.who] || []; by[r.who].push(r); });
    const v = Math.round(L.reduce((a, r) => a + r.x, 0) * 10) / 10;
    const pick = Object.values(by).map(rs => rs.sort((a, b) => Math.abs(b.x) - Math.abs(a.x))[0]).sort((a, b) => (b.x * Math.sign(v || 1)) - (a.x * Math.sign(v || 1))).slice(0, 2);
    return { name, sym: catSym(v), word: catWord(v), v, t: pick.map(r => r.t).join("。"), src: pick.map(r => r.src).join("；") };
  };
  return { 關係家庭: mk("關係家庭", out.家), 人際: mk("人際", out.人) };
}

// 白話結論改由應事組成（胡一鳴：哪個字受傷、哪個字集氣就是應事），不套固定句子；比喻層沿用
function huPlain(hu, v, s, base) {
  const R_ = ratio(v), top = hu.main.slice(0, hu.main.length > 2 && hu.main[2].year ? 3 : 2);
  if (!top.length) return Object.assign({}, base, { head: base.head.replace(/：.*/, "：這半月外來的字沒有作用到你命中的字，照原本步調"), short: "平順，照原步調" });
  if (R_.flat) { R_.g = top[0].good ? 55 : 45; R_.x = 100 - R_.g; R_.flat = false; }
  const vd = s === 0 ? (R_.g > 50 ? "平偏吉" : "平偏糟") : verdict(s);
  const head = `${vd}（吉${R_.g}／凶${R_.x}）：` + top.map((e, k) => e.core + (k === 0 && e.cont ? "（" + e.cont + "）" : "") + (e.good ? "〔有利〕" : "〔不利〕")).join("；")
    + (hu.ext.length ? "。另外，" + hu.ext.map(e => e.core).join("；") : "");
  return { R: R_, head, an: base.an, short: `${vd}，${top[0].core.split("：").slice(-1)[0].split("，")[0]}` };
}

function half(nat, dg, W, chars, labels, prot, wts, sex, hctx) {
  const L = B.GAN.includes(chars[0]) ? "G" : "Z"; W = B.weights(nat, L).w;
  const o = B.outer(nat, chars, labels, wts);
  const es = [0, 1, 2, 3, 4], d = o.delta;
  const gp = e => B.groupOf(dg, e);
  const hurt = es.filter(e => d[e] < -0.25).sort((a, b) => d[a] - d[b]);
  const gain = es.filter(e => d[e] > 0.25).sort((a, b) => d[b] - d[a]);
  const top = d.indexOf(Math.max(...d));
  const v = B.judge(nat, o), s = score(v);
  // 主要作用（依外氣作用紀錄）
  const rels = [];
  o.notes.forEach(x => {
    const og = gp(B.item(x.a, "").e), key = og + ">" + gp(x.e);
    const T = R.REL[x.t] && R.REL[x.t][key];
    if (T) rels.push({ w: (x.v || 1) * (x.t === "剋" ? 1.2 : 1), t: T.t, d: T.d });
  });
  rels.sort((a, b) => b.w - a.w);
  const lines = [];
  es.filter(e => Math.abs(d[e]) > 0.25).sort((a, b) => Math.abs(d[b]) - Math.abs(d[a])).forEach(e => {
    const good = d[e] * W[e] > 0;
    lines.push(`${WXN[e]}・${gp(e)} ${sgn(d[e])}：${d[e] > 0 ? GUP[gp(e)] : GDN[gp(e)]}（${good ? "合喜用" : "犯忌"}）`);
  });
  const hu = HU.read(Object.assign({}, hctx, { dg, W, nat }), o, d);
  const pl = huPlain(hu, v, s, plainOf(dg, W, d, v, s, prot));
  return {
    chars: chars.map((c, i) => `${c}(${shishen(dg, c)})${labels[i] ? "・" + labels[i] : ""}`).join("　"),
    hurt: hurt.map(e => WXN[e] + sgn(d[e])).join("、") || "—",
    gain: gain.map(e => WXN[e] + sgn(d[e])).join("、") || "—",
    jq: d[top] > 0.25 ? `${WXN[top]}・${gp(top)}` : "—（氣散）",
    cats: hu.cats, ev: hu.evs, v: Math.round(v * 10) / 10, s, sym: sym(s), plain: pl,
    calc: [0, 1, 2, 3, 4].filter(e => Math.abs(d[e]) > 0.01).map(e => `${WXN[e]}${d[e] > 0 ? "+" : ""}${Math.round(d[e] * 100) / 100}×(${W[e]})`).join("　＋　") + `　＝ ${Math.round(v * 10) / 10}　→ ÷5 取到 0.5 ＝ ${s}`,
    main: rels[0] ? rels[0].t : "", mainD: rels[0] ? rels[0].d : "",
    lines,
    notes: [...new Set(o.notes.filter(x => !["助", "受剋"].includes(x.t)).map(noteText))].join("、")
  };
}

// 真太陽時（老師詳批頁專用）：經度每差 1 度 4 分鐘（以東經 120 度為準），可加均時差
function solarize(inp) {
  if (inp.lon == null || inp.hour == null) return { inp, solar: null };
  const t0 = Date.UTC(inp.y, inp.m - 1, inp.d, inp.hour, inp.minute || 0);
  const lonMin = (inp.lon - 120) * 4;
  let eot = 0;
  if (inp.eot) { const N = Math.floor((t0 - Date.UTC(inp.y, 0, 0)) / 864e5), b = 2 * Math.PI * (N - 81) / 365; eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); }
  const t = new Date(t0 + Math.round((lonMin + eot) * 60) * 1000);
  const hm = (h, m) => String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  const solar = { place: inp.place || "", lon: inp.lon, lonMin: Math.round(lonMin * 10) / 10, eot: Math.round(eot * 10) / 10, clock: `${inp.y}/${inp.m}/${inp.d} ${hm(inp.hour, inp.minute || 0)}`, sun: `${t.getUTCFullYear()}/${t.getUTCMonth() + 1}/${t.getUTCDate()} ${hm(t.getUTCHours(), t.getUTCMinutes())}` };
  return { inp: Object.assign({}, inp, { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() }), solar };
}

// 上半月以干氣為主（7.5）、支氣為輔（2.5）；下半月反之（老師裁定，比照大運比例）
let MIX = 0.75;
function mixHalf(A, Bx, hctx, base, mix) {
  const MIX = mix == null ? 0.75 : mix;
  const scale = (evs, k) => k <= 0 ? [] : evs.map(e => Object.assign({}, e, { x: e.x * k }));
  const evs = scale(A.ev, MIX).concat(scale(Bx.ev, 1 - MIX));
  const v = Math.round((A.v * MIX + Bx.v * (1 - MIX)) * 10) / 10, s = score(v);
  const mainOf = L => L.filter(e => !e.external).sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
  const hu = { main: mainOf(evs), ext: evs.filter(e => e.external) };
  const pl = huPlain(hu, v, s, A.plain);
  return Object.assign({}, A, { v, s, sym: sym(s), plain: pl, ev: evs, cats: HU.areas(evs.filter(e => !e.external), hctx),
    calc: A.calc + `　｜主層 ${A.v}×${MIX} ＋ 輔層 ${Bx.v}×${Math.round((1 - MIX) * 100) / 100} ＝ ${v}`, notes: [A.notes, Bx.notes].filter(Boolean).join("、"), chars: A.chars + "　／輔：" + Bx.chars });
}

// 規則組合（圓桌比對用）：預設＝老師裁定版
const PROFILE0 = { wall: true, chugan: true, tiaohou: true, yun: "fade", mixS: 0.75, mixZ: 0.75 };
function yunWOf(mode, yr) { return mode === "avg" ? { gan: 0.5, zhi: 0.5 } : mode === "half" ? (yr <= 5 ? { gan: 1, zhi: 0 } : { gan: 0, zhi: 1 }) : B.yunW(yr); }
function compute(inp0, opt) {
  const P0 = Object.assign({}, PROFILE0, opt || {}), keep = Object.assign({}, B.OPT);
  Object.assign(B.OPT, { wall: P0.wall, chugan: P0.chugan, tiaohou: P0.tiaohou });
  try { return compute0(inp0, P0); } finally { Object.assign(B.OPT, keep); }
}
function compute0(inp0, P0) {
  const SZ = solarize(inp0), inp = SZ.inp;
  const YEAR = inp.year || 2027, YGZ = B.yearGZ(YEAR), KM = B.keyMonths(YGZ);
  const PR = C.pillars(inp.y, inp.m, inp.d, inp.hour, inp.minute || 0), P = PR.pillars;
  const DY = C.dayun(inp.y, inp.m, inp.d, inp.hour == null ? 12 : inp.hour, inp.sex, inp.minute || 0);
  const nat = B.natal(P), dg = nat.dayGan, XJ = B.xiji(nat), W = B.weights(nat).w;
  const lun = C.lunar(inp.y, inp.m, inp.d);
  const jie = []; for (let k = 0; k < 12; k++) jie.push(C.fromJd(C.jieJd(YEAR, k)));
  jie.push(C.fromJd(C.jieJd(YEAR + 1, 0)));
  const yunAt = dt => { let cur = null, st0 = DY.start.getTime(); DY.seq.forEach((s, i) => { const st = i === 0 ? DY.start.getTime() : Date.UTC(s.from, DY.start.getUTCMonth(), DY.start.getUTCDate()); if (dt.getTime() >= st) { cur = s; st0 = st; } }); const c = cur || DY.seq[0]; return Object.assign({}, c, { yr: Math.floor((dt.getTime() - st0) / 31556952000) + 1 }); };
  const natZ = P.map(p => p ? p[1] : null);
  // 天干的食傷、印星（不含日主）＝遇凶時的保護力量（司螢居士）
  const prot = [...new Set([0, 1, 3].filter(k => P[k]).map(k => B.groupOf(dg, GWX[GAN.indexOf(P[k][0])])).filter(g => g === "食傷" || g === "印星"))];
  const ST = inp.st || {};
  const AGE = YEAR - inp.y, PREV = {}, INJ = HU.natalInjury(nat);
  const months = B.monthsOf(YEAR).map((gz, i) => {
    const q = B.qiOf(YGZ, i), y = yunAt(new Date(jie[i].getTime() + 7 * 864e5)), yw = yunWOf(P0.yun, y.yr);
    let S = half(nat, dg, W, [gz[0], ...q.gan, y.gz[0]], ["月干", ...q.gan.map(() => "年干氣"), `大運干${Math.round(yw.gan * 10)}/10`], prot, [1, ...q.gan.map(() => 1), yw.gan], inp.sex, { sex: inp.sex, age: AGE, st: ST, prev: PREV, inj: INJ, mi: i, mlab: gz + "月上半" });
    HU.remember(PREV, S.ev, gz + "月上半", i);
    let Z = half(nat, dg, W, [gz[1], ...q.zhi, y.gz[1]], ["月支", ...q.zhi.map(() => "年支氣"), `大運支${Math.round(yw.zhi * 10)}/10`], prot, [1, ...q.zhi.map(() => 1), yw.zhi], inp.sex, { sex: inp.sex, age: AGE, st: ST, prev: PREV, inj: INJ, mi: i, mlab: gz + "月下半" });
    HU.remember(PREV, Z.ev, gz + "月下半", i);
    const hc = { sex: inp.sex, age: AGE, nat, dg, W, mi: i, st: ST };
    const S0 = S, Z0 = Z;
    S = mixHalf(S0, Z0, hc, null, P0.mixS); Z = mixHalf(Z0, S0, hc, null, P0.mixZ);
    const zr = [];
    natZ.forEach((z, k) => { if (!z) return; if (LIUHE[gz[1]] === z) zr.push(`${gz[1]}合${z}：${POS[k]}有牽絆、合作或喜事`); if (CHONG[gz[1]] === z) zr.push(`${gz[1]}沖${z}：${POS[k]}有變動、奔波`); });
    const both = S.s + Z.s;
    const adv = S.s >= 0 && Z.s >= 0 ? (both > 0 ? "這個月可以積極一點，該推的事就推。" : "這個月平穩，照原本計畫走。") : S.s < 0 && Z.s < 0 ? "這個月宜守不宜攻，重要的決定、簽約、大筆花費盡量往後挪。" : `前後半個月不一樣，重要的事安排在${S.s > Z.s ? "上半月" : "下半月"}比較好。`;
    const tell = `國曆 ${md(jie[i])}～${md(jie[i + 1])}：上半月${S.plain.short}；下半月${Z.plain.short}。${adv}`;
    return { i, gz, from: md(jie[i]), to: md(jie[i + 1]), yun: y.gz, S, Z, zr, key: KM.includes(i), tell };
  });
  // 本命的病（胡一鳴：原局的傷要運年月引動才應驗）
  const trig = {}; months.forEach(m => ["S", "Z"].forEach(k => m[k].ev.filter(e => e.selfInj).forEach(e => e.src.split("；").forEach(sx => { const pos = sx.slice(0, 2); (trig[pos] = trig[pos] || []).push(m.gz + (k === "S" ? "上半" : "下半")); }))));
  const sick = Object.keys(INJ).filter(k => k[0] !== "@").map(pos => { const it = nat.items.find(x => x.pos === pos), ss = HU.shishen(dg, it.ch), g = B.groupOf(dg, it.e), kin = HU.kinOf(ss, inp.sex, AGE, pos, ST), xi = W[it.e] > 0;
    return `${pos}${it.ch}${ss}被${INJ[pos]}${HU.shishen(dg, INJ[pos])}剋：${HU.MATTER[g][HU.stageOf(AGE)].split("、").slice(0, 2).join("、")}${kin ? "（" + kin + "）" : ""}先天有傷${xi ? "，又是你用得到的，是命中的「病」" : ""}；${trig[pos] ? "今年在" + [...new Set(trig[pos])].join("、") + "被引動" : "今年沒有被引動"}`; });
  const rd = R.read(P, inp.sex, YEAR);
  const cur = yunAt(new Date(Date.UTC(YEAR, 6, 1)));
  // 評分基準（給客人看）
  const selfE = [0, 1, 2, 3, 4].filter(e => ["比劫", "印星"].includes(B.groupOf(dg, e)));
  const selfSum = selfE.reduce((a, e) => a + nat.score[e], 0), otherSum = nat.score.reduce((a, b) => a + b, 0) - selfSum;
  const sG = B.weights(nat, "G").strong, sZ = B.weights(nat, "Z").strong;
  const layerTxt = `細分來看：天干（看得見的事、外在表現）${sG ? "偏強" : "偏弱"}，地支（私下、內在、家裡）${sZ ? "偏強" : "偏弱"}${sG === sZ ? "，裡外一致" : "，裡外需求不同，所以上半月與下半月的喜忌會不一樣"}。`;
  const TH = B.tiaohou(nat);
  const thTxt = TH === "冬" ? "調候：你生在寒冷的月份（亥子丑寅月），命盤像冬天的田，最需要火（太陽）來暖；遇到金、水多的月份容易提不起勁、事情卡住，遇到火的月份比較順。這一點已算進每個月的分數。"
    : TH === "夏" ? "調候：你生在炎熱的月份（巳午未月），命盤像夏天的田，最需要水來潤，尤其地支（私下、身體）的水；遇到火、燥土多的月份容易急躁、上火，遇到水的月份比較順。這一點已算進每個月的分數。" : "";
  const basis = {
    tiaohou: TH, thTxt, sick,
    strong: XJ.strong, selfSum, otherSum, strongG: sG, strongZ: sZ, layerTxt,
    selfTxt: selfE.map(e => `${WXN[e]}（${PN[B.groupOf(dg, e)]}）${nat.score[e]}分`).join("＋"),
    weights: [0, 1, 2, 3, 4].map(e => ({ w: WXN[e], g: B.groupOf(dg, e), pn: PN[B.groupOf(dg, e)], k: W[e] })).sort((a, b) => b.k - a.k),
    natPlain: XJ.strong
      ? "你本身的力量偏強，像電量滿格的手機：最需要的是把電用出去（表現、賺錢、承擔責任），最怕再一直充電（同類競爭、靠山太多）。"
      : "你本身的力量偏弱，像電量偏低的手機：最需要的是充電（貴人、朋友幫忙），最怕同時開太多程式（花錢、表現、壓力一起來）。"
  };
  // 年度總評＝24 個半月的平均（老師：年度與分月必須一致，不能年講吉、月月糟）
  const HV = []; months.forEach(m => { HV.push(m.S.v); HV.push(m.Z.v); });
  const yv = Math.round(HV.reduce((a, b) => a + b, 0) / HV.length * 10) / 10, ys = score(yv), yp0 = plainOf(dg, W, rd.r.year.delta, yv, ys, prot);
  const yCnt = { g: HV.filter(v => v > 0.05).length, z: HV.filter(v => Math.abs(v) <= 0.05).length, x: HV.filter(v => v < -0.05).length };
  // 流年總評也用胡一鳴批命：流年干支＋大運干支（依年中所在大運年數消長）作用到本命，逐字論應事
  const ywY = yunWOf(P0.yun, cur.yr);
  const yctx = L => ({ sex: inp.sex, age: AGE, st: ST, prev: {}, inj: INJ, mi: -1, mlab: "", dg, W: B.weights(nat, L).w, nat, year: true });
  const oYG = B.outer(nat, [YGZ[0], cur.gz[0]], ["流年干", `大運干${Math.round(ywY.gan * 10)}/10`], [1, ywY.gan]);
  const oYZ = B.outer(nat, [YGZ[1], cur.gz[1]], ["流年支", `大運支${Math.round(ywY.zhi * 10)}/10`], [1, ywY.zhi]);
  const hG = HU.read(yctx("G"), oYG, oYG.delta), hZ = HU.read(yctx("Z"), oYZ, oYZ.delta);
  const yEv = hG.evs.concat(hZ.evs);
  const yearCats = HU.areas(yEv.filter(e => !e.external), yctx("G")).map(c => {
    const vs = []; months.forEach(m => ["S", "Z"].forEach(k => { const x = (m[k].cats || []).find(q => q.name === c.name); if (x) vs.push(x.v); }));
    const v = Math.round(vs.reduce((a, b) => a + b, 0) / (vs.length || 1) * 10) / 10;
    const g = vs.filter(x => x > 0.05).length, b = vs.filter(x => x < -0.05).length;
    return Object.assign({}, c, { v, sym: catSym(v), word: catWord(v), t: `全年 ${vs.length} 個半月：偏吉 ${g}、偏凶 ${b}、持平 ${vs.length - g - b}\n流年與大運的背景：` + c.t.split("\n").join("\n流年與大運的背景：") });
  });
  const yp = huPlain({ main: hG.main.concat(hZ.main).sort((a, b) => Math.abs(b.x) - Math.abs(a.x)).slice(0, 3), ext: hG.ext.concat(hZ.ext) }, yv, ys, yp0);
  yp.head = yp.head.replace("：", `：全年 24 個半月，偏吉 ${yCnt.g}、偏凶 ${yCnt.x}${yCnt.z ? "、持平 " + yCnt.z : ""}；流年與大運的背景是`);
  const halves = []; months.forEach(m => { halves.push({ m, h: "上半月", s: m.S.v }); halves.push({ m, h: "下半月", s: m.Z.v }); });
  const best = halves.slice().sort((a, b) => b.s - a.s).slice(0, 2), worst = halves.slice().sort((a, b) => a.s - b.s).slice(0, 2);
  const nm = x => `國曆 ${x.m.from}～${x.m.to}${x.h}`;
  const yearTell = `整年來看，${yp.head}。${basis.natPlain.split("：")[0]}。全年最好的時段是${best.map(nm).join("、")}；最要小心的是${worst.map(nm).join("、")}。`;
  return {
    input: inp, solar: SZ.solar, Y: YEAR, ygz: YGZ, pillars: P, dst: !!PR.dst,
    lunar: `${lun.leap ? "閏" : ""}${lun.month}月${lun.day}日`,
    tenGods: P.map(p => p ? [shishen(dg, p[0]), shishen(dg, p[1])] : null),
    score: WXN.map((w, e) => ({ w, g: B.groupOf(dg, e), s: nat.score[e] })),
    strong: XJ.strong, xi: XJ.xi.map(e => WXN[e] + "（" + B.groupOf(dg, e) + "）"), ji: XJ.ji.map(e => WXN[e] + "（" + B.groupOf(dg, e) + "）"),
    special: !!nat.special,
    dayun: { text: DY.text, start: DY.start.toISOString().slice(0, 10), forward: DY.forward, seq: DY.seq.slice(0, 9).map(s => ({ gz: s.gz, from: s.from, to: s.to, age: s.age, ss: shishen(dg, s.gz[0]) + "／" + shishen(dg, s.gz[1]) })), cur: cur.gz },
    basis, yearPlain: yp, yearCats, yearTell, yearScore: ys,
    year: { axis: rd.axisLine, lead: rd.strength.lead, xi: rd.strength.xi, ji: rd.strength.ji, xie: rd.strength.xie, main: rd.main ? rd.main.d : "", ss: shishen(dg, YGZ[0]) + "／" + shishen(dg, YGZ[1]) },
    months
  };
}
module.exports = { compute, PROFILE0 };
