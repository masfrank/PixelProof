# PixelProof

> **赛道一 · 构建子网（Build a Subnet） | Proof of Intelligence: AI Ideathon**  
> **设计稿直接变“能上线、零 Bug”的网页，机器考官 12 秒自动验收。**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmasfrank%2FPixelProof)

---

## 30 秒看懂 PixelProof 在做什么

- **什么是 Bittensor 子网（Subnet）？**  
  一个专门做 **“网页生成与自动验收”** 的去中心化 AI 众包市场。
- **谁干活（贡献者 / 矿工 Miner）？**  
  全球开发者把自己的 AI 模型或编程工作流接入网络，收到设计稿和业务需求后抢答写网页前端代码。
- **谁打分（验证者 / 评估者 Validator）？**  
  不靠人工肉眼看，而是用固定环境的后台浏览器沙盒（`Playwright`）在 12 秒内跑完四项客观检查：
  1. **长得像不像**（`SSIM / CLIP` 像素与视觉相似度）
  2. **能不能点通**（`DOM` 多步按钮/表单真实交互 + `Bounding Box` 防重叠碰撞检测）
  3. **合不合规**（`WCAG 2.1 AA` 文字清晰度标准 + 防默认勾选 Dark Pattern）
  4. **加载快不快**（`Lighthouse` 首屏渲染耗时与 DOM 精简度）
- **怎么发工资（激励模型 / TAO）？**  
  链上考官通过 **Yuma 共识** 按得分自动分发 **TAO（τ）** 奖励；靠整页贴图糊弄或写死文案的作弊矿工直接 **Gate `G=0` 淘汰**。

---

## 核心评分公式

$$
S_i = G_i \cdot \bigl(0.25\,S_{\text{vis}} + 0.35\,S_{\text{flow}} + 0.25\,S_{\text{comp}} + 0.15\,S_{\text{perf}}\bigr) \cdot \tau_i
$$

- **反作弊门控 $G_i \in \{0, 1\}$**：DOM 交互控件/贴图占比校验 + **TC-05 动态业务参数变异**（注入随机品牌名、年化、费率与免责编号，未同步刷新直接归零）。
- **及格门槛 + Softmax（$\beta = 6$）**：仅 $S_i \ge 60$ 进入分奖池，按指数加权拉开优等生与普通矿工收益差距，同时避免单一矿工垄断。

---

## 黑客松实时交互原型功能

打开首页即可在浏览器内现场体验完整机制闭环：
1. **Hero 激光对比视口**：左右拖动青色扫描线，实时比对 `原始设计稿（Figma Spec）` 与 `矿工生成网页`。
2. **3 步实时验收沙盒（Live Validator Sandbox）**：
   - 切换 3 套业务题目（金融开户 Onboarding / DeFi 质押 / 移动端钱包）；
   - 切换桌面 `1440px` 与手机 `390px` 视口；
   - 切换反面教材模式（`贴图作弊` vs `AI 翻车遮挡`）；
   - 一键 **「随机变异参数（抓贴图）」** 与 **「一键运行验证者全自动评测」**，真实驱动沙盒 iframe DOM 跑完全部测试并计算 Softmax TAO 权重。
3. **交互式激励模拟器 & 矿工排行榜**：自由拖动 $\beta$、及格线、响应耗时与 Gate 开关，实时观察 TAO 分账曲线。
4. **30 秒大白话与术语对照表**：右上角点击即可弹出，方便非币圈与非技术背景评委快速核对概念。

---

## 本地运行

```bash
pnpm install
pnpm dev
```

质量检查与构建：

```bash
pnpm typecheck
pnpm lint
pnpm build
```

## Vercel 一键部署

仓库根目录已内置 [`vercel.json`](./vercel.json)，在 Vercel 中直接 Import `masfrank/PixelProof`（无需修改 Root Directory），Vercel 会自动识别 Vite + pnpm 并完成构建与 SPA 路由配置。

## 完整提案文档

详见 [docs/PROPOSAL.md](./docs/PROPOSAL.md)。
