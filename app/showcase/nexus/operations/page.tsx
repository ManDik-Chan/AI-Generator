import type { Metadata } from "next";

import { Chapter, EvidenceTag, ModuleHeader, ModulePager, ShowcaseFigure, SourceRef, pageFrame } from "@/features/nexus-showcase/components/parts";
import { LiveConsoleProbe } from "@/features/nexus-showcase/components/live-console-probe";
import { ScreenGallery, type Screen } from "@/features/nexus-showcase/components/screen-gallery";
import { moduleBySlug } from "@/features/nexus-showcase/modules";

const { module } = moduleBySlug("operations");

export const metadata: Metadata = { title: module.name, description: module.summary };

const p4 = "docs/frontend/evidence/phase-4/screens";
const p5b = "docs/frontend/evidence/phase-5b";

const screens: Screen[] = [
  {
    id: "products", label: "商品检索", src: "/showcase/nexus/console/p4-06-products.webp", width: 1440, height: 1000,
    alt: "商品页：名称或 ID 检索、按仓库筛选、分页控件和选中商品的详情面板",
    caption: "检索、筛选与分页都由服务端完成，详情面板只做本行的 数量 × 单价。",
    points: ["名称或 ID 包含 + 所在仓库两个条件，点“Apply”才发请求", "“1 to 6 of 6”、上一页 / 下一页与每页条数来自响应的 total", "PageHelper 对排序后的主查询计数与 LIMIT；空页与越界页另有用例"],
    source: `${p4}/06-products.png · 契约 1.2.1 · 夹具操作员`,
  },
  {
    id: "inbound", label: "入库", src: "/showcase/nexus/console/p4-05-inbound.webp", width: 1440, height: 1000,
    alt: "入库页：按仓库、商品和状态筛选的入库单列表，右侧显示单据的草稿、确认、冲销三段状态",
    caption: "草稿不改变库存；确认按确认时的单价写入库存；已确认的单据可以冲销。",
    points: ["右侧三段状态条说明每个状态对库存意味着什么", "“Created by” 与 “Finalized by” 分别是操作员和管理员", "筛选条件与分页同商品页一致"],
    source: `${p4}/05-inbound.png · 契约 1.2.1`,
  },
  {
    id: "inventory", label: "库存", src: "/showcase/nexus/console/p4-04-inventory.webp", width: 1440, height: 1049,
    alt: "库存页：各仓位的商品实有量、预留量与可用量",
    caption: "按仓位列出实有、预留与可用；预留来自已批准但未完成的调拨。",
    points: ["A-01 上 SKU-001 实有 23、预留 5、可用 18，与任务页的预留一致", "仓库与商品筛选按完整 ID 精确匹配", "行金额 = 实有 × 计划单价，在控制台计算；服务端汇总在统计页"],
    source: `${p4}/04-inventory.png · 契约 1.2.1`,
  },
  {
    id: "task", label: "按角色操作", src: "/showcase/nexus/console/p4-13-cancel-dialog.webp", width: 1440, height: 1000,
    alt: "管理员在已批准的调拨任务上打开取消对话框，右侧说明只有模拟器可以开始任务",
    caption: "管理员可以取消已批准的任务，但“开始”只属于模拟器角色，界面直接说明这一点。",
    points: ["取消需要填写原因，并提示会释放预留、不可撤销", "右下表显示 A-01 实有 23、预留 5、可用 18：批准时已预留", "按钮集合随服务端确认的角色变化，而不是隐藏后仍可调用"],
    source: `${p4}/13-cancel-dialog.png · 夹具管理员`,
  },
  {
    id: "conflict", label: "并发修改", src: "/showcase/nexus/console/p5b-05-revision-conflict.webp", width: 1440, height: 1541,
    alt: "商品编辑表单收到 412 REVISION_CONFLICT，提示记录已被他人修改，保存按钮被锁定，提供“加载当前版本”",
    caption: "别人先保存了同一条记录：服务端返回 412，控制台保留输入、锁住保存，直到加载并复核当前版本。",
    points: ["每次目录写操作都带 If-Match 版本号", "错误码 REVISION_CONFLICT 与请求 ID 原样显示，便于排查", "加载是一次读取；什么都不会自动重发"],
    source: `${p5b}/05-revision-conflict.png · 契约 2.0.0 · 真实运行时`,
  },
  {
    id: "analytics", label: "统计", src: "/showcase/nexus/console/p4-08-analytics.webp", width: 1440, height: 1482,
    alt: "统计页：仓库库存金额汇总、单仓商品金额、任务结果分布和按商品的平均入库金额分类",
    caption: "金额统计在服务端用 SQL 计算，控制台只按返回的精确小数显示。",
    points: ["仓库均值、最值、超均值与超百万计数", "平均入库金额对 100,000.00 分为 Above / Equal / Below / No data", "细节见 02 · 事务型库存服务"],
    source: `${p4}/08-analytics.png · 契约 1.2.1`,
  },
];

