# 陽宅辨煞（xunfeng-game）防護說明

本站是巽風堪輿研究中心的公開引流遊戲，**維持可被 Google 收錄**（行銷需要），
因此不加登入、不加 noindex；防護原則是「最高防護、但不影響客人使用」。

與奇門遁甲系統 v0.25.0 相同的四項做法：

## 1. 解讀規則移到伺服器端（反蒸餾核心）
- 流年卡的斷語規則（原 `xf-reading.js`）已移到 `api/_reading-lib.js`，**不再隨網頁下放給瀏覽器**。
  - `api/` 底下、底線開頭的檔案不會被當成公開路由，外部抓不到 `/xf-reading.js`。
- 前端（`2027.html`、`2027-beta.html`）改呼叫 `POST /api/reading`，只拿到「自己這組生日」的結果，拿不到整張規則表。
- 四柱計算（`bazi-engine.js`）屬一般曆法、非核心機密，留在前端以維持即時顯示。
- 共用此規則的 `api/_liuyue.js`、`pay/src/engine.js` 已一併改為新路徑。
- 代價：流年卡需要連線才能跑（無法離線）；本來就是線上使用，不影響商業模式。

## 2. 資料介面次數限制
- `api/reading.js`：同一 IP 每小時最多 60 次（Redis 計數；Redis 不在時自動退回不限制，不擋正常客人）。
- 其餘資料介面（`api/ask.js`、`api/unlock.js` 等）原本已有 HMAC token 驗證與 Redis 控管。

## 3. 程式壓縮
- `index.html` 上線版為壓縮版；**可讀原始碼保留在 `index.src.html`**。
  - 日後維護：改 `index.src.html` → 重新壓縮覆蓋 `index.html`。
- 壓縮方式：去空白＋語法精簡，**不改識別字名稱**。原因：本頁有 78 個 inline `onclick` 直接叫全域函式，改名會讓遊戲壞掉。
  - 若要做更徹底的「識別字打亂」，需先把 inline 事件改寫成 `addEventListener`，屬較大改動，另案處理。

## 4. 著作權聲明
- 所有客人頁面 `<head>` 加入 `name="copyright"` 著作權 meta，明示禁止複製、改作、反組譯、散布、用於訓練或蒸餾模型。

## 安全標頭（vercel.json）
- `X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy`、`Permissions-Policy`、`CSP: frame-ancestors 'self'`（防框架劫持）。
- **未加 noindex**：本站需要被搜尋引擎收錄。

## 驗收
- 改前、改後皆以瀏覽器實測，畫面與功能一致才合併 main 部署。
