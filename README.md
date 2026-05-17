# 王者榮耀陣容智能克制推薦系統

Next.js MVP，內建 130 英雄資料集、對位克制派生矩陣、版本強度資料與五位置陣容推薦 API。

## 本地使用

```bash
npm install
npm run data:build
npm run dev
```

## 驗證

```bash
npm run data:build
npm run build
```

## 資料說明

- `data/*.csv`：Excel 可匯入表格。
- `data/hok_counter_dataset.json`：後端可直接讀取的標準 JSON。
- `data/validation_report.json`：英雄覆蓋、矩陣完整度、分值與反灌水檢查。
- `hero_matchups` 為模型派生矩陣，不是原始巔峰賽一對一勝率。
