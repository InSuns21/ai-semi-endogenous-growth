# LAB-07 多部門研究ネットワークシミュレーター

依存: INFRA-LAB

## 成果物
- src/labs/07/
- tests/labs/07.test.mjs

## 完了条件
- [x] 相互波及、研究自動化率、行列条件、遅延、飽和・需要制約
- [x] 方程式・単位・適用域・入力境界、解析解/独立計算との比較、エラーと停止理由、CSV、PC/スマホ、代替表。シナリオを現実の到来年と誤認させない

## 作業記録
2026-12-19 20:38 JST: ChatGPT claim。INFRA-LAB・INFRA-RENDER・INFRA-CI完了。LAB-01・REV-DESIGN-01と非競合。専有範囲 src/labs/07/ と tests/labs/07.test.mjs。合成データの3独立実験。
claim PR #178（CI 50482738650 success、20:42 JSTマージ確認）。実装・検証詳細は src/labs/07/README.md。Node 5/5、300パラメータケース、SciPy独立検算、Chromium 6条件、JS無効時の説明表示成功。完全な一般均衡・実データ推計・公開Pagesでの個別ラボ動作は未実施。最終headのCI成功を確認してからマージする。次候補はLAB-01完了後のAUDIT-MATH・AUDIT-SOURCES。
