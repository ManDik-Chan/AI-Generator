# B/S 项目实训源码答辩手册

源码行号绑定完整提交 `65079bfc10e6feb185f51fda12d5d92698761af9`。正文源码链接打开同一 Git 仓库的分支工作树 `../Finaltest-phase5b/`，与冻结提交的业务源码一致。下文 HTTP 接口以 `/nexus/api/v1` 为前缀，页面路径以 `/nexus/` 为基础。运行与证据口径见 [全工程源码学习导览](00_全工程源码学习导览.md)。

以浏览器中的仓储目录为主线。使用候选 Windows 包按包内说明启动专属本机演示环境，从启动器实际打印的地址进入。操作员展示读取和自有入库草稿，管理员展示商品或仓库写操作。示例数据走真实 API 与 MySQL。浏览器 F12 打开 Network，勾选 Preserve log，现场观察 Method、Status、Query String 和 X-Request-Id。

课程依据为《课程期末考核要求》第二节第 2 项。动态路由、响应式状态、HTTP 与 CRUD 对应项目设计和实现。联调、校验、CORS 与 PageHelper 对应项目实现和调试。分值及原件见 [评分映射](06_四科评分要求与实际功能映射.md)。

## 演示路线

1. 用已配置的本机演示账号打开 Console，登录后直接访问 /products 并刷新，观察 WAR 提供入口和 Vue Router 恢复页面。刷新会清掉内存令牌，可以再次登录。
2. 在 Products 选仓并搜索已有编号或名称，变更每页大小和页码，比较请求中的 search、warehouseId、page、pageSize 和响应 total。默认数据量不足以展示第二页时，用独立演示数据或展示已有分页回归记录。
3. 管理员新建一条课堂用商品，填错计划单价先看字段提示，再修正保存。改名称、刷新确认、最后归档无库存且无在途引用的新商品。若需要展示并发编辑，用两个独立已登录的浏览器窗口打开同一商品，先提交 A 再提交 B，观察旧版本 412 和人工复核。
4. 单独说明同源联调与允许来源的 CORS 预检。使用以前的候选联调日志核对请求结果，或在当天专属环境配置不同源演示。

