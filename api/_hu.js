// 胡一鳴批命：看哪個字受傷或得利、哪個五行變弱或集氣，就是應事；合要論出現象，並接續先前狀況、符合年紀性別
// 不套固定句子：每條應事由「誰（受作用的字）× 被誰（外氣的字）× 怎麼作用（剋生合洩比）× 年紀階段 × 性別六親 × 喜忌 × 先前狀況」組成
const B = require("../bazi-engine.js");
const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
const GWX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const BENQI = "癸己甲乙戊丙丁己庚辛戊壬";
const GI = { 比劫: 0, 食傷: 1, 財星: 2, 官殺: 3, 印星: 4 };
const GN = ["比劫", "食傷", "財星", "官殺", "印星"];

function shishen(dg, ch) {
  let g = GAN.indexOf(ch); if (g < 0) g = GAN.indexOf(BENQI[ZHI.indexOf(ch)]);
  const r = (GWX[g] - GWX[dg] + 5) % 5, same = (dg % 2) === (g % 2);
  return [["比肩", "劫財"], ["食神", "傷官"], ["偏財", "正財"], ["七殺", "正官"], ["偏印", "正印"]][r][same ? 0 : 1];
}
// 年紀階段：0 求學 1 青年 2 成家立業 3 中年 4 長者
const stageOf = a => a < 18 ? 0 : a < 30 ? 1 : a < 50 ? 2 : a < 65 ? 3 : 4;
// 各十神在不同年紀代表的「事」
const MATTER = {
  比劫: ["同學、朋友", "同儕、朋友", "同事、合夥人、兄弟姐妹", "同輩、兄弟姐妹", "老朋友、兄弟姐妹"],
  食傷: ["課業表現、才藝", "表現、作品、口才", "作品、點子、業務表現", "經驗、技術、帶人", "興趣、晚輩"],
  財星: ["零用錢、打工", "收入、薪水", "收入、業績、投資", "資產、投資", "退休金、存款"],
  官殺: ["老師、校規、考試", "主管、職位、規範", "職位、上司、責任", "職位、名聲、責任", "規矩、人情壓力、體力負擔"],
  印星: ["讀書、考試資格", "學歷、證照、靠山", "文書合約、房產、靠山", "房產、保障、貴人", "房產、保險、休養"]
};
// 六親（老師講義表；女命食神取女兒）＋年紀過濾
// 六親：依年紀與當事人狀況（婚姻、子女、父母）決定能談哪些親人；狀況不詳才用年紀推估
// st = { mar: 已婚|未婚|離異|喪偶|"", kid: 有|無|"", fa: 健在|已故|"", mo: 健在|已故|"" }
function spouseWord(sex, age, st) {
  const mar = (st || {}).mar || "";
  if (age < 16) return "";
  if (mar === "已婚") return sex === "f" ? "丈夫" : "妻子";
  if (mar === "未婚" || mar === "離異" || mar === "喪偶") return "感情對象";
  return age < 26 ? (sex === "f" ? "男朋友" : "女朋友") : (sex === "f" ? "丈夫" : "妻子");
}
function kinOf(ss, sex, age, pos, st) {
  st = st || {};
  const sp = spouseWord(sex, age, st), love = age >= 16 ? "異性緣" : "";
  const kidOK = st.kid === "有" || (st.kid !== "無" && age >= 28);
  const m = { 正官: kidOK ? "女兒" : "", 七殺: kidOK ? "兒子" : "", 正印: "母親", 比肩: "兄弟", 劫財: "姐妹", 正財: sp, 偏財: ["父親", love].filter(Boolean).join("、") };
  const f = { 正官: sp, 七殺: love, 正印: "母親", 比肩: "姐妹", 劫財: "兄弟", 食神: kidOK ? "女兒" : "", 傷官: kidOK ? "兒子" : "", 正財: "父親" };
  let L = ((sex === "f" ? f : m)[ss] || "").split("、").filter(Boolean);
  if (st.fa === "已故") L = L.filter(k => k !== "父親");
  if (st.mo === "已故") L = L.filter(k => k !== "母親");
  if (pos === "日支" && sp && !L.includes(sp)) L.push(st.mar === "已婚" || (!st.mar && age >= 26) ? "另一半" : "感情對象");
  return [...new Set(L)].join("、");
}
const SOC = (ss, st) => ({ 正官: st === 0 ? "老師" : "上司、師長", 七殺: st === 0 ? "嚴格的老師、競爭的同學" : "小人、競爭對手、嚴厲的上司", 正印: "貴人、提攜你的長輩", 偏印: "長輩、非正式的靠山", 比肩: "朋友、同輩", 劫財: "朋友、同輩", 食神: st === 0 ? "學弟妹" : "晚輩、下屬、學生", 傷官: st === 0 ? "學弟妹" : "晚輩、下屬" })[ss] || "";
const PALACE = { 年干: "長輩", 年支: "長輩、祖上", 月干: "兄弟同輩、工作", 月支: "兄弟同輩、工作環境", 日支: "配偶、自己身邊", 時干: "子女、部屬", 時支: "子女、部屬、晚輩" };

