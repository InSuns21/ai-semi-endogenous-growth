# REV-SOURCES-01 2026年12月のAI成長・雇用・分配研究の出典反映

依存: LEC-02, LEC-24, EVID-CLASSICS, EVID-AI, REV-DESIGN-01, EVID-FRONTIER, EVID-LABOR, EVID-PROD, LEC-07, LEC-09, LEC-13, LEC-14, LEC-16, LEC-18, LEC-20, LEC-22, LEC-25, LEC-26, LEC-27, LEC-28

## 成果物
- content/lessons/02/
- content/lessons/24/
- evidence/EVID-CLASSICS.json
- evidence/EVID-AI.json
- evidence/EVID-FRONTIER.json
- evidence/EVID-LABOR.json
- evidence/EVID-PROD.json
- content/lessons/07/
- content/lessons/09/
- content/lessons/13/
- content/lessons/14/
- content/lessons/16/
- content/lessons/18/
- content/lessons/20/
- content/lessons/22/
- content/lessons/25/
- content/lessons/26/
- content/lessons/27/
- content/lessons/28/
- content/index.json

## 完了条件
- [ ] plan/evidence/coverage.md のGalor w36083、Fan & Restrepo w36136、CEPR DP22250、DP22300、Anthropic 12/15報告を一次資料の版・箇所・手法・観測期間・限界・査読状況とともに照合し、採用判断を記録。Gans w33907の2026年12月版を再確認。全文未取得は確認状態を誇張しない。
- [ ] 採用した研究を関連講義の該当節・台帳に反映。相対失業増44%と失業率0.8ポイント、較正モデルの家計厚生と実測、労働生産性とTFP、相転移と有限時間発散、探索の反対仮説を混同しない。既存出典・演習・カードへの波及を確認し、必要な修正は独立REVとして登録。
- [ ] 共有索引のrevision・SHA-256とsourceIdsを更新。REV-DESIGN-01後、他の共有資産作業と競合しない状態でclaimし、CI・実表示を確認してマージ。公開ゲートを維持。

- [ ] 第2次監査の原典箇所・観測期間・確認範囲を該当台帳に反映し、逆参照48組の扱いを明文化・整合させる。CES-25-29を反対証拠候補として精査し、LEC-07の測定定義との違いを記録する。

- [ ] 第3次監査の原典箇所を確認記録に反映し、Dorn表2の分母・標本と仮定、Galorの離散時間極限、Fan・Restrepoの過去実証とAI予測、Anthropicの判断レンジと信頼区間を区別する。本文で直接引用したPhelps、Mankiw–Romer–Weil、IMF WP2026/190、Korinek–Lockwood、Coppola–Schaabの正式採用・版対応を決める。外部リンクの到達性と別版・資料の対応を確認する。

## 作業記録
2026-12-19 AUDIT-SOURCES第1次で検出。公開抄録・HTMLのみ確認した新研究を全文精査済みとしない。監査証跡: plan/evidence/coverage.md。


## 2026-12-20 12:22 JST 着手記録

- main e80009d70e339116b52c46ae577c93b86aeddf9c、依存20件完了、未マージPRなし。先行REV-LAB-PAGES-01は#205で完了。進行中の2監査は証跡ファイル専有で本改訂と衝突なし。
- 既存105出典・全28講meta.jsonを再照合し、出典→講義の逆参照欠落48件（第1〜14講22件、第15〜28講26件）を再現。出典の候補講義は保持し、実参照との和集合をとる方針。
- Ando・Bessen・Wang, CES 25-29 (2025-05), https://www2.census.gov/library/working-papers/2025/adrm/ces/CES-WP-25-29.pdf を取得し、表1・2・4・A2を画像照合。米国製造業1976–2018年、TFPへの前年R&D支出弾力性（表1A、1977–91年0.010、2008–18年0.019）と産出の回帰係数（表2列1、0.009→0.023）、陳腐化率15%を仮定したR&D粗限界収益（表4、8.8→23.5%）を区別。企業レベルの収益と集計研究生産性は別測定。陳腐化の推定・識別条件、査読、元データ再現は未確認。LEC-07採用候補。
- Briglia・Luetticke・Rachel, Who Owns Growth? (2026-12-04), https://www.ralphluetticke.com/files/Who_Owns_Growth_Dec26.pdf を取得、表紙・§2.1・表3・5・D.3・D.4を画像照合。SCF 2022、HFCS 2021等による較正と10%追加タスク自動化のモデル反実仮想。均一な労働曝露では生涯効用改善家計38.7%（米国）、32.0%（ユーロ圏）。10年後産出の対数差、消費等価厚生、実際の支持率を混同しない。曝露分布と技術コストへの感度あり。査読・較正の独立再現は未確認。LEC-16等採用候補。
- Gans w33907のNBER掲載書誌で2026年12月改訂と概要を再確認。最新版全文は未取得であり概要確認を超えない。
- まず逆参照補正と原典確認済み2研究の台帳・本文反映を実施予定。全候補の最新版・識別・用語・演習波及確認は完了まで継続。既存公開ID、ゲート、旧版、確認範囲の区別を維持。

## 2026-12-20 第1次実装

- 監査証跡に列挙された逆参照欠落48組を5台帳に補完。lessonIdsは当初候補と実参照の和集合とする。既存候補は保持。全28講の再取得による独立照合は次回実施する。
- claim #206の原典限定箇所確認記録および作業日の公式書誌再確認に基づき、CES 25-29とCEPR DP22250を正式台帳へ追加し、LEC-07/16に反映。推定対象・観測期間・モデル出力と実測の区別を明記。元データ再現・全文独立監査は未完。
- 変更入力のSHA-256を再計算し、sourceIdsとrevisionを更新。CI・実表示確認はPRで行う。その他候補・波及点検は後続PRで継続し、activeを保持する。

## 2026-12-20 第2次実装

- #207 headで全28講182参照を独立照合し、逆参照欠落0を確認。
- GalorのCESifo WP 13163は表紙11月・著者頁12月14日。命題2–3、本文13–14・16頁を照合し、相対AI能力と自己強化指数を分離。離散時間の長期極限を有限時間発散と混同しない。LEC-09/28へ追加、25/26は次の波及点検。
- Dornらの12月11日著者稿・12月18日CEPR書誌、表2列3を照合。44%は基準期に対する失業者数の相対増、0.83ポイントは対象産業の固定分母での反実仮想差。LEC-14/20/28に反映。
- Anthropic 12月15日公開HTMLの産業別分析を照合。曝露10ポイント差の回帰推定2.4ポイント（95%区間1.2–3.5）と0.3–1の判断レンジを区別。LEC-22/28に正式反映。
- 3件を台帳に追加、5講のrevision・sourceIds・共有索引SHA-256を更新。全証明、元データ再推定、版の全差分は未監査。Fan、Coppola、Gans、その他正式書誌と残講・演習・カードの点検は継続。
