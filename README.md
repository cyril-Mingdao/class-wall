# 課堂互動牆

© 2026 詹宗龍（臺中明道中學）

學生用手機輸入文字，即時投影在教室螢幕上（類似 Slido 的開放式回答／文字雲／Q&A）。
身分與畫面模式沿用 [課堂搶答 taigi-buzzer](https://cyril-mingdao.github.io/taigi-buzzer/)。

## 三種模式

| 模式 | 網址 | 誰用 |
|---|---|---|
| 教師模式 | `index.html`（學校 Google 帳號登入） | 老師：建教室、出題、控制、審核 |
| 學生模式 | `join.html?room=教室碼`（掃 QR code） | 學生：填班級／座號／姓名後輸入文字 |
| 監看分頁 | `index.html?room=教室碼&view=public` | 投影給學生看的畫面，不含任何控制；教師畫面上方「👁 監看分頁」一鍵開 |

未登入打開 `index.html` 會看到公開教室清單，點選即可投影（等同監看分頁）。

## 題型

- 🗒 **便利貼**：每則一張卡片，新的在前，可置頂。
- ☁ **文字雲**：一樣的字合併計數（忽略句尾標點、英文大小寫），越多人寫越大；每則限 20 字。
- 🙋 **提問**：學生可對別人的問題按 👍，依讚數排序；老師可標「正在回答」（置頂，一次一題）與「已回答」。

## 教師控制

- 修改本題／下一題（舊題保留在「題目清單」，可切回）
- 暫停輸入／開放輸入、先不公開（投影只顯示則數）／公開顯示
- 審核後才顯示（開啟時，牆上既有的貼文自動算通過）、投影匿名、每人每題上限 1～20 則
- 每則貼文：📌 置頂、🔍 放大（投影、監看分頁同步全螢幕顯示）、✔ 已回答、🙈 隱藏、🗑 刪除
- 學生名單：移除（可重新加入）／封鎖
- ⬇ 匯出 CSV（全部題目）、清空本題、結束並關閉教室
- 投影字級 A−／A＋（每台電腦各自記憶）

教室 24 小時後老師再開首頁時自動刪除（學生姓名與內容不留存）。

## 資料與規則

與電子白板、搶答器共用 Firebase 專案 `cyril-mingdao`，互動牆只用 `wallRooms`／`wallOwners`／`wallLive`。

- `database.rules.json`：只有互動牆的規則（參考用）。
- `firebase-rules.merged.json`：**白板＋搶答＋互動牆合併版，Console 一定要發布這份**，否則其他網站的規則會被蓋掉。
- 兩份都由 `tools/build_rules.py` 產生（以搶答器 v49 的合併版為底）。

學生只能在「目前這一題、開放輸入中」新增自己的貼文、刪除自己的貼文，不能改內容；置頂／隱藏／審核等欄位只有建教室的老師能寫。
每人上限只在前端檢查（規則不計數）。

## 部署

同搶答器：GitHub Pages 用 Actions（`.github/workflows/deploy.yml`），`config/firebase-config.js` 不進 git，部署時由 repo secret `FIREBASE_CONFIG_JSON` 產生。部署時不要帶 `tests/`、`tools/`、`firebase-rules.merged.json`。

Firebase Authentication 的「已授權網域」已有 `cyril-mingdao.github.io`，同網域不必再加。

## 本機測試

```
python -m http.server 8961
```

網址加 `?mock=1` 改用 `tests/mock-firebase.js`（localStorage 假資料庫，多分頁同步）；學生頁加 `&slot=a`、`&slot=b` 模擬多支手機。`?mock=0` 關閉。

字型：豆腐烏 Tauhu Oo 20.05 分包子集（沿用台語翻譯系統 v33 的 `fonts/`，SIL OFL 1.1），學生輸入的台語罕用字（𪜶、𨑨迌…）也能正常顯示。