// 十神互動的事（胡一鳴講義 p.39–53）：{A}＝來作用的字代表的事，{T}＝被作用的字代表的事
const KE = {
  "比劫>財星": "{T}被分走：同輩、朋友或合夥人讓你破財、借錢或分帳",
  "財星>印星": "財破印：為了{A}動到{T}，文書合約、房子或靠山出狀況，容易搬動、被扣錢、犯小人",
  "印星>食傷": "印剋食傷：{T}被規矩或長輩擋下，想法不被採納，心裡悶",
  "食傷>官殺": "食傷剋官：對{T}看不慣、想頂撞或想換環境，和上面起摩擦",
  "官殺>比劫": "官殺剋比劫：{T}受壓，被考核、被比較，同輩之間有競爭"
};
const SHENG = {
  "比劫>食傷": "比劫生食傷：{A}帶動{T}，有人一起做，表現機會變多",
  "食傷>財星": "食傷生財：想到就做，{T}有進帳、接案或成交",
  "財星>官殺": "財生官：為了{T}投入金錢心力，主動交際、辦證、爭取位置",
  "官殺>印星": "官印相生：{A}帶來{T}，升職、資格、文書或房產有著落",
  "印星>比劫": "印生比劫：靠山出手，{T}得到支援"
};
const XIE = { // 被洩：被作用的字（T）去生外來的字（A）
  "比劫>食傷": "{T}為了{A}出力：身邊的人幫你推表現，或你為了表現耗掉體力",
  "食傷>財星": "{T}化成{A}：才華、手藝拿去換錢，忙著做、心力消耗大",
  "財星>官殺": "{T}拿去換{A}：花錢打點、為職位或關係付出",
  "官殺>印星": "{T}轉成{A}：用職位、責任去換資格、文書或靠山",
  "印星>比劫": "{T}的資源流向{A}：長輩、房產或靠山的資源分給兄弟同輩，或為他們擔保出力"
};
const HE = { // 合＝有情的剋：論出現象
  "比劫>財星": "錢財以人情方式流出：借錢、合資、請客、幫朋友",
  "財星>印星": "為了錢拿文書、房子或原則做交換：貸款、抵押、簽約、讓步",
  "印星>食傷": "想法被溫和地壓下來，配合長輩或規矩的安排，暫時不出頭",
  "食傷>官殺": "用表現或口才拉攏上面，以成績換位子；對規範表面配合",
  "官殺>比劫": "同輩被職位或規矩綁在一起：被分派共事，競爭轉成合作"
};
// 合＝被合的十神「被綁住」：有人守著、受保護，但不能自由使用（老師：比劫合財，財雖被保護，但也不能使用）
const HE2 = {
  "財星<比劫": "錢被同輩、合夥或家人綁住：錢還在、有人幫你守著，但卡在合夥、借貸、共同帳戶或人情裡，自己不能自由動用",
  "比劫<財星": "朋友、兄弟被錢綁住：同輩為了錢的事跟你牽在一起，合作變交易；競爭的人被利益收住而安分",
  "印星<財星": "靠山、文書、房產被錢綁住：房子有貸款或抵押、合約附帶金錢條件、長輩的照顧要用錢換",
  "財星<印星": "錢被文書、房產或長輩綁住：錢在房子、保險、定存或長輩手上，安全但動不了",
  "食傷<印星": "才華、想法被長輩或規矩綁住：有保障，但不能自由發揮，只能配合安排",
  "印星<食傷": "靠山、文書被你的表現綁住：資格、證照要拿成績去換，長輩的支持是有條件的",
  "官殺<食傷": "職位、上司被你的能力綁住：上面倚重你，但你也被這個位子綁著走不開",
  "食傷<官殺": "才華被職位、規範綁住：本事只能用在公司或體制裡，不能另外發揮或兼差",
  "比劫<官殺": "同輩、兄弟被職位或規矩綁住：被分派一起做事，競爭轉成合作；朋友忙工作少往來",
  "官殺<比劫": "職位被同輩綁住：位子有人分權共享，上司和同事走得近",
  "食傷<比劫": "表現被朋友綁住：作品、點子要和人共同完成，功勞要分",
  "比劫<食傷": "朋友同輩被你的表現吸引而黏在一起：有人跟著你做事",
  "財星<食傷": "錢被作品、專案綁住：收入綁在案子上，要做完才拿得到",
  "食傷<財星": "才華被錢綁住：為了收入接案，做的不一定是想做的",
  "官殺<財星": "職位被錢綁住：位子是用錢或業績換來的，要持續投入",
  "財星<官殺": "錢綁在工作、職位或公司上：薪水、獎金、投資卡在事業裡拿不出來",
  "印星<官殺": "靠山、文書被職位綁住：資格、房產跟工作綁在一起，離職就動到",
  "官殺<印星": "職位被長輩或文書綁住：位子靠關係或資格保著，穩，但很難動",
  "比劫<印星": "同輩被長輩綁住：兄弟朋友受長輩照顧或管束，跟你牽在一起",
  "印星<比劫": "靠山被同輩綁住：長輩的資源和心思放在兄弟同輩身上"
};
const EVT = { 出干受剋: "出干受剋", 出干被合: "出干被合", 受剋: "受剋", 拆合: "被拆合", 得生: "得生", 比助: "得助", 被洩: "被洩", 合走: "被合住", 放出: "鬆開", 一拍即合: "被牽合", 解套: "解套" };
const CARE = ["筋骨、眼睛、情緒舒展", "心血循環、睡眠、別急躁", "腸胃、飲食規律", "呼吸道、皮膚", "腰膝、泌尿、保暖"];
const WXN = ["木", "火", "土", "金", "水"];
const KE_S = { "比劫>財星": "比劫奪財", "財星>印星": "財破印", "印星>食傷": "印剋食傷", "食傷>官殺": "食傷剋官", "官殺>比劫": "官剋比劫" };

