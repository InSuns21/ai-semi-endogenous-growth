# CARD-22 AIによるTFP上昇の実証：復習カード

依存: INFRA-SCHEMA

## 成果物
- content/cards/22.json

## 完了条件
- [x] 成長会計・無形資本・労働品質・ミクロからマクロ・累積反実仮想
- [x] 最低10枚、1枚1論点。定義・仮定・式の条件・比較・誤り。安定IDと根拠節。意味変更時は新ID
- [x] 自由移動・自己評価・表示確認

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 未着手

2026-12-19 05:34:35 JST: EX-22 #126 完了後に着手。担当 ChatGPT。main 248c746ad5d47590e7d4a0c0f41269f6c5e2ef7e、未マージPRなし、依存・公開依存完了。共有UI・CI変更なし。

- 2026-12-19 06:25:06 JST 再開。claim PR #127 はマージ済み。main fc690c655199d880e63cf21377468cb98be79789、open PR 0件、CARD-22の実装branchなしを確認して引継ぎ。LEC-22本文とmeta、既存出典台帳を照合。
- 56枚、17節。全ID、重複、根拠節、出典ID、数式区切りを検査。講義・metaのSHA256を既存公開マニフェストと照合し、カードのみ追加（SHA256 fed8d5c9122c420cfd65b3eed4e8373a21c87dd00641124feec0a9e41a1f7b81）。成長会計、対数と通常率、無形資本、ボトルネック、ドーマー集計、信頼区間、累積反実仮想、動学パネルの例を検算。
- 実ブラウザCIでカード全件の自由移動、開閉、自己評価、根拠節、MathML、開閉時横溢れ、JS無効時の表示を1280/360pxで検証する。最新headのCI成功をマージ条件とする。ローカルGitHub DNS不通（git ls-remoteでCould not resolve host）につき手動目視未済。REV-DESIGN-01/AUDIT-READABILITYに継承。次候補LEC-23。
