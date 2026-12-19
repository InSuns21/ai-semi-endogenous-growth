# REV-MATH-02 第3・4講の最適化の仮定・用語・研究投入境界の修正

依存: LEC-03, EX-03, CARD-03, LEC-04, EX-04, CARD-04, REV-DESIGN-01

## 成果物
- content/lessons/03/index.md
- content/lessons/03/meta.json
- content/lessons/04/index.md
- content/lessons/04/meta.json
- content/cards/04.json
- content/index.json
- tests/e2e/browser.mjs（変更箇所の実表示証拠を取得する限定的な回帰テスト）

## 完了条件
- [x] LEC-03の #resource-constraint に f の原点を含む連続性・凹性を明記し、#hamiltonian とmeta objectivesの当期価値(current-value)用語をEX-03・CARD-03と整合させる。Euler式・TVC・定常状態の条件を再照合。
- [x] LEC-04 #ai-research と CARD-04-40 の計算資源効果を HA>0で正、HA=0でゼロと明記。EX-04-07との整合、境界反例を検証。
- [x] 変更ファイルのrevisionと許可リストSHA-256を更新。安定ID・既存数式・安全性を保持。共有索引を専有し、対象回帰テストを追加する。

## 作業記録
2026-12-20 AUDIT-MATH第3次監査で検出。根拠と独立検算は plan/evidence/math.md 第7節。REV-DESIGN-01完了済。共有資産が他REVで専有されていないことを確認してclaimする。

- 2026-12-20 08:30 JST: main `3d15df1ef098ecce7e51cab399045d4a95e9524b`、依存7件done、open PRなし、activeは横断監査のみで共有索引の改訂競合なし。AUDIT-MATHを完了ゲート待ちとして一時保留し、このREVをclaim。本文・メタ・カード・索引を専有。

- 既存ブラウザ検証に第3・4講とCARD-04-40の改訂箇所の画像取得を追加する。共有テストファイルも専有し、CI方式や安全性ゲート自体は変更しない。

- 実装: 原点連続性と凹性の明記、当期価値/現在価値の区別、研究投入ゼロの境界を教材・カードで統一。第3講の本文をです・ます調に整え、安定IDと全独立表示数式を機械比較で保持。変更5ファイルのrevision（メタ・カード）と許可リストSHA-256を更新。既存の全件ブラウザテストを残し、対象4箇所の360/1280px・明暗表示検証と画像取得を追加。
- 独立検算: H^p=e^{-ηt}H^c、p=e^{ηt}μ から dp/dt=ηp−∂H^c/∂k。Euler・TVC式の変更なし。H_A=0 では ∂g_A/∂Q=0、H_A>0かつD'>0で正。EX-04-07の正投入例と矛盾しない。
- マージゲート: 最新headの全CI成功および対象画像の目視確認後のみマージ。検証結果はPRコメントへ記録する。未確認時はマージしない。
