# REV-MATH-03 第8〜11講の研究投入・配分割合・待ち行列の境界明確化

依存: LEC-08, EX-08, CARD-08, LEC-09, EX-09, CARD-09, LEC-10, EX-10, CARD-10, LEC-11, EX-11, CARD-11, REV-DESIGN-01

## 成果物
- content/lessons/08/index.md
- content/lessons/08/meta.json
- content/lessons/09/index.md
- content/lessons/09/meta.json
- content/lessons/10/index.md
- content/lessons/10/meta.json
- content/lessons/11/index.md
- content/lessons/11/meta.json
- content/index.json
- tests/e2e/browser.mjs

## 完了条件
- [x] LEC-08の内生的自動化の別形式CESについて、ρの定義域、初期割合、χの符号、対数微分に使う係数一定の条件を明示。
- [x] LEC-09のRSIモデルで g_κ と実際の有効研究投入成長率 g_R を区別し、g_R=g_κ+s_C g_Q の意味を明示。成長率動学の導出を再検算。
- [x] LEC-10の計算配分割合を0<θ≤1とし、ゼロ投入と正の成長率モデルの定義域を区別。
- [x] LEC-11の待ち行列の残件数を max(0,B−2) とし、残件1の反例を解消。区分連続の研究投入に対する積分解と跳躍点の扱いを明記。
- [x] 関連演習・カードへの波及、安定ID・節アンカー、revision・索引ハッシュを確認。CIと実表示検証後にマージし、AUDIT-MATHの完了ゲートを解消。

## 作業記録
2026-12-20 第4次数理監査で登録。証跡 plan/evidence/math.md 第8節。REV-SOURCES-01・REV-LAB-PAGES-01とは共有資産を競合させない。

- 2026-12-20 09:15 JST: main `0d7c7b85c417f4f04bdc2d62a0113fe04d9fc0b0`、依存13件done、open PRなし、進行中は横断監査のみ。AUDIT-MATHを完了ゲート待ちとして一時保留し、本REVをclaim。本文・メタ・索引・対象回帰テストを専有。CIと実表示検証をマージ条件とする。

- 実装: 4講の本文・メタrevisionを更新し、8ファイルの旧SHA-256を独立実装で照合した上で新SHA-256を算出。全節アンカー・独立表示数式は機械比較で不変。演習・カードの参照先と既存解答は再照合し、矛盾なし。RSIでは g_R=g_κ+s_C g_Q を連鎖律で導出、待ち行列では B=0,1,2,3 の更新を検算。区分連続のFに対し積分解は絶対連続で、微分方程式はほとんど至る所で成立。
- マージゲート: 最新headの全CI成功および変更6箇所×360/1280px×明暗の画像目視確認後のみマージ。結果はPRコメントへ記録する。公開・安全性ゲートは変更しない。
