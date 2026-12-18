# 半内生的成長理論とAI

学部上級〜修士水準の成長理論・AI経済学教材。全28講の改訂計画を [plan/README.md](plan/README.md) に、教材の状態を plan / plan_progress / plan_done に記録する。

- 正本: InSuns21/ai-semi-endogenous-growth
- 公開（開発版）: https://insuns21.github.io/ai-semi-endogenous-growth/
- ローカル: Node.js 22、`npm ci --ignore-scripts`、`npm test`、`npm run build`。生成先は dist/。
- [旧12講のシラバス](シラバス.md)、[結合版](講義資料_全12回_結合.md)、[旧講義PDF](lectures_all12.pdf) は保全資料。旧教材の誤りは改訂計画で扱う。生成キャッシュは移行しない。

## 移行と公開安全性
旧履歴を引き継がず、検査した現行ファイルのみを移行した。[新リポジトリの移行監査](plan/evidence/migration-security.md) を参照。旧リポジトリの露出対応は未完であり、新リポジトリに再取り込みしない。Pagesは公開ゲートと内容検査を通過したdistだけを配信する。初回は Settings → Pages → Source: GitHub Actions を有効にし、Actions の Verified Pages を main で Run workflow。mainへのpush時もPages有効フラグが確認できる場合は自動デプロイする。無効時はビルド検証のみ。2026-12-18に初回公開後の実URL・資産照合が成功したことを確認した（[検証記録](plan_done/INFRA-PAGES.md)）。以後の公開でも同一のゲートと実URL検証を適用する。正式な全講義の完成までは開発中と明示する。
