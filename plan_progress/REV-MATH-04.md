# REV-MATH-04 第15〜28講の内点・条件付き確率・局所発散・導入境界の整合

依存: LEC-15, EX-15, CARD-15, LEC-20, EX-20, CARD-20, LEC-21, EX-21, CARD-21, LEC-26, EX-26, CARD-26, LEC-28, EX-28, CARD-28, REV-DESIGN-01, REV-MATH-03

## 成果物
- content/lessons/15/index.md
- content/lessons/15/meta.json
- content/cards/20.json
- content/lessons/21/index.md
- content/lessons/21/meta.json
- content/cards/21.json
- content/lessons/26/index.md
- content/lessons/26/meta.json
- content/exercises/28.md
- content/exercises/28.json
- content/index.json
- tests/e2e/browser.mjs

## 完了条件
- [ ] LEC-15 #concentration: a>c>=0,b>0、下流 Q=max(0,(a-w)/(2b))、内点式の区間、w>=a のゼロ販売、上流の最大化範囲を明示。既存数値とEX/CARDを照合。
- [ ] CARD-20-63: μ>0,0<p<=1 と検出事象の正確率を明示、μ=0またはp=0では条件付き期待が未定義。本文と演習を照合。
- [ ] LEC-21 #local-exponent、CARD-21-16、EX28-04の典型誤り: 一般モデルでは一時点の局所指数だけでは不十分だが、固定人間投入・正の定数係数・上限なしの本モデルでは m∞>=m_loc なので m_loc>1 は十分条件（必要ではない）。観測誤差や外挿と数学的条件を分離。
- [ ] LEC-26 #adoption: a=0 での集計式の連続拡張 X=H、導入後0<a<1の区間でのみ内点Gamma式を使用、端点極限を区別。固定係数を明記。関連演習・カードの波及確認。
- [ ] 安定ID、索引ハッシュ・revision、既存数値、全CI、360/1280px明暗の表示確認。必要に応じ演習JSONのrevisionも更新。

## 作業記録
2026-12-20 第5次数理監査から登録。詳細は plan/evidence/math.md 第9節。AUDIT-MATHの完了ゲート。共有資産に触れるため他REVと同時着手しない。

2026-12-20 10:30 JST: 最新main、全依存完了、open PR 0件を確認しclaim。共有索引の変更は本REVに限定。
