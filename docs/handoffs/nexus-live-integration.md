# NEXUS 实时项目接入

## 使用入口

用获准的 AIG Owner 登录，打开 Projects → NEXUS 仓储智能调度 → 运行，选择相应课程。首次选课时加载 Vue 工作台，此后在同一个工作台里切换课程，保留当前的 NEXUS 会话和进行中的 Agent 任务。工作台内的导航仍可访问商品、仓库、入库、统计和任务。

- 仓储作业使用操作员创建调拨计划，管理员审批或取消，现有桌面模拟器负责执行、进度和过账。
- SSM 库存业务使用有相应权限的账号管理仓库、商品和入库单。Analytics 支持题目指定的四项统计。入库金额等值遵循原题的“否则”分支，表格同时显示真实等值。
- AI 智能调度用 NEXUS 操作员提交新请求，复核模型结果、工具轨迹与 A* 路线，再决定是否建单。
- 计算机图形学可以旋转、平移、缩放并检查实时三维投影。浏览器使用 Canvas 2D。导出当前 scene/v1 JSON 后，在桌面运行 `Nexus.exe --scene nexus-scene.json` 可用同一份数据进行原生 OpenGL 3.3 渲染。路径预览根据当前任务的服务器路线计算，界面分别标出预览与上报进度。

资产标签包括原生对照帧及帧差数据。文档标签提供四科答辩源码手册、索引和原生实验说明。版本、审核与发布沿用 AIG Registry，NEXUS 的独立运行版本与 Registry 草稿分别管理。

## 架构：本机直连（默认）

NEXUS 的 MySQL、SSM 后端（Tomcat WAR）和 Agent 都运行在使用者自己的电脑上，只监听 `127.0.0.1`。AIG 只托管控制台的静态文件，浏览器加载后直接请求本机后端，不经过 Vercel、服务器桥接或隧道。

```text
浏览器 ──① HTTPS──► www.ai-mdc.com /nexus/*        AIG 登录 + canReadPrivateProject("nexus")，只返回静态文件
   │
   └──② fetch http://127.0.0.1:18080/nexus/api/v1/*  CORS 预检 + Chrome 本地网络访问许可
          使用者电脑：Tomcat 127.0.0.1:18080 ──► MySQL / Agent（均为回环地址）
```