const behaviors: [string, string, string][] = [
  ["检索与分页", "GET /products?search=composite&warehouseId=WH-01&page=1&pageSize=1", "total = 1，首条在 WH-01 的数量为 35"],
  ["参数校验", "非法的商品分页参数、错误状态下的入库操作、缺少 bearer", "统一的错误信封：HTTP 状态、错误码与 requestId"],
  ["按角色", "操作员 POST /stock-records/{id}/confirm", "403 FORBIDDEN；同一请求由管理员发出则确认成功"],
  ["版本控制", "过期 If-Match 的 PATCH / DELETE", "412 REVISION_CONFLICT，控制台锁定保存直到复核"],
  ["幂等创建", "同一 Idempotency-Key 重发创建调拨", "只产生一个任务"],
];

const checks: [string, string, string][] = [
  ["端到端 · Chromium", "88 / 88", "通过"],
  ["端到端 · WebKit", "88 / 88", "通过"],
  ["端到端 · Firefox", "83 / 88", "5 项失败均为 axe 无障碍扫描时页面崩溃；功能用例全部通过，但不计为通过"],
  ["单元测试", "267 / 267", "通过"],
  ["宿主集成预览 verify.mjs", "9 项", "入口、会话、深链接、真实模型 Agent、412 冲突界面、390 px 布局与强制 CSP"],
];

export default function OperationsPage() {
  return (
    <div className={pageFrame}>
      <ModuleHeader module={module} />

      <div className="space-y-20 min-[1024px]:space-y-28">
        <Chapter id="live" index="01" lead="控制台本身就是可复用的已验证组件：同一份 Vue 构建在 /nexus/ 下运行，直接调用仓储 API。它不能嵌进 AIG 的 React 页面，也不能放进 iframe（两边都禁止被嵌入），所以这里检查入口是否已部署，部署后直接打开。" title="实时控制台">
          <LiveConsoleProbe />
        </Chapter>

        <Chapter id="walkthrough" index="02" lead="以下画面是控制台连接真实仓储服务时截取的，不是设计稿。" title="作业流程">
          <ScreenGallery label="控制台画面" screens={screens} />
        </Chapter>

        <Chapter id="requests" index="03" lead="每一项都由连接隔离数据库的 HTTP 用例或浏览器用例断言过。" title="前后端通信">
          <div className="overflow-x-auto rounded-card bg-surface">
            <table className="w-full min-w-[44rem] text-left text-[.8125rem]">
              <thead>
                <tr className="border-b border-border/12 text-[.75rem] text-muted-foreground">
                  <th className="px-4 py-3 font-normal" scope="col">行为</th>
                  <th className="px-4 py-3 font-normal" scope="col">请求</th>
                  <th className="px-4 py-3 font-normal" scope="col">断言结果</th>
                </tr>
              </thead>
              <tbody>
                {behaviors.map(([name, request, result]) => (
                  <tr className="border-b border-border/10 align-top last:border-0" key={name}>
                    <th className="px-4 py-3 font-medium" scope="row">{name}</th>
                    <td className="px-4 py-3 font-code text-[.75rem] leading-5">{request}</td>
                    <td className="px-4 py-3">{result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>tools/phase2.catalog.e2e.mjs · evidence/phase-5b/logs/catalog-agent-api.txt</SourceRef></p>
        </Chapter>

        <Chapter id="host" index="04" lead="Phase 5-B 用一个本地入口替身验证了 NEXUS 挂在宿主站点 /nexus/ 下的行为：独立的会话、独立的 CSP、深链接与刷新。AIG 的 staging 尚未接入。" title="在宿主中运行">
          <div className="grid gap-8 min-[1024px]:grid-cols-2">
            <ShowcaseFigure caption="宿主替身下的 NEXUS 总览页，使用真实 2.0.0-rc.1 运行时。" height={900} kind="recorded" source={`${p5b}/03-nexus-overview-under-host.png`} src="/showcase/nexus/console/p5b-03-nexus-overview-under-host.webp" width={1440} alt="在宿主入口替身下运行的 NEXUS 总览页" />
            <ShowcaseFigure caption="NEXUS 的独立登录：凭据只保存在页面内存，不写 Cookie 或 Web Storage。" height={900} kind="recorded" source={`${p5b}/02-nexus-sign-in-under-host.png`} src="/showcase/nexus/console/p5b-02-nexus-sign-in-under-host.webp" width={1440} alt="宿主入口替身下的 NEXUS 登录页" />
          </div>
          <dl className="mt-10 border-t border-foreground">
            {checks.map(([name, value, note]) => (
              <div className="grid gap-1 border-b border-border/12 py-3 min-[821px]:grid-cols-[16rem_7rem_minmax(0,1fr)] min-[821px]:gap-4" key={name}>
                <dt className="text-[.8125rem] text-muted-foreground">{name}</dt>
                <dd className="text-[.9375rem] font-medium tabular-nums">{value}</dd>
                <dd className="text-[.8125rem] leading-5">{note}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>docs/phase5b/STATUS.md · evidence/phase-5b/logs/</SourceRef></p>
        </Chapter>
      </div>

      <ModulePager slug="operations" />
      <div className="h-24" />
    </div>
  );
}
