# INFRA-LAB 数理実験共通基盤

依存: INFRA-SCHEMA

## 成果物
- src/labs/engine/
- tests/labs/engine.test.mjs

## 完了条件
- [x] ODE・イベント検出・解析解照合・数値収束・再現seed。発散/飽和/数値停止を区別
- [x] アクセシブルなグラフと数値表・CSV。モデル仮定と単位を明示

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 2026-12-14 11:59 JST ChatGPT着手。INFRA-SCHEMA done確認。claim branch: claim/infra-lab。専有範囲 src/labs/engine/・tests/labs/engine.test.mjs。共有ビルド・CI・公開設定は変更しない。

### 2026-12-14 JST 実装と検証
- claim PR [#22](https://github.com/InSuns21/semi_endogenous-_growth/pull/22) マージ済み（`29584b9d94e695e8b26094ac56a79de6eb142bf4`）。claim は計画ファイルのみ、既存CIのpaths対象外。移動・依存・競合なしを確認。
- 実装PR [#26](https://github.com/InSuns21/semi_endogenous-_growth/pull/26)、branch `infra/lab-engine`。RK4ベクトル初期値問題、定義域・有限性・ステップ予算、終端イベント、べき乗・ロジスティック解析解、再現seed、モデル契約、入力・Canvasグラフ・数値表・CSV・合成試験例。数値停止・飽和判定・解析上の発散を分離。SVG、外部API、追加依存なし。
- 検証head `51588bfb2a7930ef2d2cfd5096523847c8040aa8`、PR CI [49202717420](https://github.com/InSuns21/semi_endogenous-_growth/actions/runs/49202717420) 成功。全35件成功・失敗0・skip0（ラボ10件、既存25件）。解析解照合、4次収束、ベクトル・初期値・時間/定義域境界・方向付きイベント・乱数再現性・CSV・発散/数値停止、実Chromium 1000px/390pxでCanvas描画・表・フォーム/フォーカス・入力変更・リセット・横はみ出しを確認。npm audit 0件、静的ビルドと公開パス検査成功。完了記録追加後の最終head CIも確認してマージする。
- CIの既存glob対応のため専用 `tests/lab-engine.test.mjs` のみ追加。INFRA-CI側で再帰探索に変える場合は重複実行を解消する。共通ビルド、共有索引、schema、CI設定、公開許可リスト、Pages設定は変更していない。
- 未済/限界: 7個の個別ラボ・サイトへの安全な統合は後続計画。固定刻みRK4はstiff系・一般境界値問題の解法ではなく、イベントの接触・複数交差は保証しない。目視での実機確認、全体WCAG監査は後続。作業環境のDNS制約はGitHub Actionsで代替。合成例は実測・予測ではない。REV-HYGIENE-01未完につき正式公開・アップロードなし。
- 次候補: LAB-01〜07（実装依存は満たす。releaseDependsのINFRA-RENDER/CI完了前はdone不可）。並行作業は別担当・別ディレクトリ。
