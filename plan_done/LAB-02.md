# LAB-02 AI研究・特異点シミュレーター

依存: INFRA-LAB

## 成果物
- src/labs/02/
- tests/labs/02.test.mjs

## 完了条件
- [x] mの三領域、全モデルと近似、飽和・遅延
- [x] 方程式・単位・適用域・入力境界、解析解/独立計算との比較、エラーと停止理由、CSV、PC/スマホ、代替表。シナリオを現実の到来年と誤認させない

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 未着手

2026-12-19 17:35 JST: ChatGPT claim。INFRA-LAB・INFRA-RENDER・INFRA-CI完了確認。専有範囲 src/labs/02/ と tests/labs/02.test.mjs。LAB-01およびREV-DESIGN-01の共有資産は変更しない。

### 2026-12-19 18:09:52 JST開始・実装と検証

- claim PR [#168](https://github.com/InSuns21/ai-semi-endogenous-growth/pull/168) マージ済（e658ec94f6dcef3d585e6daefae88c83ff543a74）。実装PR [#169](https://github.com/InSuns21/ai-semi-endogenous-growth/pull/169)、branch impl/lab-02-20261219-1811。
- 制約なしの加法型・AIのみの解析解・AI研究投入上限・上限と一次遅れを比較。mの三領域、T_AIとT_fullの上下界、描画上限・数値停止・理論上の発散を区別。φ≤1の制約付きモデルは有限時間発散しないことを説明。一次遅れは固定時間遅れではない。合成パラメータ、単位、入力域、CSV・数値表を明示。
- 初回head 1cb8b6f329f2727ebd7aa844f5d5121d9eb8137f の [Curriculum CI](https://github.com/InSuns21/ai-semi-endogenous-growth/actions/runs/50469577224) と [Schema build verification](https://github.com/InSuns21/ai-semi-endogenous-growth/actions/runs/50469577232) 成功。依存監査、計画・履歴・公開パス、単体・数値・ビルド・既存ブラウザテスト。
- 最終候補のLAB-02単体7/7件成功（第8講の独立解析解、H=0の一致、境界、時刻刻み、制約と遅れ、CSV）。既定値で T_AI=40、T_full≈27.020434354（年）、A(10)≈4.240918627。固定seed 20261219 の100組（dt=.05、100年）で数値停止0、全値有限または欠測。m=1かつH>0は厳密な指数解でなく成長率がKに近づく点を明記。
- Chromium実ブラウザ（1280/390/320px、開発用HTML）で5グラフ・100行表の前後移動・再計算・リセット・範囲外入力・CSVダウンロード・横溢れなし・JS例外なしを確認。作業環境ではGitHub直接取得のDNS失敗とlocalhostナビゲーションのERR_BLOCKED_BY_ADMINISTRATORがあるため、GitHub blob SHA一致を確認したローカルコピーで、HTMLを読み込み相対importのみBlob URLへ置換するオフラインハーネスを使用。最終候補modelのblob f91d6738e1044f222832f81ab382b28d963d2e21、単体テストblob 34fed5e19476807cc6d34085c54617093d4a5a64。最終headのCI成功確認後にマージする。
- 限界: 固定刻みRK4とイベント境界の数値近似。UI共通ビルド・公開許可リストはREV-DESIGN-01等の専有範囲のため未変更。開発用ページの検証であり、Pagesへのラボ統合・公開URLの検証は未実施。横断公開監査に先立ち共通統合の責務を調整する必要がある。外部公開設定を変更しない。実測の較正・予測ではない。
- 次候補: LAB-03（他ラボと専有資産は独立）。共有UI・索引・CIは変更しない。
