# AUDIT-SOURCES 第1次監査証跡 — 2026-12-19 JST

監査対象: main `cfe4180e48636e3af951a7af018ea182efeddb0b`（claim後 `6788dd65aa3cf3e0a2e7e02875075e66e0a9f401`）。claim PR #183、CI #50491685281 成功。以下は検証済みの範囲を区別した中間記録であり、全出典の全文検証・正式公開の合格宣言ではない。

## 1. 保全と継承

`plan/evidence/legacy.md` の21件を現行Git tree（recursive、truncated=false）と照合。全21件でパス・blob SHA・バイト数一致。旧12講、旧結合版、PDF、シラバス、旧課題、既存スクリプト5件を保持。PDFの内容再読は未実施。旧12講Markdownの節見出しと新28講の実本文の節・legacyRefs・旧版対応節を抽出して照合。下表は主論点の移行先であり、旧式を無条件に正当化しない。

| 旧講 | 主論点 | 新講の実在節（LEC-ID#anchor） | 旧演習→新演習（主対応、順序は旧問順） |
|---|---|---|---|
| 1 | 最適成長、Hamiltonian、横断性条件、定常、AI資本 | 01#welfare, 03#hamiltonian, #euler, #transversality, #steady-state, #ai-capital, 24#generations | EX-03-01/02/03; 03-02; 03-04; 03-06 |
| 2 | Solow、厳密解、安定性、黄金律、比較静学、数値例、収束・成長会計 | 01#growth-accounting-proof, 02#exact-solution, #stability, #golden-rule, #comparative-statics, #conditional-convergence, 22#growth-accounting | EX-02-02; 02-03; 02-04; 02-05; 02-06 |
| 3 | Romer、中間財独占、成長率、規模効果、品質階梯 | 04#markup, #patent-value, #balanced-growth, #scale-effects, #quality-ladder, 06#quality-ladder, #poisson, 15#markup | EX-04-02; 04-04/05; 04-05; 04-05/07 |
| 4 | Jones、均斉成長、人口減少、研究労働 | 05#knowledge-production, #growth-dynamics, #exact-solution, #population-cases, #comparative-statics | EX-05-02; 05-03; 05-05; 05-06 |
| 5 | 発見確率、微分、逆算、近似、政策 | 07#search-probability, #continuous-time, #elasticity, #search-space, #duplication | EX-07-01; 07-02; 07-03; 07-04 |
| 6 | AI研究内生化、発散条件、発散時刻、比較静学、一般均衡、予測 | 08#additive-feedback, #time-integral, #ces, 09#power-law, #integral-test, 17#dynamics, 19#labor, 23#fixed-model, 25#network, 26#transition | EX-08-01; 08-02; 08-03; 08-04 |
| 7 | タスク費用、自動化境界、分配、政策 | 13#cost, #aggregation, #wage, #new-tasks, 14#matching, #wages, 16#factor-income, 17#static-model, 27#distribution | EX-13-04; 13-02; 13-04; 13-09 |
| 8 | AI計算資本、成長率、電力制約、国際波及 | 10#accumulation, #growth-model, #power, 11#growth-bound, 12#open-economy, #carbon, 17#static-model, 25#bgp, 27#supply-constraints | EX-10-01; 10-02; 10-03; 10-04 |
| 9 | 政策、補助、成長、税、UBI、外部性、資産・厚生 | 03#euler, 15#misallocation, 16#transfers, 17#agents, 18#subsidy, #pigou, #planner, #tax, #ubi, 24#distribution, 27#equilibrium | EX-18-01/02; 18-02/04; 18-05/09; 18-06; 18-03; 18-06 |
| 10 | べき乗ODE、成長率、厚生積分、比較静学 | 09#power-law, #comparative-statics, 11#growth-bound, 23#fixed-model, 24#finite-welfare, #infinite-welfare, 26#counterexample | EX-09-01; 09-02; 09-03; 09-04 |
| 11 | 推定式、区間推定、比較静学、生成変数、予測、IV・DiD | 19#measurement-error, 20#did, #iv, 21#structural, #generated-regressor, #covariance, 23#uncertainty, 26#transition, 28#estimation | EX-21-01; 21-06/07; 21-01; 21-03/04/05; 21-11 |
| 12 | TFP、識別、効果量、累積反実仮想、実証設計 | 20#growth-accounting, #growth-link, 22#growth-accounting, #identification, #counterfactual, #intangibles, 28#measurement | EX-22-01; 22-05; 22-06; 22-07; 22-11 |

