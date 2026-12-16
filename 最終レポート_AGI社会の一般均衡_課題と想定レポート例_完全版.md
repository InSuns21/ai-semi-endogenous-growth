# 最終レポート「AGI社会の一般均衡」課題要項と想定レポート例（完全版）

---

## Part I. 課題要項（提出課題の内容）

### 1. 課題タイトル

**最終レポート「AGI社会の一般均衡」**

### 2. 課題の目的

本課題の目的は、半内生的成長理論を土台に、AGI（汎用人工知能）が

1. 生産要素市場（賃金・利子・利潤）
2. 研究部門（知識成長率）
3. 再分配政策（UBI・研究補助・税制）

へ同時に与える影響を、一般均衡モデルとして一貫的に分析することである。

### 3. 必須要件

以下をすべて含むこと。

1. 家計・企業・政府・研究部門を含むモデルを定義すること。
2. 競争均衡（または分権均衡）の一階条件・市場清算条件を書くこと。
3. 均衡成長率 $g_A$ の式を導出すること。
4. 比較静学を最低3つ行い、**式の符号だけでなく経済的解釈**まで書くこと。
5. UBIをモデル内に明示的に入れること（財源制約も必須）。
6. 「思想史との接続」節を設け、理論仮定の哲学的背景を書くこと。
7. 「AIとの接続」節を設け、計測可能な政策論点へ落とし込むこと。

### 4. 推奨ページ構成

1. 問いと要約（0.5-1ページ）
2. モデル（2-3ページ）
3. 均衡条件と成長率導出（2-3ページ）
4. 政策分析と比較静学（2-3ページ）
5. 思想史との接続（1ページ）
6. AIとの接続（1ページ）
7. 結論（0.5-1ページ）

### 5. 評価ルーブリック（100点）

1. モデルの整合性（20点）
2. 数式導出の厳密性（20点）
3. 比較静学の解釈の明瞭性（20点）
4. 政策設計（UBI・税・研究補助）の説得力（15点）
5. 思想史との接続の深さ（10点）
6. AIとの接続（計測・制度設計）の具体性（10点）
7. 表現の明快さ（5点）

### 6. 最低限入れるべきチェックポイント

1. $m:=\phi+\lambda\psi$ を定義し、$m>1$ の意味を説明したか。
2. UBIを入れたときの成長率効果が、財源と行動反応に依存することを示したか。
3. 「点予測」ではなく、パラメータ不確実性を前提に政策議論したか。

---

## Part II. 想定レポート例（完全版）

## タイトル

**AGI社会の一般均衡: 半内生的成長モデルによるUBI・研究補助・税制の同時分析**

## 0. 要旨

本稿は、半内生的成長モデルにAGIサービス投入を組み込み、家計・企業・研究部門・政府からなる一般均衡を構築する。主要結果は3点である。第1に、AGI効率 $\chi$ の上昇は代替弾力性 $\epsilon>1$ の下でAGI投入比率を上げ、研究有効投入を通じて成長率を押し上げる。第2に、UBIは財源と労働供給反応により成長率への効果が符号不定である。第3に、自己改善項 $M_t\propto A_t^\psi$ が強い場合、$m=\phi+\lambda\psi>1$ で有限時間発散条件が成立しうるため、政策は点予測ではなく $P(m>1)$ と滞在期間で設計すべきである。

## 0.1 記号・パラメータ一覧（先読み用）

時間・状態変数:

1. $t$: 時間
2. $a_t$: 家計の純資産
3. $c_t$: 消費
4. $K_t$: 物的資本ストック
5. $A_t$: 知識ストック（全要素生産性, TFP: Total Factor Productivity の源泉）
6. $Y_t$: 最終財生産
7. $I_t$: 投資
8. $C_t$: 総消費
9. $g_{A,t}:=\dot A_t/A_t$: 知識成長率
10. $g_H:=\dot H_t/H_t$: 研究有効投入の成長率

労働・AGI投入:

