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


## 5. 第2次監査（2026-12-19、PR #184 merge 後）

第1次実装 PR #184 / head 3bf917fa074167dbb103acc0b55de57df0c9f23d / CI [50492729867](https://github.com/InSuns21/ai-semi-endogenous-growth/actions/runs/50492729867) success / merge 5b8c868aa0ccaa6e517098c3b2618913ed2e9970。coverage.md の節対応表に記載した94アンカーを全28講のMarkdownから抽出して機械照合（01–14講50件、15–28講44件、欠損0）。

### 5.1 最終課題の対応

旧課題の7要求を現行 content/report/index.md #requirements の1,2,3,4,5,7,7にそれぞれ照合した。新要求6の制約シナリオ3件以上は追加条件。旧採点7区分20/20/20/15/10/10/5および授業全体40/20/40は維持。旧3チェック（m>1、UBIの財源・行動反応、パラメータ不確実性）は #checks と #self-check に継承。模範解答 #dynamics, #extension, #evidence, #legacy の実本文を読み、知識成長の必要条件と静学連結の存在、供給上限で有限時間発散しない反例、資本レンタルと純利子、物量と移転の二重計上、所有者と非所有者、確率分布なしに P(m>1) を数値化しない条件を照合した。全式独立検算はAUDIT-MATHに残す。

### 5.2 原典の限定箇所の再確認

以下は指定箇所の独立確認であり、全論文全文監査済みとはしない。PDFは該当ページの画像も確認した。原文・図表は転載せず要約のみ記録する。

