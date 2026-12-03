// 流月詳批（系統版）：把推算結果轉成一般人看得懂的逐半月說明
import { compute } from './engine.js';

const MONTH_NAME = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
// 時辰序號（流年卡的選單值）→ 推算用時刻
export const HOUR_OF = (k) => (k === null ? null : k === 0 ? 0 : k === 12 ? 23 : k * 2);
export const HOUR_NAME = ['早子時', '丑時', '寅時', '卯時', '辰時', '巳時', '午時', '未時', '申時', '酉時', '戌時', '亥時', '晚子時'];

const plain = (t) => String(t || '').split('・').pop();   // 去掉十神術語前綴，只留白話標題

// 依性別保留「男命／女命」的句子，去掉不適用的另一半
function bySex(t, sex) {
  const other = sex === 'm' ? '女命' : '男命', mine = sex === 'm' ? '男命' : '女命';
  const out = [];
  for (const sen of String(t || '').split(/(?<=[。；])/).map((x) => x.trim()).filter(Boolean)) {
    if (!/^[男女]命/.test(sen)) { out.push(sen); continue; }
    const end = /[。；]$/.test(sen) ? sen.slice(-1) : '';
    const keep = sen.replace(/[。；]$/, '').split('，').filter((x) => x.startsWith(mine)).map((x) => x.slice(2));
    if (keep.length) out.push('此外，' + keep.join('，') + (end || '。'));
  }
  return out.join('').replace(/；$/, '。');
}

// 白話建議：依「哪一類事情」×「變強或變弱」×「對你有利或不利」給一句人話
const ADV = {
  印星: { ug: '有貴人、長輩願意幫忙，適合進修、考證照、辦文件手續', ub: '容易想太多、太依賴別人；長輩或別人的意見參考就好，自己拿主意', dg: '少靠別人，自己做決定反而順', db: '文件、合約容易出錯，簽名前多看兩遍；靠山變少，凡事自己來' },
  食傷: { ug: '適合表現自己：提案、談判、做行銷、發表作品', ub: '話多容易出錯、得罪人，開口前先想三秒', dg: '少說多做，低調反而有利', db: '想說的說不出口、心情悶，找信任的人聊聊或寫下來' },
  財星: { ug: '有進財機會，適合談生意、收款、做財務規劃', ub: '錢來得快去得也快，花費和投資都要節制', dg: '花錢的壓力變小，專心本業就好', db: '收入偏緊、容易破財，大筆支出盡量往後延' },
  官殺: { ug: '工作上有表現機會，肯扛責任會被看見', ub: '壓力大、上司或客戶要求多，量力而為、不要硬扛', dg: '工作壓力變小，可以喘口氣、調整步調', db: '工作提不起勁、容易鬆散，自己訂好進度' },
  比劫: { ug: '朋友、同事幫得上忙，適合找人合作', ub: '競爭多、利益容易被分走；不借錢、合夥事先講清楚', dg: '少了競爭干擾，專心做自己的事', db: '容易孤軍奮鬥、信心不足，主動開口找人幫忙' },
};
// 運勢指數 0–100（50 為平）
export const idx = (v) => Math.round(50 + 40 * Math.tanh(v / 8));
const LV = [[70, '大吉', '這半個月氣勢旺，想做的事可以主動出手。'], [60, '吉', '整體順，適合照計畫往前推。'], [45, '平', '不好不壞，照常做事，不必冒進。'], [35, '偏弱', '力氣不太夠，以守為主，重要決定往後延。'], [0, '凶', '要特別小心：少做大決定，顧好身體、錢和人際。']];
export const level = (n) => LV.find((x) => n >= x[0]);
const ratio = (n) => { let j = Math.max(5, Math.min(95, Math.round(n / 5) * 5)); if (j === 50) j = n >= 50 ? 55 : 45; return `吉${j}／凶${100 - j}`; };

function halfText(h, sex) {
  const good = [], warn = [];
  for (const ln of h.lines) {
    const m = /^.+?・(.+?) ([+-]?[\d.]+)：.+?（(合喜用|犯忌)）$/.exec(ln);
    if (!m || !ADV[m[1]]) continue;
    const up = Number(m[2]) > 0, ok = m[3] === '合喜用';
    (ok ? good : warn).push(ADV[m[1]][(up ? 'u' : 'd') + (ok ? 'g' : 'b')]);
  }
  const n = idx(h.v), L = level(n);
  return { n, lv: L[1], say: L[2], ratio: ratio(n), theme: plain(h.main), themeD: bySex(h.mainD, sex), good, warn };
}
const plainEvent = (e) => String(e).replace(/^[^：]*：/, '').replace(/[年月日時]柱（(.+?)）/g, '$1');

export function buildReport(person) {
  const r = compute({ y: person.y, m: person.m, d: person.d, hour: HOUR_OF(person.h), minute: 0, sex: person.s });
  const months = r.months.map((m) => ({
    name: MONTH_NAME[m.i], gz: m.gz, from: m.from, to: m.to, key: m.key,
    first: halfText(m.S, person.s), second: halfText(m.Z, person.s), events: m.zr.map(plainEvent),
  }));
  months.forEach((m) => { m.n = Math.round((m.first.n + m.second.n) / 2); });
  const avg = Math.round(months.reduce((a, m) => a + m.n, 0) / months.length);
  const rank = [...months].sort((a, b) => b.n - a.n);
  const summary = { avg, lv: level(avg)[1], ratio: ratio(avg), best: rank.slice(0, 3).map((m) => m.name), worst: rank.slice(-3).reverse().map((m) => m.name) };
  return {
    summary, name: person.name || '',
    birth: `${person.y}/${person.m}/${person.d}`,
    hourName: person.h === null ? '時辰不詳' : HOUR_NAME[person.h],
    sex: person.s === 'm' ? '男' : '女',
    pillars: r.pillars.map((p) => p || '—'),
    lunar: r.lunar,
    strong: r.strong,
    xi: r.xi, ji: r.ji,
    dayun: r.dayun.cur,
    special: r.special,
    year: { ...r.year, axis: plain(r.year.axis), main: bySex(r.year.main, person.s) },
    months,
  };
}
