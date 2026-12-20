# REV-LAB-PAGES-01 全7ラボの安全な公開統合と実URL検証

依存: INFRA-PAGES, REV-HYGIENE-01, REV-DESIGN-01, LAB-01, LAB-02, LAB-03, LAB-04, LAB-05, LAB-06, LAB-07

## 成果物
- src/labs/
- scripts/build.mjs
- content/index.json
- public/assets/
- src/render/
- tests/e2e/
- plan/evidence/lab-pages.md

## 完了条件
- [x] 全7ラボと必要な共有engineを個別の公開許可リスト・内容検査・SHA-256・distパス検査に統合し、不要なファイルやルートの一括コピーは禁止。追加依存やSVGは既存安全要件に従う。
- [x] 安定URL、対応講義・サイトナビからの導線、前後/戻る、共通CSS、明暗色・印刷・スマホ・キーボード・エラー状態を実装。合成シナリオのグラフを観測と呼ばない。数値表・単位・停止・CSVを保持。
- [x] 全7ラボのローカルdistで実ブラウザ操作、回帰テスト、レスポンシブ、公開安全検査、CI成功、マージ。公開ジョブのゲートは緩和しない。既存の承認された公開設定のもとで実URL・公開資産・導線を確認し証跡を残す。公開が失敗または権限不足なら完了を保留。
- [x] AUDIT-RELEASEで全ラボ導線が再検証可能。共有資産を変更する他の計画と同時着手しない。

## 作業記録
2026-12-19 LAB-01〜07完成後、AUDIT-MATH第1次で公開許可リスト内の src/labs が0件と確認。各LABの開発用動作と正式公開の責務を分離して追跡。REV-DESIGN-01完了後にclaim。

2026-12-20: AUDIT-MATH #200 完了後、main dfdf353 から claim。全10依存完了を確認。共有資産を専有し、公開ゲートを変更せず、実URL検証まで完了扱いにしない。

2026-12-20: claim #201 merge 85a197e。実装branch impl/rev-lab-pages-01-20261220-1059。公開は24入力の厳密SHA-256許可（7 HTML本文＋14個別モジュール＋3共有engine）、全7 URLの生成・索引・導線、共通トークン・入力・グラフ・表・CSVを実装。実表示・CI・本番URLの成功は未確認なので active を維持する。

2026-12-20 12:14 JST: #202実装マージ後のmain実配信・CIを検証。#203/#204の後続変更は計画と証跡のみ、open PR 0件を確認。Verified Pages 50568898633/50573647998のverify成功（177公開ファイル・7ラボ24ファイル・禁止パス6件）、CI 50568121898/50573104182/50573926129 success、artifact 17344700554のラボ75画像目視とbrowser.mjs検証内容を確認。可読性改善は独立REV-READABILITY-01へ残し、この公開統合の完了条件を満たす。詳しくは plan/evidence/lab-pages.md。完了PRで最新head CIを再実行する。