1. $L_t$: 総労働供給
2. $L_{Y,t}$: 最終財部門労働
3. $L_{R,t}$: 研究部門労働
4. $M_t$: 研究利用可能なAGIサービス投入
5. $M_{Y,t}$: 最終財部門のAGI投入
6. $M_{R,t}$: 研究部門のAGI投入
7. $H_t$: 研究有効投入（人間労働とAGI投入の合成）
8. $\chi_t$: AGI効率（同じ投入から得られる有効計算量・性能）

価格・分配:

1. $w_t$: 賃金率
2. $r_t$: 資本レンタル率（利子率）
3. $\Pi_t$: 企業利潤（家計へ還元）
4. $p_{M,t}$: AGIサービス価格
5. $q_{Z,t}$: タスク合成投入 $Z_t$ の影価格（限界価値）

政策変数:

1. $b_t$: 一人当たりUBI給付
2. $s_t$: 研究補助率
3. $\tau_w$: 労働所得税率
4. $\tau_\pi$: 利潤課税率
5. $\tau_M$: AGIサービス課税率

技術・嗜好パラメータ:

1. $\rho$: 主観的割引率
2. $\sigma$: 異時点代替の逆数（CRRA: Constant Relative Risk Aversion 効用の相対的危険回避度）
3. $\alpha$: 資本分配率
4. $\omega$: CESタスク合成での労働ウェイト
5. $\epsilon$: 労働とAGIタスクの代替弾力性
6. $\nu=(\epsilon-1)/\epsilon$: CES指数
7. $\delta$: 知識生産性パラメータ
8. $\phi$: 知識自己効果の弾力性
9. $\lambda$: 研究有効投入の弾力性
10. $\psi$: AGI自己改善の知識弾力性
11. $\theta$: AGI投入を研究有効投入に変換する効率
12. $s_R,s_M$: 研究有効投入における人間労働・AGI投入の配分係数
13. $\delta_K$: 資本減耗率
14. $\eta_b$: UBIに対する労働供給感応度（$\partial L_t/\partial b_t=-\eta_b$）

派生指標:

1. $m:=\phi+\lambda\psi$: 非線形指数
2. $\Delta:=\lambda\psi-(1-\phi)=m-1$: 特異点余裕指標
3. $P(m>1)$: 発散領域に入る確率（政策評価指標）
4. $MFC$: 限界財政コスト（1単位の税収調達に必要な社会的費用）

---

## 1. モデル

### 1.1 家計

代表家計の効用は
$$
\max_{\{c_t\}} \int_0^\infty e^{-\rho t}\frac{c_t^{1-\sigma}-1}{1-\sigma}\,dt
$$
であり、予算制約は
$$
\dot a_t = r_t a_t + (1-\tau_w)w_t L_t + b_t + \Pi_t - c_t
$$
とする。$b_t$ は一人当たりUBI、$\Pi_t$ は企業利潤還元。
ここで $a_t$ は家計資産、$r_t$ は資本収益率、$w_t$ は賃金率、$L_t$ は労働供給、$\tau_w$ は労働所得税率である。

オイラー方程式:
$$
\frac{\dot c_t}{c_t}=\frac{1}{\sigma}(r_t-\rho)
$$

導出（current-value Hamiltonian）:
$$
\mathcal H
=\frac{c_t^{1-\sigma}-1}{1-\sigma}
+\lambda_t\left[r_t a_t+(1-\tau_w)w_tL_t+b_t+\Pi_t-c_t\right]
$$

1. 消費の一階条件:
$$
\frac{\partial \mathcal H}{\partial c_t}=c_t^{-\sigma}-\lambda_t=0
\Rightarrow
\lambda_t=c_t^{-\sigma}
$$

