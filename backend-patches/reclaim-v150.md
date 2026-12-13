> 已整合（v152）：伺服器實作在 `worker/src/ledger.js`，規則說明見 `CLOUD-SETUP.md`。這個資料夾只留作參考，不會被部署。

# v150 Worker 整合說明（尚未部署）
現有 Cloudflare Worker 原始碼與交易實作不在本儲存庫，故此處是供整合的交易核心，不是可直接替換既有 Worker 的完整服務。

- 延用既有 Google ID token 驗證、玩家歸屬、好友訪客 session 與伺服器島嶼資料；所有 reclaim / placeStoredShrine 只允許島主在家操作。
- 在私有玩家記錄內保存 provenance；首次生成使用 emptyProvenance，免費生成的地形、物件、初始神社均不建立可退還來源。既有帳號僅能依可信歷史記錄補登，無來源者保守鎖定。不得以目前陣列索引判定第一座神社。
- 所有島嶼寫入均維護 invalidateChanged；place/autoPlace 成功且實際扣除庫存時，呼叫 recordPaidPlacements，傳入實際改變的地格索引和扣除數量，不可用請求數量代替。expand 成功消耗生成券並追加神社時，呼叫 recordPaidShrine。免費附帶的街區、地形及物件不自動成為庫存。清除不退還物品；初始神社禁止拆除。
- 在現有交易鎖或資料庫原子交易中呼叫 reclaimPlaced / placeStoredShrine。validate 必須使用現有伺服器的參道連通性、神社類型/地形、橋梁、神職和居民限制；如神社有駐守神職，原子暫停其產出並保存其歸屬，重新放置後恢復對應位置。若尚未支援神職遷移，拒絕含神職的收納，避免丟失角色或收益重複。
- 每個 UID + requestId 的成功 receipt 與玩家、島嶼、來源、神職調整在同一交易儲存，重試讀取既有 receipt，絕不可重複發放。
- 回傳公用 player 投影時合併 reclaimProjection，僅當交易路由、來源寫入及驗證皆部署完成才宣告 reclaimVersion:1；不要把私有來源帳本或完整收納資料暴露給其他玩家。
- reclaim 成功回傳 {player:publicPlayer,island:publicIsland,reclaim:receipt}，placeStoredShrine 成功回傳 {player:publicPlayer,island:publicIsland,placedShrine:receipt}。庫存中收納神社保留原始名稱、種子、規模、建築樣式與參拜紀錄，不換成生成券。重新放置不消耗生成券。既有神社圖鑑及神職引用需依穩定神社識別碼更新。
- 整合後以測試帳號驗證首次生成、手動與批次放置、清除、連續堆疊、追加神社、收納重放、跨裝置及重試不重複入庫。現有 v146 recycle API 也仍須整合。