const LAB = l => (l || "").replace(/\d+\/10/, "").replace(/^月干$/, "流月干").replace(/^月支$/, "流月支").replace("年干氣", "流年干").replace("年支氣", "流年支");
// 依年紀階段換說法：0 求學、4 長者；其餘用成年版本
const V = { KE: {
  "比劫>財星": { 0: "{T}被同學朋友分走：花錢請客、東西被借走" },
  "財星>印星": { 0: "財破印：被玩樂或物質分心，讀書計畫被打亂", 4: "財破印：為了錢動到房產或保障，文件、保險、房子要顧好，防小人" },
  "印星>食傷": { 0: "印剋食傷：被功課、規矩壓著，想玩想表現都受限，心裡悶" },
  "食傷>官殺": { 0: "食傷剋官：對老師、校規看不慣，容易頂嘴、被記", 4: "食傷剋官：對規矩看不慣，跟晚輩或管理單位意見不合" },
  "官殺>比劫": { 0: "官殺剋比劫：考試、比較的壓力大，和同學競爭", 4: "官殺剋比劫：老朋友、兄弟姐妹那邊受壓" } },
 SHENG: {
  "食傷>財星": { 0: "食傷生財：興趣做出成果，得到獎勵或零用錢", 4: "食傷生財：經驗、手藝還能換到收入" },
  "財星>官殺": { 0: "財生官：為了比賽、考試投入金錢心力", 4: "財生官：為了人情、規矩花錢" },
  "官殺>印星": { 0: "官印相生：老師肯定，考試、資格、獎狀有著落", 4: "官印相生：手續、文件、房產或保險有著落，晚輩或單位給照顧" } },
 XIE: {
  "食傷>財星": { 0: "{T}化成{A}：心思花在玩樂、物質上", 4: "{T}化成{A}：經驗拿去換收入，忙著做、體力消耗大" },
  "財星>官殺": { 0: "{T}拿去換{A}：花錢在補習、比賽上", 4: "{T}拿去換{A}：為人情、規矩花錢" },
  "官殺>印星": { 0: "{T}轉成{A}：用表現換獎狀、資格", 4: "{T}轉成{A}：把責任交出去，換來安穩" } },
 HE: {
  "比劫>財星": { 0: "零用錢花在朋友身上：請客、合買東西" },
  "財星>印星": { 0: "被物質或玩樂牽住，讀書心不定", 4: "為了錢拿房子、保單或原則做交換：抵押、簽約、讓步" },
  "印星>食傷": { 0: "被長輩或功課溫和地管住，暫時收心" },
  "食傷>官殺": { 0: "用表現討好老師，對校規表面配合", 4: "用經驗拉攏人，對規矩表面配合" },
  "官殺>比劫": { 0: "同學被分派在一起，競爭轉合作" } } };
const pick = (name, tbl, key, st) => (V[name][key] && V[name][key][st]) || tbl[key];
const fill = (s, A, T) => s.replace(/\{A\}/g, A).replace(/\{T\}/g, T);
const one = s => s.split("、")[0];

