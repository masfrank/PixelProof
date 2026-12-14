# PixelProof

> **赛道一 · 构建子网（Build a Subnet） | Proof of Intelligence: AI Ideathon**  
> Bittensor 前端评测子网原型：用可重复的检查判断页面是否还原设计、能否走通交互。

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmasfrank%2FPixelProof)

---

**当前可用能力：** [只读测试网观测](docs/CHAIN-STATUS.md)读取已最终确认的区块。首页沙盒、排行榜、商业 API 示例均不是链上生产数据；本分支没有部署子网、注册 NetUID 或提交链上权重。以下是方案设计，不等于已上线能力。

## 核心机制与评审维度对齐

- **定位与商品产出（成果价值 30%）**：  
  建立在 Bittensor 上的 **可验证前端生成与高质量数据服务子网**。每轮沉淀的三元组（原始设计稿 Spec + 零 Bug 可执行代码 + 负样本与诊断日志），面向 **Cursor / v0 / 大模型厂商** 供应评测集与 RLHF 数据，同时支持 **企业前端团队** 直连子网 API。
- **核心角色分工（技术架构 20%）**：  
  - **机制设计者**：定义视觉还原、交互状态机、金融合规与防作弊评分契约。
  - **贡献者（Miner）**：接入多模态前端模型，按标准 I/O 与超时约束竞速交付代码。
  - **验证者（Validator）**：运行 **`Playwright + Agent 原生 ego-lite 协议`** 双引擎 12 秒客观出分：
    1. **视觉还原度**（`SSIM / CLIP`）
    2. **交互状态机与碰撞**（`DOM` 异常拦截 + `Bounding Box` 遮挡 + `390px` 零溢出）
    3. **金融合规审计**（`WCAG 2.1 AA ≥ 4.5:1` + 反 Dark Pattern 默认勾选）
    4. **性能指标**（`Lighthouse FCP`）
- **激励与博弈防御（激励设计 30%）**：  
  `Commit-Reveal` 防止抄袭同行输出，**TC-05 动态参数变异 + Gate 门控**淘汰静态贴图作弊，**Yuma 共识**防范评估者偷懒或串谋。

---

## 核心评分公式

$$
S_i = G_i \cdot \bigl(0.25\,S_{\text{vis}} + 0.35\,S_{\text{flow}} + 0.25\,S_{\text{comp}} + 0.15\,S_{\text{perf}}\bigr) \cdot \tau_i
$$

- **Gate 反作弊门控 $G_i \in \{0, 1\}$**：检测真实 DOM 交互控件并执行 **TC-05 动态业务载荷变异**，拦截静态截图伪装（`G=0` 直接淘汰）。
- **激励阈值与 Softmax（$\beta = 6$）**：$S_i \ge 60$ 进入权重池，兼顾头部贡献者溢价与防垄断。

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
