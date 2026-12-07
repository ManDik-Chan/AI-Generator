import "server-only";
import type { DefenseStep, FramePair, StageValues } from "./interactive";
import type { WorkbenchModule } from "@/features/platform/components/project-workbench";
import proof from "./proof.json";

type Group = { label: string; value: number; note?: string };
export type Comparison = { title: string; caption: string; max: number; rows: Group[] };
type Layer = { title: string; technology: string; responsibility: string };
type Course = {
  slug: string;
  href: string;
  subject: string;
  title: string;
  intro: string;
  focus: string[];
  architecture: Layer[];
  steps: DefenseStep[];
  stageValues?: StageValues;
  charts: Comparison[];
  demo: string[];
  online: string;
  module: WorkbenchModule;
  source: { file: string; first: number; source: string };
  discussion: string[];
  manualHref: string;
};

const { warehouse, ssm, model, performance } = proof;
const variants: Record<string, [string, string]> = {
  "no-depth": ["关闭深度测试", "观察被遮挡图元的覆盖顺序"],
  "no-phong": ["关闭 Phong 光照", "观察材质明暗和高光消失后的层次"],
  "no-texture": ["关闭纹理", "观察地面和货架表面的采样图案"],
  "no-shadows": ["关闭阴影", "观察地面接触区域的明暗变化"],
  "shifted-light": ["移动光源", "观察高光与投影的位移"],
  "linear-path": ["关闭弯道插值", "同一时刻比较车辆沿格点直线与平滑弯道的位置"],
  opaque: ["关闭目标透明", "观察目标标记后方的几何内容"],
  exploded: ["展开层级结构", "观察父节点与各子挂点的空间关系"],
};
export const framePairs: FramePair[] = proof.frames.filter(frame => frame.experiment !== "baseline").map(frame => {
  const [label, detail] = variants[frame.experiment];
  return {
    label, detail, changed: frame.changed, total: frame.total,
    baseline: "/showcase/nexus/native/" + frame.camera + "-baseline.webp",
    variant: "/showcase/nexus/native/" + frame.camera + "-" + frame.experiment + ".webp",
  };
});
export const capturedRoute = proof.run;

const datasetRows = (data: typeof model.statistics.original) => [
  { label: "优化工具流程", value: data.tools.passed, note: "平均 " + data.tools.meanMs + " 毫秒" },
  { label: "固定工具流程", value: data.fixed.passed, note: "平均 " + data.fixed.meanMs + " 毫秒" },
  { label: "仅模型", value: data.noTools.passed, note: "平均 " + data.noTools.meanMs + " 毫秒" },
];

const transferQuantity = warehouse.sourceBefore - warehouse.sourceAfter;
const warehouseStages: StageValues = [
  [warehouse.sourceBefore, warehouse.targetBefore, 0],
  [warehouse.sourceBefore, warehouse.targetBefore, 0],
  [warehouse.sourceBefore, warehouse.targetBefore, transferQuantity],
  [warehouse.sourceAfter, warehouse.targetAfter, 0],
].map(([source, target, reserved]) => [
  { label: "A-01 实际库存", value: source, limit: warehouse.sourceBefore },
  { label: "B-02 实际库存", value: target, limit: warehouse.sourceBefore },
  { label: "A-01 本任务预留", value: reserved, limit: warehouse.sourceBefore },
]);

const inboundStages: StageValues = [0, 1, 0, 0].map(value => [
  { label: "按每入库一件计算的净增量", value, limit: 1 },
]);