旧演習は計53問（4,5,4,4,4,4,4,4,6,4,5,5）。全28組の演習JSON、全258問のメタデータを取得し、旧53問の明示参照を確認。主対応12組の実Markdownを取得し、設問見出しと解答節の内容冒頭を照合した。EX-06は品質階梯補講からの新設演習（旧独立設問なし）なので直接旧問参照がなくても欠落としない。全258問の全文・計算検算はAUDIT-MATHと分担する。旧課題の要件、旧模範解答の節、現行課題・模範解答の一部とrubricを照合。家計・企業・研究・政府・清算・成長率・比較静学・政策・思想史・AI接続を保持し、7区分20+20+20+15+10+10+5=100点、旧40/20/40評価も保持。全課題本文の逐語照合は未了。

旧式の修正例: EX-03-01/02は人口重みと有効労働の割引を区別、EX-08-02は積分比較で必要十分性、EX-13-02は境界端点、EX-21-01/07は構造形と縮約形・共分散、EX-22-07は水準モデル4.0811%と変化モデル2.2755%を分離。元の論点を落とさず仮定を明示する方向を確認。

## 2. 出典台帳の整合（構造監査）

| 台帳 | 件数 |
|---|---:|
| EVID-CLASSICS | 16 |
| EVID-AI | 13 |
| EVID-PROD | 21 |
| EVID-LABOR | 36 |
| EVID-FRONTIER | 19 |
| 合計 | 105 |

105件のIDは全て一意。必須出典項目（著者、題名、公表日、種類、査読、URL、版、箇所、方法、推定対象、観測期間、限界、講義、ライセンス、確認日、確認状態）に空欄なし。relatedの未解決IDなし。公開入力マニフェストの70 sourceIdsは全て存在し、残る35件は候補として非選択（公開一覧は選択IDのみ）。全28講・28演習・28カード組および最終課題のsourceIdsにマニフェスト外IDなし。これはリンク先の意味・数値・最新版を検証したこととは異なる。

現行台帳の状態: selected_sections_checked 23件、bibliography_or_abstract_checked 81件、bibliography_and_chapter_identified 1件、fullTextAudit=true 0件。古典を含む原典の全文・証明・表の再監査は残る。候補35件をすべて公開することは必須でないが、採用した主張の出典との一対一対応を再確認する。実本文に直接リンクだけがあり台帳未登録の例を下記に記録。

## 3. 2026-12-19再検索と反映判断

検索範囲: 2025年以降、特に直近30日。NBER、CEPR、Cowles/Yale、Anthropic、METR、Philadelphia Fed。以下は公開抄録・HTMLを確認した結果。全文・データ・コードの独立再現は未実施。観測とモデル出力を区別する。

