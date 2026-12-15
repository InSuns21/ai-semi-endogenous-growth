# 教材の正本と公開入力契約

- 講義: `content/lessons/NN/index.md` に本文、`meta.json` に識別子・前提・目標・出典等。演習: `content/exercises/NN.md` に問題と詳細解答、`NN.json` に節対応とID。カード: `content/cards/NN.json` に一問一答。最終課題: plan記載の3ファイル。
- LEC-NN、EX-NN-MM、CARD-NN-MM はタイトル・表示順を変更しても固定。意味を変更したカードは新ID。本文の見出しは `## 見出し {#stable-id}`（深さ2以上、半角小文字の明示ID）。演習解答はレベル2の専用節。本文の章タイトルはmetaに置く。
- 数式はインラインドル区切り、別行の二重ドル区切り。KaTeXのHTML+MathML、trust=false、エラー時はビルド失敗。生HTMLは表示用にエスケープする。外部リンクは認証情報なしHTTPS、内部参照は `#stable-id` または `lesson:LEC-01#stable-id`。
- `content/index.json` は共有の許可リスト。filesは正確なリポジトリ相対パス→SHA-256。sourceIdsは公開候補として承認した証拠IDのみ。初期値は空。教材担当は個別の正本を追加し、共有索引の管理担当が内容検査・承認後にハッシュを登録する。未登録・変更済み・シンボリックリンク・対象外パスは読まない（登録された違反パスは失敗）。
- 図は個別に許可したPNG/JPEG/WebPのみ。SVGは後続で安全な公開方針を追加するまで未対応。証拠台帳は丸ごとコピーせず選択IDのタイトル・URL・確認状態だけ抽出する。
- `dist/index.json` は生成索引であり編集しない。未掲載の28講はplanned表示、draft/reviewed/completeと区別。教材completeは正式公開の承認ではない。
- 依存比較: 自前Node + Marked + KaTeXはフレームワークやルーティング設定が少なく、個別の入力・出力を明示しやすい。Astro/Eleventyはテンプレートや開発体験に強いが、今回の専有スキーマ・許可リストに追加統合が必要。小規模なNode静的ビルドを採用。JSON Schemaは明示したサブセットを検証し、未対応キーワードは失敗する。INFRA-CIで全体検証を拡張する。
- Node 22、npm ci、npm test、npm run build。lockは公開lockの整合する依存情報から固定し、GitHub Actionsで実際のnpm ciとnpm auditを検証した。KaTeX 0.18.2（GHSA-238P-PMPM-9MQ7修正版）・Marked 15.0.12。CIは依存監査・単体/合成ビルド・dist事前検査を実行する。
- buildは開発用dist生成のみ。既存のGit index・公開パス検査を使用。内容検査や公開承認は代替しない。REV-HYGIENE-01とINFRA-PAGES完了前に設定変更・アップロード・公開をしない。
