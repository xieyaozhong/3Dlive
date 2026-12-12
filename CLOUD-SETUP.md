# 森庭 MORINIWA 雲端模式（免費架構）

完全免費、不需信用卡：

- **Google 登入**：Firebase Authentication，Spark 免費方案。專案 `moriniwa-d34e8`。
- **遊戲伺服器**：Cloudflare Workers 免費方案，加上 Durable Objects（SQLite），程式在 `worker/`。
- **網頁**：GitHub Pages（本儲存庫）。

瀏覽器只負責用 Firebase 登入 Google，並把 ID Token 送給 Cloudflare Worker。Worker 會用 Google 公鑰驗證 Token，所有扣點、抽卡、生成和參拜獎勵都在伺服器上計算，瀏覽器沒辦法直接改資料。

## 設定檔 online-config.json
| 欄位 | 說明 |
|---|---|
| `enabled` | true 時才會連線雲端 |
| `required` | true（預設）時，所有入口都必須先用 Google 登入，本機版入口隱藏 |
| `api` | Worker 網址，例如 `https://moriniwa.<帳號>.workers.dev` |
| `firebase` | Firebase Web 設定（公開值，可以放在前端） |

## 伺服器部署
Cloudflare 已透過 Workers Builds 連結這個 GitHub 儲存庫，根目錄設為 `worker`。推送到主分支後會自動執行 `wrangler deploy`。

- `worker/wrangler.toml`：`FIREBASE_PROJECT_ID` 和 `ALLOWED_ORIGINS`（允許呼叫伺服器的網域）
- 本機測試：`cd worker && npm install && npx wrangler dev`，搭配 `.dev.vars` 寫入 `AUTH_EMULATOR="1"`，可以接 Firebase Auth Emulator（`.dev.vars` 不提交）

## 免費額度（超量只會暫時報錯，不會收費）
- Workers：每天 10 萬次請求，每次請求 10 ms CPU（每個遊戲動作實測都在 2 ms 以內）
- Durable Objects：每天 10 萬次請求、10 萬列寫入，總共 5 GB 儲存
- Firebase Authentication（Spark）：Google 登入免費

## 遊戲規則
- 免費初始島嶼每帳號一次：森林、都市、未來城市、王都或隨機。之後用神社生成券追加神社，不能重置，也不能免費重新生成。
- 自己參拜 +10／日；每位好友每天第一次參拜 +20，島主同時 +15；每人每天全部信仰獎勵上限 100（UTC+8 換日）。
- 30 信仰抽物塊：普通 70% ×3、稀有 25% ×2、極稀有 5% ×1。120 信仰兌換生成券，用券追加一座隨機神社。沒有真實金錢購買，也不能兌現。
- 建造會消耗伺服器上的物塊庫存。雲端版目前沒有開放吊橋、降地、任意改建或拆除神社。
- 加好友需要雙方同意；QR Code 只含短好友代碼。拜訪時讀取好友最新存檔的島嶼，分身要走到神社入口才能參拜。伺服器會檢查好友關係、島嶼版本、入口位置、最短移動時間和參拜時長。
- 玩家原本存在裝置上的本機島嶼不會匯入雲端，雲端版另外建島。