// 六親＋發生的事：依「哪個人」×「受傷／被綁／得利／被耗」給具體現象（不套同一句）
const EVC = ev => /受剋|拆合/.test(ev) ? "hurt" : /合走|被合|一拍即合/.test(ev) ? "bound" : ev === "被洩" ? "drain" : "gain";
const KT = {
  配偶: { hurt: "另一半這段壓力大，工作、身體或情緒不順，兩人容易為小事起摩擦", hurtGood: "另一半這段比較收斂，對你的要求或掌控變少", bound: "另一半被外面的事綁住（工作、家族、應酬），陪你的時間變少", gain: "另一半運勢轉好，幫得上你", gainBad: "另一半這段強勢，主導權在對方，意見多、管得多", drain: "另一半為家裡或工作付出多，比較累" },
  父親: { hurt: "父親這段事情不順，多留意他的作息與出門安全", hurtGood: "父親自己事情多、管你比較少，你反而能自己作主", bound: "父親被其他事綁住（家族事務、財務安排、照顧別人），需要你出面協調", gain: "父親狀態好，能給你支援或資源", gainBad: "父親這段意見多、管得多，常要你配合他的安排", drain: "父親為家裡付出多，消耗大" },
  母親: { hurt: "母親這段事情不順，多留意她的作息與出門安全", hurtGood: "母親自己事情多、管你比較少，你反而輕鬆", bound: "母親被其他事綁住（家族事務、照顧別人），需要你出面協調", gain: "母親狀態好，能給你支援或照顧", gainBad: "母親這段關心變干涉，管得多、唸得多", drain: "母親為家裡付出多，消耗大" },
  子女: { hurt: "{X}這段不順，課業、工作或人際有壓力，要多關心", hurtGood: "{X}那邊有點小挫折，但對你的負擔反而減輕", bound: "{X}被自己的事綁住，像是學業、工作，或感情定下來（訂婚、簽約、搬出去），跟你相處的時間變少", gain: "{X}有好表現或好消息（考試、升遷、作品）", gainBad: "{X}的事變多、要求變多，花你的錢和心力", drain: "{X}在自己的事上花錢花力氣，可能需要你資助" },
  手足: { hurt: "{X}那邊不順，可能需要你幫忙或借錢", hurtGood: "{X}自顧不暇，跟你爭的少了", bound: "{X}被自己的家庭或工作綁住，互動變少；或和你有共同財務、合夥綁在一起", gain: "{X}狀況好，彼此能互相幫忙", gainBad: "{X}存在感變強，容易跟你爭資源或要你幫忙", drain: "{X}向你求助的機會變多" },
  異性: { hurt: "感情有變數，和異性容易起爭執", hurtGood: "爛桃花變少，心比較定", bound: "異性緣被綁住：有對象的感情定下來，或被一段關係牽住", gain: "異性緣旺，有新的對象或邀約", gainBad: "桃花多是非，容易因感情花錢或分心", drain: "為感情付出多、花費大" }
};
function kinText(kin, ev, good) {
  if (!kin) return "";
  let c = EVC(ev); if (good != null) { if (c === "gain" && !good) c = "gainBad"; else if (c === "hurt" && good) c = "hurtGood"; }
  const out = [];
  kin.split(/[、／]/).forEach(k => {
    const role = /妻子|丈夫|另一半|女朋友|男朋友|感情對象/.test(k) ? "配偶" : /父親/.test(k) ? "父親" : /母親/.test(k) ? "母親" : /女兒|兒子/.test(k) ? "子女" : /兄弟|姐妹/.test(k) ? "手足" : /異性緣|男友/.test(k) ? "異性" : "";
    if (!role || out.some(o => o.r === role)) return;
    let t = KT[role][c].replace("{X}", k);
    if (role === "配偶") t = t.replace("另一半", k);
    if (role === "子女") t += "（無子女者應在晚輩、部屬）";
    out.push({ r: role, k, t });
  });
  return out;
}
const KWORD = ev => /受剋|拆合/.test(ev) ? "受傷" : /合走|被合|一拍即合/.test(ev) ? "被合住" : ev === "被洩" ? "被洩" : ev === "解套" ? "解套" : ev === "得生" ? "得生" : "得助";
// 老師的講法：「什麼十神受傷，代表哪個親人出狀況」
function kinSay(ev) {
  const L = kinText(ev.kin, ev.ev, ev.good);
  if (!L || !L.length) return "";
  const tag = (ev.core.match(/^【([^】]*)】/) || ["", ""])[1], sss = [...new Set((tag.match(/(比肩|劫財|食神|傷官|正財|偏財|正官|七殺|正印|偏印)/g) || []))];
  const head = `${sss.length > 1 ? sss.join("、") : (ev.ss || ev.tg)}${KWORD(ev.ev)}，代表${L.map(o => o.k).join("、")}`;
  if (L.length === 1) return `${head}：${L[0].t.replace(new RegExp("^" + L[0].k), "").replace(/^這段/, "這段")}`;
  return `${head}：${L.map(o => o.t).join("；")}`;
}

// 本命原局已受傷的字（相鄰同層、剋得動）：胡一鳴「原局的傷要大運流年流月引動才應驗」
function natalInjury(nat) {
  const out = {};
  [nat.stems, nat.bra].forEach(L => L.forEach((b, i) => {
    if (b.skip) return;
    [L[i - 1], L[i + 1]].forEach(a => { if (a && (a.e + 2) % 5 === b.e && !(!a.yang && b.yang)) { out[b.pos] = a.ch; out["@" + b.pos] = a.pos; } });
  }));
  return out;
}

