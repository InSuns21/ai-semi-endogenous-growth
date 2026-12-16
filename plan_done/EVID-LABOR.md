# EVID-LABOR 労働・計算・政策・国際データ

依存: なし

## 成果物
- evidence/EVID-LABOR.json

## 完了条件
- [x] 日本の労働力調査・求人・賃金・公的電力設備統計・税・移転
- [x] DOI/URL、版、公開日、観測期間、確認日、該当節/表、手法、推定対象、制約、利用条件・対立証拠。査読・未査読・評価報告を区別
- [x] 候補は未精査と明示、最新を再検索

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-14 07:01 JST 着手。担当: ChatGPT EVID-LABOR。claim branch: claim/evid-labor。

- claim PR: #12（マージ済み）。
- 実装 branch: evidence/evid-labor。22件の候補台帳を登録。日本の労働力・求人・新卒内定・賃金・固定資本・電力設備・税・所得再分配、米国BLS/BEA、OECD、ILO、Stanford、NBER、Epoch AI、IEAを含む。
- 検証: GitHubから成果物を再取得してJSON構文、必須20項目、ID重複なし、関連ID、講義ID形式、URL構文を確認。賃金速報の報道資料p.1は画像も照合。数値の対象・単位と速報/推計/記述的比較を区別。
- 未済: 全文、固定版・原表・原データ、観測期間の不明項目、個別ライセンスの精査は未了。候補台帳であり全件 fullTextAudit=false。研究因果効果の採用やデータ再配布は別途精査。CIはclaim時点で登録なし、実装PRで最新headを確認。実表示対象なし。
- 次候補: 最新mainのplan/tasks.jsonとplan配置を再確認。
