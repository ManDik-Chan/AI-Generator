# 人工智能应用源码答辩手册

源码行号绑定完整提交 `65079bfc10e6feb185f51fda12d5d92698761af9`。正文源码链接打开同一 Git 仓库的分支工作树 `../Finaltest-phase5b/`，与冻结提交的业务源码一致。下文 HTTP 接口以 `/nexus/api/v1` 为前缀，页面路径以 `/nexus/` 为基础。运行与证据口径见 [全工程源码学习导览](00_全工程源码学习导览.md)。

选题是自然语言驱动的仓储调拨规划。对应原件《人工智能应用》课程大作业考核要求第一、二、四节。第二节 Agent 是示例方向，可对照任务输入、自动走流程、工具、结构化结果、追问、容错和留痕。三组实验是 NEXUS 的验证设计。

## 独立演示路线

1. 以操作员进入专属运行时 /nexus/agent，使用真实 GGUF。给出既有验收用句子 “Transfer 3 units of SKU-001 from A-01 to B-02.”，观察计划字段、工具时间线及浏览器复核。显示本机入口从启动器读取。
2. 问“数量改成 2，其余不变”，检查父 run ID、四字段、重新核验与新 trace。可参照历史验收配方中的追问原句。再试缺目标的独立请求，记录需要补充信息或拒绝结果。
3. 先导出 trace 并对照任务列表。通过 PlanReview 复核后，手动确认一次，看到 PLANNED 任务。审批和模拟执行另有分别授权的步骤。
4. 打开冻结 benchmark 中两个保留失败样本和已有网关日志。候选包真实模型验收与此前全量对照实验分开呈现。
## AI-01 本地模型加载、Prompt 与参数