// 一條應事
function eventOf(h, ctx) {
  const { dg, W, sex, age, prev, inj, mlab } = ctx, st = stageOf(age);
  const tg = B.groupOf(dg, h.e), ss0 = shishen(dg, h.ch), ss = GI[tg] === GI[B.groupOf(dg, B.item(h.ch, "").e)] ? ss0 : tg;
  const ag = h.by ? B.groupOf(dg, B.item(h.by, "").e) : null;
  const T = one(MATTER[tg][st]), A = ag ? one(MATTER[ag][st]) : "";
  const xi = W[h.e] > 0;
  let mult = 1, core = "", tail = "", cont = "", kind = h.ev;
  const pv = prev[h.pos] && ctx.mi - prev[h.pos].i <= 2 && ctx.mi > prev[h.pos].i ? prev[h.pos] : null;
  const selfInj = inj[h.pos] && (h.ev === "受剋" || h.ev === "合走" || /出干/.test(h.ev) || h.by === inj[h.pos]);
  if (h.ev === "出干受剋" || h.ev === "出干被合") {
    const k = h.ev === "出干受剋" ? (KE[ag + ">" + tg] ? fill(pick("KE", KE, ag + ">" + tg, st), A, T) : `${T}受到${A}的壓力`) : (HE2[tg + "<" + ag] || "被綁住，有人守著但不能自由使用");
    core = `${LAB(h.via)}的${h.ch}和你命中的${h.ch}是同一個字（出干），它被${LAB(h.byLab)}${h.by}${h.ev === "出干受剋" ? "剋" : "合住"}，等於你命中的${T}${h.ev === "出干受剋" ? "受傷" : "被綁住"}：${k.replace(/^[^：]*：/, "")}`;
    if (pv && pv.dir < 0) cont = `從${pv.m}就開始不順，這次再被引動`;
  } else if (h.ev === "受剋" || h.ev === "拆合") {
    core = KE[ag + ">" + tg] ? fill(pick("KE", KE, ag + ">" + tg, st), A, T) : `${T}受到${A}的壓力`;
    if (h.ev === "拆合") core = `原本綁在一起的${T}被${A}拆開：合作中斷、關係或安排有變動；${core}`;
    if (pv && pv.dir < 0 && pv.ev !== "合走") cont = `從${pv.m}就開始不順，連續受傷，事情累積到要正面處理`;
    else if (pv && pv.ev === "合走") cont = `${pv.m}被牽住的${T}，這次直接受剋，牽絆轉成衝突`;
    else if (pv && pv.dir > 0) cont = `${pv.m}才順起來的${T}，這段被打回來`;
  } else if (h.ev === "得生") {
    core = SHENG[ag + ">" + tg] ? fill(pick("SHENG", SHENG, ag + ">" + tg, st), A, T) : `${T}得到${A}的助力`;
    if (pv && pv.dir < 0) cont = `${pv.m}受傷的${T}，這段得到修補`;
    else if (pv && pv.dir > 0) cont = `延續${pv.m}的好勢頭，${T}持續加溫`;
  } else if (h.ev === "比助") {
    core = `${T}的氣聚起來：同類的人事加入，聲勢變大`;
  } else if (h.ev === "被洩") {
    core = XIE[tg + ">" + ag] ? fill(pick("XIE", XIE, tg + ">" + ag, st), A, T) : `${T}的力氣花在${A}上：付出多、消耗大`;
  } else if (h.ev === "合走") {
    // 合＝有情的剋或生；論出現象，並接續先前狀況
    const ae = B.item(h.by, "").e;
    const key = (ae + 2) % 5 === h.e ? ag + ">" + tg : (h.e + 2) % 5 === ae ? tg + ">" + ag : "";
    const kin0 = kinOf(ss0, sex, age, h.pos, ctx.st);
    core = `${ss0}被${shishen(dg, h.by)}合住：` + (HE2[tg + "<" + ag] || pick("HE", HE, key, st) || "被牽住，有人守著但不能自由使用");
    { const kt = kinText(kin0, h.ev, null); if (kt && kt.length) core += `；${ss0}被合住，代表${kt.map(o => o.k).join("、")}：` + kt.map(o => o.t).join("；"); }
    if (pv && pv.dir < 0 && pv.ev !== "合走") cont = `接續${pv.m}那段${T}的不順，這段以談和、交換條件或暫時擱置收場`;
    else if (pv && pv.dir > 0) cont = `${pv.m}熱起來的${T}，這段被綁定下來，可能是簽約、承諾或定案`;
    else if (pv && pv.ev === "合走") cont = `${T}從${pv.m}起就被牽住，到現在還沒鬆開`;
    else if (!ctx.year) cont = `這是新出現的牽絆，${A}的人事找上門`;
  } else if (h.ev === "放出") {
    core = `原本卡住的${T}鬆開，可以動了`;
    if (pv && pv.ev === "合走") cont = `${pv.m}起被牽住的事，到這裡解套`;
  } else if (h.ev === "一拍即合") {
    core = `${T}因外力牽線，和原本隔開的人事湊在一起：新的合作、介紹或牽線`;
  }
  const dir = h.dir, L = LAB(h.byLab);
  const L2 = /出干/.test(h.ev) ? LAB(h.via) : L;
  if (/大運/.test(L2) && (h.ev === "合走" || h.ev === "受剋" || h.ev === "拆合" || /出干/.test(h.ev))) cont = (cont ? cont + "；" : "") + `這是大運${/出干/.test(h.ev) ? "的字出干" : "來" + (h.ev === "合走" ? "合" : "剋")}，一走好幾年，現象會很明顯、持續`;
  else if (/流年/.test(L2) && (h.ev === "合走" || h.ev === "受剋" || h.ev === "拆合" || /出干/.test(h.ev))) cont = (cont ? cont + "；" : "") + `這是流年${/出干/.test(h.ev) ? "的字出干" : "來" + (h.ev === "合走" ? "合" : "剋")}，整年都在，不是一時的事`;
  core = `【${h.pos}${h.ch}${ss0}${EVT[h.ev] || h.ev}】` + core;
  if (selfInj) { mult = 1.5; cont = (cont ? cont + "；" : "") + `本命原本就有這個傷（${h.pos}${h.ch}被${inj[h.pos]}剋），這次被引動，論重`; }
  const good = dir * (xi ? 1 : -1) > 0;
  if (dir < 0) tail = xi ? "這是你用得到的，受損要設法補救" : "這一塊本來就是你的負擔，減少反而輕鬆";
  else tail = xi ? "這是你用得到的，順勢推進" : "但這一塊對你是負擔，量力承接";
  if (h.guard) tail += `；好在${h.guard}，不至於嚴重`;
  const x = dir * h.s * W[h.e] * mult * (h.guard ? 1 : 1);
  const kin = kinOf(ss0, sex, age, h.pos, ctx.st), soc = SOC(ss0, st);
  const verb = { 出干受剋: "出干，被", 出干被合: "出干，被", 受剋: "被", 得生: "得", 比助: "得", 被洩: "生", 合走: "被", 拆合: "被" }[h.ev] || "";
  const src = h.by ? `${h.pos}${h.ch}${ss0}${verb}${(h.byLab || "").replace(/\d+\/10/, "").replace(/^月干$/, "流月干").replace(/^月支$/, "流月支").replace("年干氣", "流年干").replace("年支氣", "流年支")}${h.by}${shishen(dg, h.by)}${{ 出干受剋: "剋", 出干被合: "合", 受剋: "剋", 得生: "生", 比助: "助", 被洩: "", 合走: "合走", 拆合: "剋而拆合" }[h.ev] || ""}` : `${h.pos}${h.ch}${ss0}${h.ev}`;
  return { year: !!ctx.year, pos: h.pos, ch: h.ch, e: h.e, s: h.s, tg, ag, ss: ss0, ev: kind, dir, x, good, kin, soc, core, cont, tail, src, selfInj, m: mlab };
}

