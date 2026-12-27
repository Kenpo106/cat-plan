# 貓咪紀錄

簡單的貓咪日常紀錄網站：體重、罐頭、花費和疫苗驅蟲提醒。不用註冊，第一次打開會拿到一組恢復碼，換手機時輸入就能找回紀錄。

- 資料先存在手機，再加密同步到 Firebase Firestore（用恢復碼加密，後台也看不到內容）。
- `firestore.rules` 是 Firestore 的安全規則。
- `config.js` 放 Firebase 網頁設定值（apiKey 公開是正常的）。
