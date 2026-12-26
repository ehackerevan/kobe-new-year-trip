# 神戶跨年隨身行程｜本地網頁

依 4.1 整合版製作，手機優先，使用 Google Gemini Frontend Design 指引。四日行程、44 段主備／參考交通、延誤備案、地圖與班次查詢入口、美食、點燈、預算、衣物、退稅與緊急聯絡均可查閱。清水寺保留 05:45–05:50 出門方案。

## 預覽

在本資料夾執行：

```powershell
python -X utf8 build.py
python -X utf8 serve.py --port 4173
```

開啟 [本地預覽](http://127.0.0.1:4173/)。只綁定電腦的 loopback，未開放區域網路或發布；手機版以瀏覽器響應式視窗預覽，實體手機無法透過自己的 127.0.0.1 連到這台電腦。前景啟動時 Ctrl+C 停止。

本輪已啟動的背景服務 PID 記在 server.pid，輸出為 server.stdout.log／server.stderr.log；停止前先以 PID 與命令列確認是本資料夾 serve.py，不以連接埠批次終止其他程序。若 4173 已占用，先辨識現有服務，不重複啟動。

純 HTML／CSS／JavaScript，不需要 npm 或建置框架，不載入遠端字型或影像。點擊 Google 地圖、交通查詢與官方來源才會前往外部。檢核勾選只存在目前瀏覽器 localStorage。

## 同步資料與驗證

build.py 從上一層行程.json 產生 data.js，複製既有 PDF。4.1 主表殘留的舊居留地「未確認」註記，網頁依同版附錄已查核內容修正；來源檔案不變。其餘每日文字及交通到發時間以瀏覽器比對。

```powershell
node --check app.js
python -X utf8 verify.py
```

verify.py 需已安裝 Python Playwright 與 Chromium，對本地服務執行實際瀏覽器驗收；不造訪外部網站、不聯絡店家。涵蓋 1440×900、390×844、320×740，四日三分頁、完整行程／44 段班次、鍵盤切換、URL 狀態重載、清單保存、溢出及 Console／HTTP 錯誤。結果與截圖在 qa/；設計規則在 DESIGN.md。

班次沿用 2026/12/26 查核，並非即時資料；私人訂單、店鋪年末營業與訂位、山區臨時專用服務及神戶機場退稅設備位置仍待確認。沒有訂票、訂位、推送或發布。