// 五行層級：某五行集氣或變弱，但沒有任何一個字的作用說到它 → 也是應事
function elemEvents(dg, W, d, covered, age) {
  const st = stageOf(age), out = [];
  [0, 1, 2, 3, 4].forEach(e => {
    const g = B.groupOf(dg, e);
    if (Math.abs(d[e]) < 1 || covered.has(g)) return;
    const up = d[e] > 0, xi = W[e] > 0, T = one(MATTER[g][st]);
    out.push({ tg: g, dir: up ? 1 : -1, x: d[e] * W[e], good: d[e] * W[e] > 0, kin: "", soc: "", ev: up ? "集氣" : "變弱",
      core: `【${g}${up ? "集氣" : "變弱"}】` + (up ? `${T}的氣聚起來，這方面的事變多、變熱` : `${T}的氣變弱，這方面使不上力`), e,
      cont: "", tail: up ? (xi ? "這是你用得到的，順勢推進" : "但這一塊對你是負擔，量力承接") : (xi ? "這是你用得到的，要設法補" : "這一塊本來就是你的負擔，減少反而輕鬆"),
      src: `${["木", "火", "土", "金", "水"][e]}（${g}）${up ? "+" : ""}${Math.round(d[e] * 2) / 2}` });
  });
  return out;
}

