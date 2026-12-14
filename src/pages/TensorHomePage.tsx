import { ArrowDown, ArrowDownRight, ArrowUpRight, Braces, Layers3, ScanLine } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { ChainStatusSection } from "../components/tensorui/ChainStatusSection";
import "./subnet.css";

const Demo = lazy(async () => ({ default: (await import("../components/tensorui/LiveValidatorSandbox")).LiveValidatorSandbox }));

const repo = "https://github.com/masfrank/PixelProof";
const steps = [
  { code: "01 / SPEC", icon: Layers3, title: "定义任务", text: "用设计基准、视口尺寸和预期状态描述同一个前端任务。视觉和交互都要有可验证的验收条件。" },
  { code: "02 / MINER", icon: Braces, title: "交付实现", text: "Miner 提交能运行的页面。页面既要还原设计，也要响应输入，而不是只贴一张效果图。" },
  { code: "03 / VALIDATOR", icon: ScanLine, title: "独立复验", text: "Validator 比较截图，重放交互并记录具体断言。每项分数都应能回溯到对应证据。" },
];

function SignalGraphic() {
  return (
    <svg className="subnet-art" viewBox="0 0 640 450" aria-hidden="true">
      <defs>
        <pattern id="signal-grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0v22" fill="none" stroke="#8b9a93" strokeOpacity=".16" />
        </pattern>
        <radialGradient id="signal-fade">
          <stop offset=".35" stopColor="white" />
          <stop offset="1" stopColor="black" />
        </radialGradient>
        <mask id="signal-mask"><rect width="640" height="450" fill="url(#signal-fade)" /></mask>
      </defs>
      <rect width="640" height="450" fill="url(#signal-grid)" mask="url(#signal-mask)" />
      <path d="M58 334h524M320 54v318" stroke="#9aada2" strokeOpacity=".22" strokeDasharray="3 7" />
      <path d="m320 72 202 108v103L320 391 118 283V180Z" fill="#111914" stroke="#34483a" />
      <path d="m118 232 202 108 202-108m-404-27 202 108 202-108m-404 54 202 108 202-108M320 288v103" fill="none" stroke="#648971" strokeOpacity=".36" />
      <path d="m320 91 202 89-202 108-202-108Z" fill="#16231a" stroke="#6d9779" />
      <path d="m320 110 165 72-165 88-165-88Z" fill="none" stroke="#83ae8c" strokeOpacity=".36" />
      <path d="m320 128 127 55-127 68-127-68Z" fill="#202e23" stroke="#83ae8c" strokeOpacity=".55" />
      <path d="m320 148 84 36-84 45-84-45Z" fill="none" stroke="#b4f490" strokeOpacity=".55" />
      <path d="m320 170 43 17-43 24-43-24Z" fill="#b4f490" />
      <circle cx="118" cy="180" r="4" fill="#b4f490" /><circle cx="522" cy="180" r="4" fill="#b4f490" />
      <path d="M118 180H73V143m449 37h45v-37" fill="none" stroke="#b4f490" strokeOpacity=".6" />
      <g fill="#91a59a" fontFamily="monospace" fontSize="11" letterSpacing="1.3">
        <text x="58" y="129">SPEC</text><text x="543" y="129">PROOF</text>
        <text x="235" y="425">FIG 01 / EVALUATION STACK</text>
      </g>
    </svg>
  );
}

type EvidenceRow = { id: "working" | "nonfunctional"; score: number; visualScore: number; gatePassed: boolean };

function readEvidence(value: unknown): EvidenceRow[] | null {
  if (!value || typeof value !== "object") return null;
  const report = value as Record<string, unknown>;
  if (report.schemaVersion !== 1 || report.kind !== "local-fixture-benchmark" ||
      report.taskId !== "onboarding-v1" || !Array.isArray(report.variants)) return null;
  function isRow(row: unknown): row is EvidenceRow {
    if (!row || typeof row !== "object") return false;
    const item = row as Record<string, unknown>;
    const percentage = (score: unknown) => typeof score === "number" && Number.isFinite(score) && score >= 0 && score <= 100;
    return (item.id === "working" || item.id === "nonfunctional") && percentage(item.score) &&
      percentage(item.visualScore) && typeof item.gatePassed === "boolean";
  }
  const rows: EvidenceRow[] = report.variants.filter(isRow);
  const working = rows.find((row) => row.id === "working");
  const control = rows.find((row) => row.id === "nonfunctional");
  return working && control ? [working, control] : null;
}

