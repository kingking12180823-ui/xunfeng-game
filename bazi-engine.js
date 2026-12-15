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
    pairs.forEach(([a, b]) => { if (used.has(a) || used.has(b)) return; const atk = (!yangTop[a] && yangTop[b]) ? res[a] / 2 : res[a]; const r = atk - res[b]; res[a] = r; res[b] = -r; used.add(a); used.add(b); applied.push([a, b]); });
    pairs = applied;
    // 三方激戰：A 生 B、B 剋 C、C 剋 A（例：巳戌亥子）→ 水火土兩敗俱傷，皆論 0，並標示結構特殊
    const tri = [];
    [0, 1, 2, 3, 4].forEach(a => { const b = gen(a), c = ctl(b); if (live(a) && live(b) && live(c) && ctl(c) === a && !live(gen(b)) && Math.abs(res[b]) < 1e-9) { res[a] = 0; res[c] = 0; tri.push([a, b, c]); } });
    const monitor = [];
    [0, 1, 2, 3, 4].forEach(a => { const b = ctl(a); if (live(a) && live(b) && live(gen(a))) monitor.push([a, b]); });
    return { score: res, chain: order, heads, clashes: pairs, monitor, tri, isolated: [0, 1, 2, 3, 4].filter(isolated) };
  }

  // 本命：pillars = ["甲子","丙寅","戊辰","庚午"]（年月日時；時可為 null）
  // 天干、地支分開流通、各自計分（鄭文堡：干支分開來論；胡一鳴：天干喜忌與地支喜忌可以不同）
  function natal(pillars) {
    const P = pillars.filter(Boolean);
    const [y, m, d, h] = pillars;
    const dz = item(d[0], "日干"); dz.skip = true; // 日主不計分、不參與合化（司螢：日元無化之理）
    const stems = [item(y[0], "年干"), item(m[0], "月干"), dz]; if (h) stems.push(item(h[0], "時干"));
    const bra = [item(y[1], "年支"), item(m[1], "月支"), item(d[1], "日支")]; if (h) bra.push(item(h[1], "時支"));
    applyHe(stems, P); applyHe(bra, P);
    const fG = flow(stems), fZ = flow(bra);
    const score = [0, 1, 2, 3, 4].map(e => fG.score[e] + fZ.score[e]);
    const special = fG.isolated.length + fZ.isolated.length > 1 || fG.tri.length + fZ.tri.length > 0 || !fG.heads.length || !fZ.heads.length;
    return { dayGan: GAN.indexOf(d[0]), pillars: P, items: stems.concat(bra), stems, bra, score, scoreG: fG.score, scoreZ: fZ.score, fG, fZ, special, isolated: fG.isolated.concat(fZ.isolated), tri: fG.tri.concat(fZ.tri), heads: fG.heads.concat(fZ.heads), monthE: ZHI_WX[ZHI.indexOf(m[1])] };
  }

  // 剋的力量：陰剋陽打五折（鄭文堡 SOP 陰剋陽無力、胡一鳴陰剋陽力小、黃冠寰異陰陽剋不盡；老師裁定 ×0.5）
  // 規則開關（圓桌比對各家用；預設＝老師裁定版）
  const OPT = { wall: true, chugan: true, tiaohou: true };
  const canKill = (a, b) => !(!a.yang && b.yang);
  // 依本命某一層重建（被外氣合走、剋走的字暫時退出；逢運還原者回到原五行）
  function rebuild(nat, isGan, removed, broken) {
    const list = (isGan ? nat.stems : nat.bra).filter(x => !removed.has(x.pos)).map(x => { const y = item(x.ch, x.pos); if (x.skip) y.skip = true; return y; });
    applyHe(list, nat.pillars);
    list.forEach(x => { if (x.he === "化" && broken.has(x.pos)) { x.e = x.e0; x.s = x.base / 2; x.he = "合"; } });
    return list;
  }
  const POS_ORDER = ["年干", "月干", "時干", "年支", "月支", "日支", "時支"];
  // 外氣（流年／流月／大運）作用於本命某一層
  // 1. 外氣先彼此作用：相合者互相牽絆、相剋者一傷一耗，都不再攻本命（鄭：動態優先作用；胡：外圍先發生；黃：先看外氣交互）
  // 2. 外氣生本命合化字的原五行 → 還原（司螢：逢運還原）
  // 3. 外氣合走本命字 → 該字暫時退出，本命重新流通（鄭：因合放財、龍頭被合；隔柱之字一拍即合）
  // 4. 外氣剋本命合中之字 → 拆合，被剋者退出、合伴放出（鄭：流年拆本命合；胡：剋掉保鏢）
  // 5. 剩下的外氣加入本命一起流通，與原本命比較得出增減
  function outerLayer(nat, isGan, ds, notes) {
    const base = isGan ? nat.scoreG : nat.scoreZ;
    const free = () => ds.filter(x => !x.out && !x.bound && !x.blocked);
    const isM = x => /^月[干支]$/.test(x.lab || ""), isY = x => /年.氣/.test(x.lab || "");
    for (let i = 0; i < ds.length; i++) for (let j = i + 1; j < ds.length; j++) {
      const a = ds[i], b = ds[j];
      if (a.out || a.bound || b.out || b.bound) continue;
      if (a.lab && a.lab === b.lab && /年.氣/.test(a.lab)) continue; // 同年並氣：彼此不互動（司螢）
      if (pairKey(a.ch, b.ch, isGan ? GAN_HE : ZHI_HE)) { a.bound = b.bound = true; a.heMate = b; b.heMate = a; notes.push({ t: "外合", a: a.ch, b: b.ch, la: a.lab, lb: b.lab }); }
    }
    const fx = free().sort((p, q) => (q.yang - p.yang));
    fx.forEach(a => {
      if (a.out) return;
      const b = fx.find(b => b !== a && !b.out && ctl(a.e) === b.e && canKill(a, b) && !(a.lab && a.lab === b.lab && /年.氣/.test(a.lab)));
      if (b) { b.out = a.out = true; b.hitBy = a; notes.push({ t: "外剋", a: a.ch, b: b.ch, la: a.lab, lb: b.lab }); }
    });
    const removed = new Set(), broken = new Set();
    // 出干（鄭文堡、胡一鳴；老師裁定）：外氣與本命同字，本命那個字就站上城牆，跟外氣當一個字看。
    // 外氣被剋 → 本命同字跟著受傷；外氣被合 → 本命同字跟著被綁。日主只算流年、流月出干（鄭：大運出干不等於日主出干）。
    const natL = isGan ? nat.stems : nat.bra;
    if (OPT.chugan) ds.forEach(d => {
      const by = d.hitBy || (d.bound && d.heMate) || null, how = d.hitBy ? "剋" : by ? "合" : null;
      natL.filter(n => n.ch === d.ch).forEach(n => {
        if (n.skip) {
          if (/大運/.test(d.lab || "")) return;
          notes.push({ t: "日主出干", how: how || "在", a: by ? by.ch : "", b: d.ch, la: d.lab, lb: by ? by.lab : "" });
          return;
        }
        if (!how || removed.has(n.pos)) return;
        removed.add(n.pos);
        notes.push({ t: "出干", how, a: by.ch, b: d.ch, pos: n.pos, la: d.lab, lb: by.lab, s: d.s });
      });
    });
    let list = rebuild(nat, isGan, removed, broken);
    free().forEach(x => list.forEach(n => {
      if (n.he === "化" && n.e !== n.e0 && !broken.has(n.pos) && gen(x.e) === n.e0) { broken.add(n.pos); notes.push({ t: "破化", a: x.ch, b: n.ch, pos: n.pos, from: n.e, to: n.e0 }); }
    }));
    list = rebuild(nat, isGan, removed, broken);
    const order = n => POS_ORDER.indexOf(n.pos);
    const heNat = x => {
      const n = list.filter(n => !n.skip && !n.he && !removed.has(n.pos) && pairKey(n.ch, x.ch, isGan ? GAN_HE : ZHI_HE)).sort((p, q) => order(p) - order(q))[0]
        || list.find(n => removed.has(n.pos) && pairKey(n.ch, x.ch, isGan ? GAN_HE : ZHI_HE));
      if (!n) return;
      x.bound = true;
      if (!removed.has(n.pos)) { removed.add(n.pos); notes.push({ t: "合", a: x.ch, b: n.ch, pos: n.pos, e: n.e, la: x.lab, k: x.k, s: x.s }); }
      else notes.push({ t: "合", a: x.ch, b: n.ch, pos: n.pos, e: n.e, again: true });
    };
    // 城牆（老師裁定，依胡一鳴外圍先發生）：流年的氣在、且沒被大運或本命合住 → 流月進不了本命，只能先跟流年的氣作用
    free().filter(x => !isM(x)).forEach(heNat);
    const walls = free().filter(isY);
    if (OPT.wall && walls.length) free().filter(isM).forEach(m => {
      m.blocked = true;
      const w = walls.find(w => gen(m.e) === w.e || m.e === w.e || gen(w.e) === m.e || ctl(m.e) === w.e) || walls[0];
      let rel = "擋";
      if (gen(m.e) === w.e) { w.s += m.s / 2; rel = "生"; }
      else if (m.e === w.e) { w.s += m.s / 2; rel = "助"; }
      else if (gen(w.e) === m.e) { w.s = Math.max(w.s - m.s / 2, w.s / 2); rel = "洩"; }
      else if (ctl(m.e) === w.e) { w.s = Math.max(w.s - m.s / 4, w.s / 2); rel = "剋"; }
      notes.push({ t: "城牆", a: m.ch, b: w.ch, la: m.lab, lb: w.lab, rel });
    });
    free().filter(isM).forEach(heNat);
    free().forEach(x => {
      const n = list.filter(n => !n.skip && n.he === "合" && !removed.has(n.pos) && ctl(x.e) === n.e && canKill(x, n)).sort((p, q) => order(p) - order(q))[0];
      if (!n) return;
      const mate = list.find(m => m !== n && m.he === "合" && m.heWith === n.heWith && Math.abs(order(m) - order(n)) <= 2);
      x.out = true; removed.add(n.pos);
      notes.push({ t: "拆合", a: x.ch, b: n.ch, pos: n.pos, mate: mate ? mate.ch : "", e: n.e, la: x.lab, k: x.k, s: x.s });
      notes.push({ t: "剋", a: x.ch, e: n.e, v: x.s });
    });
    const before = rebuild(nat, isGan, new Set(), broken);
    list = rebuild(nat, isGan, removed, broken);
    const seenHe = new Set(); list.forEach(n => { if (n.he) { const was = before.find(b => b.pos === n.pos); if (was && !was.he && !seenHe.has(n.heWith + n.pos)) { const m = list.find(o => o !== n && o.heWith === n.heWith && o.he); if (m) seenHe.add(m.heWith + m.pos); notes.push({ t: "一拍即合", a: n.ch, b: m ? m.ch : "", pos: n.pos }); } } });
    before.forEach(b => { if (b.he && !removed.has(b.pos)) { const now = list.find(n => n.pos === b.pos); if (now && !now.he) notes.push({ t: "放出", a: b.ch, pos: b.pos, e: b.e }); } });
    const rem = free();
    const has = [0, 0, 0, 0, 0]; list.forEach(n => { if (!n.skip) has[n.e] = 1; });
    rem.forEach(x => {
      if (has[x.e]) notes.push({ t: "助", a: x.ch, e: x.e }); else notes.push({ t: "新", a: x.ch, e: x.e, s: x.s });
      const p = (x.e + 4) % 5; if (has[p]) notes.push({ t: "洩", a: x.ch, e: p, v: x.s });
      if (has[gen(x.e)]) notes.push({ t: "生", a: x.ch, e: gen(x.e), v: x.s });
      if (has[ctl(x.e)]) notes.push({ t: "剋", a: x.ch, e: ctl(x.e), v: x.yang || !list.some(n => n.e === ctl(x.e) && n.yang) ? x.s : x.s / 2 });
      if (has[(x.e + 3) % 5]) notes.push({ t: "受剋", a: x.ch, e: (x.e + 3) % 5 });
    });
    // 逐字受傷或得利（胡一鳴：看哪件事，就看代表那件事的字受傷或得利）
    const hits = [];
    notes.forEach(nt => { if ((nt.t === "合" && !nt.again) || nt.t === "拆合") { const n0 = (isGan ? nat.stems : nat.bra).find(n => n.pos === nt.pos); if (n0 && nt.k != null && !hits.some(h => h.pos === nt.pos && (h.ev === "合走" || h.ev === "拆合"))) hits.push({ pos: nt.pos, ch: n0.ch, e: n0.e, ev: nt.t === "合" ? "合走" : "拆合", by: nt.a, byLab: nt.la || "", k: nt.k, s: nt.s || 1, dir: -1 }); } });
    notes.forEach(nt => { if (nt.t === "出干") { const n0 = (isGan ? nat.stems : nat.bra).find(n => n.pos === nt.pos); if (n0 && !hits.some(h => h.pos === nt.pos && /出干/.test(h.ev))) hits.push({ pos: nt.pos, ch: n0.ch, e: n0.e, ev: nt.how === "剋" ? "出干受剋" : "出干被合", by: nt.a, byLab: nt.lb || "", via: nt.la || "", k: -1, s: nt.s || 1, dir: -1 }); } });
    notes.forEach(nt => { if (nt.t === "放出" || nt.t === "一拍即合") { const n0 = list.find(n => n.pos === nt.pos); if (n0) hits.push({ pos: nt.pos, ch: n0.ch, e: n0.e, ev: nt.t, by: "", byLab: "", k: -1, s: 0.5, dir: nt.t === "放出" ? 1 : -1 }); } });
    list.filter(n => !n.skip).forEach(n => rem.forEach(x => {
      let ev = null, dir = 0, v = x.s, guard = "";
      if (ctl(x.e) === n.e) { ev = "受剋"; dir = -1; if (!canKill(x, n)) v /= 2;
        const g1 = list.find(m => m !== n && ctl(m.e) === x.e), g2 = list.find(m => m !== n && gen(x.e) === m.e && gen(m.e) === n.e);
        if (g1) guard = g1.pos + g1.ch + "制住來剋者"; else if (g2) guard = g2.pos + g2.ch + "通關化解"; }
      else if (gen(x.e) === n.e) { ev = "得生"; dir = 1; }
      else if (x.e === n.e) { ev = "比助"; dir = 1; v /= 2; }
      else if (gen(n.e) === x.e) { ev = "被洩"; dir = -1; v /= 2; }
      if (ev) hits.push({ pos: n.pos, ch: n.ch, e: n.e, ev, by: x.ch, byLab: x.lab, k: x.k, s: guard ? v / 2 : v, dir, guard });
    }));
    const f = flow(list.concat(rem.map(x => { const y = item(x.ch, "外", "dyn"); y.s = x.s; return y; })));
    return { delta: [0, 1, 2, 3, 4].map(e => f.score[e] - base[e]), removed: [...removed], broken: [...broken], hits };
  }
  // wts：各外氣字的力量比例（0～1）。大運：天干第 1 年 10 分逐年遞減、地支第 1 年 1 分逐年遞增（老師裁定）
  // 有比例者：該層分別算「有這個字」與「沒有這個字」，再依比例混合
  function outer(nat, dyn, labels, wts) {
    const notes = [];
    const ds = dyn.map((ch, i) => Object.assign(item(ch, "外", "dyn"), { k: i, lab: labels ? labels[i] : "", w: wts && wts[i] != null ? wts[i] : 1 }));
    const run = (isGan, list) => {
      const p = list.find(x => x.w < 1);
      if (!p) return outerLayer(nat, isGan, list.map(x => Object.assign(item(x.ch, "外", "dyn"), { k: x.k, lab: x.lab })), notes);
      const n1 = [], n0 = [];
      const a = outerLayer(nat, isGan, list.map(x => Object.assign(item(x.ch, "外", "dyn"), { k: x.k, lab: x.lab })), n1);
      const b = outerLayer(nat, isGan, list.filter(x => x !== p).map(x => Object.assign(item(x.ch, "外", "dyn"), { k: x.k, lab: x.lab })), n0);
      notes.push(...(p.w >= 0.5 ? n1 : n0));
      notes.push({ t: "力量", a: p.ch, lab: p.lab, w: p.w });
      const hits = (p.w >= 0.5 ? a.hits : b.hits).map(h => h.k === p.k ? Object.assign({}, h, { s: h.s * p.w }) : h);
      return { delta: [0, 1, 2, 3, 4].map(e => a.delta[e] * p.w + b.delta[e] * (1 - p.w)), hits };
    };
    const G = run(true, ds.filter(x => x.gan)), Z = run(false, ds.filter(x => !x.gan));
    return { delta: [0, 1, 2, 3, 4].map(e => G.delta[e] + Z.delta[e]), dG: G.delta, dZ: Z.delta, notes, hits: (G.hits || []).concat(Z.hits || []) };
  }
  // 大運第幾年（1～10）→ 天干、地支力量
  const yunW = k => { k = Math.max(1, Math.min(10, k)); return { gan: (11 - k) / 10, zhi: k / 10 }; };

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
  const TH_WIN = [0, 1, 0, -0.4, -0.6], TH_SUM = [0, -0.6, -0.3, 0.3, 1];
  function tiaohou(nat) { const z = nat.bra && nat.bra[1] && nat.bra[1].ch; return "亥子丑寅".includes(z) ? "冬" : "巳午未".includes(z) ? "夏" : ""; }
  // layer：G＝天干、Z＝地支、省略＝合計（天干地支各自定強弱喜忌）
  function weights(nat, layer) {
    const de = GAN_WX[nat.dayGan], s = layer === "G" ? nat.scoreG : layer === "Z" ? nat.scoreZ : nat.score;
    const self = s[de] + s[(de + 4) % 5], other = s.reduce((a, b) => a + b, 0) - self;
    const strong = self >= other;
    const W = strong ? { 比劫: -1, 印星: -1, 食傷: 1.2, 財星: 1, 官殺: 0.8 } : { 比劫: 1, 印星: 1.2, 食傷: -1, 財星: -1, 官殺: -1.2 };
    const w = [0, 1, 2, 3, 4].map(e => W[groupOf(nat.dayGan, e)]);
    // 調候（司螢、胡一鳴；老師裁定 12/14）：亥子丑寅月生要火暖局、怕金水；巳午未月生要水潤局、怕火與燥土。春秋不論。
    // 夏天調候以地支的水為主（司螢：天干水只是外表），天干層減半。
    const th = OPT.tiaohou ? tiaohou(nat) : "";
    if (th) { const k = th === "夏" && layer === "G" ? 0.5 : 1; (th === "冬" ? TH_WIN : TH_SUM).forEach((v, e) => { w[e] += v * k; }); }
    return { strong, w, th };
  }
  function xiji(nat, layer) {
    const { strong, w } = weights(nat, layer), es = [0, 1, 2, 3, 4];
    return { strong, xi: es.filter(e => w[e] > 0).sort((a, b) => w[b] - w[a]), ji: es.filter(e => w[e] < 0).sort((a, b) => w[a] - w[b] || (groupOf(nat.dayGan, a) === "比劫" ? -1 : 1)) };
  }
  // judge(nat, outer結果)：天干增減×天干喜忌＋地支增減×地支喜忌；judge(nat, 陣列, layer)：單層
  function judge(nat, d, layer) {
    if (d && d.dG) return judge(nat, d.dG, "G") + judge(nat, d.dZ, "Z");
    const { w } = weights(nat, layer);
    return d.reduce((v, x, e) => v + x * w[e], 0);
  }

  // 任一年：年柱、十二流月、重點月（無年干支進氣者）
  const yearGZ = Y => { const i = ((Y - 4) % 60 + 60) % 60; return GAN[i % 10] + ZHI[i % 12]; };
  const monthsOf = Y => { const g = GAN.indexOf(yearGZ(Y)[0]), st = [2, 4, 6, 8, 0][g % 5]; return Array.from({ length: 12 }, (_, i) => GAN[(st + i) % 10] + ZHI[(2 + i) % 12]); };
  const keyMonths = ygz => Array.from({ length: 12 }, (_, i) => i).filter(i => { const q = qiOf(ygz, i); return !q.gan.length && !q.zhi.length; });
  function yearCard(pillars, Y) {
    Y = Y || 2027;
    const ygz = yearGZ(Y), MS = monthsOf(Y), KM = keyMonths(ygz);
    const nat = natal(pillars);
    const y = outer(nat, [ygz[0], ygz[1]]);
    const dg = nat.dayGan;
    const rank = [0, 1, 2, 3, 4].map(e => ({ e, g: groupOf(dg, e), d: y.delta[e], base: nat.score[e] })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const months = MS.map((gz, i) => {
      const q = qiOf(ygz, i), dyn = [gz[0], gz[1]].concat(q.gan, q.zhi);
      const o = outer(nat, dyn, ["月干", "月支"].concat(q.gan.map(() => "年干氣"), q.zhi.map(() => "年支氣")));
      return { i, gz, key: KM.includes(i), v: judge(nat, o) * (KM.includes(i) ? 1.3 : 1) };
    });
    const sorted = months.slice().sort((a, b) => a.v - b.v);
    const special = nat.special;
    return { Y, ygz, nat, year: y, axis: rank[0], rank, months, warn: sorted.slice(0, 2).map(m => m.i).sort((a, b) => a - b), best: sorted[11].i, total: judge(nat, y), special };
  }
  const year2027 = pillars => yearCard(pillars, 2027);

  const API = { OPT, yearGZ, monthsOf, keyMonths, yearCard, tiaohou, yunW, GAN, ZHI, WX, natal, outer, judge, weights, xiji, qiOf, QI_GAN, QI_ZHI, flow, item, applyHe, year2027, groupOf, MONTHS2027, QI2027, KEY_MONTHS };
  if (typeof module !== "undefined") module.exports = API; else root.XFBazi = API;
})(typeof window !== "undefined" ? window : globalThis);
