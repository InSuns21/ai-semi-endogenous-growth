# INFRA-HYGIENE 旧資産と公開安全性

依存: なし

## 成果物
- .gitignore
- plan/evidence/legacy.md
- scripts/check-public-assets.mjs、scripts/check-release-hygiene.mjs
- tests/public-assets.test.mjs、tests/release-hygiene.test.mjs

## 完了条件
- [x] 旧12講・PDF・結合版・最終課題・scriptsの保存と対応表
- [x] 承認済みブラウザプロファイル401ファイルの現行Gitツリーからの追跡解除と限定機密混入確認、公開パス事前検査の実装。値は転載しない。過去履歴と実公開の安全性は下記の独立ゲートで検証。

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-13 18:50 JST 着手。ChatGPT担当。claim PR #2 マージ済み。旧資産のblob棚卸し・対応表、除外ルール・公開パス検査とテストを追加。機密値の実検査・追跡済みファイルの除去・Pages実公開確認は未済。CI未整備。次候補 EVID-CLASSICS（独立）。

実装PR #3。Node v22.16.0で単体テスト3件成功。ローカル検証した2ファイルのGit blob SHAとPR上のblob SHAが一致。GitHub Actionsの実行なし（CI未整備）。公開除外の実運用と秘密値の確認が残るため plan_progress を維持する。

### 2026-12-14 JST 残作業
- branch: `infra/hygiene-residual-audit-20261214`。確認対象 main: `2e1bd414f988bdae2d618a15bd874fceceba05c5`。PR #2・#3のマージを再確認。保全21/21一致。
- 機密混入: 401追跡プロファイル中、主要DB・設定8件を構造検査。機密・プライバシー上のリスクあり。詳細は値を含まない [再監査記録](../plan/evidence/legacy.md)。全ファイル・履歴検査、所有者の失効・公開停止対策は未済。
- 公開除外: パス検査の補強と合成データの単体テスト14件成功（Node v22.16.0）。対象mainはCI/Pages未整備、has_pages=false。実公開成果物の検証は未済。
- 障害: 削除・追跡解除・履歴変更等は別承認。機密リスクの解消と実公開検証の証拠がないため、完了条件のチェックとplan_doneへの移動は行わない。INFRA-SCHEMAの着手依存と後続Pages実検証との順序上の障害も残る。共有台帳・他計画は変更しない。
- 次候補: 所有者のセキュリティ対応方針確定。独立EVID計画は他担当とのclaim重複を避ける。

### 2026-12-14 JST 正式公開事前検査の追加
- PR #15 はマージ済み。基準main `9c99ae7cc0f5ebe5976eefa90b7fd48ec0346258`、追加作業branch `infra/hygiene-release-preflight`。
- 追跡プロファイル401件を再確認。新規 `scripts/check-release-hygiene.mjs` と合成テスト6件を追加（Node v22.16.0で全件成功）。CI未整備。Git indexにプロファイルが残る間の公開事前検査失敗を仕様化し、GitHub Pagesの公開処理への接続は後続に残す。
- 完了条件は変更しない。削除・追跡解除・履歴書換え・公開設定変更は未承認のため実施しない。所有者に追跡解除、認証情報失効、履歴対応、開発と公開の依存分離の承認を求める。次候補は当該承認後の対処。進行中を維持する。

### 2026-12-14 JST 承認済み完了処理
- 所有者が401ファイルの通常コミットによる追跡解除と依存関係修正を明示承認。履歴書換え、公開範囲変更、追加削除は未承認。
- 基準main `346d0bc79709f98dd598740115748dae6b337941`。PR #17 マージ済み。branch `infra/hygiene-approved-untrack`。追跡解除commit `cc0a63a91a611f9f8f968fc060aa0fdd848cfa8a` のGit tree全件比較で401件のみ除去、その他の変更・追加0、プロファイル残0、ビルド資産83件維持を確認。旧資産の保全検証は監査記録に記載。
- 既存の合成テスト20件（14+6）は前回の検証記録を参照。GitHub Actionsは未整備のため今回もCI成功とは扱わない。正式公開用の実distは未生成。
- 承認された完了範囲を満たすため、この計画をdoneとする。過去の露出対策・残る内容監査・公開候補検証は [REV-HYGIENE-01](../plan/REV-HYGIENE-01.md) に独立登録した。実Pages検証はINFRA-PAGES、最終監査はAUDIT-RELEASEに残す。REVはINFRA-PAGESの着手依存であり、未完のままデプロイしない。履歴の安全性を確認したという意味ではない。
- 次候補: INFRA-SCHEMA（後続開発の着手が可能になる）。
