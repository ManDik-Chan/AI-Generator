# NEXUS 实时项目接入

## 使用入口

用获准的 AIG Owner 登录，打开 Projects → NEXUS 仓储智能调度 → 运行，选择相应课程。首次选课时加载 Vue 工作台，此后在同一个工作台里切换课程，保留当前的 NEXUS 会话和进行中的 Agent 任务。工作台内的导航仍可访问商品、仓库、入库、统计和任务。

- 仓储作业使用操作员创建调拨计划，管理员审批或取消，现有桌面模拟器负责执行、进度和过账。
- SSM 库存业务使用有相应权限的账号管理仓库、商品和入库单。Analytics 支持题目指定的四项统计。入库金额等值遵循原题的“否则”分支，表格同时显示真实等值。
- AI 智能调度用 NEXUS 操作员提交新请求，复核模型结果、工具轨迹与 A* 路线，再决定是否建单。
- 计算机图形学可以旋转、平移、缩放并检查实时三维投影。浏览器使用 Canvas 2D。导出当前 scene/v1 JSON 后，在桌面运行 `Nexus.exe --scene nexus-scene.json` 可用同一份数据进行原生 OpenGL 3.3 渲染。路径预览根据当前任务的服务器路线计算，界面分别标出预览与上报进度。

资产标签包括原生对照帧及帧差数据。文档标签提供四科答辩源码手册、索引和原生实验说明。版本、审核与发布沿用 AIG Registry，NEXUS 的独立运行版本与 Registry 草稿分别管理。

## 运行配置与权限

AIG 服务端使用 `NEXUS_UPSTREAM_ORIGIN` 指向可达的固定运行源站。该值是一个 HTTPS origin，或同机的 HTTP 回环 origin，省略 `/nexus` 路径。源站应服务带 AIG 模块切换处理的 Phase 5-B Vue 构建和现有 WAR 网关，且只接入可信的私有源站。AIG 和同源工作台共享浏览器信任边界。

同机接入可用已有的 NEXUS Phase 5-B 本地入口。先启动已验证的 WAR 和本机模型，再以 `NEXUS_BASE=/nexus/` 构建 `web`，运行 `node integration/host-preview/server.mjs --upstream <WAR origin> --console web/dist/live --port <回环端口>`。将此回环端口作为 AIG 上游。也可以直接指向已包含该 Vue 构建的 WAR。独立的 Agent、模型和 MySQL 继续由 NEXUS 主机管理，浏览器通过原有 WAR 网关访问 Agent。

Registry 使用现有的内部访问、读取和草稿写入开关。以获准的 Owner 身份创建 `nexus`，保持 PRIVATE。将 [草稿模板](nexus-registry-draft.json) 的两个占位 UUID 换为真实项目 UUID 后，经 Registry 保存。核对该项目的有效 Owner 成员关系，随后收回临时的创建资格。开关和账号资格由目标环境管理员管理。

每个运行和证据请求都重新检查 AIG 的真实登录会话、READ_DRAFT 资格及 NEXUS 的有效成员身份。业务请求另由 NEXUS 验证自己的操作员、管理员或模拟器凭据。AIG Cookie 和上游 Set-Cookie 均不穿过网关。业务响应保留状态码、请求 ID、鉴权挑战与附件头，写入沿用源站的 `If-Match` 和 `Idempotency-Key`。源站不可达时网关返回 503，来源不符的写入返回 403，越权的资源访问返回 404。

本地验证使用独立的 AIG Supabase 与 NEXUS MySQL。远程验收需在获准的私有环境配置实际 Owner、启用 Registry 并确认 AIG 到桌面运行源可达。功能回退可切回原私有提交，或移除运行源配置。Registry 草稿与版本记录由原有生命周期保留。