| 資料・版（確認日2026-12-19） | 主張と方法、観測期間 | 限界・反映候補 |
|---|---|---|
| [Galor, NBER w36083](https://www.nber.org/index.php/papers/w36083), 2026-11, WP | AI能力・知識の成長率整合で見かけの安定成長が続き、動学的に安定領域が消失し別の成長経路へ移りうる理論。実測効果の推定ではない。 | 全文・分岐条件・均衡安定性・既存DHHK/Naudeとの仮定の差を精査。LEC-09/25/26/28。発散やAGI年の断定不可。 |
| [Fan & Restrepo, NBER w36136](https://www.nber.org/papers/w36136), 2026-12 / [Cowles CFDP2586](https://cowles.yale.edu/research/cfdp-2586-theory-partial-automation-will-jobs-be-commoditized-or-winner-take-all) | 仕事の中核・周辺タスクの部分自動化で技能リターン・賃金分散の方向が異なる理論。O*NETタスクのLLMによる尺度、1980–2020年の検証と将来予測。 | AIの将来効果は観測ではない、尺度妥当性・識別・著者のAnthropic助言関係（NBER開示）を点検。LEC-13/14/16/28。 |
| [Briglia, Luetticke & Rachel, CEPR DP22250](https://cepr.org/publications/dp22250), 2026-12-04, DP | 米国・ユーロ圏の資産所有調査と較正モデル。均一な労働代替のケースでは生涯便益が正の家計は38.7%・32.0%。機械利用税と均等給付のモデル比較。 | 観測期間・較正・税の仮定・厚生基準は全文未精査。割合は実測の賛成率でない。LEC-16/18/27/28。 |
| [Dorn et al., CEPR DP22300](https://cepr.org/publications/dp22300), 2026-12-18, DP | スイス失業保険記録、産業内の職業別AI曝露イベントスタディ、2022-11–2026-10。曝露90対10パーセンタイルの相対的失業増44%、流入増約2/3。非導入産業への影響ゼロを仮定した全体推計は失業率+0.8ポイント。 | 44%は失業率44ポイントではない。曝露・導入の内生性、並行トレンド、波及、外挿を全文で点検。日本への直接転用不可。LEC-14/20/28。 |
| [Legate-Yang et al., Anthropic Economic Index: Undercurrents](https://www.anthropic.com/research/economic-index-december-2026-report), 2026-12-15, 企業研究報告 | 米国63産業の労働生産性（実質付加価値/労働時間）、2012–2026 Q2。2025以降と2020–24を比較、著者の慎重な整理は年0.3–1ポイントの追加的労働生産性成長。 | 企業自身の報告、開始時点の選択、他のショック、TFPの弱い結果、曝露と採用の差。区間推定や因果識別ではない。LEC-22/28 #recentに本文記載済みだが台帳105件には未登録。 |
| [Gans, NBER w33907](https://www.nber.org/papers/w33907), 初版2025-06、2026-12改訂 | 近接知識と遠隔探索を区別する理論。研究の知識密度依存によりAIの能力向上が現在の生産を改善しても長期成長を低下させうる。 | 既存FR-GANS-2025に12月改訂登録済み、全文未取得。古いPDFと新版を混同しない。LEC-07/28の反対仮説候補。 |
| [Meursault, Philadelphia Fed](https://www.philadelphiafed.org/the-economy/ai-and-the-productivity-j-curve), 2026-12 | 生産性Jカーブ、補完投資の研究解説。 | 新規の独立因果推定ではない。LEC-22 #intangiblesの補足候補、元研究を優先。 |
| [METR Hawk](https://metr.org/blog/2026-12-17-hawk/), 2026-12-17 | 評価基盤の公開。 | 測定基盤であり研究労働の量・GDPの直接証拠ではない。成長実証の新規数値には採用しない。 |

既存台帳にも対立証拠が存在する: PROD-METR-2025（熟練開発者の特定条件下の時間増）、PROD-METR-2026（追試の選択問題）、PROD-CUI-2026/PROD-SHIP-2026、FR-JT-2026（弱いリンク）、FR-NAUDE-2026（移行と制約）、FR-GANS-2025（探索方向）など。全文照合・推定対象の差の点検は続く。新規5資料の正式反映・既登録Gansの版確認はREV-SOURCES-01として独立管理し、公開マニフェスト・教材を共有資産専有の下で改訂する。

## 4. 判定と残件

- 旧資料の保全21/21、旧演習の参照53/53、主対応の設問・解答節存在、28講の旧版参照構造、全85教材メタデータ（28×3+課題）の出典ID整合は確認済み。
- 旧資料と新本文の全文章・全式・全演習の意味の突合、原典105件の確認範囲を踏まえた全主張と根拠の照合、原典の全文・版・観測期間の未確認項目、公開直前再検索は未完。監査計画のチェックボックスは維持する。
- 本文の旧版対応節にはEX-02/07等の「作成予定」表現が残る。演習は存在するため可読性監査時に実態と揃える。
- 旧リポジトリの履歴や公開設定、公開マニフェスト、教材・数理・UIは本PRで変更しない。CIは構造・安全性・ブラウザ検証であり学術的真偽の自動証明ではない。
- ローカルからgithub.comのDNS解決に失敗したため、GitHub APIの固定commit取得とActionsのCIで検証する。原典の全文が取得できないものは抄録のみと明示する。
