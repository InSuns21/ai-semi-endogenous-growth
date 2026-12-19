# REV-MATH-01 第5講の厳密解数値例の丸め修正

依存: LEC-05, LAB-01, REV-DESIGN-01

## 成果物
- content/lessons/05/index.md
- content/lessons/05/meta.json
- content/index.json
- tests/labs/01.test.mjs

## 完了条件
- [ ] LEC-05 #numerical-example の n_R=-2%, t=20 の A(t)=(1+0.5(1-exp(-0.4)))^2=1.3568521719758466 を小数4桁 1.3569 に修正。残りの表と単位・式・演習・カードへの波及を確認。
- [ ] LAB-01テストの引用値も1.3569に修正。丸め済み値への比較と厳密解比較を区別し、厳密値を用いた独立回帰を保持。
- [ ] revision・公開入力マニフェストのSHA-256を更新。共有資産競合を避け、CI・実表示・マージ。安全性を緩和しない。

## 作業記録
2026-12-19 AUDIT-MATH第1次で検出。計算式・理論結論は正しく丸め1桁のみ。REV-DESIGN-01完了後にclaimする。監査証跡: plan/evidence/math.md。

2026-12-20 05:34 JST: REV-DESIGN-01 #187 マージ後、最新main 7a9f26c と全依存done、open PR 0件を確認しclaim。共有索引・LAB-01回帰を専有する。独立再計算で水準12セル・率12セルのうち水準1件のみ丸め差を確認済み。claim CI成功後、実装ブランチを作成する。
