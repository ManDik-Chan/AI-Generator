import type { Metadata } from "next";

import { ErDiagram } from "@/features/nexus-showcase/components/er-diagram";
import { InboundStepper } from "@/features/nexus-showcase/components/inbound-stepper";
import { Chapter, EvidenceTag, ModuleHeader, ModulePager, SourceRef, pageFrame } from "@/features/nexus-showcase/components/parts";
import { capacityRollback, constraints, endpoints, layers, thresholdRun, transferEvidence, valuationRules, valueStatistics } from "@/features/nexus-showcase/data/inventory";
import { moduleBySlug } from "@/features/nexus-showcase/modules";

const { module } = moduleBySlug("inventory");

export const metadata: Metadata = { title: module.name, description: module.summary };

const lifecycle = [
  ["DRAFT", "草稿", "创建者或管理员可改、可作废；不写库存"],
  ["CONFIRMED", "已确认", "管理员确认：锁商品、查容量、原子累加库存、快照单价"],
  ["REVERSED", "已冲销", "需原因，仓位仍有足够可用量；金额快照保留，退出统计"],
  ["VOIDED", "已作废", "草稿作废后从查询中消失"],
];

const transfer = [
  ["PLANNED", "创建，A* 路线已校验"],
  ["APPROVED", "批准：源仓位增加预留"],
  ["EXECUTING", "模拟器开始并上报不减的进度"],
  ["COMPLETED", "一个事务：借贷两侧库存、两条流水、释放预留"],
];