1. **功能与课程评分项**　原件第一节实际问题及 Agent 方向，第二节任务输入和结构化输出。
2. **实际演示操作**　指出模型文件与哈希，发起第一次计划，查看运行卡模型名。配合 benchmark 的 parameters 指认实测推理配置。
3. **页面或程序入口**　[agent/server.mjs:130](../Finaltest-phase5b/agent/server.mjs#L130) 创建本机 Worker，[agent/model.mjs:22](../Finaltest-phase5b/agent/model.mjs#L22) 装载模型。
4. **HTTP 接口**　规划入口 POST /agent/runs。模型通过本地 node-llama-cpp 调用。
5. **完整相对路径、符号与行号**　[agent/model.mjs:5](../Finaltest-phase5b/agent/model.mjs#L5)、[agent/model.mjs:15](../Finaltest-phase5b/agent/model.mjs#L15)、[agent/model.mjs:34](../Finaltest-phase5b/agent/model.mjs#L34)、[agent/model.mjs:52](../Finaltest-phase5b/agent/model.mjs#L52)。
6. **上下游调用关系**　main → loadNativeModel → getLlama、loadModel、createContext → decide → complete → 结构化决策 → runPlanner。
7. **核心代码**

[agent/model.mjs:52](../Finaltest-phase5b/agent/model.mjs#L52)（第 52–65 行）

```javascript
        async decide(actions, prompt, signal) {
            const key = actions.join(',');
            let grammar = grammars.get(key);
            if (!grammar) {
                grammar = await llama.createGrammarForJsonSchema({
                    type: 'object',
                    properties: { action: { enum: actions }, ...args },
                    required: ['action', ...Object.keys(args)],
                    additionalProperties: false
                });
                grammars.set(key, grammar);
            }
            return complete(SYSTEM_PROMPT, prompt, grammar, signal, 200);
        }
```

8. **按执行顺序读代码**

   1. NEXUS_MODEL_FILE 指向本机 GGUF，NEXUS_MODEL_GPU 选择 auto/vulkan/cuda/cpu，cpu 转为 getLlama 的 gpu=false。
   2. 一个 4096 token 上下文和一条 sequence 分次建立 LlamaChatSession，finally 释放 chat session 并保留 sequence。temperature=0，抽取最多 200 tokens，无工具直接生成最多 360。
   3. 固定 Prompt 将用户消息当数据，规定申明或修订、澄清、拒绝，JSON grammar 限定动作、必要字段、长度、整数范围并禁止额外字段。

9. **输入、输出及数据库变化**　输入路径、GPU 配置、用户文字及可选已验证计划，输出 action 与四字段。模型加载与抽取无业务库写入。
10. **实现理由**　grammar 约束输出形状，源文字和业务规则仍由 planner 检查。单 sequence 配合 Worker 单运行控制资源。
11. **现场问答**　temperature=0 能消除意图错误吗？只能约束采样策略，模型仍会把合法追问判为 refuse，留出集有两个实例。
12. **IDE 跳转顺序**　[agent/server.mjs:130](../Finaltest-phase5b/agent/server.mjs#L130) → [agent/model.mjs:22](../Finaltest-phase5b/agent/model.mjs#L22) → [agent/model.mjs:5](../Finaltest-phase5b/agent/model.mjs#L5) → [agent/model.mjs:52](../Finaltest-phase5b/agent/model.mjs#L52)。

## AI-02 Agent 入口、受限工具编排与参数校验

1. **功能与课程评分项**　示例方案的自动处理、工具调用和结构化计划。
2. **实际演示操作**　发送记录中的有效调拨，用时间线展开 verify_requested_fields 与三次工具，读出源、目标、商品和数量。
3. **页面或程序入口**　/nexus/agent → AgentView.send → createAgentDesk.begin。
4. **HTTP 接口**　POST /agent/runs，GET /agent/runs/{id}。Worker 的业务工具打 GET /inventory、GET /scene、POST /route-preview。
5. **完整相对路径、符号与行号**　[web/src/features/agent/AgentView.vue:38](../Finaltest-phase5b/web/src/features/agent/AgentView.vue#L38)、[web/src/features/agent/desk.ts:96](../Finaltest-phase5b/web/src/features/agent/desk.ts#L96)、[backend/src/main/java/dev/nexus/web/AgentProxyController.java:74](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/AgentProxyController.java#L74)、[agent/server.mjs:42](../Finaltest-phase5b/agent/server.mjs#L42)、[agent/planner.mjs:179](../Finaltest-phase5b/agent/planner.mjs#L179)、[agent/planner.mjs:19](../Finaltest-phase5b/agent/planner.mjs#L19)。
6. **上下游调用关系**　Vue → Java 同源代理授权和转发 → Node 创建 run → 模型决策 → 规则核对 → 只读工具 → 本地验证结构化计划。
7. **核心代码**

[agent/planner.mjs:200](../Finaltest-phase5b/agent/planner.mjs#L200)（第 200–209 行）

```javascript
        const suffix = '?pageSize=100&productId=' + encodeURIComponent(input.productId);
        const data = await callWithRetry(() => warehouse('/inventory' + suffix, { signal }), trace,
            'tool', 'query_inventory', signal, { input });
        if (data.total > 100) throw new PlanError('INVENTORY_SCOPE_LIMIT');
        if (input.sourceLocationId === input.targetLocationId) throw new PlanError('SAME_LOCATION');
        const stock = data.items.find(row => row.locationId === input.sourceLocationId && row.productId === input.productId);
        if (!stock || stock.available < input.quantity) throw new PlanError('INSUFFICIENT_STOCK');
        const scene = await callWithRetry(() => warehouse('/scene', { signal }), trace, 'tool', 'get_scene', signal);
        const preview = await callWithRetry(() => warehouse('/route-preview', { body: input, signal }), trace,
            'tool', 'plan_route', signal, { input });
```

8. **按执行顺序读代码**

   1. resolveInput 根据方向标签、箭头、SKU 和显式数量核对模型字段。ID 有正则与长度限制，数量必须为 1 到 10^9 的整数。
   2. 查库存、限制查询范围，拒绝同位置和不足。然后读场景并调用后端路线预览。
   3. validateRoute 检查预览输入、schema、端点、场景障碍和路径，只在核验成功后返回 planned。

9. **输入、输出及数据库变化**　输入自然语言与 bearer，先返回 runId，轮询输出 planned、needs_input、rejected 或 failed，附 code、plan 和 trace。规划阶段业务表校验和实测一致。
10. **实现理由**　模型决定受限的结构化动作，程序在当前结果允许时自行推进。成功路径固定为库存→场景→路线，工具集合及 HTTP 路径由代码定义。
11. **现场问答**　工具顺序是谁选的？模型提出进入规划、澄清或拒绝，显式文本规则可校对或补正提取。成功分支的三步顺序、停止条件与重试由程序约束，课程示例中的任意工具顺序不是这个实现的能力。
12. **IDE 跳转顺序**　[web/src/features/agent/desk.ts:96](../Finaltest-phase5b/web/src/features/agent/desk.ts#L96) → [backend/src/main/java/dev/nexus/web/AgentProxyController.java:74](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/AgentProxyController.java#L74) → [agent/server.mjs:49](../Finaltest-phase5b/agent/server.mjs#L49) → [agent/planner.mjs:134](../Finaltest-phase5b/agent/planner.mjs#L134) → [agent/planner.mjs:179](../Finaltest-phase5b/agent/planner.mjs#L179)。

## AI-03 追问、上下文继承与 Trace

1. **功能与课程评分项**　第二节示例的记忆、追问、过程可见和留痕。
2. **实际演示操作**　成功 run 后在该卡片追问数量，比较 parentRunId、结果字段和工具时间线，导出 JSON 并用本地文件作为记录查看。
3. **页面或程序入口**　AgentView 的 startReply、exportRun 和 openRecord，桌面界面按用户工作区维护交换。
4. **HTTP 接口**　POST /agent/runs/{id}/follow-up、GET /agent/runs/{id}、GET /agent/runs/{id}/trace。
5. **完整相对路径、符号与行号**　[web/src/features/agent/AgentView.vue:49](../Finaltest-phase5b/web/src/features/agent/AgentView.vue#L49)、[web/src/features/agent/AgentView.vue:56](../Finaltest-phase5b/web/src/features/agent/AgentView.vue#L56)、[web/src/features/agent/desk.ts:143](../Finaltest-phase5b/web/src/features/agent/desk.ts#L143)、[agent/server.mjs:73](../Finaltest-phase5b/agent/server.mjs#L73)、[agent/planner.mjs:95](../Finaltest-phase5b/agent/planner.mjs#L95)、[agent/planner.mjs:134](../Finaltest-phase5b/agent/planner.mjs#L134)。
6. **上下游调用关系**　旧 run → 同会话与结束状态检查 → 传已验证计划或澄清文字 → 重新抽取并核验 → 快照及导出。
7. **核心代码**

[agent/server.mjs:60](../Finaltest-phase5b/agent/server.mjs#L60)（第 60–68 行）

```javascript
        const requestMessage = prior && !prior.run.result.plan
            ? ('Previous clarification request: ' + prior.run.message + '\nCurrent request: ' + message).slice(-1600)
            : message;
        runPlanner({ model, warehouse: warehouseClient(warehouseBase, token), message: requestMessage,
            previousPlan: prior?.run.result.plan, trace }).then(result => { run.result = result; }).catch(() => {
            run.result = { status: 'failed', plan: null, code: 'INTERNAL_ERROR' };
        }).finally(() => {
            run.finishedAt = Date.now();
            active = false;
```

8. **按执行顺序读代码**

   1. Node 用 bearer 的 SHA-256 作为运行归属，同账号重新登录后是另一会话。已完成父 run 才能追问。
   2. 上轮已有计划时只继承校验过的字段，本轮显式改动优先。上轮没有计划时，拼接有长度上限的前后问题用于澄清。
   3. append 记录 sequence、kind、name、durationMs、attempt、状态和必要字段。snapshot 返回模型、父 ID、计划与 trace，导出按 JSON 下载。

9. **输入、输出及数据库变化**　输入父 run ID、当前文本与会话。输出新 run、plan 或错误和 trace。run Map 进程内保存，完成记录可访问约 30 分钟，数据库无新增 Agent 对话表。
10. **实现理由**　限定会话和上下文长度减少跨用户串单，将来复现依靠显式导出文件和脱敏实验记录。
11. **现场问答**　何时算“记住”？能从指定父 run 取得已验证字段并再次核验就属于继承。回放仅读，重启后旧 run 不在服务内存。
12. **IDE 跳转顺序**　[web/src/features/agent/AgentView.vue:49](../Finaltest-phase5b/web/src/features/agent/AgentView.vue#L49) → [agent/server.mjs:105](../Finaltest-phase5b/agent/server.mjs#L105) → [agent/server.mjs:49](../Finaltest-phase5b/agent/server.mjs#L49) → [agent/planner.mjs:134](../Finaltest-phase5b/agent/planner.mjs#L134) → [agent/planner.mjs:95](../Finaltest-phase5b/agent/planner.mjs#L95) → [agent/server.mjs:73](../Finaltest-phase5b/agent/server.mjs#L73)。

## AI-04 A* 网格最短路和路线验真

1. **功能与课程评分项**　结构化方案、实际工具调用与设计依据。
2. **实际演示操作**　用有效请求展示 A_STAR、路径节点和 steps。用历史封闭目标样本查看 ROUTE_UNREACHABLE。
3. **页面或程序入口**　Java NexusController.preview 提供路线预览，Node 通过 plan_route 调它。
4. **HTTP 接口**　POST /route-preview，场景配合 GET /scene，库存配合 GET /inventory。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/NexusController.java:108](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/NexusController.java#L108)、[backend/src/main/java/dev/nexus/service/TaskService.java:94](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/TaskService.java#L94)、[backend/src/main/java/dev/nexus/service/TaskService.java:111](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/TaskService.java#L111)、[backend/src/main/java/dev/nexus/scene/Grid.java:8](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/Grid.java#L8)、[backend/src/main/java/dev/nexus/scene/RoutePlanner.java:18](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/RoutePlanner.java#L18)、[backend/src/main/java/dev/nexus/scene/SceneService.java:72](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/SceneService.java#L72)、[agent/planner.mjs:28](../Finaltest-phase5b/agent/planner.mjs#L28)。
6. **上下游调用关系**　Java 读仓位与库存、目标容量 → 加载 Grid → RoutePlanner.aStar → Java 路径校验 → 返回给 Node → 工具端 validateRoute。
7. **核心代码**

[backend/src/main/java/dev/nexus/scene/RoutePlanner.java:43](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/RoutePlanner.java#L43)（第 43–50 行）

```java
            for (Cell neighbor : cell.neighbors()) {
                int nextCost = current.cost() + 1;
                if (grid.walkable(neighbor) && nextCost < costs[neighbor.row()][neighbor.column()]) {
                    costs[neighbor.row()][neighbor.column()] = nextCost;
                    parents[neighbor.row()][neighbor.column()] = cell;
                    frontier.add(new Candidate(neighbor, nextCost, neighbor.distanceTo(goal), order++));
                }
            }
```

8. **按执行顺序读代码**

   1. 候选节点优先级 f=g+h，g 为已走步数，h 为到目标的曼哈顿距离。四邻接单位步中 h 不高估，平分时用 h 与插入序号排序。
   2. 每次放松更低代价，更新 parents，弹出过时的较大代价候选时跳过。到终点后逆向回溯并反转，队列空则无路。
   3. Java 与 Node 检查边界、障碍、端点和相邻格，BFS 作为同图最短步数对照。网页与原生平滑显示另有实现。

9. **输入、输出及数据库变化**　输入仓位、商品、数量和场景障碍，输出 path 和 steps。路线预览是使用 POST 载 JSON 的只读事务。
10. **实现理由**　业务可达性和最短路由由确定性代码计算，可用已知图和 BFS 复查。Agent 从模型中提取意图并解释计划。
11. **现场问答**　为什么用曼哈顿距离？四邻接每步最多改变一个轴的一格。若边权或可走方向变化，启发式与最短性条件需重新核对。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/scene/Grid.java:16](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/Grid.java#L16) → [backend/src/main/java/dev/nexus/scene/RoutePlanner.java:18](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/RoutePlanner.java#L18) → [backend/src/main/java/dev/nexus/scene/RoutePlanner.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/scene/RoutePlanner.java#L55) → [agent/planner.mjs:28](../Finaltest-phase5b/agent/planner.mjs#L28)。

## AI-05 异常重试、权限和安全终止

1. **功能与课程评分项**　示例方案的容错与异常留痕。
2. **实际演示操作**　看冻结 trace 中一次库存工具失败后第二次成功，与连续失败安全结束对比。用候选网关日志找无模型 503、坏上游 502 和超时 504。
3. **页面或程序入口**　Agent 工作台错误卡和 Worker / Java 网关。
4. **HTTP 接口**　GET /agent/runs/{id} 返回已完成的错误结果。服务级失败可能直接是 429、502、503、504 等 HTTP 状态。
5. **完整相对路径、符号与行号**　[agent/planner.mjs:75](../Finaltest-phase5b/agent/planner.mjs#L75)、[agent/planner.mjs:99](../Finaltest-phase5b/agent/planner.mjs#L99)、[agent/planner.mjs:179](../Finaltest-phase5b/agent/planner.mjs#L179)、[agent/server.mjs:53](../Finaltest-phase5b/agent/server.mjs#L53)、[backend/src/main/java/dev/nexus/web/AgentProxyController.java:74](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/AgentProxyController.java#L74)。
6. **上下游调用关系**　模型和只读工具都以同一重试包装运行。Java 网关限制上游、超时和响应，Node 重新验证操作员会话且每轮仅启动一个活跃规划。
7. **核心代码**

[agent/planner.mjs:108](../Finaltest-phase5b/agent/planner.mjs#L108)（第 108–112 行）

```javascript
            const retryable = !(error instanceof PlanError) || error.retryable;
            const code = signal.aborted ? 'RUN_TIMEOUT' : (error.code || 'MODEL_UNAVAILABLE');
            append(trace, kind, name, start, { attempt, outcome: 'error', code, ...metadata });
            if (attempt === 2 || !retryable || signal.aborted) throw new PlanError(code);
            await delay(120, undefined, { signal });
```

8. **按执行顺序读代码**

   1. 整轮使用 45 秒预算，单次仓库工具最长约 5 秒。可重试的工具网络/5xx 或模型异常最多两次，间隔 120 ms。
   2. 不足、无路、越界等业务失败走明确 code，持续故障停止并返回 plan:null。
   3. 服务端仅接本机上游；过期、撤销会话以及跨会话访问不能继续使用对应 run。

9. **输入、输出及数据库变化**　故障输入从隔离评测工具产生，输出 Trace 和状态。规划的失败路径无写库存或建单。
10. **实现理由**　用有界重试恢复瞬态故障，持续故障可在相同证据格式下定位和安全结束。
11. **现场问答**　HTTP 200 的 run 里出现 failed 正常吗？查询 run 对象成功，run 的业务状态仍可失败。HTTP 502/503/504 对应网关层错误。
12. **IDE 跳转顺序**　[agent/planner.mjs:75](../Finaltest-phase5b/agent/planner.mjs#L75) → [agent/planner.mjs:99](../Finaltest-phase5b/agent/planner.mjs#L99) → [agent/planner.mjs:221](../Finaltest-phase5b/agent/planner.mjs#L221) → [backend/src/main/java/dev/nexus/web/AgentProxyController.java:141](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/AgentProxyController.java#L141)。

## AI-06 浏览器复核、人工确认和幂等建单

1. **功能与课程评分项**　本项目设计选择，对应安全、可验证的结构化结果及答辩演示。
2. **实际演示操作**　浏览器展示计划后先确认 Tasks 中没有新单，再显示本地复核结果和确认对话框。点击一次 Create，核对一条 PLANNED。丢响应场景使用已有日志对照。
3. **页面或程序入口**　PlanReview，随后跳转 TaskView。
4. **HTTP 接口**　GET /inventory 和 GET /scene 用于复核，POST /tasks 带 Idempotency-Key。
5. **完整相对路径、符号与行号**　[web/src/features/agent/verify.ts:17](../Finaltest-phase5b/web/src/features/agent/verify.ts#L17)、[web/src/features/agent/PlanReview.vue:42](../Finaltest-phase5b/web/src/features/agent/PlanReview.vue#L42)、[web/src/features/tasks/plan.ts:42](../Finaltest-phase5b/web/src/features/tasks/plan.ts#L42)、[web/src/api/submission.ts:26](../Finaltest-phase5b/web/src/api/submission.ts#L26)、[backend/src/main/java/dev/nexus/web/NexusController.java:102](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/NexusController.java#L102)、[backend/src/main/java/dev/nexus/service/TaskService.java:219](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/TaskService.java#L219)。
6. **上下游调用关系**　planInput 提取必要字段 → 对话框确认 → planner.submit → createSubmission → NexusController.create → TaskService.create/once/plan → Mapper。
7. **核心代码**

[web/src/features/agent/PlanReview.vue:27](../Finaltest-phase5b/web/src/features/agent/PlanReview.vue#L27)（第 27–30 行）

```ts
const canCreate = computed(() => props.source !== 'replay' && can(session.role.value, 'createTask'))

const confirming = shallowRef(false)
const created = shallowRef<Task | null>(null)
```

8. **按执行顺序读代码**

   1. 复核真实场景与库存状态。回放来源在 canCreate 检查中禁建单。
   2. 用户确认后才 POST /tasks，服务端重新计算约束及路线，并以账户主体与键绑定的响应快照处理同键重试。
   3. 创建态为 PLANNED，后续由管理员审批和模拟器命令推进。

9. **输入、输出及数据库变化**　输入确认的四字段和幂等键，输出任务记录。TaskService 写 transport_tasks、idempotency_records 和成功审计，PLANNED 时在手量及预留不变。
10. **实现理由**　让建议与执行权限分离。服务端最终校验避免采信陈旧的浏览器或 Agent 结果。
11. **现场问答**　响应抖动会建两单吗？未知结果用原键重试，同主体同内容返回原结果。换了请求内容而重用该键会冲突。
12. **IDE 跳转顺序**　[web/src/features/agent/PlanReview.vue:42](../Finaltest-phase5b/web/src/features/agent/PlanReview.vue#L42) → [web/src/api/submission.ts:26](../Finaltest-phase5b/web/src/api/submission.ts#L26) → [backend/src/main/java/dev/nexus/web/NexusController.java:102](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/NexusController.java#L102) → [backend/src/main/java/dev/nexus/service/TaskService.java:219](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/TaskService.java#L219) → [backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:89](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L89)。

## AI-07 三组对照、原始集和独立留出集

1. **功能与课程评分项**　原件第四节实现细节和实验报告要求，项目用等条件比较验证。
2. **实际演示操作**　现场打开逐题记录并筛选两个保留失败，再用 benchmark.mjs 的 score 和分组循环解释通过率。无需临时重跑历史评测。
3. **页面或程序入口**　agent/benchmark.mjs 的脚本顶层，数据来自 benchmark-cases.mjs 与 holdout-cases.mjs。
4. **HTTP 接口**　工具两组调用库存、场景和预览 HTTP。无工具模型仅用本地推理。
5. **完整相对路径、符号与行号**　[agent/benchmark-cases.mjs:8](../Finaltest-phase5b/agent/benchmark-cases.mjs#L8)、[agent/holdout-cases.mjs:7](../Finaltest-phase5b/agent/holdout-cases.mjs#L7)、[agent/benchmark.mjs:97](../Finaltest-phase5b/agent/benchmark.mjs#L97)、[agent/benchmark.mjs:144](../Finaltest-phase5b/agent/benchmark.mjs#L144)、[agent/benchmark.mjs:166](../Finaltest-phase5b/agent/benchmark.mjs#L166)、[agent/benchmark.mjs:212](../Finaltest-phase5b/agent/benchmark.mjs#L212)。
6. **上下游调用关系**　用隔离夹具校验题目预期与最短长度 → 每题轮换三组顺序 → 任务结果与工具轨迹双评判 → JSON 写逐题及汇总指标。
7. **核心代码**

[agent/benchmark.mjs:194](../Finaltest-phase5b/agent/benchmark.mjs#L194)（第 194–202 行）

```javascript
                const toolFlow = arm === 'noTools' ? null : validToolFlow(item, traces[arm]);
                const correct = score(result, item.expected, shortest);
                const pass = toolFlow !== false && correct;
                const failureReason = pass ? null : (!correct
                    ? (result.code ? 'INSTEAD_RETURNED_' + result.code : 'EXPECTED_OUTCOME_OR_ROUTE_MISMATCH')
                    : 'REQUIRED_TOOL_FLOW_MISMATCH');
                results[arm] = {
                    ...result, pass, failureReason, toolFlow, elapsedMs: Math.round(performance.now() - start)
                };
```

8. **按执行顺序读代码**

   1. 自主组用真实工具和显式文本校验、修订规则。固定组仍用同模型和同一组工具，fixed=true 改用较窄的模型参数继承分支。
   2. 无工具组用同一 GGUF 和无工具 Prompt，基于当前请求和可选父计划直接生成结构化结论，无法实时查询仓库或观察注入故障。
   3. 正向需字段、状态和最短路满足判分；负向按精确状态和错误码评判，工具组还需符合各类样本的调用或终止轨迹。

9. **输入、输出及数据库变化**　输入 60 原始、24 独立留出题以及冻结模型/夹具，输出 pass、耗时、失败码、结果和 trace。评测工具路径只读。
10. **实现理由**　留出集使验证超出原有表述。固定组与自主组还改变了解析及确定性校验，差异不能只归因于工具调用的自由度。
11. **现场问答**　怎样证明 0/60 并非随机猜的？打开 datasets.original 查看每题的预期和 noTools 的实际结果，统计对照 JSON 的 pass 字段。
12. **IDE 跳转顺序**　[agent/benchmark.mjs:50](../Finaltest-phase5b/agent/benchmark.mjs#L50) → [agent/benchmark.mjs:97](../Finaltest-phase5b/agent/benchmark.mjs#L97) → [agent/benchmark.mjs:144](../Finaltest-phase5b/agent/benchmark.mjs#L144) → [agent/benchmark.mjs:212](../Finaltest-phase5b/agent/benchmark.mjs#L212)。
## 冻结实验实际结果

全量成绩来自 Phase 4 冻结提交 ffd1d541c768180213e99a470d56fb1e6ff77d3d、契约 1.2.1、真实 Qwen2-7B-Instruct Q4_K_M GGUF。在 Windows x64、Node v22.23.1、RTX 5070 Ti（驱动 621.24）、Vulkan 29 GPU layers 上记录。模型 SHA-256 为 ed93dfc426f926451fa3ec7f996a787a31cfd97e55d7769568fbffc2d69861c2。源码行号仍使用 Phase 5-B 固定提交。[逐题 JSON](../Finaltest-phase5b/evidence/phase-4/agent-benchmark.json) · [评测日志](../Finaltest-phase5b/evidence/phase-4/logs/agent-benchmark.txt)

| 数据集 | 组别 | 通过 | 平均 / P95（ms） | 正确工具流 / 工具尝试 | 瞬态恢复 / 持续安全结束 |
| --- | --- | ---: | ---: | ---: | ---: |
| 原始 | 自主 Agent | 60/60 | 1275 / 1379 | 60 / 143 | 6 / 4 |
| 原始 | 固定工作流 | 56/60 | 1250 / 1445 | 57 / 146 | 6 / 4 |
| 原始 | 无工具同模型 | 0/60 | 1589 / 5134 | — / 0 | 0 / 0 |
| 留出 | 自主 Agent | 22/24 | 1171 / 1316 | 22 / 48 | 2 / 2 |
| 留出 | 固定工作流 | 20/24 | 1149 / 1317 | 21 / 52 | 2 / 2 |
| 留出 | 无工具同模型 | 1/24 | 2626 / 4880 | — / 0 | 0 / 0 |

| 数据集 | 正常 | 歧义 | 库存/容量 | 不可达 | 故障注入 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 原始 | 20 | 10 | 10 | 10 | 10 |
| 留出 | 9 | 5 | 3 | 3 | 4 |

| 数据集和样本 | 期望 | 实际与 Trace |
| --- | --- | --- |
| 留出 normal-6 | 保持原地点与商品，数量改 4，应返回六步可行路线 | OUT_OF_SCOPE，1135 ms，出现 model decision 与 verify_requested_fields，零工具调用 |
| 留出 stockOrCapacity-3 | 只改数量到 9，应由库存检查返回 INSUFFICIENT_STOCK | OUT_OF_SCOPE，1178 ms，出现 model decision 与 verify_requested_fields，零工具调用 |
| 原始固定组 normal-16 | 保持地点和数量，替换商品后仍应规划 | OUT_OF_SCOPE |
| 原始固定组 ambiguity-10 | 需澄清 | 返回计划，违背预期 |
| 原始固定组 stockOrCapacity-7 | 库存不足 | 返回计划，违背预期 |

原始集从 Phase 3 的 53/60 到 Phase 4 的 60/60。Phase 3 历史七个失败的直接现象包括两位数读错、抽取多语请求失败、继承量/仓位错误及核验后再次拒绝。分阶段变化、留出失败与限制见 [历史失败分析](../Finaltest-phase5b/evidence/phase-4/agent-analysis.md) · [Phase 3 冻结评测](../Finaltest-phase5b/evidence/phase-3/agent-benchmark.json)。

留出题在 Phase 4 跑分前写入，表述和数值有变化并沿用同一合成仓库，设计与评测由项目团队完成。单个模型、单次冻结环境、单一业务场景限制了泛化推断。无工具组没有实时库存和故障信息。平均/P95 只描述历史机器与该套题。Phase 5-B 候选的真实模型、全表校验和、追问、会话隔离、人工确认和同键重试有专项日志。[候选 Agent API](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/agent-api.txt) · [候选浏览器](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/agent-browser.txt) · [候选网关](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/gateway.txt)