2. 共同状態方程式:
$$
\dot\lambda_t=\rho\lambda_t-\frac{\partial\mathcal H}{\partial a_t}
=\rho\lambda_t-r_t\lambda_t
=(\rho-r_t)\lambda_t
$$
ここで第1等号は current-value Hamiltonian の正準方程式
$$
\dot\lambda_t=\rho\lambda_t-\frac{\partial\mathcal H}{\partial a_t}
$$
そのものを使っている。  
この正準方程式の出所は、Pontryagin 最大原理の一階必要条件である。  
present-value Hamiltonian を
$$
\mathcal H^p=e^{-\rho t}u(c_t)+\mu_t f(a_t,c_t)
$$
とおくと、コステート方程式は
$$
\dot\mu_t=-\frac{\partial\mathcal H^p}{\partial a_t}
$$
となる。  
この式は、制約
$$
\dot a_t-f(a_t,c_t)=0
$$
を乗数 $\mu_t$ で目的関数に入れた補助汎関数
$$
\int_0^\infty\!\left[e^{-\rho t}u(c_t)+\mu_t\{f(a_t,c_t)-\dot a_t\}\right]dt
$$
を $a_t$ で変分した一階条件から出る。  
$-\mu_t\dot a_t$ の項を部分積分すると $\dot\mu_t$ が現れ、端点条件（TVC）を使うと
$$
\dot\mu_t+\frac{\partial\mathcal H^p}{\partial a_t}=0
$$
すなわち
$$
\dot\mu_t=-\frac{\partial\mathcal H^p}{\partial a_t}
$$
を得る。ここで current-value 乗数を
$$
\lambda_t:=e^{\rho t}\mu_t
$$
と定義すると
$$
\dot\lambda_t
=\rho e^{\rho t}\mu_t+e^{\rho t}\dot\mu_t
=\rho\lambda_t-e^{\rho t}\frac{\partial\mathcal H^p}{\partial a_t}
=\rho\lambda_t-\frac{\partial\mathcal H}{\partial a_t}
$$
が得られる（$\mathcal H=e^{\rho t}\mathcal H^p=u(c_t)+\lambda_t f(a_t,c_t)$）。  
また
$$
\frac{\partial\mathcal H}{\partial a_t}
=\lambda_t\frac{\partial}{\partial a_t}
\left[r_t a_t+(1-\tau_w)w_tL_t+b_t+\Pi_t-c_t\right]
=\lambda_t r_t
$$
である（価格受容の下で、家計の最適化では $r_t$ は個別家計の $a_t$ に依存しない）。  
したがって
$$
\dot\lambda_t=\rho\lambda_t-\lambda_t r_t
$$
が得られる。

3. 1式を時間微分:
$$
\frac{\dot\lambda_t}{\lambda_t}
=-\sigma\frac{\dot c_t}{c_t}
$$

4. 2式と3式を等置:
$$
-\sigma\frac{\dot c_t}{c_t}=\rho-r_t
\Rightarrow
\frac{\dot c_t}{c_t}=\frac{1}{\sigma}(r_t-\rho)
$$

労働供給は短期近似で
$$
\frac{\partial L_t}{\partial b_t}=-\eta_b,\qquad \eta_b>0
$$
を仮定する（所得効果によりUBIが労働供給を下げるケース）。

近似の中身は次の一次テイラー展開である。  
完全モデルでは、労働供給を
$$
L_t=\mathcal L\!\left((1-\tau_w)w_t,\ y_t^N,\ \xi_t\right),\qquad
y_t^N:=b_t+\Pi_t+r_ta_t
$$
と書ける（$y_t^N$ は非労働所得、$\xi_t$ は嗜好シフター）。  
短期では $(1-\tau_w)w_t,\ r_t,\ \Pi_t,\ a_t,\ \xi_t$ を基準値の近傍で固定し、$b_t$ のみを動かす。  
基準点 $\bar b_t$ 周りで一次展開すると
$$
L_t
\approx
\bar L_t
\;+\;
\left.\frac{\partial \mathcal L}{\partial y^N}\right|_{\bar x}
(b_t-\bar b_t)
$$
となる。ここで
$$
\eta_b:=
-\left.\frac{\partial \mathcal L}{\partial y^N}\right|_{\bar x}>0
$$
と定義すれば
$$
\frac{\partial L_t}{\partial b_t}\approx -\eta_b
$$
を得る。  
つまり本稿の「短期近似」は、一般均衡で内生的に動く価格や資産の波及を一旦固定した局所線形化である。