export default function InventoryPage() {
  return (
    <div className={pageFrame}>
      <ModuleHeader module={module} />

      <div className="space-y-20 min-[1024px]:space-y-28">
        <Chapter id="layers" index="01" lead="一次写操作只穿过这四层。控制器不写 SQL，服务层持有事务边界，映射器只做参数绑定的 SQL。" title="服务与持久化">
          <ol className="border-t border-foreground">
            {layers.map((layer, index) => (
              <li className="grid gap-3 border-b border-border/12 py-6 min-[1024px]:grid-cols-[3rem_15rem_minmax(0,1fr)_minmax(0,1fr)] min-[1024px]:gap-6" key={layer.name}>
                <span className="font-code text-[.75rem] text-muted-foreground">L{index + 1}</span>
                <span className="text-[1.125rem] font-medium tracking-[-.02em]">{layer.name}</span>
                <span className="text-[.8125rem] leading-6 text-muted-foreground">{layer.role}</span>
                <span className="flex flex-col gap-1">{layer.anchors.map((anchor) => <SourceRef key={anchor}>{anchor}</SourceRef>)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" />类与方法位置来自冻结源码索引 <SourceRef>evidence/phase-4/source-index.md @ ffd1d54</SourceRef></p>
        </Chapter>

        <Chapter id="schema" index="02" lead="仓库拥有仓位，库存以（仓位，商品）为主键，入库单与调拨都指向仓位和商品，调拨完成时写下一对库存流水。" title="数据关系">
          <p className="mb-2 text-[.75rem] text-muted-foreground min-[1181px]:hidden">关系图较宽，可横向滑动查看全图。</p>
          <div aria-label="数据关系图，可横向滚动" className="premium-scrollbar overflow-x-auto rounded-card bg-surface p-4 min-[821px]:p-6" role="region" tabIndex={0}>
            <ErDiagram />
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="illustration" />按 <SourceRef>backend/sql/001–007</SourceRef> 的表与外键重画；调拨的源、目标仓位外键标在表内。</p>
          <ul className="mt-8 grid gap-px overflow-hidden rounded-card bg-border/10 min-[821px]:grid-cols-2">
            {constraints.map((item) => <li className="bg-surface px-4 py-3 text-[.8125rem] leading-6" key={item}>{item}</li>)}
          </ul>
        </Chapter>

        <Chapter id="crud" index="03" lead="目录用归档代替删除；入库与调拨的写操作都有角色、版本或幂等键约束。" title="CRUD 与命令">
          <div className="overflow-x-auto rounded-card bg-surface">
            <table className="w-full min-w-[44rem] text-left text-[.8125rem]">
              <tbody>
                {endpoints.map(([method, path, detail]) => (
                  <tr className="border-b border-border/10 align-top last:border-0" key={path}>
                    <td className="w-[11rem] px-4 py-3 font-code text-[.6875rem] text-muted-foreground">{method}</td>
                    <td className="px-4 py-3 font-code text-[.75rem]">{path}</td>
                    <td className="px-4 py-3">{detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-10 grid gap-10 min-[1024px]:grid-cols-2">
            <div>
              <p className="text-[.75rem] text-muted-foreground">入库单状态</p>
              <dl className="mt-3 border-t border-foreground">
                {lifecycle.map(([code, name, detail]) => (
                  <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 border-b border-border/12 py-3" key={code}>
                    <dt className="font-code text-[.75rem]">{code}<span className="mt-0.5 block font-sans text-[.75rem] text-muted-foreground">{name}</span></dt>
                    <dd className="text-[.8125rem] leading-5">{detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <p className="text-[.75rem] text-muted-foreground">调拨任务状态（另有 FAILED / CANCELLED，均释放预留）</p>
              <dl className="mt-3 border-t border-foreground">
                {transfer.map(([code, detail]) => (
                  <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 border-b border-border/12 py-3" key={code}>
                    <dt className="font-code text-[.75rem]">{code}</dt>
                    <dd className="text-[.8125rem] leading-5">{detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Chapter>

        <Chapter id="before-after" index="04" lead="一张入库单从草稿到冲销的完整过程。每一步的状态、库存和金额都是测试对真实接口的断言值。" title="确认与冲销：之前与之后">
          <InboundStepper />
          <div className="mt-6 grid gap-px overflow-hidden rounded-card bg-border/10 min-[821px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="bg-surface px-5 py-4">
              <p className="text-[.75rem] text-muted-foreground">容量不足时</p>
              <p className="mt-2 font-code text-[.75rem] leading-5">{capacityRollback.request}</p>
              <p className="mt-2 text-[.875rem] font-medium">{capacityRollback.result}</p>
              <p className="mt-1 text-[.8125rem] leading-5 text-muted-foreground">{capacityRollback.after}</p>
            </div>
            <div className="bg-surface px-5 py-4">
              <p className="text-[.75rem] text-muted-foreground">确认之后的仓库金额统计（同一用例断言）</p>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 min-[521px]:grid-cols-3">
                {valueStatistics.map(([label, value]) => <div key={label}><dt className="text-[.6875rem] text-muted-foreground">{label}</dt><dd className="text-[.875rem] font-medium tabular-nums">{value}</dd></div>)}
              </dl>
            </div>
          </div>
        </Chapter>

        <Chapter id="valuation" index="05" lead="统计全部在 MySQL 中用 DECIMAL 计算，接口返回精确的小数字符串；阈值的等于、大于、小于分开判定。" title="金额与统计查询">
          <div className="overflow-x-auto rounded-card bg-surface">
            <table className="w-full min-w-[44rem] text-left text-[.8125rem]">
              <thead>
                <tr className="border-b border-border/12 text-[.75rem] text-muted-foreground">
                  <th className="px-4 py-3 font-normal" scope="col">指标</th>
                  <th className="px-4 py-3 font-normal" scope="col">CatalogMapper.xml</th>
                  <th className="px-4 py-3 font-normal" scope="col">口径</th>
                </tr>
              </thead>
              <tbody>
                {valuationRules.map(([name, id, rule]) => (
                  <tr className="border-b border-border/10 align-top last:border-0" key={id}>
                    <th className="px-4 py-3 font-medium" scope="row">{name}</th>
                    <td className="px-4 py-3 font-code text-[.75rem]">#{id}</td>
                    <td className="px-4 py-3 leading-6">{rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8">
            <p className="text-[.75rem] text-muted-foreground">阈值边界 · 隔离数据库上的 SSM 统计运行</p>
            <div className="mt-3 grid gap-px overflow-hidden rounded-card bg-border/10 min-[640px]:grid-cols-3">
              {thresholdRun.map(([product, amount, result]) => (
                <div className="bg-surface px-5 py-5" key={product}>
                  <p className="font-code text-[.6875rem] text-muted-foreground">{product}</p>
                  <p className="mt-3 text-[1.75rem] font-medium leading-none tracking-[-.04em] tabular-nums">{amount}</p>
                  <p className="mt-2 font-code text-[.75rem]">{result}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded" /><SourceRef>evidence/phase-4/logs/backend-regression.txt</SourceRef> 同一运行：按仓库统计 三种物品 均值 100000.00 · 最小 99999.99 · 最大 100000.01</p>
          </div>
        </Chapter>

        <Chapter id="consistency" index="06" lead="一致性不是靠描述，而是靠在事务中途故意制造故障来验证。" title="事务一致性">
          <dl className="border-t border-foreground">
            {transferEvidence.map(([name, detail]) => (
              <div className="grid gap-2 border-b border-border/12 py-5 min-[821px]:grid-cols-[12rem_minmax(0,1fr)] min-[821px]:gap-6" key={name}>
                <dt className="text-[1.0625rem] font-medium tracking-[-.015em]">{name}</dt>
                <dd className="text-[.875rem] leading-7">{detail}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-[.75rem] text-muted-foreground"><EvidenceTag kind="recorded">全部 PASS</EvidenceTag><SourceRef>evidence/phase-4/logs/backend-regression.txt · backend-phase4.txt</SourceRef></p>
        </Chapter>
      </div>

      <ModulePager slug="inventory" />
      <div className="h-24" />
    </div>
  );
}
