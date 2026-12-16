# INFRA-CI CIと自動検証

依存: INFRA-SCHEMA

## 成果物
- .github/workflows/ci.yml
- scripts/validate.mjs
- tests/e2e/

## 完了条件
- [x] ID・依存DAG・状態一意性・成果物数・内部リンク・出典・数式・ビルド・数値単体・E2E
- [x] 未完成を許容するが完成の偽装は拒否。PC/モバイル・キーボード・アクセシビリティ

- [x] 合成データの公開パス・公開事前検査テストを実行する。許可リストで生成したdistの内容・公開パスを検査する。基盤開発のCIと、REV-HYGIENE-01完了を必須とするPages公開ゲートを区別する。

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-14 12:00 JST ChatGPT着手。INFRA-SCHEMA done確認。CI専用資産を担当しRENDER/LABの実装資産に触れない。Pages公開禁止。claim/infra-ci。

### 実装・検証記録（2026-12-14 JST）
- claim PR #23 マージ済み（`1addb94ed959d36fdeb86d74fe06bd3729e13ed6`）。実装PR #24、`infra/ci-validation`。共有台帳・schema・描画・ラボの実装ファイルは変更しない。
- 全PR/main pushの通常CIを追加。従来のschema-check、npm ci、npm audit、25件を維持し、台帳のID/DAG/依存/状態一意性・完成成果物、生成索引・参照・公開ファイル厳密許可リスト・限定的秘密検査を追加。階層内の数値単体テストも検出して実行する。
- 初回run 49202531362 は28/28テスト、依存監査0件、build・事前検査成功。ブラウザのOS非対応のみ失敗。Ubuntu 24.04に固定し、head `10080505226f188cba1adf7f8cc22f0b7b70ea91` の [run 49202613152](https://github.com/InSuns21/semi_endogenous-_growth/actions/runs/49202613152) はPC/モバイルChromium・MathML・内部リンク・キーボードで解答開閉・不正数式/リンク/重複節の拒否を含め成功。従来schema-buildも成功。
- RENDERの並行branchを読み、明示的なreader.css/js・カードページの許可と合成カード検証を追加。src/renderがない間は従来の厳密な許可リストを維持する。追加head `0f700a3c6ddc5704b86265b2d324dcf4bcc353c1` および本完了記録headのCIを確認してからマージする。
- 限界: 秘密検査は既知形式の候補検出であり、秘密の不存在・バイナリの完全な内容監査・履歴露出の解消を保証しない。現在は公開許可教材が空なので合成教材で検証。全教材・数値モデル・実際のカード操作とWCAG全項目の監査はRENDER/LABと後続監査の範囲。公開ゲートは緩和せず、Pages workflow・設定変更・アップロードなし。SVGは未許可のまま。
- 次候補: 並行中のINFRA-RENDER/LABの完了後に統合main CIを確認。REV-HYGIENE-01は所有者対応・監査証拠が必要。教材作業は依存を満たすIDを個別claim。
