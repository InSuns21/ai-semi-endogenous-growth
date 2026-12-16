# 数理実験共通基盤（INFRA-LAB）
開発用。公開用ビルドにまだ組み込まない。SVGや外部サービス・追加依存は使わない。INFRA-RENDER/CI はこのディレクトリを変更せず、後続の LAB-01〜07 はそれぞれの専有ディレクトリから import する。

## 数値モデルの契約
- `integrate({rhs,initial,t0,tEnd,dt,domain,events,maxSteps,eventTolerance})` はベクトル初期値問題 y'=f(t,y) を固定刻み4次 Runge–Kutta 法で積分。末尾は指定時刻までの短い刻み。状態、全中間段、導関数の有限性・次元・定義域を検査する。
- 連続なイベント関数の符号変化を検出し、RK4 の部分刻みと二分法で最初の検出イベントを近似する。方向 −1/0/+1、初期点の零、終端イベントに対応。各刻みに単純な交差が1回以下という前提。接触や同一刻み内の複数交差は保証しない。eventTolerance は時間の幅であり、ODE の誤差保証ではない。
- completed / event / saturation / numerical-stop を区別。閾値到達、オーバーフロー、刻み予算超過は数学上の発散ではない。divergence は解析的に根拠を示せるモデル出力に限る。飽和はモデルが定義した判定であり、漸近極限と同一ではない。
- `powerLaw`: A'=K A^m、A(0)>0、K≥0。m=1 は指数関数、m≠1 はべき乗解。m>1 かつ K>0 の発散時刻は T=A(0)^(1−m)/((m−1)K)。T以降の値は欠測(null)とする。数値精度外を numerical-stop とする。AGI時刻の予測ではない。
- `logistic`: A'=r A(1−A/C)、A(0)>0、C>0、r≥0 の解析解。A(0)>C も許容。
- stiff 系や不連続系、境界値問題（ラムゼイの終端条件など）の一般ソルバーではない。後続モデル側で解法・精度・初期値と境界条件の根拠を明示。刻み半減で収束を検証。状態・イベント・時間の尺度も明記する。
- `seededRandom(seed)` は uint32 LCG。同じseedと呼出し順で同一系列。暗号・高品質乱数が必要な研究には不適。確率モデルは乱数を RHS の各評価で直接引かず、固定された外生ショック系列や適切な確率過程の解法を使う。

## UIと再現性
`mountLab(root, model)` はタイトル、仮定、時間単位、パラメータ（id,label,unit,min,max,default,step）、系列（id,label,unit）、run(params) を必要とする。run は status, reason, rows: [{t,y}], event? を返す。時刻は狭義単調、値は有限数または欠測 null。divergence の場合 event.justification は必須。入力変更後は古い結果を隠す。初期値へ戻す操作、キーボードで操作できるフォーム、状況の読み上げ、軸範囲と単位、線形目盛、欠測の分断、系列別Canvasグラフと同値のページ送り表を備える。CSVは全行・全精度・入力値・仮定・エンジン版・停止理由を記録する（欠測は空欄）。seedを使うモデルは必ずパラメータに含める。モデル版や出典は後続モデル側で記録する。

`example.html` は合成データによる開発確認専用。リポジトリの公開は不要。ローカルで engine ディレクトリのみを HTTP サーブして閲覧できる。実行例: `node --test tests/labs/engine.test.mjs`。Chromium が存在すればデスクトップ1000px・狭幅390pxの実ブラウザ検証も実行（なければ明示的にskip）。既存 npm test のglobには専用アダプタを追加し、INFRA-CIで再帰探索に変更した際は重複を解消する。共通ビルド・許可リスト・Pages設定は編集しない。REV-HYGIENE-01 完了まで正式公開禁止。