const AREA = [
  ["財富", ev => ev.tg === "財星" || (ev.tg === "食傷" && ev.ag === "比劫") || (ev.ag === "財星" && ev.ev === "被洩")],
  ["事業", ev => ev.tg === "食傷" || ev.tg === "官殺" || (ev.tg === "財星" && ev.ag === "食傷")],
  ["職場", ev => ev.tg === "官殺" || ev.tg === "印星"],
  ["人際", ev => !!ev.soc || ev.tg === "比劫"],
  ["關係家庭", ev => !!ev.kin],
  ["健康", ev => ev.e != null && ((ev.dir < 0 && (ev.good === false || Math.abs(ev.s || 1) >= 2 || ev.tg === "比劫" || ev.tg === "印星")) || (ev.dir > 0 && !ev.good && Math.abs(ev.x) >= 1.5))]
];
const catSym = v => v >= 1.5 ? "◎" : v >= 0.5 ? "○" : v > -0.5 ? "―" : v > -1.5 ? "☆" : "★";
const catWord = v => v >= 1.5 ? "好" : v >= 0.5 ? "偏吉" : v > -0.5 ? "平" : v > -1.5 ? "偏糟" : "糟";
function sentence(ev, area) {
  let s = ev.core;
  if (area === "健康") {
    const tag = ev.core.match(/^【[^】]*】/), why = tag ? tag[0] : "";
    const w = ev.e != null ? WXN[ev.e] : "", care = ev.e != null ? CARE[ev.e] : "";
    let t;
    if (ev.dir < 0) t = `${why}${w}受傷：${care}要多顧` + (ev.tg === "比劫" || ev.tg === "印星" ? "，體力容易透支，少熬夜、別逞強" : ev.tg === "食傷" ? "，心情容易悶，安排放空" : "");
    else t = `${why}${w}過旺：${care}別過度` + (ev.tg === "印星" ? "，想太多、懶得動，記得活動" : ev.tg === "比劫" ? "，精力旺容易硬撐" : "");
    const dur = (ev.cont || "").split("；").filter(c => /大運|流年|本命原本/.test(c));
    return t + (dur.length ? "（" + dur.join("；") + "）" : "");
  }
  const who = area === "關係家庭" ? ev.kin : area === "人際" ? ev.soc : "";
  if (area === "關係家庭" && ev.kin) {
    const lab = (ev.core.match(/^【[^】]*】/) || [""])[0];
    return `${lab}${kinSay(ev)}〔${ev.good ? "對你有利" : "對你不利"}〕` + (ev.cont ? "。" + ev.cont : "");
  }
  if (who && ev.ev !== "合走" && ev.ev !== "拆合") {
    const lab = ev.core.split("：")[0];
    const state = ev.ev === "解套" ? "原本被壓著，這段鬆綁" : ev.dir > 0 ? "得到助力、事情變多" : "那邊受壓、事情不順";
    const eff = ev.dir > 0 ? (ev.good ? "對方是你的助力" : "對方的要求或干涉會變多") : (ev.good ? "對方對你的壓力減輕" : "對方需要你多關心、多幫忙");
    return `${who}${state}${lab.startsWith("【") ? lab : "（" + lab + "）"}，${eff}` + (ev.cont ? "。" + ev.cont : "");
  }
  if (who && !s.includes(who.replace(/[、／；].*/, ""))) s = `${who}這邊：${s}`;
  return s + (ev.cont ? "。" + ev.cont : "") + "。" + ev.tail;
}
const MAING = { 財富: ["財星"], 事業: ["官殺", "食傷"], 職場: ["官殺"], 人際: ["比劫"], 關係家庭: null, 健康: ["比劫"] };
function quiet(name, ctx) {
  if (!ctx || !ctx.nat) return "這段沒有字引動這一塊";
  const { nat, dg, sex, age } = ctx, st = stageOf(age), span = ctx.year ? "今年" : "這半月";
  if (name === "健康") return `${span}日主與命中各五行都沒有明顯受剋：體力維持平常`;
  const gs = MAING[name] || [sex === "f" ? "官殺" : "財星"];
  const has = nat.items.filter(x => !x.skip && gs.includes(B.groupOf(dg, x.e))).map(x => x.pos + x.ch + shishen(dg, x.ch));
  const what = gs.map(g => MATTER[g][st].split("、").slice(0, 2).join("、")).join("、");
  const nm = name === "關係家庭" ? (sex === "f" ? "官星（丈夫星）" : "財星（妻星）") : gs.join("、");
  return has.length ? `${nm}（${has.join("、")}）${span}沒有被外氣動到：${what}維持原本的狀態，沒有新的進出或變動` : `命中${nm}不現，${span}也沒有外來的${nm}：${what}照常，不宜期待額外收穫`;
}
function areas(evs, ctx) {
  return AREA.map(([name, f]) => {
    const L = evs.filter(f);
    if (!L.length) return { name, sym: "―", word: "平", v: 0, t: quiet(name, ctx), src: "" };
    const v = Math.round(L.reduce((a, e) => a + (name === "健康" ? -Math.abs(e.x) : e.x), 0) * 10) / 10;
    const pick = L.slice().sort((a, b) => (b.x * Math.sign(v || 1)) - (a.x * Math.sign(v || 1)) || Math.abs(b.x) - Math.abs(a.x)).slice(0, 2);
    return { name, sym: catSym(v), word: catWord(v), v, t: pick.map(e => sentence(e, name)).join("\n"), src: pick.map(e => e.src).join("；") };
  });
}