### 1.2 最終財企業

最終財生産は
$$
Y_t=A_t K_t^\alpha Z_t^{1-\alpha},\qquad 0<\alpha<1
$$
で、タスク合成 $Z_t$ は
$$
Z_t=\left[\omega L_{Y,t}^{\nu}+(1-\omega)(\chi_t M_{Y,t})^\nu\right]^{1/\nu},\qquad
\nu:=\frac{\epsilon-1}{\epsilon},\ \epsilon>1
$$
とする。$M_{Y,t}$ は生産用AGIサービス投入。
$\omega$ はタスク合成における労働ウェイト、$\epsilon$ は労働とAGIの代替弾力性、$\chi_t$ はAGI効率である。

利潤最大化の一階条件:
まず最終財企業の利潤を
$$
\Pi_Y
=A_t K_t^\alpha Z_t^{1-\alpha}
-r_tK_t-q_{Z,t}Z_t
$$
とおく（$q_{Z,t}$ は合成投入 $Z_t$ の影価格）。  
$K_t,\ Z_t$ についての一階条件は
$$
\frac{\partial \Pi_Y}{\partial K_t}
=\alpha A_tK_t^{\alpha-1}Z_t^{1-\alpha}-r_t=0
\Rightarrow
r_t=\alpha\frac{Y_t}{K_t}
$$
$$
\frac{\partial \Pi_Y}{\partial Z_t}
=(1-\alpha)A_tK_t^\alpha Z_t^{-\alpha}-q_{Z,t}=0
\Rightarrow
q_{Z,t}=(1-\alpha)\frac{Y_t}{Z_t}
$$
を得る。

次に、与えられた $q_{Z,t}$ の下で
$$
\max_{L_{Y,t},M_{Y,t}}
\left\{
q_{Z,t}Z_t-w_tL_{Y,t}-p_{M,t}M_{Y,t}
\right\}
$$
を解く。  
ここで
$$
Z_t=\left[\omega L_{Y,t}^{\nu}+(1-\omega)(\chi_tM_{Y,t})^\nu\right]^{1/\nu}
$$
なので、鎖微分により
$$
\frac{\partial Z_t}{\partial L_{Y,t}}
=\omega L_{Y,t}^{\nu-1}Z_t^{1-\nu},
\qquad
\frac{\partial Z_t}{\partial M_{Y,t}}
=(1-\omega)\chi_t^\nu M_{Y,t}^{\nu-1}Z_t^{1-\nu}
$$
（確認用の中間計算）  
$U_t:=\omega L_{Y,t}^{\nu}+(1-\omega)(\chi_tM_{Y,t})^\nu$ とおくと $Z_t=U_t^{1/\nu}$。  
したがって
$$
\frac{\partial Z_t}{\partial M_{Y,t}}
=\frac{1}{\nu}U_t^{1/\nu-1}\cdot
\frac{\partial}{\partial M_{Y,t}}\!\left[(1-\omega)(\chi_tM_{Y,t})^\nu\right]
$$
$$
=\frac{1}{\nu}U_t^{1/\nu-1}\cdot (1-\omega)\nu(\chi_tM_{Y,t})^{\nu-1}\chi_t
=(1-\omega)\chi_t^\nu M_{Y,t}^{\nu-1}U_t^{1/\nu-1}
$$
$$
=(1-\omega)\chi_t^\nu M_{Y,t}^{\nu-1}Z_t^{1-\nu}.
$$
ここで $\chi_t$ は $M_{Y,t}$ に関して外生（定数）として微分している。
となる。ゆえに一階条件は
$$
q_{Z,t}\frac{\partial Z_t}{\partial L_{Y,t}}-w_t=0
\Rightarrow
w_t=q_{Z,t}\,\omega L_{Y,t}^{\nu-1}Z_t^{1-\nu}
$$
$$
q_{Z,t}\frac{\partial Z_t}{\partial M_{Y,t}}-p_{M,t}=0
\Rightarrow
p_{M,t}=q_{Z,t}\,(1-\omega)\chi_t^\nu M_{Y,t}^{\nu-1}Z_t^{1-\nu}
$$
である。

