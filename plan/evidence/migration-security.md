# REV-HYGIENE-01 新リポジトリの移行監査

判定対象: InSuns21/ai-semi-endogenous-growth  
移行元固定main: 93c2146ce8233870051afa9b5ef2b39a5afa6df6  
新リポジトリ独立root: c88791fedce89fddad8da06c30447d34f392af0f  
確認日: 2026-12-16 JST

## 移行方式・保全
- 所有者の指示により、フォーク・履歴移植ではなく、新規独立リポジトリへ現行treeの許可ファイルのみコピー。旧リポジトリのref、PR履歴、Gitオブジェクト履歴は引き継がない。旧認証情報対応済みとの申告と旧履歴の未解消リスクは [旧監査](release-security.md) に保全する。
- 移行元mainのCI 49677627982、49677628034 成功。open PR 0件、移行確認時のmainも固定commitと一致。非切詰めtree 273 blob中、旧生成キャッシュ .build_assets/ の83件を除外した190件が移行対象。旧PDFと12講、結合版、計画・教材・出典・コード・テストを保全。旧キャッシュは新リポジトリに置かず、旧PDF再生成で必要なら安全な環境で依存資産を再生成する。
- 移行マニフェスト [migration-source.json](migration-source.json) の190件のパス・mode・Git blob SHA・サイズを照合。run 49678230516 のread-only監査成功、runner tokenのworkflow書込権限不足により初回importのみ失敗。run 49678510364 でworkflows3件を除いたimport成功。3件は権限のあるGitHub接続で登録。commit b98fd96aabd1ba1ab7d4cf556b8d817011768076 の非切詰めtreeで190/190件のblob SHA・mode一致、欠落0、相違0。追加は新README・移行マニフェスト。以降の計画・安全性ゲート変更はこの完全一致commitを親として記録する。
- 新リポジトリのheads3、tags0、PR refs0のスナップショットの全祖先5commitを非切詰めtreeで確認。単一root c88791fedce89fddad8da06c30447d34f392af0f、旧プロファイル401ファイルから得た233種類の既知blob IDに一致0、禁止ディレクトリ0。値は取得・出力しない。新repoの全取得refと単一root・禁止パスを検証する回帰検査を追加し、CIでfull historyを取得する。未知の外部コピーや未取得refの不存在を保証しない。

## 移行前の内容検査
- run 49678230516 / audit job 153020231222 と run 49678510364 / audit job 153021210910 が成功。初回の集計では追跡候補192件（テキスト191、PDF1）、既知機密パターン未解決0（合成負例1）、旧PDF100/100頁テキスト抽出、画像・添付・暗号化・JS・フォーム・パーサ失敗0。dist72件（テキスト12、KaTeXフォント60）、既知パターン0、禁止パス0、読取失敗0、未知形式0。単体38/38、数理回帰10/10、npm audit 0、schema・build・公開パス検査成功。
- PDF本文・機密値・任意のパス・パーサstderrは監査ログへ出さない。旧PDFは新repoの保全用であり、distには入れない。検査は既知のパターンと抽出可能な内容に限り、一般個人情報、未知の形式、フォント内部等を包括保証しない。実画面・新しい資料は後続の教材監査を継続する。
- 移行先の独立history検査、最新PRの通常CI・release content auditの成功をマージ条件にする。

## 公開判定
NEW_REPOSITORY_GATE_PASS
新リポジトリ限定の分離・監査の証拠を満たす。最新PR CI失敗時はマージ禁止。PagesはINFRA-PAGESで設定・検証する。旧リポジトリの過去露出、旧PR内部ref、キャッシュ、外部コピーの除去は未完であり、この判定はそれらに適用しない。旧リポジトリからの再取り込みを禁止する。