| 出典ID / 原典 | 実際に確認した箇所・内容 | 現行講義との対応・残件 |
|---|---|---|
| SOLOW-1957 [刊行版PDF](https://web.pdx.edu/~crkl/ec570/Solow_RES57.pdf) | pp.312–313 の式(1a),(2)・限界生産物に従う要素報酬仮定、p.320 の1909–1949米国系列。労働時間当たり産出増の87.5%を広義の技術変化に帰属する原著の成長会計結果。教育等も残差に入り得る。 | LEC-01 #sources・LEC-22 #history の残差と原因の区別は妥当。台帳の観測期間を1909–1949へ具体化する候補。87.5%は因果識別の結果でない。 |
| JONES-1995 [刊行版PDF](https://dxie.people.ust.hk/OnlineMacro/jonesjpe1995.pdf) | pp.762,764–766。米国研究科学者・技術者1950年約16万人、1988年約100万人、図2の1950–1990年頃のR&D労働比率、TFPの持続的加速と一致しない問題。式(6)は個別研究者の投入と重複を表す外部効果を含み、対称均衡で集計される。原著の0<λ≤1とφ<1を確認。 | LEC-05 #knowledge-production の一般化 λ>0 は教材独自の拡張で原著の制約そのものではない。比例的成長の逓減 φ<1 と絶対的な既存知識の負効果 φ<0 を区別。版・期間・該当式を台帳更新候補とする。 |
| BLOOM-2020 [AER刊行版PDF](https://jenni.uchicago.edu/econ341/readings/Bloom_Jones_VanReenen_etal_2020_AER_v110_n4.pdf) | pp.1105,1118 表1,1134 表7。半導体1971–2014のベースケースは研究努力18倍・研究生産性年−6.8%、米国集計1930–2015の表7は年−5.1%、同表の綿花alternative version 2は年+1.3%。表7の集計値と本文の別記載は定義・期間を再確認するまで同一値として扱わない。 | LEC-07 #measurement の研究難化の証拠は限定的に支持される。全分野で必然の低下でも探索次元やφの直接推定でもない。研究投入の実質化・ラグ・品質・産業組成に依存。 |
| ALSTON-PARDEY-2026 [刊行元概要](https://www.annualreviews.org/content/journals/10.1146/annurev-resource-112024-022645) | 2026年7月オンライン、10月刊行。研究生産性の定義と概念モデルへの批判を確認。 | LEC-07 #measurement は批判と限界を区別。全文・個別系列の観測範囲は未確認。 |
| PROD-METR-2025 / 2026 [2025実験](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/)・[2026追試更新](https://metr.org/blog/2026-02-24-uplift-update/) | 熟練開発者16人・246課題、課題単位のAI可否無作為割付、完了時間+19%。2026年更新ではAIに有利な課題の選択・参加者選択・並列実行の時間測定が推定を難しくする。 | LEC-01 #empirical-evidence / LEC-22 #evidence と整合。時間+19%を労働生産性−19%と同一視しない。全ソフトウェア開発への外挿不可。 |
| [Lyttelton・Massenkoff・Wilmers, 2026-12-07](https://www.anthropic.com/research/social-science-rct) | 1,208人中先行採用248人は無作為化対象外、未採用960人を400/560に割付。2か月アクセス、6か月追跡。実証研究開始14%増、論文公開・投稿やLLM採点の品質で増加を検出せず。米加の研究者対象、対照群も採用、自己申告・LLM品質尺度・論文ラグ。 | LEC-07 #measurement と整合。短期タスク便益を科学全体の長期知識成長率へ外挿できない。 |

反対証拠追加候補: [Ando, Bessen & Wang, CES-25-29, May 2025](https://www.census.gov/library/working-papers/2025/adrm/CES-WP-25-29.html)。米国製造業1976–2018の企業ミクロデータでR&Dへの産出/TFP弾力性・限界収益が上昇する推計と、技術競争に伴う急速な陳腐化の解釈を提示。公開抄録のみ確認、ワーキングペーパーであり因果・推計法・陳腐化の識別・外挿は全文確認待ち。現行105件台帳に該当名なし。Bloomの集計研究生産性の定義と異なる推定対象であり、両者が論理的に排他的とは限らない。LEC-07 と REV-SOURCES-01 の反対証拠候補に追加する。

### 5.3 台帳と講義の逆参照

全28講の meta.json sourceIds を台帳の records[].lessonIds と比較。前向きID解決は全件成功したが、台帳の逆参照に下記48組が欠落。現時点の構造検証は前向き参照を保証しており、逆参照の網羅性は保証していない。逆参照が「当初の候補講義」に限定される仕様なら明文化し、実際の参照先として扱うなら全組を補う。公開マニフェストのハッシュを変更するので現PRで台帳は編集せず、REV-SOURCES-01 の専有範囲とする。

| 講義 | 逆参照未登録ID |
|---|---|
| 01 | SOLOW-1957, PROD-BLR-2025, PROD-METR-2025, PROD-METR-2026, PROD-OECD-OUTLOOK-2026 |
| 02,03 | 各 PROD-OECD-OUTLOOK-2026 |
| 04 | JONES-1995, LUINTEL-POURPOURIDES-2026, PROD-OECD-OUTLOOK-2026 |
| 05 | ROMER-1990 |
| 06 | ROMER-1990, JONES-1995, FR-TK-2026, PROD-OECD-OUTLOOK-2026 |
| 07,08 | 各 JONES-1995 |
| 09 | JONES-1995, FR-METR-2026 |
| 10,11,12 | 各 JONES-1995 |
| 17 | RAMSEY-1928, ROMER-1990, AGHION-HOWITT-1992, JONES-1995 |
| 18 | RAMSEY-1928, ROMER-1990, HSIEH-KLENOW-2009, LABOR-OECD-AI-COMPETITION-2026 |
| 19 | SOLOW-1957, ROMER-1990, JONES-1995 |
| 23 | JONES-1995 |
| 24 | FR-TK-2026, FR-BIS-2026 |
| 25 | ROMER-1990, BLOOM-2020 |
| 26 | JONES-1995, BLOOM-2020 |
| 27 | SMITH-1776, ROMER-1990, AGHION-HOWITT-1992, FR-DHHK-2026, FR-NAUDE-2026 |
| 28 | SOLOW-1957, ROMER-1990, JONES-1995 |

判定: AUDIT-SOURCES は引き続きactive。全文の主張対応・未確認原典・正式な反映・公開直前の再検索が残る。共有索引/UIは変更しない。


## 6. 第3次監査（2026-12-19、PR #185 merge 後）

第2次実装 PR #185 / head ec47b8fe6eb3570c03685dc0a44a6cf3530196aa / CI [50493434063](https://github.com/InSuns21/ai-semi-endogenous-growth/actions/runs/50493434063) success / merge 980401c5b5639c9db7e26bff5dceb3b192fd2cea。第1次で抄録のみ確認した新研究の一部について、別配布元の原文を取得できたため、以下で確認範囲を具体化する。

### 6.1 2026年12月の原典の該当箇所

- **Galor, NBER w36083**：別配布版 [CESifo WP13163](https://www.ifo.de/DocDL/cesifo1_wp13163.pdf) は2026-11-21付。§2.1 式(1)(2)は相対AI能力 m=M/A と絶対能力 M を分ける。§2.3 命題2（p.13）の十分条件では自律化後に高い均斉成長率へ収束、命題3（p.14）は十分大きい自己改善寄与パラメータのもと t→∞ で相対能力と成長率が発散する。p.16で中間域の結果をこれらの十分条件だけでは一意に定められないと明記。p.20注8の数値は予測ではない。p.13,14,16 の画像照合済み。離散時間における無限時刻の極限は、LEC-09の連続時間ODEの有限時間発散とは別概念。原著の定理の仮定・全証明・版間差は今後の監査対象。LEC-28 #recent の概要はこれと整合し、LEC-09/25/26 で対比する候補。
- **Fan & Restrepo, NBER w36136**：[著者配布版](https://www.tianyu-fan.com/files/FR_Partial_Automation.pdf) 2026-12-05付、95ページ。p.0,4を画像で確認。O*NETのタスクについて職業固有技能の重要度順序と技術曝露を別々にLLMで評定。過去の自動化技術の曝露は1980–2020年を対象とし、賃金の実証比較は1980–2019年（詳細表の終点は2017–19年集計）。周辺曝露に雇用減との関連、中核曝露の雇用効果は有意でないという著者の結果も確認。将来AIの影響は技術的な曝露を使ったモデル予測であり、導入実績・AIによる賃金の因果推定ではない。LLM評定の妥当性、交絡、モデルの技能・価格仮定、著者が2025-05-09からAnthropicの諮問委員である開示を記録する。原著全95ページの独立検証は未実施。
- **Dorn et al., CEPR DP22300（12月18日掲載）**：[著者配布PDF](https://jklaeui.github.io/download/DEKMS_genai_unemployment.pdf) 2026-12-11付。p.0,14,31の画像、§4.1 式(1)、§5 表2を確認。観測パネルは2017-11–2026-10、ChatGPT公開後の効果評価は2022-11–2026-10。3か月集計、処置前4期平均により失業者数を正規化、産業×時期固定効果と職業別事前トレンド等を利用。44%は曝露90対10パーセンタイルの失業者数の差であり失業率44ppでない。流入64%、流出36%は反実仮想分解。表2列(3)の0.83ppは導入情報を取得した民間産業に限り、2022年10月労働力を固定分母とする登録失業の推計（観測増1.53pp、寄与54.1%）。全国の公式失業率の変化とは異なる。ゼロ導入産業への影響ゼロを仮定。別仮定では0.92pp（全サンプル）・1.15pp（調査対象産業）と異なるため、単一の確定的な因果効果と扱わない。原著の全表・登録行動・産業ショック・曝露の外生性・波及・標本重みは追加監査対象。LEC-14,20,28でストック・フローと識別仮定の事例にできる。
- **Anthropic Economic Index（12月15日）**：[公式HTML](https://www.anthropic.com/research/economic-index-december-2026-report) #labor-productivity とAppendix Aの記載を区別。63産業で曝露10pp差と労働生産性成長加速年2.4pp（95%区間1.2–3.5pp）の関連、上位4分の1産業の相対加速6ppを報告。しかし著者自身も全産業への単純外挿年4.4ppを過大とみる。0.3–1pp/年は複数の証拠を踏まえた判断レンジで、回帰係数の95%区間ではない。事後的な起点選択、資本深化・稼働率・別ショック、企業報告の限界。米国の職業別失業・賃金差で明確な変化を検出していないという同報告の結果と、スイスの条件付き推計を期間・国・データ・検出力の差として扱い、矛盾と断定しない。
- **Gans w33907**：[NBER](https://www.nber.org/papers/w33907) は2025-06初版、2026-12改訂であることを再確認。最新版概要では、研究方向の変更、成長と厚生の最大化の不一致、価格分岐の数値均衡を扱う。旧版を新版の証明として扱わない。新版全文は取得できていない。

### 6.2 直接リンクの照合

全28講のMarkdown内の外部HTTP(S)リンク195箇所（重複を含む）を抽出し、台帳のURLとDOIをホストのwww、末尾スラッシュ、フラグメント、NBERのindex.phpを正規化して照合。表記差や配布版・補足資料を同一研究の未登録と誤判定しない。例：Solow PDF、Romer著者PDF、Naudé IZA/CeBER、IEA要約、OECDの別パスは、既存IDの版・補足URL候補。URL一致検査はリンクの到達・記載内容の正しさを証明しない。全195箇所の外部到達確認・意味対応は残る。

次の文献は本文に引用があるが、台帳のタイトル・DOI・IDを照合して独立レコードがないことを確認した。参考リンクだけでよいものと、主張を支える正式出典にするものをREV-SOURCES-01で区別する。

| 講義 | 資料 | 確認範囲・次の判断 |
|---|---|---|
| LEC-02 | [Phelps (1961), Golden Rule](https://www.jstor.org/stable/1812791) | AER 51(4),638–643、書誌。黄金律の歴史的帰属。証明は教材の独立導出。 |
| LEC-02 | [Mankiw, Romer & Weil (1992)](https://doi.org/10.2307/2118477) | QJE 107(2),407–437、刊行元概要。人的資本を含むSolow拡張と条件付き収束。原表の独立再現は未実施。 |
| LEC-02 | [Imam & Temple, IMF WP2026/190](https://doi.org/10.5089/9798229057349.001) | 2026-09-04公表、知識利用・人的資本・普及と格差。既存FR-IMF-2026（WP2026/204、特許）は別研究。 |
| LEC-24 | [Korinek & Lockwood, NBER w34873](https://doi.org/10.3386/w34873) | 書誌・公開概要、刊行章の存在も確認。WPと章の著者・版・内容差を確認し、税・移転の実測と理論を区別。 |
| LEC-28 | [Coppola & Schaab, NBER w36089](https://doi.org/10.3386/w36089) | 2026年12月版（6月稿も存在）。失業リスク付き二資産ライフサイクルモデルで環境と推定対象を固定、最適化政策を凍結LLMに置換。未標的モーメントの再現・政策反実仮想の方法論であり、現実経済でAIが家計を代替した実証ではない。LLMの学習データ・外部妥当性・較正・反実仮想の検証は未実施。 |
| LEC-28 | Galor w36083、Anthropic 12/15 | 第1次候補と同一。現行本文 #recent は概要のみと明示しており、正式台帳追加を別監査へ委ねている。上記6.1で該当箇所を補った。 |

第3次監査でも全文・データの独立再現済みとはしない。未登録の正式採用判断、公開索引・教材・台帳の変更はREV-SOURCES-01に残し、公開の直前再検索までAUDIT-SOURCESをactiveに保つ。
