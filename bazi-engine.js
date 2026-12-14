/* 巽風科學八字引擎 v1
 * 依「流年卡推算規格書 v1」：科學八字（鄭文堡）計分為主，黃教授合化表，老師進氣表；吉凶依生抑洩扶。
 * 計分：陽 2、陰 1；日主跳過；有合先論合（相鄰）；本命合依合化表（含「留」）；外氣合而不化（減半）；
 * 生則累加、剋則相抵；陰橋只傳自身分數（施剋者監視）；同五行母雞帶小雞。
 */
(function (root) {
  const GAN = "甲乙丙丁戊己庚辛壬癸", ZHI = "子丑寅卯辰巳午未申酉戌亥";
  const WX = ["木", "火", "土", "金", "水"];
  const GAN_WX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const ZHI_WX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const ZHI_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  const gen = e => (e + 1) % 5, ctl = e => (e + 2) % 5; // e 生 gen(e)；e 剋 ctl(e)
  // 天干五合、地支六合
  const GAN_HE = { "甲己": 2, "乙庚": 3, "丙辛": 4, "丁壬": 0, "戊癸": 1 };
  const ZHI_HE = { "子丑": 2, "寅亥": 0, "卯戌": 1, "辰酉": 3, "巳申": 4, "午未": 1 };
  // 黃教授合化表：成化條件（干支柱）與「留」
  const HUA = {
    "甲己": { c: ["甲辰", "甲午", "甲戌"] }, "乙庚": { c: ["乙丑", "乙未", "乙酉"] },
    "丙辛": { c: ["丙子", "丙辰", "丙申", "辛亥"] }, "丁壬": { c: ["丁卯", "丁亥", "壬寅"], keep: "丁" },
    "戊癸": { c: ["戊寅", "戊午", "癸卯", "癸巳"], keep: "戊" }, "子丑": { c: ["丙子", "戊子"] },
    "寅亥": { c: ["乙亥"] }, "卯戌": { c: ["丁卯", "甲戌", "丙戌"], keep: "戌" },
    "辰酉": { c: ["庚辰"] }, "巳申": { c: ["辛巳", "癸巳", "壬申"] }, "午未": { c: ["乙未", "丁未"], keep: "未" }
  };
  const pairKey = (a, b, tbl) => tbl[a + b] !== undefined ? a + b : (tbl[b + a] !== undefined ? b + a : null);

  function item(ch, pos, layer) {
    const g = GAN.indexOf(ch), isGan = g >= 0, z = ZHI.indexOf(ch);
    const e = isGan ? GAN_WX[g] : ZHI_WX[z], yang = isGan ? g % 2 === 0 : !!ZHI_YANG[z];
    return { ch, pos, layer: layer || "static", gan: isGan, e, yang, base: yang ? 2 : 1, s: yang ? 2 : 1, he: null };
  }

  // 對一列（天干或地支）做合：相鄰兩兩、由前往後；static 依合化表，外氣只減半
  function applyHe(list, pillars) {
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i], b = list[i + 1];
      if (a.he || b.he || a.skip || b.skip) continue; // 日干隔開：月干、時干不相鄰
      const tbl = a.gan ? GAN_HE : ZHI_HE, k = pairKey(a.ch, b.ch, tbl);
      if (!k) continue;
      const outer = a.layer !== "static" || b.layer !== "static";
      const rule = HUA[k], huaE = tbl[k];
      const hua = !outer && rule.c.some(p => pillars.includes(p));
      if (hua) {
        // 司螢居士：月支無論合化與否皆不化（月令本氣不變）
        [a, b].forEach(x => { x.e0 = x.e; if (rule.keep !== x.ch && x.pos !== "月支") { x.e = huaE; } x.he = "化"; x.heWith = k; x.huaE = huaE; });
      } else {
        [a, b].forEach(x => { x.s = x.base / 2; x.he = "合"; x.heWith = k; });
      }
      i++;
    }
  }

  // 五行流通計分（本命：龍頭不論洩）
  function flow(items) {
    const act = items.filter(x => !x.skip);
    const tot = [0, 0, 0, 0, 0], free = [0, 0, 0, 0, 0], has = [0, 0, 0, 0, 0], yangTop = [0, 0, 0, 0, 0];
    act.forEach(x => { tot[x.e] += x.s; has[x.e] = 1; if (x.he !== "合") { free[x.e] += x.s; } if (x.yang) yangTop[x.e] = 1; });
    // 合中五行：若同五行有自由者（母雞），一併帶出；否則自成一格，不參與生剋
    const isolated = e => has[e] && free[e] === 0;
    const own = tot.slice(), out = tot.slice();
    // 找龍頭：存在、可流通、且其生我者不存在（或孤立）
    const live = e => has[e] && !isolated(e);
    const prev = e => (e + 4) % 5;
    const heads = [0, 1, 2, 3, 4].filter(e => live(e) && !live(prev(e)));
    const order = [];
    if (heads.length === 0 && [0, 1, 2, 3, 4].some(live)) { // 五行環生：取分數最高者為龍頭
      let h = 0; [0, 1, 2, 3, 4].forEach(e => { if (live(e) && own[e] > own[h]) h = e; }); heads.push(h);
    }
    heads.forEach(h => { let e = h; const seen = new Set(); while (live(e) && !seen.has(e)) { order.push(e); seen.add(e); e = gen(e); } });
    // 生：沿鏈累加；陰橋（全陰）只傳自身分數
    const got = [0, 0, 0, 0, 0];
    order.forEach(e => {
      const p = prev(e);
      if (!live(p) || !order.includes(p)) return;
      const bridgeAllYin = !yangTop[p];
      const gp = prev(p);
      const monitored = live(gp) && order.includes(gp) && order.indexOf(gp) < order.indexOf(p);
      const give = (bridgeAllYin && monitored) ? own[p] : out[p];
      out[e] = own[e] + give; got[e] = give;
    });
    // 被生而來的「印橋、比劫橋」也能流入孤立的合中五行
    [0, 1, 2, 3, 4].forEach(e => { if (isolated(e) && live(prev(e))) out[e] = own[e] + own[prev(e)]; });
    // 剋：無通關橋者相抵。
    // 若受剋者是施剋者的上游（母源），除非雙方皆陽（陽陽優先），否則不論剋（順生不回剋）。
    // 每個五行只打一場仗，優先處理施剋方優勢大的、陽陽者。
    const res = out.slice();
    const upstream = (b, a) => order.includes(b) && order.includes(a) && order.indexOf(b) < order.indexOf(a) && heads.some(h => { let e = h, seen = new Set(); let fb = false; while (live(e) && !seen.has(e)) { if (e === b) fb = true; if (e === a) return fb; seen.add(e); e = gen(e); } return false; });
    let pairs = [];
    [0, 1, 2, 3, 4].forEach(a => { const b = ctl(a); if (live(a) && live(b) && !live(gen(a))) { if (upstream(b, a) && !(yangTop[a] && yangTop[b])) return; pairs.push([a, b]); } });
    pairs.sort((x, y) => ((yangTop[y[0]] && yangTop[y[1]]) - (yangTop[x[0]] && yangTop[x[1]])) || ((res[y[0]] - res[y[1]]) - (res[x[0]] - res[x[1]])));
    const used = new Set(), applied = [];
    pairs.forEach(([a, b]) => { if (used.has(a) || used.has(b)) return; const r = res[a] - res[b]; res[a] = r; res[b] = -r; used.add(a); used.add(b); applied.push([a, b]); });
    pairs = applied;
    // 三方激戰：A 生 B、B 剋 C、C 剋 A（例：巳戌亥子）→ 水火土兩敗俱傷，皆論 0，並標示結構特殊
    const tri = [];
    [0, 1, 2, 3, 4].forEach(a => { const b = gen(a), c = ctl(b); if (live(a) && live(b) && live(c) && ctl(c) === a && !live(gen(b)) && Math.abs(res[b]) < 1e-9) { res[a] = 0; res[c] = 0; tri.push([a, b, c]); } });
    const monitor = [];
    [0, 1, 2, 3, 4].forEach(a => { const b = ctl(a); if (live(a) && live(b) && live(gen(a))) monitor.push([a, b]); });
    return { score: res, chain: order, heads, clashes: pairs, monitor, tri, isolated: [0, 1, 2, 3, 4].filter(isolated) };
  }

  // 本命：pillars = ["甲子","丙寅","戊辰","庚午"]（年月日時；時可為 null）
  function natal(pillars) {
    const P = pillars.filter(Boolean);
    const [y, m, d, h] = pillars;
    const dz = item(d[0], "日干"); dz.skip = true; // 日主不計分、不參與合化（司螢：日元無化之理）
    const stems = [item(y[0], "年干"), item(m[0], "月干"), dz]; if (h) stems.push(item(h[0], "時干"));
    const bra = [item(y[1], "年支"), item(m[1], "月支"), item(d[1], "日支")]; if (h) bra.push(item(h[1], "時支"));
    applyHe(stems, P); applyHe(bra, P);
    const all = stems.concat(bra);
    const f = flow(all);
    return { dayGan: GAN.indexOf(d[0]), items: all, stems, bra, ...f, monthE: ZHI_WX[ZHI.indexOf(m[1])] };
  }

  // 外氣（流年／流月）：本命生外氣為洩、外氣生本命為生、剋則相抵；合而不化減半
  function outer(nat, dyn) {
    const base = nat.score.slice(), d = [0, 0, 0, 0, 0], has = [0, 0, 0, 0, 0];
    nat.items.forEach(x => has[x.e] = 1);
    const notes = [];
    // 司螢居士：本命合化，逢歲運年月來生「被化者原本五行」的氣，被化者還原，變成合而不化（分數減半）。
    // 原例：甲己化土逢壬癸（水生甲木）還原；乙庚化金逢壬癸（水生乙木）還原；戊癸化火、丁壬化木逢庚辛（金生癸、壬）還原。
    const broken = new Set();
    nat.items.forEach(n => {
      if (n.he !== "化" || n.e === n.e0 || broken.has(n)) return;
      const killer = dyn.map(ch => item(ch, "外", "dyn")).find(x => gen(x.e) === n.e0);
      if (!killer) return;
      d[n.e] -= n.s; d[n.e0] += n.base / 2; broken.add(n);
      notes.push({ t: "破化", a: killer.ch, b: n.ch, pos: n.pos, from: n.e, to: n.e0 });
    });
    dyn.forEach(ch => {
      const x = item(ch, "外", "dyn");
      // 合：與本命同層相合者（天干找天干、地支找地支），合而不化
      const tgt = nat.items.find(n => n.gan === x.gan && !n.he && pairKey(n.ch, x.ch, x.gan ? GAN_HE : ZHI_HE));
      let s = x.base;
      if (tgt) { d[tgt.e] -= tgt.s / 2; s = x.base / 2; notes.push({ t: "合", a: x.ch, b: tgt.ch, pos: tgt.pos }); }
      // 同五行：比劫助
      if (has[x.e]) { d[x.e] += s; notes.push({ t: "助", a: x.ch, e: x.e }); }
      else { d[x.e] += 0; notes.push({ t: "新", a: x.ch, e: x.e, s }); }
      // 本命生外氣：洩
      const p = (x.e + 4) % 5;
      if (has[p] && base[p] > 0) { const take = Math.min(s, base[p] + d[p]); d[p] -= take; notes.push({ t: "洩", a: x.ch, e: p, v: take }); }
      // 外氣生本命
      const c = gen(x.e);
      if (has[c]) { d[c] += s; notes.push({ t: "生", a: x.ch, e: c, v: s }); }
      // 外氣剋本命
      const k = ctl(x.e);
      if (has[k]) { const v = Math.min(s, Math.max(base[k] + d[k], 0) + s); d[k] -= s; notes.push({ t: "剋", a: x.ch, e: k, v: s }); }
      // 本命剋外氣
      const kk = (x.e + 3) % 5;
      if (has[kk]) { d[kk] -= s / 2; notes.push({ t: "受剋", a: x.ch, e: kk }); }
    });
    return { delta: d, notes };
  }

  const SS = ["比肩", "劫財", "食神", "傷官", "偏財", "正財", "七殺", "正官", "偏印", "正印"];
  const GROUP = ["比劫", "食傷", "財星", "官殺", "印星"];
  const groupOf = (dayGan, e) => GROUP[(e - GAN_WX[dayGan] + 5) % 5];

  // 進氣表（老師「八字學／進氣表」為準）：各年干、年支在寅月…丑月進入的外氣
  const QI_GAN = {
    甲: "甲癸,甲癸,甲癸,甲癸,甲,,,,甲,甲乙,甲乙,甲乙", 乙: "甲乙,甲乙,甲乙,乙,,,,乙,乙丙,乙丙,乙丙,乙丙",
    丙: "乙丙,乙丙,丙,,,,丙,丙,丙,丙,丙,丙", 丁: "丙,,,,,丁,丁,丁,丁,丁,丁,丁",
    戊: ",,,,戊,戊,戊,戊,戊,戊,戊,", 己: ",,,己,己,己,己,己,己,己,,", 庚: ",,庚,庚,庚,庚,庚,庚,庚,,,",
    辛: ",辛,辛,辛,辛,辛,辛,辛,,,,辛", 壬: "辛壬,辛壬,辛壬,辛壬,辛壬,辛壬,壬,,,,壬,癸壬", 癸: "癸壬,癸壬,癸壬,癸壬,癸壬,癸,,,,癸,甲癸,甲癸"
  };
  const QI_ZHI = {
    子: "子亥,子亥,子亥,子亥,子亥,子亥,,,,,子,子丑", 丑: "子丑,子丑,子丑,子丑,子丑,子丑,,,,,,丑",
    寅: "丑寅,丑寅,丑寅,丑寅,丑寅,丑寅,寅,,,,,", 卯: ",卯,卯,卯,卯,卯,卯,卯,,,,", 辰: ",,辰,辰,辰,辰,辰,辰,辰,,,",
    巳: ",,,巳,巳,巳,巳,巳,巳,巳,,", 午: ",,,,午,午,午,午,午,午,午,", 未: ",,,,,未,未申,未申,未申,未申,未申,未申",
    申: "申,申,申,申,,,申,申酉,申酉,申酉,申酉,申酉", 酉: "申酉,申酉,申酉,申酉,酉,,,酉,酉戌,酉戌,酉戌,酉戌",
    戌: "酉戌,酉戌,酉戌,酉,酉,,,,戌,戌亥,戌亥,戌亥", 亥: "戌亥,戌亥,戌亥,亥,亥,亥,,,,亥,子亥,子亥"
  };
  // 司螢居士修正（《八字洩天機》，翁良杰〈司螢進氣公理〉引述並經個案驗證）：
  // 陰干、陰支的進氣點與其陽干、陽支相同，即比表上提早一個月進氣
  // （例：乙丑年乙木起於甲申月而非乙酉月；丁卯年卯支起於壬寅月而非癸卯月）。
  const YIN_G = "乙丁己辛癸", YIN_Z = "丑卯巳未酉亥";
  function siying(row, ch) {
    const m = row.split(",");
    if (!(YIN_G + YIN_Z).includes(ch)) return m;
    const out = m.slice();
    for (let i = 1; i < 12; i++) if (m[i].includes(ch) && !m[i - 1].includes(ch)) out[i - 1] = m[i - 1] + ch;
    return out;
  }
  const qiOf = (yearGZ, mi) => ({ gan: siying(QI_GAN[yearGZ[0]], yearGZ[0])[mi].split(""), zhi: siying(QI_ZHI[yearGZ[1]], yearGZ[1])[mi].split("") });
  const QI2027 = Array.from({ length: 12 }, (_, i) => { const q = qiOf("丁未", i); return q.gan.concat(q.zhi); });
  const MONTHS2027 = ["壬寅", "癸卯", "甲辰", "乙巳", "丙午", "丁未", "戊申", "己酉", "庚戌", "辛亥", "壬子", "癸丑"];
  // 無年干支進氣的月份，流月力量等同流年（胡一鳴）；依司螢修正後丁未年為卯、辰、巳三個月
  const KEY_MONTHS = QI2027.map((q, i) => q.length ? -1 : i).filter(i => i >= 0);

  // 生抑洩扶：日主（比劫＋印）強者喜食傷洩、財耗、官殺抑；弱者喜印生、比劫扶
  function weights(nat) {
    const de = GAN_WX[nat.dayGan], s = nat.score;
    const self = s[de] + s[(de + 4) % 5], other = s.reduce((a, b) => a + b, 0) - self;
    const strong = self >= other;
    const W = strong ? { 比劫: -1, 印星: -1, 食傷: 1.2, 財星: 1, 官殺: 0.8 } : { 比劫: 1, 印星: 1.2, 食傷: -1, 財星: -1, 官殺: -1.2 };
    return { strong, w: [0, 1, 2, 3, 4].map(e => W[groupOf(nat.dayGan, e)]) };
  }
  function xiji(nat) {
    const { strong, w } = weights(nat), es = [0, 1, 2, 3, 4];
    return { strong, xi: es.filter(e => w[e] > 0).sort((a, b) => w[b] - w[a]), ji: es.filter(e => w[e] < 0).sort((a, b) => w[a] - w[b] || (groupOf(nat.dayGan, a) === "比劫" ? -1 : 1)) };
  }
  function judge(nat, delta) {
    const { w } = weights(nat);
    return delta.reduce((v, d, e) => v + d * w[e], 0);
  }

  function year2027(pillars) {
    const nat = natal(pillars);
    const y = outer(nat, ["丁", "未"]);
    const dg = nat.dayGan;
    const rank = [0, 1, 2, 3, 4].map(e => ({ e, g: groupOf(dg, e), d: y.delta[e], base: nat.score[e] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const months = MONTHS2027.map((gz, i) => {
      const dyn = [gz[0], gz[1]].concat(QI2027[i]);
      const o = outer(nat, dyn);
      return { i, gz, key: KEY_MONTHS.includes(i), v: judge(nat, o.delta) * (KEY_MONTHS.includes(i) ? 1.3 : 1) };
    });
    const sorted = months.slice().sort((a, b) => a.v - b.v);
    const special = nat.isolated.length > 1 || nat.tri.length > 0 || nat.heads.length === 0;
    return { nat, year: y, axis: rank[0], rank, months, warn: sorted.slice(0, 2).map(m => m.i).sort((a, b) => a - b), best: sorted[11].i, total: judge(nat, y.delta), special };
  }

  const API = { GAN, ZHI, WX, natal, outer, judge, weights, xiji, qiOf, QI_GAN, QI_ZHI, flow, item, applyHe, year2027, groupOf, MONTHS2027, QI2027, KEY_MONTHS };
  if (typeof module !== "undefined") module.exports = API; else root.XFBazi = API;
})(typeof window !== "undefined" ? window : globalThis);
