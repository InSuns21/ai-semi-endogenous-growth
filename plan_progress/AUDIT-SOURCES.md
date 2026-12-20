# AUDIT-SOURCES 出典・範囲・旧教材継承監査

依存: LEC-01, EX-01, CARD-01, LEC-02, EX-02, CARD-02, LEC-03, EX-03, CARD-03, LEC-04, EX-04, CARD-04, LEC-05, EX-05, CARD-05, LEC-06, EX-06, CARD-06, LEC-07, EX-07, CARD-07, LEC-08, EX-08, CARD-08, LEC-09, EX-09, CARD-09, LEC-10, EX-10, CARD-10, LEC-11, EX-11, CARD-11, LEC-12, EX-12, CARD-12, LEC-13, EX-13, CARD-13, LEC-14, EX-14, CARD-14, LEC-15, EX-15, CARD-15, LEC-16, EX-16, CARD-16, LEC-17, EX-17, CARD-17, LEC-18, EX-18, CARD-18, LEC-19, EX-19, CARD-19, LEC-20, EX-20, CARD-20, LEC-21, EX-21, CARD-21, LEC-22, EX-22, CARD-22, LEC-23, EX-23, CARD-23, LEC-24, EX-24, CARD-24, LEC-25, EX-25, CARD-25, LEC-26, EX-26, CARD-26, LEC-27, EX-27, CARD-27, LEC-28, EX-28, CARD-28, LAB-01, LAB-02, LAB-03, LAB-04, LAB-05, LAB-06, LAB-07, REPORT-01, EVID-CLASSICS, EVID-AI, EVID-PROD, EVID-LABOR, EVID-FRONTIER

完了依存: REV-SOURCES-01, REV-SOURCES-02

## 成果物
- plan/evidence/coverage.md

## 完了条件
- [ ] 旧12講・演習・課題の節対応と新28講の実本文、原典・研究版・観測期間・限界・反対証拠を照合
- [ ] 公開直前に再検索し重要な新論文はREVで反映

## 作業記録
claim PR / 実装PR / head / CI / 検証 / 未済 / 障害 / 次候補: 未着手

2026-12-19 22:12 JST: 最新mainと全依存の完了状態、open PR 0件を確認しclaim。先行中のAUDIT-MATH/REV-DESIGN-01と競合しない出典・旧版対応の監査を担当。教材・共有索引・UIは変更しない。検証不足は明示し完了扱いしない。

2026-12-19 第1次: claim PR #183 / CI #50491685281 success / merge 6788dd65aa3cf3e0a2e7e02875075e66e0a9f401。監査証跡 coverage.md を追加。旧21資産一致・53旧演習参照・28講・258演習メタデータ・105出典台帳・公開70出典整合を確認。新研究反映をREV-SOURCES-01として登録。全文照合・反映・公開直前確認は未了のためactiveを維持。

2026-12-19 第2次: PR #184 / CI #50492729867 success / merge 5b8c868aa0ccaa6e517098c3b2618913ed2e9970。節アンカー94/94、最終課題の要件・解答節、原典6組の限定箇所、反対証拠候補CES-25-29、逆参照48組を照合し記録。REV-SOURCES-01の台帳専有範囲を拡張。全文監査と反映は未了。

2026-12-19 第3次: PR #185 / CI #50493434063 success / merge 980401c5b5639c9db7e26bff5dceb3b192fd2cea。Galor、Fan・Restrepo、Dornらの原文指定箇所とAnthropic公式報告の推定対象、全28講195外部リンクの構造、5件の追加台帳候補を確認。REV-SOURCES-01の対象・完了条件を拡張。共有資産には触れない。次はREV-DESIGN-01完了後の改訂と全文・公開直前監査。