2式の比をとると
$$
\frac{p_{M,t}}{w_t}
=\frac{1-\omega}{\omega}\chi_t^\nu
\left(\frac{M_{Y,t}}{L_{Y,t}}\right)^{\nu-1}
$$
すなわち
$$
\left(\frac{M_{Y,t}}{L_{Y,t}}\right)^{\nu-1}
=\frac{\omega}{1-\omega}\chi_t^{-\nu}\frac{p_{M,t}}{w_t}
$$
であり、$\nu=(\epsilon-1)/\epsilon$ なので
$$
\frac{1}{\nu-1}=-\epsilon
$$
を用いて
$$
\frac{M_{Y,t}}{L_{Y,t}}
=\left[
\frac{1-\omega}{\omega}\chi_t^\nu\frac{w_t}{p_{M,t}}
\right]^\epsilon
$$
を得る。

$$
r_t=\alpha\frac{Y_t}{K_t},\qquad q_{Z,t}=(1-\alpha)\frac{Y_t}{Z_t}
$$
$$
w_t=q_{Z,t}\,\omega L_{Y,t}^{\nu-1}Z_t^{1-\nu}
$$
$$
p_{M,t}=q_{Z,t}\,(1-\omega)\chi_t^\nu M_{Y,t}^{\nu-1}Z_t^{1-\nu}
$$

これより投入比率
$$
\frac{M_{Y,t}}{L_{Y,t}}
=\left[\frac{1-\omega}{\omega}\chi_t^\nu\frac{w_t}{p_{M,t}}\right]^\epsilon
$$
を得る。したがって（他条件一定で）
$$
\frac{\partial \ln(M_{Y,t}/L_{Y,t})}{\partial \ln \chi_t}=\epsilon-1>0
$$
となる。

### 1.3 研究部門（半内生 + AGI補完）

知識生産:
$$
\dot A_t=\delta A_t^\phi H_t^\lambda,\qquad 0<\phi<1,\ \lambda>0
$$
研究有効投入:
$$
H_t=s_R L_t+\theta s_M M_t,\qquad \theta>0
$$
ここで $M_t$ は研究利用可能なAGIサービス、$s_R,s_M$ は配分比率。

成長率表示:
$$
g_{A,t}:=\frac{\dot A_t}{A_t}=\delta A_t^{\phi-1}H_t^\lambda
$$

### 1.4 政府

政府予算制約:
$$
b_t+s_t w_t L_{R,t}
=\tau_w w_t L_t+\tau_\pi \Pi_t+\tau_M p_{M,t}(M_{Y,t}+M_t)
$$
$s_t$ は研究補助率。UBIと研究補助を同時に運営する。
右辺は税収、左辺は給付と補助の歳出を表す。

### 1.5 市場清算

$$
L_t=L_{Y,t}+L_{R,t},\qquad
M_t=M_{Y,t}+M_{R,t},\qquad
K_t=K_{Y,t}
$$
$$
Y_t=C_t+I_t+p_{M,t}(M_{Y,t}+M_{R,t})
$$
$$
\dot K_t=I_t-\delta_K K_t
$$

---

## 2. 均衡成長率

### 2.1 半内生の基本式

$$
g_{A,t}=\delta A_t^{\phi-1}H_t^\lambda
$$
の対数時間微分より
$$
\frac{\dot g_{A,t}}{g_{A,t}}=(\phi-1)g_{A,t}+\lambda g_{H,t}
$$
均衡成長経路（$g_{A,t}=g_A$ 一定）では
$$
0=(\phi-1)g_A+\lambda g_H
\quad\Rightarrow\quad
g_A=\frac{\lambda}{1-\phi}g_H
$$

解釈: 長期成長率は研究有効投入成長率 $g_H$ に比例し、知識難化 $(1-\phi)$ に反比例する。

