# INFRA-PAGES Pages公開

依存: INFRA-RENDER, INFRA-CI, REV-HYGIENE-01

## 成果物
- .github/workflows/pages.yml
- README.md

## 完了条件
- [x] Actionsでdistのみデプロイ・最小権限・project base path・直リンク・旧版導線・公開資産検査
- [x] 必要な設定は権限承認を守る。実際の公開URLを検証

- [x] 新リポジトリのREV-HYGIENE-01完了・移行監査証拠を確認するまで公開設定変更・デプロイを行わない。毎回のアップロード直前に最新checkoutのREVのdone状態・`plan/evidence/migration-security.md` の新リポジトリ向け判定、`node scripts/check-clean-history.mjs`、許可リスト、内容検査、`node scripts/check-release-hygiene.mjs dist` の成功を要求し、失敗時は公開を停止する。実公開された資産を照合し、禁止資産がないことを確認する。

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-16 新repoのPR #1マージ・main CI成功・REV done確認。Pages未有効。dist限定の安全な公開workflowを準備し、設定有効化と実URL検証までは進行中を維持する。

公開予定: https://insuns21.github.io/ai-semi-endogenous-growth/ 。旧リポジトリからの公開・リンクによる旧履歴の露出拡大は行わない。旧資料への導線は新リポジトリ内の検査済み保存資料に限定する。未完成教材はその旨を明示する。

### 実装・公開待ち（当時の記録）
- claim PR #2 はCI成功後にマージ。infra/pagesで実装。新repo限定のREV証拠・全履歴・内容・distの検査、最小権限のbuild/deploy分離、main限定のアップロード、最新main照合、実公開ファイルのSHA-256照合と禁止パスのHTTP確認を定義する。PRではビルド・検査だけを行う。
- 旧版への導線は新repo内の旧シラバス・監査済み旧PDFに限定し、PDF自体はdistへ入れない。開発版であることを明示する。
- Pages設定未有効（has_pages=false）。初回は Settings → Pages → Source: GitHub Actions、有効化後 Verified Pages の main 手動実行。main pushでも有効フラグが確認できれば公開。設定有効化・実URL検証・公開成果物照合が未完なのでdoneにしない。

## 完了記録（2026-12-18）
- claim PR #2 マージ済み。2026-12-18にGitHub APIの `has_pages=true` を確認した。今回の作業で公開設定は変更していない。
- 新repoのmain `cc324b620d9a41346719ffd81e6d23a6366ddab5` に対する [Verified Pages run 50228453289](https://github.com/InSuns21/ai-semi-endogenous-growth/actions/runs/50228453289) の build・deploy・verify はすべて成功。公開URLは https://insuns21.github.io/ai-semi-endogenous-growth/ 。
- 同runのverify job 154912817413で公開ファイル103件のSHA-256一致、ディレクトリURL、禁止パス6件（AGENTS.md、plan/tasks.json、package.json、lectures_all12.pdf、.build_assets/、edge_profile/）の拒否を確認。dist以外のアップロードは行わない。
- workflowの最新main照合・移行監査・履歴検査・公開内容検査・公開直前ゲートおよびbuild/deployの権限分離を確認。旧資料への導線は新repoの保存資料であり、旧PDFはdistへ入らない。開発版表示を維持。
- これは検査対象資産および指定禁止パスについての確認であり、未列挙パスの不存在や旧repoの過去の露出解消を保証しない。正式公開監査は全教材完成後のAUDIT-RELEASEで実施する。
- READMEの公開状態を更新し、完了記録と同じPRでマージする。
