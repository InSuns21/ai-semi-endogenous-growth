# INFRA-RENDER 教材UI

依存: INFRA-SCHEMA

## 成果物
- src/
- public/assets/

## 完了条件
- [x] BIZ UDPGothic・余白と文字中心、カード乱用なし。レスポンシブ・キーボード・WCAG 2.2 AA目標
- [x] 目次・前後・検索・用語索引・演習解答開閉・自由カード移動・端末内進捗。MathMLとSVG代替。PC/スマホ実表示確認

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-14 11:59 JST ChatGPT着手。claim/infra-render。INFRA-SCHEMA done確認。SVG禁止、Pages公開禁止を維持。src/render/・public/assets/・静的ビルドのUI統合箇所のみを担当しLAB/CI専有範囲は編集しない。

### 2026-12-14 JST 実装・検証
- claim PR [#21](https://github.com/InSuns21/semi_endogenous-_growth/pull/21) マージ済み（`c5aa967c47ca1f01269c4838caa8cb98228adfaa`）。計画ファイルのみの変更は既存 schema-check の paths 対象外。実装 PR [#25](https://github.com/InSuns21/semi_endogenous-_growth/pull/25)、`infra/render`。
- `src/render/page.mjs`、`public/assets/reader.css`、`public/assets/reader.js` と既存静的ビルドのUI統合。ローカルフォント優先、意味的HTML、フォーカス、目次、計画の学習順に従う前後移動、講義本文/メタ/用語検索、用語索引、演習のネイティブdetails、安定ID付きカード、評価前の自由移動、端末内学習進捗。JavaScript無効時も講義・用語・演習・全カードを閲覧可能。広い表/表示数式は局所スクロール、KaTeX HTML+MathMLを維持。
- SVG教材資産は引き続き不許可。許可済みPNG/JPEG/WebPでもファイル形式シグネチャを確認し、拡張子を偽装したSVGを拒否。生HTMLはエスケープ、KaTeXはtrust=false。KaTeX自身が生成する数式の内部描画は従来の信頼しない入力設定のまま。シグネチャは完全な画像デコードやマルウェア検査ではない。SVGの安全な検査方式は未確立、解禁しない。図には代替テキスト必須。
- 実行時資産は正確な2ファイルのみ明示的コピー。既存の教材ハッシュ許可リスト、旧資産非コピー、公開前検査を維持。INFRA-LAB・INFRA-CIの専有ファイル、共有台帳・教材索引・依存・workflowは未変更。INFRA-CI PR #24 と編集ファイルが重複しないことを確認。
- 初回CI run 49202679306 と再試行 49202749162 の合成テスト構文エラーを修正。実装head `a81523bfe974082e81b58fc05e41cd295ba57a4e` の [run 49202838546](https://github.com/InSuns21/semi_endogenous-_growth/actions/runs/49202838546) 成功。npm ci、audit 0件、テスト25/25、Headless Chromeの1280px/390px実ブラウザ表示、MathML、表局所スクロール、フォーカス、演習開閉、カード自由移動、進捗永続化、検索・用語、危険な入力拒否、dist生成・公開パス検査。完了記録追加後も最新head CIを確認してマージする。
- 残範囲: 実端末/手動目視、スクリーンリーダーによる全教材確認・WCAG 2.2 AA全項目の適合認定、実教材の内容/数理/公開監査は後続AUDIT。合成教材での実ブラウザ検証であり未掲載の実教材を検証済みとは扱わない。REV-HYGIENE-01未完のためPages設定変更・アップロード・公開なし。
- 次候補: INFRA-LAB、INFRA-CIの並行作業と調整し、最新mainで未claimかつ依存を満たすLEC/EX/CARD/EVIDから選択。INFRA-PAGESはREV-HYGIENE-01完了が必須。