### 2.2 AGI自己改善を入れた近似

もし研究用AGIが
$$
M_t=\bar m A_t^\psi,\qquad \psi>0
$$
で近似でき、かつ大きな $A_t$ で $H_t\approx \theta s_M \bar m A_t^\psi$ なら
$$
\dot A_t\approx \tilde\delta A_t^{\phi+\lambda\psi}
=\tilde\delta A_t^m,\qquad m:=\phi+\lambda\psi
$$

したがって
$$
m>1
$$
なら有限時間発散条件（特異点条件）が成立しうる。

---

## 3. 比較静学（符号 + 解釈）

以下では
$$
\ln g_{A,t}=\ln\delta+(\phi-1)\ln A_t+\lambda\ln H_t
$$
を用いる。

### 3.1 AGI効率 $\chi_t$

$$
\frac{\partial \ln g_{A,t}}{\partial \ln \chi_t}
=\lambda\frac{\theta s_M M_t}{H_t}
\times
\frac{\partial \ln M_t}{\partial \ln \chi_t}
$$
最終財側の需要式より $\partial\ln M_t/\partial\ln\chi_t\approx \epsilon-1>0$ なので、通常
$$
\frac{\partial g_{A,t}}{\partial \chi_t}>0
$$
となる。

解釈: AGI性能改善は研究有効投入を押し上げ、半内生モデルでも成長率を上げる方向に働く。

### 3.2 UBI $b_t$

$$
\frac{\partial \ln g_{A,t}}{\partial b_t}
=\lambda\frac{s_R}{H_t}\frac{\partial L_t}{\partial b_t}
+
\lambda\frac{\theta s_M}{H_t}\frac{\partial M_t}{\partial b_t}
$$

第1項は $\partial L_t/\partial b_t=-\eta_b<0$ で負。第2項はUBIが再訓練・起業制約を緩めて $M_t$ を増やせば正。よって
$$
\operatorname{sign}\!\left(\frac{\partial g_{A,t}}{\partial b_t}\right)
\ \text{は符号不定}
$$

解釈: UBIは「成長に良い/悪い」の二択ではなく、財源設計と行動反応で結果が分かれる。

### 3.3 研究補助率 $s_t$

研究投入配分が増えるなら
$$
\frac{\partial H_t}{\partial s_t}>0
\quad\Rightarrow\quad
\frac{\partial g_{A,t}}{\partial s_t}>0
$$
ただし財源歪みが大きいと、税制を通じた一般均衡効果で減殺される。

解釈: 研究補助は外部性是正として有効だが、限界財政コスト $MFC$ が高い税制では最適補助率は下がる。
$MFC$ は 1 単位の財源を追加調達する際の社会的追加費用を表す。

### 3.4 特異点余裕指標

$$
\Delta:=\lambda\psi-(1-\phi)=m-1
$$
$$
\frac{\partial \Delta}{\partial \lambda}=\psi,\quad
\frac{\partial \Delta}{\partial \psi}=\lambda,\quad
\frac{\partial \Delta}{\partial \phi}=1
$$

解釈: AGI自己改善弾力性 $\psi$、研究の規模弾力性 $\lambda$、知識難化逆数 $\phi$ が上がるほど、発散領域に近づく。

---

## 4. 政策シナリオ（一般均衡）

### シナリオA: 高AGI効率・低再分配

1. $\chi\uparrow$ で $M/L\uparrow$、$g_A\uparrow$
2. ただし労働所得比率低下で税基盤が細る
3. UBI財源が弱く、分配不安定化

### シナリオB: UBI + 研究補助 + 資本/利潤課税再設計

1. UBIで移行期所得を平滑化
2. 研究補助で $H_t$ を維持し $g_A$ 下支え
3. 労働税依存を下げ、$\tau_\pi,\tau_M$ を組み合わせて財源安定化

### シナリオC: 特異点リスク管理

1. $m$ の点推定ではなく $P(m>1)$ を監視
2. 計算資源規制・安全基準で実効 $\psi$ を管理
3. 技術加速と制度適応の速度差を政策対象化