// 主流程：一個半月
function read(ctx, o, d) {
  // 同一個字多條作用：留影響最大的一條，另一條方向相反時也留
  const by = {};
  (o.hits || []).forEach(h => { (by[h.pos] = by[h.pos] || []).push(h); });
  let evs = [];
  Object.values(by).forEach(hs => {
    hs.sort((a, b) => Math.abs(b.s) - Math.abs(a.s) || (a.ev === "合走" ? -1 : 1));
    const top = hs[0]; evs.push(eventOf(top, ctx));
    const opp = hs.find(h => h.dir !== top.dir && h.ev !== top.ev); if (opp) evs.push(eventOf(opp, ctx));
  });
  // 外氣之間的作用（胡：運年月先自己打一架）
  (o.notes || []).forEach(nt => {
    if (nt.t === "日主出干") {
      const de = B.item(GAN[ctx.dg], "").e, src = `${LAB(nt.la)}${nt.b}＝日主`;
      if (nt.how === "在") evs.push({ tg: "比劫", dir: 0, x: 0, kin: "", soc: "", ev: "日主出干", external: true,
        core: `【日主出干】${LAB(nt.la)}的${nt.b}就是你自己，等於你站上了最前面的城牆：這段運勢不穩，有危機點，凡事保守`, cont: "", tail: "", src });
      else evs.push({ pos: "日主", tg: "比劫", e: de, s: 2, dir: -1, x: -2.5, good: false, kin: "", soc: "", ev: "日主出干受剋",
        core: `【日主出干${nt.how === "剋" ? "受剋" : "被合"}】${LAB(nt.la)}的${nt.b}就是你自己，被${LAB(nt.lb)}${nt.a}${nt.how === "剋" ? "剋" : "合住"}：等於你本人站在城牆上${nt.how === "剋" ? "挨打" : "被綁住"}，體力、情緒、行車安全要小心，容易被上司或規矩找麻煩，不宜做重大決策或投資`,
        cont: "", tail: "這是日主本身受傷，不論喜忌都要保守", src });
      return;
    }
    if (nt.t === "城牆") {
      const ag = B.groupOf(ctx.dg, B.item(nt.a, "").e), tg = B.groupOf(ctx.dg, B.item(nt.b, "").e), st = stageOf(ctx.age);
      const how = { 生: "反而把流年的力量推得更大", 助: "反而把流年的力量推得更大", 洩: "把流年的力量洩掉一些", 剋: "削弱流年的力量（剋不盡）", 擋: "直接被擋下" }[nt.rel];
      evs.push({ tg, ag, dir: 0, x: 0, kin: "", soc: "", ev: "城牆", external: true,
        core: `【流月${nt.a}${shishen(ctx.dg, nt.a)}被擋在城外】流年的${nt.b}${shishen(ctx.dg, nt.b)}還在，流月${one(MATTER[ag][st])}的事進不到你身上，${how}`, cont: "", tail: "", src: `城牆：流月${nt.a}遇流年氣${nt.b}（${nt.rel}）` });
      return;
    }
    if (nt.t !== "外剋" && nt.t !== "外合") return;
    const ag = B.groupOf(ctx.dg, B.item(nt.a, "").e), tg = B.groupOf(ctx.dg, B.item(nt.b, "").e), st = stageOf(ctx.age);
    evs.push({ tg, ag, dir: 0, x: 0, kin: "", soc: "", ev: nt.t, external: true,
      core: nt.t === "外剋" ? `${LAB(nt.lb)}帶來的${one(MATTER[tg][st])}，被${LAB(nt.la)}擋下，沒進到你身上` : `${one(MATTER[ag][st])}和${one(MATTER[tg][st])}兩股外來的事互相牽住，暫時不影響你`, cont: "", tail: "", src: `${nt.a}${nt.t}${nt.b}` });
  });
  // 同一件事落在兩個字上（例如兩個印同時得生）：合併成一條，人物並列
  const mg = {};
  evs.forEach(e => {
    if (e.external) return; const k = [e.tg, e.ev, e.ag || "", e.dir].join("|");
    if (!mg[k]) { mg[k] = Object.assign({}, e); return; }
    const m = mg[k]; m.x += e.x; m.src += "；" + e.src;
    if (e.pos && m.pos !== e.pos && e.ch) m.core = m.core.replace(/^【([^】]*?)(出干受剋|出干被合|受剋|被拆合|得生|得助|被洩|被合住|鬆開|被牽合|解套)】/, (_, t, w) => t.includes(e.pos) ? `【${t}${w}】` : `【${t}、${e.pos}${e.ch}${e.ss}${w}】`);
    if (e.kin && !m.kin.includes(e.kin)) m.kin = m.kin ? m.kin + "、" + e.kin : e.kin;
    if (e.soc && !m.soc.includes(e.soc)) m.soc = m.soc ? m.soc + "；" + e.soc : e.soc;
    if (e.selfInj) { m.selfInj = true; m.cont = e.cont; } else if (!m.cont && e.cont) m.cont = e.cont;
  });
  evs = Object.values(mg).concat(evs.filter(e => e.external));
  // 原局的傷解套：壓著某字的字被外氣合走、剋走 → 被壓的字鬆綁，事情顯露（胡：用神不受剋時作用才顯露）
  Object.keys(ctx.inj).filter(k => k[0] !== "@").forEach(pos => {
    const apos = ctx.inj["@" + pos], hit = (o.hits || []).find(h => h.pos === apos && (h.ev === "合走" || h.ev === "拆合" || (h.ev === "受剋" && h.s >= 1)));
    if (!hit) return;
    const it = ctx.nat.items.find(x => x.pos === pos); if (!it) return;
    const st = stageOf(ctx.age), tg = B.groupOf(ctx.dg, it.e), ss0 = shishen(ctx.dg, it.ch), xi = ctx.W[it.e] > 0, T = one(MATTER[tg][st]);
    evs.push({ pos, tg, ag: null, dir: 1, x: 1 * ctx.W[it.e], good: xi, ev: "解套", ss: ss0, kin: kinOf(ss0, ctx.sex, ctx.age, pos, ctx.st), soc: SOC(ss0, st),
      core: `原本壓著${T}的${ctx.inj[pos]}${hit.ev === "受剋" ? "被剋住" : "被合走"}：${T}鬆綁，先前卡住的事浮上檯面`, cont: "",
      tail: xi ? "這是你用得到的，趁這段推進" : "但這一塊對你是負擔，鬆綁後要防它擴大", src: `${apos}${ctx.inj[pos]}${hit.ev}→${pos}${it.ch}${ss0}解套` });
  });
  const covered = new Set(evs.filter(e => !e.external).map(e => e.tg));
  evs = evs.concat(elemEvents(ctx.dg, ctx.W, d, covered, ctx.age));
  const main = evs.filter(e => !e.external).sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
  return { evs, main, cats: areas(evs.filter(e => !e.external), ctx), ext: evs.filter(e => e.external) };
}
// 記錄這半月每個字的狀況，給下一個月接續
function remember(prev, evs, mlab, mi) { evs.forEach(e => { if (e.pos && !e.external && (!prev[e.pos] || prev[e.pos].i !== mi || Math.abs(e.x) > Math.abs(prev[e.pos].x))) prev[e.pos] = { dir: e.dir, ev: e.ev, m: mlab, i: mi, x: e.x }; }); }

module.exports = { areas, read, remember, natalInjury, stageOf, kinOf, MATTER, shishen };