export const courses: Course[] = [
  {
    slug: "warehouse", href: "/projects/nexus/defense/warehouse", subject: "B/S 项目实训", title: "从商品检索到仓储调拨",
    intro: "沿一笔实训调拨检查页面路由、角色权限和库存生命周期。",
    focus: ["服务端分页与 URL 状态", "审批预留与过账", "页面响应"],
    architecture: [
      { title: "用户浏览器", technology: "Vue Router", responsibility: "同步仓库、搜索和页码到 URL" },
      { title: "业务工作台", technology: "Vue / AbortSignal", responsibility: "验证输入，取消过时读取" },
      { title: "仓储服务", technology: "Spring MVC / 业务会话", responsibility: "检查角色和库存，驱动任务状态" },
      { title: "数据存储", technology: "MyBatis / MySQL", responsibility: "分页查询、预留以及过账" },
    ],
    steps: [
      { title: "检索商品", operation: "ProductsView · router.push", detail: "输入去除首尾空格，长度校验通过后把搜索与仓库筛选写入 URL，并重置页码。服务端返回当前页。", result: "可用返回键恢复上一组筛选条件。" },
      { title: "规划调拨", operation: "计划任务接口 + A*", detail: "提交商品、整数件数及两个不同库位。服务端查可用库存和容量，生成可核对的路线并登记待审批任务。", result: "写入调拨任务，库存原值保持不变。" },
      { title: "审批预留", operation: "管理员审批", detail: "确认任务修订和库存条件，审批时预留源库位数量。操作员仍可查看任务和规划路线。", result: "预留量上升，可用量下降。" },
      { title: "执行过账", operation: "模拟器开始 / 完成", detail: "过账再次检查目标容量，事务内扣减源库位、增加目标库位并释放预留。", result: "任务已完成，可在库存列表对账。" },
    ],
    stageValues: warehouseStages,
    charts: [
      { title: "真实调拨前后库存（件）", caption: "SKU-001 调拨 " + warehouse.moves + " 格；完成后另跑一次反向调拨恢复库存。", max: Math.max(warehouse.sourceBefore, warehouse.targetAfter), rows: [
        { label: "A-01 开始前", value: warehouse.sourceBefore }, { label: "A-01 过账后", value: warehouse.sourceAfter },
        { label: "B-02 开始前", value: warehouse.targetBefore }, { label: "B-02 过账后", value: warehouse.targetAfter },
      ] },
      { title: "AIG 项目首字节耗时（毫秒）", caption: "每个路径每个版本采样 11 次，取中位数。每组认证用户查询从 55 次降到 22 次。", max: Math.ceil(Math.max(...performance.map(x => x.ttfbMedianMs)) / 100) * 100, rows: performance.map(x => ({
        label: x.path + (x.version === "before" ? " 优化前" : " 优化后"), value: x.ttfbMedianMs,
      })) },
    ],
    online: "在「算法讲解」逐步查看已记录的库存及预留变化。「实验对比」保留反向恢复记录。实时审批、过账和恢复需要连接本机 NEXUS。",
    demo: ["登录后进入「商品」，筛选 SKU-001，切换仓库或每页条数并核对 URL。", "进入「调拨规划」，提交 A-01 到 B-02 的新调拨。管理员审批后，在「任务」查看预留和状态。", "刷新同一任务，核对当前库存与路线；现场环境需要模拟器完成已经审批的任务才能看到过账。"],
    module: { label: "打开实时仓储工作台", description: "登录后可查询商品与库存，创建调拨并跟踪任务。", path: "/overview" },
    source: proof.source.browser, manualHref: "/showcase/nexus/docs/warehouse.md",
    discussion: ["trim 先消除首尾空格，长度检查及时显示反馈。", "超过上限时提前返回，当前路由和结果保持不变。", "router.push 显式将页码改为 1，避免新筛选仍停留在旧列表的高页码。"],
  },
  {
    slug: "ssm", href: "/projects/nexus/defense/ssm", subject: "软件框架技术（SSM）", title: "库存事务与四项统计",
    intro: "先沿入库确认链追踪一次数据库写入，再核对冲销、并发更新和四项课程统计。",
    focus: ["CRUD 与修订检查", "确认 / 冲销事务", "精确金额与统计边界"],
    architecture: [
      { title: "请求层", technology: "Spring MVC", responsibility: "路由、会话、请求及 If-Match 校验" },
      { title: "业务层", technology: "Spring Transaction", responsibility: "锁定行、校验容量和修订，保证原子性" },
      { title: "映射层", technology: "MyBatis", responsibility: "执行库存更新及四项统计查询" },
      { title: "数据层", technology: "MySQL / DECIMAL", responsibility: "保存业务数据及历史单价快照" },
    ],
    steps: [
      { title: "草稿建单", operation: "POST /api/v1/stock-records", detail: "选择商品、库位、日期与数量。工作台通过真实仓库和商品记录校验选择。", result: "入库单可修订，库存未增加。" },
      { title: "锁定与确认", operation: "CatalogService.confirmInbound", detail: "先锁单，再核对修订号、商品及目标库位容量。库存更新与状态修改属于同一事务。", result: "库存增加，入库单保存确认时的单价。" },
      { title: "冲销与对账", operation: "CatalogService.reverseInbound", detail: "复核已确认入库单并提交冲销。库存条件冲突时事务拒绝，确认记录可供审计。", result: "扣回已入库数量，记录保留冲销状态。" },
      { title: "验证四项统计", operation: "Analytics Mapper", detail: "对比仓内价格极值和均值、库存总额高于仓库均值的仓库数量、高于 100 万的仓库数量，以及入库金额相对 10 万的分类。", result: "金额字段按数据库精度计算，展示保留两位小数。" },
    ],
    stageValues: inboundStages,
    charts: [
      { title: "仓库入库均额相对 10 万的差值（分）", caption: "三笔实际确认与冲销测试覆盖大于、等于、小于；差值为按小数金额换算所得。", max: 1, rows: ssm.comparisons.map(([value, direction]) => ({
        label: ({ ABOVE: "高于阈值", EQUAL: "等于阈值", BELOW: "低于阈值" })[direction] ?? direction,
        value: Math.round((Number(value) - 100000) * 100),
        note: Number(value).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
      })) },
      { title: "统计期内实体数量", caption: "仓内最低 99,999.99、均值 100,000.00、最高 100,000.01。", max: 3, rows: [
        { label: "计算仓内价格的商品", value: ssm.warehouse.productCount }, { label: "库存总额高于仓库均值", value: ssm.aboveAverage },
        { label: "高于 100 万的仓库", value: ssm.aboveOneMillion }, { label: "确认且冲销成功的入库单", value: ssm.confirmedAndReversed },
      ] },
    ],
    online: "在「算法讲解」切换确认、冲销和统计步骤，在「实验对比」查看已记录的统计。入库写入及统计刷新需要连接本机 NEXUS。",
    demo: ["使用有写权限的 NEXUS 账号，在「仓库」和「商品」新建并修改实验记录。", "打开「入库单」创建草稿，确认前后核对相同库位库存；冲销该单，复核恢复值。", "打开「统计分析」，依次检查四项查询、筛选条件和阈值分类。"],
    module: { label: "打开实时 SSM 工作台", description: "可以维护仓库、商品和入库单，并查看四项统计。", path: "/stock-records" },
    source: proof.source.warehouse, manualHref: "/showcase/nexus/docs/ssm.md",
    discussion: ["lockInbound 锁定目标行，replayed 允许按同一修订和操作者安全重试。", "requireRevision 和 requireDraft 阻止旧版本覆盖和状态非法的写入。", "stock.receive 与 finalizeInbound 同处事务。若第二次写入失败，前一次库存更新随事务回滚。"],
  },
  {
    slug: "agent", href: "/projects/nexus/defense/agent", subject: "人工智能应用", title: "从自然语言到可核验路线",
    intro: "跟踪本机模型、工具链及路线验证，逐格查看一条已记录的规划路线。",
    focus: ["本机 Qwen2-7B 推理", "工具调用与人工确认", "四邻域 A*"],
    architecture: [
      { title: "操作员工作台", technology: "Vue / NEXUS 会话", responsibility: "提交请求、轮询并展示工具轨迹" },
      { title: "模型服务", technology: "Node Agent / Qwen2-7B", responsibility: "选择意图，核验货品、数量与库位" },
      { title: "仓储工具", technology: "库存 / scene/v1 / A*", responsibility: "读取库存和场景，求解可通行的路线" },
      { title: "审核与执行", technology: "独立最短路验证 / 人工确认", responsibility: "检查路线；由操作者确认创建任务" },
    ],
    steps: [
      { title: "推理意图", operation: "model.decide", detail: "从允许的动作集合生成结构化决策，同时把上次已经验算的计划作为可继承信息。", result: "继续查询、追问缺失字段，或拒绝超范围任务。" },
      { title: "调用工具", operation: "query_inventory / get_scene", detail: "从库存表和真实场景检查可用数量、目标容量、障碍物及起终格点。", result: "通过约束校验，具备路线请求的参数。" },
      { title: "规划与验证", operation: "plan_route / verify_route", detail: "A* 采用四邻域移动，曼哈顿距离估计余程；单独搜索验证结束点、障碍和最短长度。下方可以核对已记录路线的格点。", result: "实测从 [2,3] 绕过货架至 [5,4]，共 6 步。" },
      { title: "人工复核", operation: "计划确认 → 调拨任务", detail: "操作员检查引用的库存、路线和风险后确认；若补充或修改数量，需要重新核验。", result: "只有确认后才登记调拨任务，过账走独立审批流程。" },
    ],
    charts: [
      { title: "原始题集（通过数 / 60）", caption: "同一 GGUF 模型下比较工具流程，原始题集含故障重试和负例。", max: 60, rows: datasetRows(model.statistics.original) },
      { title: "留出题集（通过数 / 24）", caption: "保留未通过题目，优化工具流程在留出集通过 22 题。", max: 24, rows: datasetRows(model.statistics.holdout) },
    ],
    online: "可在「算法讲解」回放一条已记录的中文请求和 A* 路线。新请求的本机模型推理、工具调用与规划对账需要连接本机 NEXUS。回放不会写入库存。",
    demo: ["以操作员登录后提交「从 A-01 调拨 2 件 SKU-001 到 B-02。」或现场改动数量。", "等待返回，展开本次运行的推理与工具时间线，逐项核对库存、场景、A* 和最短路径验证。", "继续追问修改数量并检查新旧计划关联。仅在确需创建任务时点击确认。"],
    module: { label: "打开实时 Agent 工作台", description: "需要操作员账号，现场会发起新的本机模型推理。", path: "/agent" },
    source: proof.source.guard, manualHref: "/showcase/nexus/docs/agent.md",
    discussion: ["模型只接收有限的候选动作，actions.includes 在应用侧再次拦截越界动作。", "resolveInput 将模型结果与请求原文、上次通过验算的参数对照。", "缺字段返回 needs_input 供用户补充，超出范围则通过明确错误码拒绝。"],
  },
  {
    slug: "graphics", href: "/projects/nexus/defense/graphics", subject: "计算机图形学", title: "同一场景的网页交互与 OpenGL",
    intro: "从同一份 scene/v1 场景出发，说明交互投影、变换链和原生渲染实验。",
    focus: ["scene/v1 双端复核", "相机、投影与父子变换", "单变量帧差"],
    architecture: [
      { title: "场景数据", technology: "NEXUS / scene/v1", responsibility: "统一网格、障碍、任务和路径点" },
      { title: "网页交互", technology: "Vue / Canvas 2D", responsibility: "计算三维投影，支持旋转、缩放和点选" },
      { title: "原生渲染", technology: "C++ / OpenGL 3.3", responsibility: "场景图、模型矩阵、光照、纹理和阴影" },
      { title: "帧差实验", technology: "离屏帧缓冲", responsibility: "固定相机和时间，记录变化像素与哈希" },
    ],
    steps: [
      { title: "建立模型变换", operation: "SceneGraph · 父子矩阵", detail: "车辆父节点带动挂点；子节点局部变换乘以父节点的世界变换。", result: "移动和旋转车辆时各子件保持相对位置。" },
      { title: "切换相机", operation: "glm::lookAt / glm::perspective", detail: "从观察方位、焦点和缩放构造视图矩阵，并用视口宽高比构建透视投影。", result: "同一物体从不同相机位置投影到屏幕。" },
      { title: "渲染与合成", operation: "Renderer · 阴影与场景通道", detail: "先生成阴影深度图，再渲染有纹理和 Phong 光照的场景，最后混合透明目标。", result: "单独切换各因素可以观察它在最终图像中的作用。" },
      { title: "验证双端", operation: "下载场景 / Nexus.exe --scene", detail: "下载当前场景，使用原生程序二次运行。核对网格、障碍坐标、任务 ID 与路径点。", result: "可以对照场景语义和几何，不同渲染后端各自显示实际帧。" },
    ],
    charts: [{ title: "单变量改变的像素数", caption: "同一相机、时间和 1920 × 1080 分辨率的实验帧相对各自基准帧的变化像素。", max: proof.frames[0].total, rows: framePairs.map(pair => ({
      label: pair.label, value: pair.changed, note: (100 * pair.changed / pair.total).toFixed(2) + "%",
    })) }],
    online: "加载保存的仓库场景后，可操作 Canvas 视角、查看库位和已记录的路线，并下载场景。实时仓库数据需要连接本机 NEXUS，原生 OpenGL 在本机运行 Nexus.exe。",
    demo: ["打开「仓库模拟」，在实时 Canvas 2D 三维投影里拖动旋转、缩放并选择一个库位。", "加载当前调拨任务，检查路线并下载场景 JSON。", "在 Windows 上运行 Nexus.exe --scene nexus-scene.json。核对两端的网格坐标和任务路径，用原生快捷键切换相机及实验。"],
    module: { label: "打开实时仓库场景", description: "可直接操作 Canvas 2D 三维投影，并从本次场景导出原生程序输入。", path: "/simulation" },
    source: proof.source.graphics, manualHref: "/showcase/nexus/docs/graphics.md",
    discussion: ["camera 以焦点为基准计算轨道相机的位置，半径与缩放影响观察距离。", "lookAt 将世界坐标变到观察空间；perspective 依据视口、视野和裁剪面生成投影。", "projection * view 按列向量约定组合矩阵，模型矩阵在后续绘制逐物体应用。"],
  },
];
