# カフェ売上分析レポート

カフェの日次売上データ(2026年1月〜6月、176日分)をもとに、売上金額を目的変数、客数・最高気温・天気・曜日・SNSキャンペーンを説明変数とした統計分析(重回帰分析)を行い、結果をWebレポートとして公開しています。

## 公開サイト

https://hurricanemino730-crypto.github.io/cafe-sales-analysis/

## 主な分析結果

- 客数と売上金額の相関は r = 0.985 と非常に強く、重回帰モデルでも客数1人あたり約600円の売上寄与が確認された(p < 0.001)。
- 重回帰モデル(売上金額 ~ 客数 + 最高気温 + 天気 + 週末フラグ + SNSキャンペーン)の自由度調整済みR²は0.973。
- 天気・週末・SNSキャンペーンは主に「客数」を経由して売上に影響しており、客数を説明する別モデル(客数 ~ 最高気温 + 天気 + 週末フラグ + SNSキャンペーン、調整済みR²=0.737)では全ての変数が有意。
- 詳細は公開サイトを参照。

## データクレンジング

- 元データ176日分のうち、完全重複行を1件削除
- 売上金額が欠損している3件を分析対象から除外
- 明らかな入力誤りとみられる外れ値1件(2026-03-25、桁ずれとみられる異常値)を除外
- 分析に使用したデータ: 171日分

## ディレクトリ構成

```
.
├── index.html          # レポートサイト本体
├── css/style.css        # スタイル
├── js/data.js            # 分析結果データ(集計・回帰係数など)
├── js/charts.js          # グラフ描画(Chart.js)
├── analysis/
│   ├── cafe_sales_raw.csv     # 元データ
│   ├── cafe_sales_clean.csv   # クレンジング後データ
│   └── analyze.py             # 分析スクリプト(Python/pandas/statsmodels)
└── README.md
```

## 分析の再現方法

```bash
cd analysis
python3 -m venv venv && source venv/bin/activate
pip install pandas numpy statsmodels scipy
python analyze.py
```
