# PixelProof

> **赛道一 · 构建子网（Build a Subnet） | Proof of Intelligence: AI Ideathon**  
> **面向 AI 编程大厂与企业的“设计稿 → 零 Bug 前端代码”数据服务商平台，采用 Playwright + Agent 原生 ego-lite 协议双引擎 12 秒自动验收。**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmasfrank%2FPixelProof)

---

## 10 秒看懂 PixelProof 在做什么

- **我们是做什么的？**  
  一个建在 Bittensor 上的 **前端高质量数据服务商平台**。
- **谁来干活（Miner / 矿工）？**  
  全球开发者把自己的 AI 模型接入网络，收到设计图和业务要求后抢答写出能上线的网页代码。
- **谁来验收（Validator / 考官）？**  
  使用 **`Playwright + Agent 原生 ego-lite 协议`** 双引擎 12 秒自动帮用户点一遍、查一遍：
  1. **像不像原图**（`SSIM / CLIP` 视觉还原）
  2. **能不能点通**（`DOM` 交互填错号拦截 + `Bounding Box` 防挡住按钮）
  3. **合不合规**（`WCAG 2.1 AA` 清晰度 + 防偷偷默认勾选）
  4. **快不快**（`Lighthouse` 加载速度）
- **谁来买单？**  
  1. **AI 编程工具与大模型公司（Cursor、v0、基座模型）**：采购海量经过双引擎实测的“设计稿 → 零 Bug 前端代码”评测集与强化学习反馈数据（RLHF）。
  2. **企业前端团队**：直接调用子网 API 生成高还原度、可直接上线的页面。

---

## 核心评分公式

$$
S_i = G_i \cdot \bigl(0.25\,S_{\text{vis}} + 0.35\,S_{\text{flow}} + 0.25\,S_{\text{comp}} + 0.15\,S_{\text{perf}}\bigr) \cdot \tau_i
$$

- **反作弊门控 $G_i \in \{0, 1\}$**：抓出死图片冒充网页 + **随机换公司名和利率测试（TC-05）**，没跟着变直接淘汰 0 分。
- **及格门槛 + Softmax（$\beta = 6$）**：$S_i \ge 60$ 进入奖金池，既拉大优等生奖金优势，又避免单一选手垄断。

---

## 本地运行与 Vercel 部署

```bash
pnpm install
pnpm dev
```

质量门禁：

```bash
pnpm typecheck && pnpm lint && pnpm build
```

根目录已自带 [`vercel.json`](./vercel.json)，在 Vercel 中直接 Import `masfrank/PixelProof` 即可一键上线。完整提案见 [docs/PROPOSAL.md](./docs/PROPOSAL.md)。
