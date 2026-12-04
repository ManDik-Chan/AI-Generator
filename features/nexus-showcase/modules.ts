import "server-only";

/* The NEXUS project: one overview and four independently accessible technical experiences. */

/** The project overview of the Registry project `nexus`; the four experiences live under it. */
export const SHOWCASE_BASE = "/projects/nexus";

/** Where the live NEXUS console is served when the approved /nexus/ ingress is deployed. */
export const LIVE_CONSOLE_PATH = "/nexus/";
export const LIVE_HEALTH_PATH = "/nexus/api/v1/health";

export interface ShowcaseModule {
  slug: "operations" | "inventory" | "dispatch" | "digital-twin";
  index: string;
  name: string;
  english: string;
  href: string;
  summary: string;
  outcome: string;
  figure: [string, string];
  image: { src: string; alt: string; width: number; height: number };
}

export const showcaseModules: ShowcaseModule[] = [
  {
    slug: "operations",
    index: "01",
    name: "仓储作业工作台",
    english: "Warehouse Operations",
    href: `${SHOWCASE_BASE}/operations`,
    summary: "浏览器里的仓储作业控制台：商品检索与分页、表单校验、库存与入库、按角色收放的操作，全部读写真实的仓储 API。",
    outcome: "88 / 88 Chromium 与 WebKit 端到端用例，9 项宿主集成检查通过",
    figure: ["88 / 88", "端到端用例 · Chromium"],
    image: { src: "/showcase/nexus/console/p4-06-products.webp", alt: "NEXUS 控制台的商品页：检索、仓库筛选、分页与商品详情", width: 1440, height: 1000 },
  },
  {
    slug: "inventory",
    index: "02",
    name: "事务型库存服务",
    english: "SSM Inventory Service",
    href: `${SHOWCASE_BASE}/inventory`,
    summary: "Spring MVC、Spring 事务、MyBatis 与 MySQL 组成的库存服务：仓库、商品与入库的关系，金额统计，入库确认与冲销，以及断连时的完整回滚。",
    outcome: "确认、冲销与断连回滚由隔离数据库上的真实 HTTP 用例逐值断言",
    figure: ["1 → 0", "确认后库存 1，冲销后回到 0"],
    image: { src: "/showcase/nexus/console/p4-08-analytics.webp", alt: "NEXUS 控制台的统计页：仓库库存金额、商品金额与入库金额分类", width: 1440, height: 1482 },
  },
  {
    slug: "dispatch",
    index: "03",
    name: "智能调度 Agent",
    english: "Intelligent Dispatch Agent",
    href: `${SHOWCASE_BASE}/dispatch`,
    summary: "用自然语言描述一次调拨，本机模型决定字段，程序核对库存、容量与 A* 路线，只给出计划，由人确认后才创建任务。",
    outcome: "原 60 题 60 / 60，留出 24 题 22 / 24；同模型无工具基线 0 / 60",
    figure: ["60 / 60", "原题通过 · 无工具 0 / 60"],
    image: { src: "/showcase/nexus/console/p5b-04-agent-plan-under-host.webp", alt: "NEXUS Agent 页面：一次真实运行的工具时间线、计划复核与路线", width: 1440, height: 1843 },
  },
  {
    slug: "digital-twin",
    index: "04",
    name: "仓库数字孪生",
    english: "OpenGL Warehouse Digital Twin",
    href: `${SHOWCASE_BASE}/digital-twin`,
    summary: "C++ 与 OpenGL 3.3 写成的原生渲染器读取与服务端同一份场景 JSON：场景层次、Phong 光照、纹理、深度、阴影、透明与车辆动画。",
    outcome: "8 组单变量对照，12 帧 1080p 原生渲染，帧哈希逐一复现",
    figure: ["12 / 12", "1080p 帧哈希复现一致"],
    image: { src: "/showcase/nexus/native/hierarchy-baseline.webp", alt: "原生 OpenGL 渲染：跟随视角下的 AGV、货架与地面阴影", width: 1600, height: 900 },
  },
];

export function moduleBySlug(slug: ShowcaseModule["slug"]) {
  const index = showcaseModules.findIndex((module) => module.slug === slug);
  return { module: showcaseModules[index], previous: showcaseModules[index - 1], next: showcaseModules[index + 1] };
}