function EvidenceReadout() {
  const [rows, setRows] = useState<EvidenceRow[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/benchmark-evidence.json", { signal: controller.signal })
      .then(async (response) => response.ok ? readEvidence(await response.json()) : null)
      .then((result) => { if (!controller.signal.aborted) setRows(result); })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  if (!rows) return <p className="subnet-evidence-note">测量值以完整 JSON 报告为准。</p>;
  return (
    <dl className="subnet-evidence-readout" aria-label="离线基准结果">
      {rows.map((row) => (
        <div key={row.id}>
          <dt>{row.id === "working" ? "正常提交" : "无法完成提交"}</dt>
          <dd><strong>{row.score.toFixed(1)} / 100</strong><span>视觉 {row.visualScore.toFixed(1)}%</span><span>{row.gatePassed ? "通过门控" : "未通过门控"}</span></dd>
        </div>
      ))}
    </dl>
  );
}

export default function TensorHomePage() {
  const [demo, setDemo] = useState(false);
  return (
    <div className="subnet-console" id="subnet-top">
      <a className="subnet-skip" href="#subnet-content">跳到内容</a>
      <header className="subnet-header">
        <div className="subnet-wrap subnet-header-inner">
          <a href="#subnet-top" className="subnet-brand"><img className="subnet-mark" src="/brand/mark.svg" alt="" width="29" height="29" /> PixelProof</a>
          <nav aria-label="子网导航">
            <a href="#protocol">协议</a><a href="#network">网络</a><a href="#evidence">证据</a>
          </nav>
          <a className="subnet-repo" href={repo} aria-label="PixelProof GitHub 仓库">GitHub <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </header>
      <main id="subnet-content" tabIndex={-1}>
        <section aria-labelledby="subnet-title" className="subnet-wrap subnet-hero">
          <div className="subnet-hero-copy">
            <p className="subnet-kicker"><span /> BITTENSOR SUBNET DESIGN / PROTOTYPE</p>
            <h1 id="subnet-title">可验证的<span>前端交付</span></h1>
            <p className="subnet-lead">从设计稿到可交互页面，用截图对比和可重放的断言评估每份实现。验证证据随分数一起保留。</p>
            <div className="subnet-actions">
              <a className="subnet-primary" href="#evidence">查看验证证据 <ArrowDownRight size={17} aria-hidden="true" /></a>
              <a href="#protocol" className="subnet-secondary">了解协议 <ArrowDown size={15} aria-hidden="true" /></a>
            </div>
          </div>
          <div className="subnet-figure"><SignalGraphic /></div>
        </section>
        <div className="subnet-wrap subnet-meta" aria-label="项目状态">
          <div><span>NETWORK / 网络</span><strong>Bittensor 测试网 · 只读观测</strong></div>
          <div><span>NETUID / 子网 ID</span><strong>尚未注册</strong></div>
          <div><span>VALIDATION / 验证</span><strong>本地离线基准</strong></div>
        </div>

        <section className="subnet-wrap subnet-section" id="protocol" aria-labelledby="protocol-title">
          <p className="subnet-index">01 / PROTOCOL</p>
          <h2 id="protocol-title">任务如何变成证据</h2>
          <ol className="subnet-step-list">
            {steps.map(({ code, icon: Icon, title, text }) => (
              <li key={code}><p className="subnet-step-code">{code}<Icon size={19} aria-hidden="true" /></p><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ol>
        </section>

        <section className="subnet-wrap subnet-section" id="evidence" aria-labelledby="evidence-title">
          <p className="subnet-index">02 / BENCHMARK</p>
          <h2 id="evidence-title">看起来一样，结果可以不同</h2>
          <div className="subnet-evidence">
            <div><p className="subnet-index">ONBOARDING / LOCAL FIXTURES</p><h3>正常提交 vs. 未完成提交</h3><p>两份合成样本使用相同的初始布局。对比提交后的状态，检验评分能否把视觉相似与功能正确区分开。报告是离线浏览器评测，不是链上数据。</p></div>
            <a className="subnet-secondary" href="/benchmark-evidence.json">打开 JSON 证据 <ArrowUpRight size={16} aria-hidden="true" /></a>
          </div>
          <EvidenceReadout />
          <button className="subnet-demo-toggle" type="button" aria-expanded={demo} aria-controls="subnet-demo-panel" onClick={() => setDemo((value) => !value)}>
            {demo ? "收起" : "展开"}交互原型 <span>DEMO / 示例数据</span>
          </button>
        </section>
        <div id="subnet-demo-panel" hidden={!demo}>{demo && <Suspense fallback={<p className="subnet-wrap" role="status">正在加载交互原型…</p>}><Demo externalTriggerCount={0} /></Suspense>}</div>
        <div className="subnet-wrap subnet-network-label"><p className="subnet-index">03 / NETWORK</p></div>
        <ChainStatusSection />
      </main>
      <footer className="subnet-wrap subnet-footer"><span>PIXELPROOF / SUBNET DESIGN LAB</span><a href={repo}>源代码 <ArrowUpRight size={14} aria-hidden="true" /></a></footer>
    </div>
  );
}
