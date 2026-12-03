import "server-only";

/*
 * The transactional inventory service as implemented in NEXUS. Table and column facts come
 * from backend/sql/001–007 and evidence/phase-4/technical-evidence.md; class and method
 * anchors from evidence/phase-4/source-index.md (frozen commit ffd1d54). The before/after
 * walkthrough quotes the assertions of tools/phase2.catalog.e2e.mjs, which passed against a
 * disposable MySQL + Tomcat fixture (evidence/phase-4/logs/backend-regression.txt).
 */

export interface Table {
  name: string;
  group: "catalog" | "stock" | "task" | "access";
  columns: string[];
}

export const tables: Table[] = [
  { name: "warehouses", group: "catalog", columns: ["id PK", "name", "revision"] },
  { name: "warehouse_settings", group: "catalog", columns: ["warehouse_id PK, FK", "kind (4 类 CHECK)", "archived"] },
  { name: "locations", group: "catalog", columns: ["id PK", "warehouse_id FK", "capacity > 0"] },
  { name: "products", group: "catalog", columns: ["id PK", "name", "revision"] },
  { name: "product_settings", group: "catalog", columns: ["product_id PK, FK", "unit", "planned_unit_price DECIMAL(15,2)", "archived"] },
  { name: "inventory", group: "stock", columns: ["location_id PK, FK", "product_id PK, FK", "on_hand", "reserved"] },
  { name: "inbound_records", group: "stock", columns: ["id PK", "location_id FK", "product_id FK", "quantity > 0", "state DRAFT|CONFIRMED|REVERSED|VOIDED", "unit_price（确认后才有）", "revision"] },
  { name: "stock_ledger", group: "stock", columns: ["task_id PK, FK", "side PK", "location_id", "product_id", "quantity_delta"] },
  { name: "transport_tasks", group: "task", columns: ["id PK", "source_location_id FK → locations", "target_location_id FK → locations", "product_id FK", "quantity > 0", "state", "progress 0–100", "path_json"] },
  { name: "idempotency_records", group: "task", columns: ["actor PK", "idem_key PK", "fingerprint", "response"] },
  { name: "operation_events", group: "task", columns: ["task_id", "actor_subject", "role", "outcome"] },
  { name: "users", group: "access", columns: ["username PK", "user_id UK", "role", "password_hash (PBKDF2)"] },
  { name: "auth_sessions", group: "access", columns: ["token_hash PK (SHA-256)", "username FK", "expires_at", "revoked"] },
];

/** [from, to, cardinality] — the foreign keys of the ER diagram in technical-evidence.md. */
export const relations: [string, string, string][] = [
  ["warehouses", "locations", "1 : N"],
  ["locations", "inventory", "1 : N"],
  ["products", "inventory", "1 : N"],
  ["warehouses", "warehouse_settings", "1 : 0..1"],
  ["products", "product_settings", "1 : 0..1"],
  ["locations", "inbound_records", "1 : N"],
  ["products", "inbound_records", "1 : N"],
  ["transport_tasks", "stock_ledger", "1 : 2"],
  ["users", "auth_sessions", "1 : N"],
];

export const constraints = [
  "0 ≤ reserved ≤ on_hand，由 MySQL CHECK 约束保证",
  "数量为正，仓位容量为正",
  "仓库与商品删除即归档；有库位的仓库、仍有库存或活跃业务的商品拒绝归档",
  "目录写操作携带 revision：If-Match 过期返回 412 REVISION_CONFLICT，缺失返回 428",
];

export interface Layer {
  name: string;
  role: string;
  anchors: string[];
}

export const layers: Layer[] = [
  { name: "HTTP · Spring MVC", role: "认证、角色、参数校验、错误信封与 X-Request-Id", anchors: ["CatalogController.products · warehouseValues · inboundValues", "NexusController /tasks/{taskId}/{action}", "RoleCredentials.principal", "ApiErrors.connectionFailed"] },
  { name: "Service · @Transactional", role: "一次业务操作 = 一个事务：锁、复核、写库存、写流水、存幂等响应", anchors: ["CatalogService.confirmInbound · reverseInbound", "TaskService.transition · complete · once"] },
  { name: "Persistence · MyBatis XML", role: "参数全部用 #{…} 绑定；分页由 PageHelper 对排序后的主查询计数与 LIMIT", anchors: ["CatalogMapper.xml#warehouseValuations", "CatalogMapper.xml#inboundValues", "CatalogMapper.xml#products"] },
  { name: "MySQL 8.4 · InnoDB", role: "专用账号只有本库 SELECT / INSERT / UPDATE；CHECK 约束兜底", anchors: ["backend/sql/001-schema.sql … 007-catalog-revisions.sql"] },
];

export const endpoints: [string, string, string][] = [
  ["GET", "/products?search=&warehouseId=&page=&pageSize=", "分页检索商品与各仓库存"],
  ["POST · PATCH · DELETE", "/products · /warehouses · /locations", "目录增改与归档（管理员）"],
  ["POST", "/stock-records", "创建入库草稿（操作员可建）"],
  ["POST", "/stock-records/{id}/confirm", "确认入库：写库存 + 价格快照（管理员）"],
  ["POST", "/stock-records/{id}/reverse", "冲销已确认入库（管理员，需填原因）"],
  ["GET", "/statistics/warehouse-values", "各仓库存金额：均值、最值、超均值与超百万计数"],
  ["GET", "/statistics/inbound-values?comparison=", "按商品平均入库金额，对 100,000.00 分类"],
  ["POST", "/tasks · /tasks/{id}/approve · start · progress · complete", "调拨生命周期，写操作携带 Idempotency-Key"],
];