- 智能调度时间线显示本机 LoRA 模型的动作建议、工具结果和容量校验。新请求或修改会清除上一笔计划的自动选中状态。只有目标容量复核通过才能提交新任务。客户端继续读取已有的 model、trace 和 TARGET_CAPACITY 字段，兼容未安装适配器的本地服务。模型、适配器和库存均保留在本机。
- 控制台构建固定存放在 `features/nexus-live/console/files/`，来源与逐文件 SHA-256 记录在 `features/nexus-live/console/manifest.json`：NEXUS 仓库分支 `codex/nexus-lora-planner`，提交 `b57568b63918e4996b19750821dfc7196ff7c31b`（系统 AI 助手：DeepSeek 查询库存、操作员发起调拨提案、审批后自动执行；演示账号一键登录；28×16 仓库布局与 16 个货架库位，路线不穿过其他库位，三维视图和平面图都可点击放置或移除障碍；邮件审批：操作员抄送管理员，管理员回复通过即批准执行，不通过附原因退回整改；新建仓库的库位自动放到平面图上，智能调度可按仓库编号或名称跨仓库调拨；智能调度改用本机 Qwen3.5-9B，按商品目录理解口语化中文指令，支持中文数字、商品中文叫法、“一半/全部”、多轮修改和按授权自动选库位，运行卡片显示中文回复，时间线新增“读取商品目录”和“确认数量”两步；确认入库弹窗写出锁定单价，残留英文提示和“N 的 SKU”直译改为中文，智能调度第二个示例改为可执行的“从 A-01 调 3 件维修包到 R2-1”），构建命令 `NEXUS_API_ORIGIN=http://127.0.0.1:18080 NEXUS_BASE=/nexus/ npm --prefix web run build:direct`。`.gitattributes` 对该目录关闭换行转换，保证字节与清单一致。服务端每次首读文件都校验哈希，不一致则拒绝返回。
- `app/nexus/[...resource]/route.ts` 在直连模式下：每个请求先检查 AIG 登录与 `canReadPrivateProject("nexus")`，否则 404；控制台页面路径返回清单中的 `index.html`，`assets/*` 只返回清单中的文件；`/nexus/api/*` 一律 404，AIG 服务端不处理任何业务请求。
- 项目页和四门课答辩页仍以同源 iframe 嵌入 `/nexus/<模块>`，沿用 `nexus:aig:ready` / `aig:nexus:navigate` 消息切换模块。直连模式下页面先从浏览器探测 `http://127.0.0.1:18080/nexus/api/v1/health`，失败时显示中文引导：运行 `Start-NEXUS.cmd`、在 Chrome/Edge 的“访问本地网络”提示中选择允许、推荐 Chrome/Edge、端口说明；端口有响应但接口不可读时（浏览器无法区分应用未部署与来源被拒），引导打开 `/nexus/api/v1/health` 自查：404 或空白说明 NEXUS 未正常启动，返回状态 JSON 才是来源未放行，再提示配置 `NEXUS_ALLOWED_ORIGINS`。控制台内部的请求失败也会显示 NEXUS 自带的中文引导。
- 端口固定 18080。`NEXUS_API_ORIGIN` 在 NEXUS 构建时编译进脚本，静态文件无法在运行时改端口，因此 AIG 不提供端口设置。启动器默认就是 18080；改过端口的使用者需改回，或直接打开本机 `http://127.0.0.1:<端口>/nexus/`。若以后需要可调端口，需 NEXUS 控制台先支持运行时读取来源，再重新构建并更新清单。

### CSP 与安全头

- `/nexus/*` 控制台文档的强制 CSP：`connect-src 'self' http://127.0.0.1:18080 http://localhost:18080`，其余保持 `default-src 'self'`、`script-src 'self'`、`style-src 'self'`、`object-src 'none'`、`base-uri 'none'`、`form-action 'none'`、`frame-src 'none'`、`frame-ancestors 'self'`。网关模式仍为 `connect-src 'self'`。
- 全站其余页面的 Report-Only CSP 不变。`/projects/nexus`、`/projects/nexus/defense/:course` 与 `/nexus/*` 的 Report-Only CSP 只在 `connect-src` 增加上述两个回环来源（项目页另允许同源 frame），避免本机请求产生误报。`/nexus/*` 的 `X-Frame-Options` 为 `SAMEORIGIN`，全站 `Permissions-Policy` 未限制本地网络访问，同源 iframe 继承页面的许可。
- middleware 只刷新 Supabase 会话、对平台路径要求登录，不改写 `/nexus/*` 响应，不会阻挡控制台或本机请求。

### 安全边界

- AIG 只托管静态文件。库存、任务、模型请求和 NEXUS 令牌只在浏览器与使用者本机之间传输，不经过 Vercel，AIG 看不到也不记录。
- 业务鉴权由 NEXUS 自己负责：每个业务接口要求 `Authorization: Bearer <令牌>`，令牌用本机私有凭据文件中的账号登录获得。AIG 登录只决定谁能加载控制台文件。
- 后端 CORS 白名单 `NEXUS_ALLOWED_ORIGINS` 默认 `https://www.ai-mdc.com,https://ai-mdc.com`，不使用 `*`，不允许携带 Cookie；对预检中的 `Access-Control-Request-Private-Network` 回应许可。其他网站拿不到 CORS 头，无法读取本机响应。
- 后端、MySQL 与 Agent 只监听回环地址，局域网和互联网无法直接访问。
- 已知限制：HTTPS 页面访问 `http://127.0.0.1` 依赖浏览器把回环地址视为可信来源及本地网络访问许可。Chrome/Edge 支持；Safari 等可能拦截。

