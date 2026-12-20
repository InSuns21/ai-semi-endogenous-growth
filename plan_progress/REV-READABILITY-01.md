# REV-READABILITY-01 全教材の文体・導入順・代表UIの改訂

依存: REV-DESIGN-01, REV-LAB-PAGES-01, REV-SOURCES-01, REV-SOURCES-02, LEC-01, LEC-03, LEC-08, LEC-09, LEC-16, LEC-19, LEC-20, LEC-21, LEC-22, LEC-25, LEC-27, LEC-28, EX-01, CARD-01, EX-02, CARD-02, EX-03, CARD-03

## 対象・成果物
- content/lessons/01/
- content/lessons/03/
- content/lessons/08/
- content/lessons/09/
- content/lessons/16/
- content/lessons/19/
- content/lessons/20/
- content/lessons/21/
- content/lessons/22/
- content/lessons/25/
- content/lessons/27/
- content/lessons/28/
- content/exercises/01.md
- content/cards/01.json
- content/exercises/02.md
- content/cards/02.json
- content/exercises/03.md
- content/cards/03.json
- content/index.json
- src/render/
- src/labs/
- public/assets/
- tests/e2e/
- scripts/build.mjs（R10の出典表示のみ）
- content/exercises/01.json、02.json、03.json（版更新のみ）
- assets/figures/{03,09,16,25}/（R08の審査済み画像を追加する場合のみ）
対象は [監査証跡](evidence/readability.md) R01〜R11。変更しない候補は理由を記録する。図を追加する場合は台帳の専有資産と公開許可リストを整合させる。旧版、安定ID、数式・仮定・根拠節・配点を保持する。

## 完了条件
- [ ] LEC-01・EX-01〜03・CARD-01〜03の説明文を通読して敬体へ統一。例外の短句等を尊重し、数式と計算結果の差分を確認する。
- [ ] R01〜R07の初出語を再検討し、必要な定義・直観・出典対応を導入。標準学術用語を保持。
- [ ] R08の図の必要性を判定し、追加時はモデル・軸・単位・境界・代替説明を検算し、安全な公開資産に限定。
- [ ] R09のカード番号、R10の出典状態の日本語表示、R11のラボの数式・記号の可読性を修正または根拠を付して例外化。全状態の安全性・アクセシビリティを維持。
- [ ] 1280px/360px明暗・320px・拡大・キーボード・非JS時・MathML・リンクを含むCIと実画面を確認し、監査証跡にPRと未済範囲を記録する。公開ゲートを緩めない。

## 作業記録
未着手。2026-12-20 AUDIT-READABILITY第1次で登録。REV-SOURCES-01/02とREV-LAB-PAGES-01完了後に最新mainからclaim。

- 2026-12-20 14:44 JST：REV-SOURCES-02 #211 完了後のmain 3f8b303、全着手依存done・open PRなしを確認。R01〜R11を担当。R10の表示実装、演習メタデータの版、R08の候補資産を明示的に専有範囲へ追加。共有索引・UI・計算エンジンの安全性と他の監査の独立性を維持する。

- 2026-12-20 17:12 JST：claim #212（head 47a3f6b、Curriculum CI 50587448871 success）をマージ（c345233）。R09の番号はHTML liのvalueで保持し、R10の出典確認状態は表示のみ日本語化（生成索引の機械可読値は維持）。カード全件の番号・非JS順序・内部列挙値非表示を回帰テストに追加。R01〜R08、R11、実画面確認は未完のためactiveを維持する。

- 2026-12-20 17:17 JST：R05〜R07の導入語を第8・9・19〜22・27・28講で補足。MCIの正式名称と項目反応理論の説明を[METR公式報告](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)・[組織概要](https://metr.org/about)で確認。既存数式・節ID・出典IDを維持し、8講のrevisionと16入力のSHA-256を更新（旧ハッシュ全件一致を確認）。R01〜R04/R08/R11は未完。

- LEC-01の説明文を節ごとに点検し、R01/R02の敬体・弾力性・因果的識別・積分因子を補足。既存の全独立数式ブロック・19見出し・全表の文字列一致を確認。EX/CARD-01〜03は未完。実画面・CI未確認。

- EX-01〜03（23問）・CARD-01〜03（85枚）の説明文を敬体へ改訂。設問指示・採点・表・根拠節と全数式トークンの一致を検証。残存短句・文末の再点検とCI待ち。R08/R11は未完。

- R11: LAB-01〜07の数式・記号と変数定義を導入部で近接させる。既存許可タグsup/subだけを使用し、数理エンジン・操作・公開安全性の規則は変更しない。EX/CARDの残存語尾を修正、EX-01の後続演習の記述を現状に合わせる。OECD章の0.2〜0.6ポイントの記述は原典冒頭と一致するが、同章Fig 2.12付近では過去予測0.18〜0.65・現時点普及の潜在寄与0.2〜0.6を区別しており、別の出典監査で精密化可能。CI・目視は未実施。

- R08: LEC-03/09/16/25に4点の自作PNGを追加。数値例の解析式から描画し、軸・単位・境界・図の代替説明を各本文に明記。位相図は局所接線と厳密経路を区別、発散点は有限値で描かない、ローレンツ曲線は表の頂点と一致、波及方向は列→行。全画像は640×420、4-bit indexed PNG、入力SHA-256を登録。CIと実画像で確認するまでは完了扱いしない。

- #213 main 6ee0f8c、Curriculum CI 50600592995 success・Schema 50600592938 success・Verified Pages 50600592964 success。artifact 17355682932を取得し、CARD-05-02の1280px light・360px dark・320px lightで番号2と日本語出典を目視確認。#214 Curriculum CI 50601512049 success・Schema 50601511954 success、17:32:59 JSTにmain 3b507f9へマージ。artifact 17355857880は取得済み。今回の対象本文・4図・3デッキ・ラボ式の対象画面を追加のブラウザ証跡に採取する。R08の画像のデコード・自然寸法・alt・横溢れを1280/360明暗・320拡大で検査し、独立した目視確認までplanはactiveのまま維持。
