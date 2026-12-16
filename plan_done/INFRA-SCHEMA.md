# INFRA-SCHEMA 教材スキーマと静的ビルド

依存: INFRA-HYGIENE

## 成果物
- schemas/
- content/index.json
- package.json
- scripts/build.mjs

## 完了条件
- [x] Markdown本文＋JSONメタデータを単一正本とする。Node静的ビルド・lockfile・安定ID・節アンカー・KaTeX・生成索引・出典リンク
- [x] distのみ公開。未完成状態を区別。依存を比較決定

- [x] INFRA-HYGIENEの完了後は非公開の基盤開発を進めてよい。ビルド入力は許可リストに限定し、未監査資産・リポジトリルートの一括コピーを禁止する。正式公開はREV-HYGIENE-01とINFRA-PAGESのゲートに従う。

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-14 07:22 JST ChatGPT着手。INFRA-HYGIENE done確認。公開禁止ゲート維持。claim branch: claim/infra-schema。

### 2026-12-14 JST 実装と検証
- claim PR #19 マージ済み（`889de8680428c16313aff340b1c69558121dd1d7`）。実装PR #20、branch `infra/schema-build`。計画の成果物に加え schema-core、合成テスト、公開処理を含まない限定CIを追加。
- Markdown＋JSON、明示的な安定ID・アンカー、出典・用語・講義等の生成索引。28講の未掲載状態を区別。許可リストは初期空、パスとSHA-256による明示承認のみ。旧資料・ルート・未承認資産の一括コピーなし。
- 初回CI run 49172496715 はテスト25/25とビルド・公開パス検査成功。ただしnpm監査でlow 1件検出。KaTeXを0.18.2に更新（GHSA-238P-PMPM-9MQ7）し監査をCI必須にした。
- 修正head `1b4887760a279016890c82d9a4d6432075e64aeb` のpush run 49172591104、PR run [49172595653](https://github.com/InSuns21/semi_endogenous-_growth/actions/runs/49172595653) は成功。npm ci、npm audit（0件）、テスト25/25、空の実許可リストからdist生成、合成教材のKaTeX HTML+MathML・解答非表示・索引・拒否系、Git index/公開パス検査。作業環境のDNS制約はActionsで代替。最終記録コミットもPR CI再確認後にマージする。
- 残る範囲: SVGは安全な取扱方針・検査をINFRA-RENDERとINFRA-CIで追加するまでは拒否。PC/スマホの実表示、学習UI・数理実験、全教材の内容監査、公開設定と実URLは後続計画の範囲。ビルド成功は歴史的露出解消や公開承認ではない。REV-HYGIENE-01未完のためPages設定・アップロード・公開は実施しない。
- 次候補: INFRA-RENDER、INFRA-LAB、INFRA-CI（独立担当で並行可。共有資産の重複を避ける）。
