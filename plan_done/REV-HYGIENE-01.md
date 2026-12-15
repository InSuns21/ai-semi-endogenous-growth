# REV-HYGIENE-01 独立リポジトリの履歴分離と公開前安全性ゲート

依存: INFRA-HYGIENE, INFRA-RENDER, INFRA-CI

## 成果物
- [旧リポジトリの監査記録（未解消の履歴露出）](../plan/evidence/release-security.md)
- [移行ファイルマニフェスト](../plan/evidence/migration-source.json)
- [新リポジトリの監査証拠](../plan/evidence/migration-security.md)
- scripts/check-clean-history.mjs、tests/clean-history.test.mjs

## 完了条件（2026-12-16 所有者の移行指示に基づく新リポジトリ限定）
- [x] 独立root・現行ファイルだけの移行・旧プロファイル不混入、旧資料・計画・実装保全。旧履歴の露出未解消は独立した旧監査記録に保存する。
- [x] 現行ファイル・旧PDF・distの機械的内容検査、公開許可リスト、ビルド・回帰テスト。検査範囲と限界を記録する。
- [x] 全取得refの履歴分離・禁止パスの再検査を必須化。最新PRの全CI成功をマージ条件にする。
- [x] 監査証拠を保存し、新リポジトリのINFRA-PAGESの着手条件を満たす。実公開と毎回の公開前検査は後続作業。

## 作業記録
旧リポジトリのclaim #35、監査PR #37 は履歴書換え未完のまま保全。所有者の新リポジトリへの移行指示に従い、履歴を移植しない方式に切り替えた。190件の一致commit b98fd96aabd1ba1ab7d4cf556b8d817011768076 とCI run 49678510364 を記録。旧repoの露出解消は完了扱いしない。最新head CI成功後にマージする。次候補: INFRA-PAGES、CARD-02、LEC-03。