| 页面 | 父页面与关键子组件 | 数据与入口 |
| --- | --- | --- |
| 登录和外壳 | App → SignInView → SignInForm，已登录外壳下显示 RouterView | [web/src/app/App.vue:73](../Finaltest-phase5b/web/src/app/App.vue#L73)、[web/src/features/auth/SignInForm.vue:36](../Finaltest-phase5b/web/src/features/auth/SignInForm.vue#L36) |
| 商品目录 | ProductsView → ProductEditor、PageControls、RevisionChanges | [web/src/features/products/ProductsView.vue:28](../Finaltest-phase5b/web/src/features/products/ProductsView.vue#L28)、[web/src/features/products/ProductEditor.vue:36](../Finaltest-phase5b/web/src/features/products/ProductEditor.vue#L36) |
| 仓库、库存 | WarehousesView → WarehouseEditor、LocationForm。InventoryView → LocationCapacity | [web/src/features/warehouse/WarehousesView.vue:24](../Finaltest-phase5b/web/src/features/warehouse/WarehousesView.vue#L24)、[web/src/features/inventory/InventoryView.vue:23](../Finaltest-phase5b/web/src/features/inventory/InventoryView.vue#L23) |
| 入库 | InboundView → InboundForm、InboundActions | [web/src/features/inbound/InboundView.vue:27](../Finaltest-phase5b/web/src/features/inbound/InboundView.vue#L27)、[web/src/features/inbound/InboundActions.vue:84](../Finaltest-phase5b/web/src/features/inbound/InboundActions.vue#L84) |
| 总览与统计 | OverviewView → MetricStrip、BarList。AnalyticsView → BarList | [web/src/features/overview/OverviewView.vue:17](../Finaltest-phase5b/web/src/features/overview/OverviewView.vue#L17)、[web/src/features/analytics/AnalyticsView.vue:20](../Finaltest-phase5b/web/src/features/analytics/AnalyticsView.vue#L20) |
| 任务 | TasksView → PageControls。PlanView → OpenTaskForm。TaskView → TaskDecisions | [web/src/features/tasks/TasksView.vue:26](../Finaltest-phase5b/web/src/features/tasks/TasksView.vue#L26)、[web/src/features/tasks/PlanView.vue:47](../Finaltest-phase5b/web/src/features/tasks/PlanView.vue#L47)、[web/src/features/tasks/TaskDecisions.vue:57](../Finaltest-phase5b/web/src/features/tasks/TaskDecisions.vue#L57) |
| Agent、楼层与索引 | AgentView → RunCard、PlanReview。SimulationView → FloorPlan、FloorScene。TechnicalView 读取生成索引 | [web/src/features/agent/AgentView.vue:38](../Finaltest-phase5b/web/src/features/agent/AgentView.vue#L38)、[web/src/features/simulation/FloorScene.vue:114](../Finaltest-phase5b/web/src/features/simulation/FloorScene.vue#L114)、[web/src/features/technical/TechnicalView.vue:4](../Finaltest-phase5b/web/src/features/technical/TechnicalView.vue#L4) |
## BS-01 Vue 启动、路由与响应式数据

1. **功能与课程评分项**　项目设计 30 分及项目实现 30 分中的架构、模块划分和代码实现。
2. **实际演示操作**　打开 /nexus/products 后刷新，在列表和详情间切换，检查地址栏 query 与加载状态。
3. **页面或程序入口**　/nexus/ 的 HTML 装入 main.ts，App 根据会话显示登录界面或当前路由。
4. **HTTP 接口**　GET /nexus/、GET /nexus/products 属页面资源，业务数据由 GET /products 等 API 请求。
5. **完整相对路径、符号与行号**　[web/src/main.ts:11](../Finaltest-phase5b/web/src/main.ts#L11)、[web/src/app/nexus.ts:30](../Finaltest-phase5b/web/src/app/nexus.ts#L30)、[web/src/app/router.ts:57](../Finaltest-phase5b/web/src/app/router.ts#L57)、[web/src/api/resource.ts:8](../Finaltest-phase5b/web/src/api/resource.ts#L8)、[backend/src/main/java/dev/nexus/web/ConsoleController.java:11](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/ConsoleController.java#L11)。
6. **上下游调用关系**　Tomcat WAR 的 ConsoleController 返回入口 HTML → Vite 打包的 main.ts 建应用 → Vue Router 挂载页面 → useResource 响应路由和查询状态。
7. **核心代码**

[web/src/app/router.ts:57](../Finaltest-phase5b/web/src/app/router.ts#L57)（第 57–63 行）

```ts
export function createAppRouter() {
  const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })
  router.afterEach(to => {
    document.title = `${to.meta.title ?? 'Console'} | NEXUS`
  })
  return router
}
```

8. **按执行顺序读代码**

   1. 应用组装时建立 API、会话和用户工作区，通过 provide/inject 共享。状态采用 Vue Composition API，包含 ref、shallowRef、reactive、computed、watch。
   2. createWebHistory 读取 Vite 的 BASE_URL，afterEach 更新页面标题。
   3. 页面用 ref 或 reactive 保存可变状态，用 computed 派生筛选项和权限，useResource 在依赖变动时加载并取消旧读取。

9. **输入、输出及数据库变化**　地址、路由 query 与会话是输入，视图、标题和列表是输出。该阶段仅发生静态资源和业务读取。
10. **实现理由**　路由 query 让页面可定位并支持前进后退。撤销旧请求与检查当前请求对象一起防止慢响应覆盖新筛选结果。
11. **现场问答**　谁处理刷新后的深链接？Tomcat 控制器先把已知页面路径交给 Vue，随后 Vue Router 选组件。未知 API 按 API 错误处理。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/web/ConsoleController.java:11](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/ConsoleController.java#L11) → [web/src/main.ts:11](../Finaltest-phase5b/web/src/main.ts#L11) → [web/src/app/router.ts:40](../Finaltest-phase5b/web/src/app/router.ts#L40) → [web/src/api/resource.ts:8](../Finaltest-phase5b/web/src/api/resource.ts#L8)。

## BS-02 登录、退出与角色权限

1. **功能与课程评分项**　第二节开发要求的登录和数据交互，项目实现、项目调试。
2. **实际演示操作**　以操作员和管理员分别登录，比较 Products 写操作范围，退出后观察登录界面。可用已撤销会话演示 401。
3. **页面或程序入口**　App 下的 SignInView 和 SignInForm。登录状态依赖 createSession。
4. **HTTP 接口**　POST /auth/login、GET /auth/me、POST /auth/logout。
5. **完整相对路径、符号与行号**　[web/src/features/auth/SignInForm.vue:36](../Finaltest-phase5b/web/src/features/auth/SignInForm.vue#L36)、[web/src/features/auth/session.ts:9](../Finaltest-phase5b/web/src/features/auth/session.ts#L9)、[web/src/features/auth/permissions.ts:32](../Finaltest-phase5b/web/src/features/auth/permissions.ts#L32)、[backend/src/main/java/dev/nexus/web/AuthController.java:16](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/AuthController.java#L16)、[backend/src/main/java/dev/nexus/web/PasswordSessions.java:27](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/PasswordSessions.java#L27)、[backend/src/main/java/dev/nexus/web/RoleCredentials.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RoleCredentials.java#L38)、[backend/src/main/resources/dev/nexus/store/AuthMapper.xml:8](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/AuthMapper.xml#L8)。
6. **上下游调用关系**　SignInForm → createAuthClient.login/me → AuthController → PasswordSessions / RoleCredentials → AuthMapper → MySQL。
7. **核心代码**

[web/src/features/auth/SignInForm.vue:54](../Finaltest-phase5b/web/src/features/auth/SignInForm.vue#L54)（第 54–63 行）

```ts
    const { data } = await props.auth.login(input)
    password.value = ''
    await confirm(data.accessToken, data)
    props.session.open(data.role, data.accessToken, data.username)
  } catch (cause) {
    error.value = toNexusError(cause)
    if (error.value.status === 401 && !title.value) {
      title.value = 'Username or password not accepted'
      password.value = ''
      passwordInput.value?.focus()
```

8. **按执行顺序读代码**

   1. Vue 检查用户名和密码字段，密码放 JSON 请求体。
   2. 后端使用 PBKDF2 核对密码，发放由 32 随机字节编码的 bearer，数据库保存 token 摘要和八小时到期时间。前端再用 me 校验角色与会话。
   3. UI 按 can 显示动作，服务端端点按真实 Principal 授权。退出成功撤销会话，迟到的旧令牌 401 由 expire 与当前令牌比较。

9. **输入、输出及数据库变化**　输入用户名和密码，输出令牌、角色与过期时间。登录新增 auth_sessions，退出写撤销时间。前端令牌留在内存。
10. **实现理由**　服务端授权覆盖浏览器之外的调用。先校验当前凭据再清空状态，避免旧请求影响新登录。
11. **现场问答**　改前端角色变量能增加权限吗？UI 会变化，服务端仍查 bearer 对应用户和角色，越权返回 403。
12. **IDE 跳转顺序**　[web/src/features/auth/SignInForm.vue:36](../Finaltest-phase5b/web/src/features/auth/SignInForm.vue#L36) → [web/src/api/http.ts:100](../Finaltest-phase5b/web/src/api/http.ts#L100) → [backend/src/main/java/dev/nexus/web/PasswordSessions.java:27](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/PasswordSessions.java#L27) → [backend/src/main/java/dev/nexus/web/RoleCredentials.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RoleCredentials.java#L38) → [backend/src/main/resources/dev/nexus/store/AuthMapper.xml:17](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/AuthMapper.xml#L17)。

## BS-03 商品搜索、仓库过滤与 PageHelper

1. **功能与课程评分项**　第二节第 2 项的分页查询、前后端联调及 PageHelper。
2. **实际演示操作**　Products 按名称片段或编号搜索并选择仓库，切换页大小，记录 total 和商品 ID 排序。Console 页大小为 20、50、100，参数解析见 [web/src/components/paging.ts:11](../Finaltest-phase5b/web/src/components/paging.ts#L11)。同样请求在 Network 查看 JSON。
3. **页面或程序入口**　/nexus/products 中的 ProductsView、PageControls 和 route.query。
4. **HTTP 接口**　GET /products?search=…&warehouseId=…&page=1&pageSize=20、GET /products/{id}。
5. **完整相对路径、符号与行号**　[web/src/features/products/ProductsView.vue:60](../Finaltest-phase5b/web/src/features/products/ProductsView.vue#L60)、[web/src/api/http.ts:159](../Finaltest-phase5b/web/src/api/http.ts#L159)、[backend/src/main/java/dev/nexus/web/CatalogController.java:84](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L84)、[backend/src/main/java/dev/nexus/service/CatalogService.java:86](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L86)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:34](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L34)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:67](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L67)。
6. **上下游调用关系**　ProductsView 把筛选写入路由 → useResource → 客户端 query 编码 → CatalogController 校验 → PageHelper 拦截主 SELECT → SQL 查询及每个当前页商品的库存关联。
7. **核心代码**

[backend/src/main/java/dev/nexus/service/CatalogService.java:86](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L86)（第 86–92 行）

```java
    public Page<Product> products(String search, String warehouseId, int page, int size) {
        try (var result = PageHelper.<ProductInfo>startPage(page, size)) {
            result.doSelectPage(() -> catalog.products(search, warehouseId));
            var views = result.stream().map(product -> productView(product, warehouseId)).toList();
            return new Page<>(views, Math.toIntExact(result.getTotal()), page, size);
        }
    }
```

8. **按执行顺序读代码**

   1. 筛选变化回第一页。Controller 做长度、ID 和分页范围校验。
   2. startPage 只包围目录主查询，PageInterceptor 使用 MySQL 分页，SQL 的 ORDER BY p.id 保证稳定顺序。
   3. result.getTotal 取同筛选的总匹配数，productView 再用 productStock 补当前页的仓库量，空页仍能显示总数。

9. **输入、输出及数据库变化**　输入页码、页大小、关键词与可选仓库 ID。输出 items、total、page、pageSize。查询 products、product_settings、inventory、locations，数据库无变更。
10. **实现理由**　服务端分页限制单次传输量，SQL 用绑定参数和 LOCATE 做大小写归一的子串查找。库存和入库列表另有自己的分页语句。
11. **现场问答**　总数为什么会大于当前的 items.length？total 来自整套筛选的计数，items 仅是当前页。每个商品的仓库库存需额外查询，页大小上限控制这部分开销。
12. **IDE 跳转顺序**　[web/src/features/products/ProductsView.vue:28](../Finaltest-phase5b/web/src/features/products/ProductsView.vue#L28) → [backend/src/main/java/dev/nexus/web/CatalogController.java:84](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L84) → [backend/src/main/java/dev/nexus/config/NexusConfig.java:96](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L96) → [backend/src/main/java/dev/nexus/service/CatalogService.java:86](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L86) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:83](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L83) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:87](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L87)。

## BS-04 表单、目录 CRUD 与版本冲突

1. **功能与课程评分项**　第二节的增删改查、参数校验、事务与项目调试。
2. **实际演示操作**　管理员新建、改名、归档一条无依赖商品。两窗口以同一修订版编辑，后保存的窗口观察 412、查看新版、本地编辑项保留，再决定是否提交。
3. **页面或程序入口**　ProductsView 的 ProductEditor，仓库和入库编辑页沿用版本冲突复核机制。
4. **HTTP 接口**　POST /products、GET、PATCH、DELETE /products/{id}。更新与归档带 If-Match。
5. **完整相对路径、符号与行号**　[web/src/features/products/ProductEditor.vue:36](../Finaltest-phase5b/web/src/features/products/ProductEditor.vue#L36)、[web/src/features/products/product-writes.ts:13](../Finaltest-phase5b/web/src/features/products/product-writes.ts#L13)、[web/src/api/revision.ts:36](../Finaltest-phase5b/web/src/api/revision.ts#L36)、[web/src/api/checked-write.ts:25](../Finaltest-phase5b/web/src/api/checked-write.ts#L25)、[backend/src/main/java/dev/nexus/web/CatalogController.java:216](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L216)、[backend/src/main/java/dev/nexus/service/CatalogService.java:105](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L105)。
6. **上下游调用关系**　表单校验 → productChanges 选变更字段 → HTTP If-Match → Controller 权限与格式校验 → Service 行锁和比较 → SQL 更新与 revision 增长。412 返回后复核最新记录。
7. **核心代码**

[web/src/api/revision.ts:36](../Finaltest-phase5b/web/src/api/revision.ts#L36)（第 36–51 行）

```ts
export function rebaseEntries<F extends Record<keyof F, string>>(
  form: F, reviewed: F, current: F, labels: Partial<Record<keyof F, string>>,
  equal: (field: keyof F, a: string, b: string) => boolean = (_field, a, b) => a === b
): FieldChange[] {
  const changes: FieldChange[] = []
  for (const field of Object.keys(labels) as (keyof F & string)[]) {
    if (equal(field, current[field], reviewed[field])) continue
    const entry = form[field]
    const outcome = equal(field, entry, reviewed[field]) ? 'taken' : equal(field, entry, current[field]) ? 'same' : 'kept'
    if (outcome === 'taken') form[field] = current[field]
    changes.push({ field, label: labels[field] ?? field, reviewed: reviewed[field], current: current[field], entry, outcome })
  }
  return changes
}

interface ReviewedWrite {
```

8. **按执行顺序读代码**

   1. 前端裁剪字符串并验证 ID、名称、单位及价格格式。后端再验证白名单、非空 PATCH 和十进制价格。
   2. If-Match 指明用户实际看过的修订版。缺少返回 428，非法格式返回 400，旧版本返回 412，确认时按锁内状态决策。
   3. rebaseEntries 用原记录、输入和新记录做三方比较，只迁移本地有改动的字段。查看差异后手动再提交。网络结果未知时先查库侧状态，由用户决定是否重发。

9. **输入、输出及数据库变化**　成功创建 products 和 product_settings，更新推进 revision，归档改变 archived 并推进 revision。失败的校验和旧版本请求无目录写入。
10. **实现理由**　服务端防止丢失更新，客户端帮助重新比较；对返回未知的目录写操作保留请求并先读，避免重复写。
11. **现场问答**　用户正在改名称，另一个窗口改单位怎么办？复核后名称保留本地编辑，单位采用服务器新值。两边都改同一字段时给出冲突差异供人决定。
12. **IDE 跳转顺序**　[web/src/features/products/ProductEditor.vue:36](../Finaltest-phase5b/web/src/features/products/ProductEditor.vue#L36) → [web/src/api/http.ts:39](../Finaltest-phase5b/web/src/api/http.ts#L39) → [backend/src/main/java/dev/nexus/service/CatalogService.java:263](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L263) → [web/src/api/revision.ts:76](../Finaltest-phase5b/web/src/api/revision.ts#L76)。

## BS-05 Fetch 客户端、异常与真实联调

1. **功能与课程评分项**　第二节第 2 项（3）（4）的接口测试、联调、部署验证。
2. **实际演示操作**　记录一条成功商品读取和一条错误参数响应。已验证的独立候选首页、深链、冲突和入库结果可用交付日志对照。
3. **页面或程序入口**　浏览器 Network 从当前页面观察请求，由 createHttpClient 构造接口调用。
4. **HTTP 接口**　GET /health、GET /products，其他读写共用 send。观察响应 X-Request-Id。
5. **完整相对路径、符号与行号**　[web/src/api/http.ts:33](../Finaltest-phase5b/web/src/api/http.ts#L33)、[web/src/api/http.ts:137](../Finaltest-phase5b/web/src/api/http.ts#L137)、[web/src/api/errors.ts:8](../Finaltest-phase5b/web/src/api/errors.ts#L8)、[web/src/components/ErrorNotice.vue:5](../Finaltest-phase5b/web/src/components/ErrorNotice.vue#L5)、[backend/src/main/java/dev/nexus/web/RequestTrace.java:22](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RequestTrace.java#L22)、[backend/src/main/java/dev/nexus/web/ApiErrors.java:36](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/ApiErrors.java#L36)。
6. **上下游调用关系**　组件 → API 类型与 HTTP 调用 → fetch → Spring MVC → 请求 ID 与异常信封 → 校验响应 → 页面成功、加载或错误状态。
7. **核心代码**

[web/src/api/http.ts:42](../Finaltest-phase5b/web/src/api/http.ts#L42)（第 42–52 行）

```ts
  const controller = new AbortController()
  const cancel = () => controller.abort()
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    cancel()
  }, timeout ?? (write ? WRITE_TIMEOUT : READ_TIMEOUT))
  signal?.addEventListener('abort', cancel)
  if (signal?.aborted) cancel()
  let response: Response
  let text: string
```

8. **按执行顺序读代码**

   1. 请求按需要装 Authorization、Content-Type 和写入版本或幂等键。
   2. 合并调用者取消信号与超时。区分网络、超时、HTTP 和响应形状错误，成功体也会走契约校验。
   3. 失败以 code 和 requestId 定位，页面保留可恢复的信息。构建时选择 fixture/live，真实挂载发生错误时显示实际失败。

9. **输入、输出及数据库变化**　成功返回 data 和 requestId。HTTP 状态、应用错误码与请求 ID供联调，读接口无业务库变更。
10. **实现理由**　类型描述编译期约束，运行时检查防止异常 HTML、错版本字段或无效 JSON 被当成业务数据。
11. **现场问答**　服务返回 200 能直接渲染吗？还需验证信封和数据形状，字段类型错误走前端契约错误。
12. **IDE 跳转顺序**　[web/src/api/http.ts:33](../Finaltest-phase5b/web/src/api/http.ts#L33) → [web/src/api/errors.ts:8](../Finaltest-phase5b/web/src/api/errors.ts#L8) → [backend/src/main/java/dev/nexus/web/RequestTrace.java:22](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RequestTrace.java#L22) → [backend/src/main/java/dev/nexus/web/ApiErrors.java:36](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/ApiErrors.java#L36)。

## BS-06 CORS 配置与同源部署

1. **功能与课程评分项**　第二节第 2 项（4）明确要求的跨域与联调。
2. **实际演示操作**　先记录 /nexus/ 与同源 API 的真实请求。用隔离测试记录讲解允许来源携带 Origin 的预检，以及不允许来源或请求头的拒绝。
3. **页面或程序入口**　NexusConfig 的 Spring MVC 配置，Host 预览可用不同本机入口复核反向代理。
4. **HTTP 接口**　OPTIONS /api/v1/** 的实际 WAR 路径带 /nexus。预检请求头示例为 Origin、Access-Control-Request-Method、Access-Control-Request-Headers。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/config/NexusConfig.java:49](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L49)、[backend/src/main/java/dev/nexus/config/NexusConfig.java:61](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L61)、[integration/host-preview/server.mjs:75](../Finaltest-phase5b/integration/host-preview/server.mjs#L75)、[backend/src/main/java/dev/nexus/web/RoleCredentials.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RoleCredentials.java#L38)。
6. **上下游调用关系**　客户端跨 Origin 请求 → Spring MVC 根据配置决定预检与响应头 → 实际请求再经过权限检查。同源候选由 WAR 统一提供入口和 API，前缀代理则在本机转发 API。
7. **核心代码**

[backend/src/main/java/dev/nexus/config/NexusConfig.java:49](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L49)（第 49–59 行）

```java
    public void addCorsMappings(CorsRegistry registry) {
        String setting = environment.getProperty("NEXUS_CORS_ORIGINS", "");
        if (setting.isBlank()) return;
        String[] origins = Arrays.stream(setting.split(",", -1)).map(String::strip)
                .map(NexusConfig::requireOrigin).distinct().toArray(String[]::new);
        registry.addMapping("/api/v1/**").allowedOrigins(origins)
                .allowedMethods("GET", "POST", "PATCH", "DELETE")
                .allowedHeaders("Authorization", "Content-Type", "Idempotency-Key", "If-Match")
                .exposedHeaders("X-Request-Id", "WWW-Authenticate")
                .allowCredentials(false).maxAge(600);
    }
```

8. **按执行顺序读代码**

   1. NEXUS_CORS_ORIGINS 为空时没有该放行映射，配置允许完整的 HTTP(S) 来源。
   2. 校验 scheme、host、port 和多余 URL 部分。按白名单允许 GET、POST、PATCH、DELETE，允许 Authorization、Content-Type、Idempotency-Key、If-Match。
   3. 暴露 X-Request-Id 和 WWW-Authenticate，allowCredentials 为 false，预检可缓存 600 秒。

9. **输入、输出及数据库变化**　输入 Origin 和请求方法/头，输出 CORS 授权头或拒绝结果。预检自身无业务数据变化。
10. **实现理由**　同源交付减少浏览器配置，精确跨域名单适合本机分离式联调。实际身份仍由后端认证。
11. **现场问答**　为什么请求中有 Authorization 且 allowCredentials=false？应用显式发送 bearer，未启用浏览器跨域 Cookie 凭据模式。CORS 针对浏览器来源，角色检查针对请求身份。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/config/NexusConfig.java:49](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L49) → [backend/src/main/java/dev/nexus/config/NexusConfig.java:61](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L61) → [web/src/api/http.ts:33](../Finaltest-phase5b/web/src/api/http.ts#L33) → [backend/src/main/java/dev/nexus/web/RoleCredentials.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/RoleCredentials.java#L38)。
## 证据与自查

- 候选包实测同源资源和深链、独立登录、旧 revision 被拒、手工复核后 revision=3。入库浏览器记录可对照用户角色、状态和库位变化。[候选 Console 日志](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/standalone-ui.txt) · [候选入库浏览器日志](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/inbound-browser.txt)
- CORS 精确源、允许预检、禁止源和头，以及 PageHelper 稳定页、筛选总数、空页和边界的 PASS 来自冻结后端回归。Phase 5-B 历史记录中的 Firefox axe 五次崩溃应单列。[5-A 冻结后端回归](../Finaltest-phase5b/evidence/phase-5a/logs/candidate-phase4.txt) · [5-B 状态](../Finaltest-phase5b/docs/phase5b/STATUS.md)
- 合上手册，自己说出商品页一次筛选经过哪几个对象，指出为什么站在第 3 页改条件应回第 1 页，并用同一条请求说明主查询和库存子查询的分工。
