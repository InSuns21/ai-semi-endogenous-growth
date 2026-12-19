# LAB-01 ソロー・Jones成長シミュレーター

依存: INFRA-LAB

## 成果物
- src/labs/01/
- tests/labs/01.test.mjs

## 完了条件
- [x] 人口・貯蓄・研究投入と移行、n=0/負
- [x] 方程式・単位・適用域・入力境界、解析解/独立計算との比較、エラーと停止理由、CSV、PC/スマホ、代替表。シナリオを現実の到来年と誤認させない

## 作業記録
claim PR #167 マージ済。実装PR #180。

2026-12-19 17:26 JST: ChatGPT claim。INFRA-LAB・INFRA-RENDER・INFRA-CI完了確認。専有範囲 src/labs/01/ と tests/labs/01.test.mjs。REV-DESIGN-01の共有UIと競合させない。

2026-12-19 21:17:36 JST: 既存claimを再開。main e0a87d3775f56e32ae34e78f5ac244d5f8f54803、open PR 0件、LAB-01実装branchなしを確認。impl/lab-01-20261219-2118 で専有範囲だけを実装。
- 第2講のソロー式と第5講のJones式を独立計算。変換変数のRK4と厳密解、人口・研究投入の正/零/負、研究・貯蓄なし、近零・浮動小数点境界、CSV。初回head 73ec5fe でSchema build verification 50486768400成功、Curriculum CI 50486768420 のNested numerical and regression unit tests・build・dist安全検査成功。最終headの全CI成功後にマージする。
- 開発HTML・モデル・アプリ・共有engine 3ファイルのGit blob SHAがGitHub上の初回headと一致するローカルコピーを使用。Chromium実ブラウザで1280/360/320px明暗、640pxで200%文字サイズの計8条件について7グラフ、100行表、次/前、範囲外入力、負の研究成長率の再計算、初期化、CSV、ページ横溢れなし、JS例外なしを確認。360暗色と1280明色グラフの目視確認。GitHub直取得はDNS失敗のため、HTMLを読み込み相対importのみBlob URLに置換したオフライン検証。数値境界の追補後もモデル単体とブラウザを再検証する。
- 限界: 合成モデルであり、較正・一般均衡・知識陳腐化は扱わない。共有ビルド・公開許可リストはREV-DESIGN-01等の専有範囲で未変更。公開Pagesへのラボ導線・実URL検証、共通グラフの「観測範囲」という表示の修正は横断監査/共有UIで確認する。次候補: AUDIT-MATH / AUDIT-SOURCES（LAB-01完了後）。
