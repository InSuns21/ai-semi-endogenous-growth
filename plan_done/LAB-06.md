# LAB-06 計量推定・TFPシミュレーター

依存: INFRA-LAB

## 成果物
- src/labs/06/
- tests/labs/06.test.mjs

## 完了条件
- [x] 旧scripts監査、合成データ回復、合成指数・共分散、累積反実仮想・CSV
- [x] 方程式・単位・適用域・入力境界、解析解/独立計算との比較、エラーと停止理由、CSV、PC/スマホ、代替表。シナリオを現実の到来年と誤認させない

## 作業記録
2026-12-19 20:17 JST: ChatGPT claim。INFRA-LAB・INFRA-RENDER・INFRA-CI完了確認。専有範囲 src/labs/06/ と tests/labs/06.test.mjs。合成データのみに限定。
claim PR #176（CI 50480870572 success、20:22 JSTマージ確認）。実装・検証詳細は src/labs/06/README.md。Node 5/5、Chromium 6条件成功。旧スクリプトは静的監査のみ、実データ・公開Pagesは対象外。最終headのCI成功を確認してからマージする。次候補 LAB-07。