## 可选模式：服务端网关

只有配置了 `NEXUS_UPSTREAM_ORIGIN` 时启用（生产环境不需要此变量）。此时 `/nexus/*` 由 AIG 服务端转发到该源站，控制台和 API 同源，CSP 为 `connect-src 'self'`，页面不显示本机探测。该值须为 HTTPS origin，或非 Vercel 环境下同机的 HTTP 回环 origin，省略 `/nexus` 路径；配置了但格式无效时返回 503，不会回退到直连。源站应服务带 AIG 模块切换处理的 Phase 5-B Vue live 构建和现有 WAR 网关，且只接入可信的私有源站。

网关模式下每个请求重新检查 AIG 登录会话与 NEXUS 项目读取资格，业务请求另由 NEXUS 验证自己的凭据。AIG Cookie 和上游 Set-Cookie 均不穿过网关。业务响应保留状态码、请求 ID、鉴权挑战与附件头，写入沿用源站的 `If-Match` 和 `Idempotency-Key`。源站不可达时返回 503，来源不符的写入返回 403，越权访问返回 404。

## 更新控制台构建

1. 在 NEXUS 集成工作树确认目标提交且工作区干净。
2. `$env:NEXUS_API_ORIGIN='http://127.0.0.1:18080'; $env:NEXUS_BASE='/nexus/'; npm --prefix web run build:direct`（沙箱阻止在 `.claude` 路径下写文件时，在可写目录构建再复制产物）。
3. 用 `web/dist/direct/` 整体替换 `features/nexus-live/console/files/`，重新生成 `manifest.json` 的提交号和 SHA-256，运行 `features/nexus-live/console.test.ts`。

## 上线步骤

以下每一步都需要 Owner 授权：

1. 推送 `claude/nexus-local-direct-45853e`（基于 `codex/nexus-production-release` 6543550），开 PR 并等待 CI，包括远程浏览器门禁 `tests/e2e/mobile/nexus-registry.spec.ts`。
2. 合并到 `main`，触发 Vercel 生产部署。生产环境无需设置 `NEXUS_UPSTREAM_ORIGIN`；若已设置，删除后才会进入直连模式。
3. 在生产环境打开 Registry 的内部访问、读取和草稿写入开关（由目标环境管理员管理）。
4. 以获准的 Owner 身份创建 `nexus`，保持 PRIVATE。将 [草稿模板](nexus-registry-draft.json) 的两个占位 UUID 换为真实项目 UUID 后经 Registry 保存，核对 Owner 成员关系，随后收回临时的创建资格。草稿模板中“答辩台式机”等文案按需由 Owner 更新。
5. 在使用者电脑运行 NEXUS 集成分支提交 78b2ca9 或之后的发行包（含 CORS 白名单与 PNA 预检），用 Chrome/Edge 打开 https://www.ai-mdc.com/projects/nexus 联调。

回退：设置 `NEXUS_UPSTREAM_ORIGIN` 改用网关模式，或回退本分支提交。Registry 草稿与版本记录由原有生命周期保留。

## 验证与未验证

- 本地验证使用独立的 AIG Supabase 与 NEXUS MySQL，不使用生产 Supabase 或生产迁移。
- 单元测试 `features/nexus-live/console.test.ts` 覆盖构建来源与逐文件哈希、直连 CSP、模式切换、页面与资源映射、权限 404、直连模式下 API 404 及网关配置无效时 503。
- 未执行：本机浏览器验证（Owner 暂停了本机浏览器自动化），包括从 https://www.ai-mdc.com 真实联调、各浏览器本地网络访问提示、同源 iframe 是否需要额外的 `allow` 许可，以及更新后的远程浏览器门禁。