---

## 5. 思想史との接続

1. スミス的分業論では生産性上昇は労働組織化に由来したが、AGI社会では「知識の自己再生産」が中心になる。
2. シュンペーターの創造的破壊は、AGI下では企業交代だけでなく「意思決定アルゴリズムの交代」として再解釈される。
3. ハーヴェルモ以降の計量的伝統は、規範論を排除するのではなく、政策命題を反証可能な式へ変換する営みである。
4. したがって本モデルは「AIは善か悪か」を問うのでなく、どの制度設計で成長と分配を両立できるかを問う枠組みである。

---

## 6. AIとの接続

1. 実証では $L_{AI,t}$ や $M_t$ は直接観測しにくく、proxy 設計（論文数、特許、GPU稼働、電力、求人スキル）が推定結果を左右する。
2. 同じ構造式でも推定窓（3年/5年）や系列定義で $m$ の推定分布が変わるため、政策は単一点ではなく不確実性込みで設計すべきである。
3. AI政策は研究補助だけでは不十分で、税基盤再設計、競争政策、エネルギー・計算資源政策と統合されて初めて一般均衡上で意味を持つ。
4. 「AGI到来年」一点予測より、移行期の失業滞在期間、再訓練到達率、$P(m>1)$ の同時モニタリングの方が政策的に有用である。

---

## 7. 結論

AGI社会の一般均衡分析では、成長率だけでなく分配・財政・制度容量を同時に扱う必要がある。半内生モデルにAGI投入を組み込むと、成長加速の条件は明示できる一方、UBI効果は財源と行動反応に依存して符号不定となる。したがって政策評価は「賛否」ではなく、構造パラメータと制度設計の同時最適化問題として扱うべきである。

---

## 付録A. 主要記号

以下は本文 `0.1 記号・パラメータ一覧` の再掲。

1. $t$: 時間
2. $a_t$: 家計純資産
3. $c_t,\ C_t$: 個人消費・総消費
4. $K_t,\ I_t,\ \delta_K$: 資本ストック・投資・減耗率
5. $Y_t$: 最終財生産
6. $A_t,\ g_{A,t}$: 知識ストック・知識成長率
7. $L_t,\ L_{Y,t},\ L_{R,t}$: 総労働・生産労働・研究労働
8. $M_t,\ M_{Y,t},\ M_{R,t}$: AGI投入（総量・生産・研究）
9. $H_t,\ g_H$: 研究有効投入とその成長率
10. $w_t,\ r_t,\ \Pi_t$: 賃金・資本収益率・利潤
11. $p_{M,t},\ q_{Z,t}$: AGIサービス価格・合成投入の影価格
12. $b_t,\ s_t$: UBI給付・研究補助率
13. $\tau_w,\tau_\pi,\tau_M$: 労働税・利潤税・AGI税
14. $\rho,\sigma$: 割引率・CRRA効用パラメータ
15. $\alpha,\omega,\epsilon,\nu$: 生産分配率・CESウェイト・代替弾力性・CES指数
16. $\delta,\phi,\lambda,\psi,\theta$: 研究生産性・自己効果・規模弾力性・自己改善弾力性・変換効率
17. $s_R,s_M$: 研究有効投入における人間労働・AGI投入の配分係数
18. $\eta_b$: UBIに対する労働供給感応度
19. $m=\phi+\lambda\psi$: 非線形指数
20. $\Delta=\lambda\psi-(1-\phi)=m-1$: 特異点余裕指標
21. $P(m>1)$: 特異点領域にある確率
22. $MFC$: 限界財政コスト

## 付録B. 採点者向け自己点検（提出前）

1. 均衡条件をすべて列挙したか。
2. 比較静学は式と解釈をセットで書いたか。
3. UBIの財源制約を明示したか。
4. 思想史とAI接続が、単なる感想でなくモデル仮定に接続されているか。
5. 政策含意で不確実性（区間・確率）を明記したか。

