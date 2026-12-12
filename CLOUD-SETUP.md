# 森庭 MORINIWA v140 雲端模式

狀態：伺服器、資料庫安全規則和前端整合已加入。此 GitHub Pages 專案不會自行啟用 Firebase。未設定前，雲端入口顯示等待設定；原本本機版仍可使用。請勿把 Firebase Admin 金鑰、Google OAuth 私密金鑰或服務帳戶憑證提交到 GitHub。

## 強制 Google 登入（v140）
- online-config.json 的 `enabled=true` 且 `required` 不是 false 時，所有入口（island.html、index.html、PWA）一律進入雲端版，必須先用 Google 登入，本機版入口隱藏。
- 想先只讓自己測試、不影響一般玩家：把 `required` 設為 false，再用 island.html?online=1 進入。
- 遊戲啟動時會讀取一次設定（最多等 4 秒）；離線時沿用上次的設定。

## 開通步驟
1. 建立專用 Firebase 專案（不要把此專案的全拒絕 Firestore Rules 套用到其他正式系統）。建立 Firestore，啟用 Authentication → Google；加入授權網域 xieyaozhong.github.io。
2. 建立 Web App 並取得公開 Firebase Web Config（apiKey、authDomain、projectId、appId 等）。
3. Cloud Functions 部署需 Blaze 計費方案。先確認費用與預算提醒；沒有使用者授權不得擅自升級。函式設定最大 5 個實例，並不代表帳單有硬上限。
4. 使用 Firebase CLI 在專案根目錄：firebase login；firebase use --add；cd functions && npm install && cd ..；firebase deploy --only firestore:rules,firestore:indexes,functions:game。
5. 在 online-config.json 填入 Web Config、region=asia-east1。建議先設 enabled=true、required=false，用兩個 Google 帳號從 island.html?online=1 實測；確認後把 required 改回 true，所有玩家就必須登入。
6. 入口：island.html（required=true 時自動進入雲端版）或 island.html?online=1&v=140。若安裝式 PWA 內 Google popup 無法開啟，請用一般 Safari/Chrome；正式發布前需實機測試 Google 登入、登出與 PWA session。

## 遊戲規則（暫定，可調整）
- 免費初始島嶼每帳號一次；森林、都市、未來城市、王都或隨機。後續神社生成券追加，不重置、不免費洗島。
- 自己參拜 +10 / 日；每位好友首次參拜 +20 / 日；島主 +15，玩家每日全部信仰獎勵上限 100（UTC+8）。
- 30 信仰抽物塊：普通 70% ×3、稀有 25% ×2、極稀有 5% ×1；120 信仰兌換生成券，使用券追加一座隨機神社。無真實金錢購買、無兌現。
- 建造消耗伺服器庫存。雲端版目前未開放吊橋、降地、任意改建或拆除神社。
- 好友申請需雙方同意；QR Code 只含短好友代碼；拜訪即時讀取最新已存的島嶼，分身步行抵達入口。
- 伺服器檢查好友關係、神社版本、可達入口、最短移動時間及參拜時長；客戶端動畫與位置不是完全可信的反作弊證明。沒有其他玩家位置即時同步。
- 交易由 Cloud Functions + Firestore 交易執行；瀏覽器不得直寫資料庫。玩家原本本機島嶼未匯入，雲端版另建島。
- 現階段需真實 Firebase 專案與雙帳號端到端測試；尚未正式開服。