export interface InboundStep {
  id: string;
  title: string;
  request: string;
  actor: "operator" | "admin" | "system";
  state: "—" | "DRAFT" | "CONFIRMED" | "REVERSED";
  stock: number | null;
  amount: string | null;
  assertions: string[];
}

/** Product SKU-HIGH-QA at LOC-QA (WH-EXACT-QA), planned price 1,000,000.00. Every value is asserted by the test. */
export const inboundSteps: InboundStep[] = [
  { id: "before", title: "起点", request: "GET /inventory?productId=SKU-HIGH-QA", actor: "system", state: "—", stock: null, amount: null, assertions: ["记录下的库存列表作为“之前”的基准"] },
  { id: "draft", title: "操作员创建草稿", request: "POST /stock-records  { id: IN-HIGH-QA, quantity: 2 }", actor: "operator", state: "DRAFT", stock: null, amount: null, assertions: ["state = DRAFT，amount = null", "库存列表与“之前”完全相同：草稿不写库存"] },
  { id: "edit", title: "修改草稿数量", request: "PATCH /stock-records/IN-HIGH-QA  { quantity: 1 }  If-Match", actor: "operator", state: "DRAFT", stock: null, amount: null, assertions: ["quantity = 1", "按仓库、商品、状态筛选分页：total = 1"] },
  { id: "forbidden", title: "操作员尝试确认", request: "POST /stock-records/IN-HIGH-QA/confirm", actor: "operator", state: "DRAFT", stock: null, amount: null, assertions: ["403 FORBIDDEN：确认只属于管理员"] },
  { id: "confirm", title: "管理员并发确认两次", request: "2 × POST …/confirm  同一 revision，并发", actor: "admin", state: "CONFIRMED", stock: 1, amount: "1000000.00", assertions: ["两次响应完全相同，只过账一次", "state = CONFIRMED，amount = 1000000.00", "库存 actual = 1", "已确认记录不能删除：409 INVALID_STATE"] },
  { id: "price", title: "之后修改商品单价", request: "PATCH /products/SKU-HIGH-QA  { plannedUnitPrice: 999999.99 }", actor: "admin", state: "CONFIRMED", stock: 1, amount: "1000000.00", assertions: ["入库金额仍为 1000000.00：确认时的单价快照不被改写"] },
  { id: "reverse", title: "管理员冲销", request: "POST /stock-records/IN-HIGH-QA/reverse  { reason }", actor: "admin", state: "REVERSED", stock: 0, amount: "1000000.00", assertions: ["state = REVERSED，金额快照保留", "同一请求重发返回相同结果（幂等）", "库存 actual = 0", "ABOVE 统计列表变为空：冲销记录不再计入"] },
];

/** Asserted in the same suite: a confirmation that would overflow the location changes nothing. */
export const capacityRollback = {
  request: "POST /stock-records/IN-FULL-QA/confirm（目标 C-03：已存 64 件，容量 64）",
  result: "409 TARGET_CAPACITY",
  after: "SKU-002 库存列表与确认前相同，记录仍为 DRAFT",
};

/** The asserted warehouse-value statistics right after the confirmation step. */
export const valueStatistics = [
  ["活跃仓库", "2"],
  ["平均库存金额", "1,316,249.825"],
  ["最小", "1,000,000.00"],
  ["最大", "1,632,499.65"],
  ["高于均值", "1"],
  ["高于 1,000,000", "1"],
] as const;

/** Output of the SSM statistics run in evidence/phase-4/logs/backend-regression.txt. */
export const thresholdRun = [
  ["SKU-PRIVATE-UP", "100,000.01", "ABOVE"],
  ["SKU-PRIVATE-EQ", "100,000.00", "EQUAL"],
  ["SKU-PRIVATE-LOW", "99,999.99", "BELOW"],
] as const;

export const valuationRules: [string, string, string][] = [
  ["仓库库存金额", "warehouseValuations", "按仓汇总 on_hand × planned_unit_price；缺单价按 0，活跃空仓计 0"],
  ["均值、最值与计数", "warehouseValues", "活跃仓库为样本；“超均值”以 金额 × 仓库数 > 总金额 判定，避免除法舍入"],
  ["指定仓的商品统计", "warehouseProductValues", "先按商品汇总该仓各仓位金额，排除归档商品，再求平均、最大、最小"],
  ["平均入库金额", "inboundValues", "AVG(quantity × unit_price)，只计 CONFIRMED，价格取确认时快照；DECIMAL 比较 100,000.00"],
];

export const transferEvidence = [
  ["事务内完成", "完成调拨时锁定任务、商品与两端仓位，复核容量，借贷两侧库存、写两条流水、释放预留、更新状态，一次提交"],
  ["连接中断", "库存已改后切断活动 JDBC 连接：返回 503，状态完整回滚；同一幂等键重试只产生一对借贷流水"],
  ["注入故障", "目标侧流水写入失败：两侧库存与流水一起回滚，同键重试成功"],
  ["数据库停机", "六次真实 HTTP 请求从首个响应起均为 503 DATABASE_UNAVAILABLE；恢复后原会话继续可用"],
] as const;
