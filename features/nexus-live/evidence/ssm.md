# SSM 软件框架技术源码答辩手册

源码行号绑定完整提交 `65079bfc10e6feb185f51fda12d5d92698761af9`。正文源码链接打开同一 Git 仓库的分支工作树 `../Finaltest-phase5b/`，与冻结提交的业务源码一致。下文 HTTP 接口以 `/nexus/api/v1` 为前缀，页面路径以 `/nexus/` 为基础。运行与证据口径见 [全工程源码学习导览](00_全工程源码学习导览.md)。

## 项目 9 独立演示

原件《24计算机〈软件框架技术〉大作业要求与安排》的“项目9 库存管理（1–2人）”要求三个基础业务关系、逐关系增删改查，以及四项统计。打开候选包的本机 Console，沿 Warehouses → Products → Inbound → Inventory → Analytics 演示。用专属测试数据，先新建两种空目录记录演示归档，再用已配置好货位的活动仓做入库与冲销。准备操作员和管理员两种会话。Analytics 页面可展示全仓及单仓指标，原题指定的第四项中文文案走单独展示配方和既有输出。

| 原题关系与字段 | 实际关系 | 答辩可回查的数据 |
| --- | --- | --- |
| 仓库编号、名称、四种类型、库存金额 | warehouses 主表，warehouse_settings 保存 kind 和 archived，locations 归属仓库 | [backend/sql/001-schema.sql:1](../Finaltest-phase5b/backend/sql/001-schema.sql#L1)，[backend/sql/004-catalog.sql:1](../Finaltest-phase5b/backend/sql/004-catalog.sql#L1)，[backend/sql/006-warehouse-kinds.sql:5](../Finaltest-phase5b/backend/sql/006-warehouse-kinds.sql#L5) |
| 物品编号、名称、单位、仓库、数量、计划单价 | products 与 product_settings 一对一，inventory 经 location_id 连接仓库，复合主键 location_id/product_id | [backend/sql/001-schema.sql:13](../Finaltest-phase5b/backend/sql/001-schema.sql#L13)、[backend/sql/001-schema.sql:18](../Finaltest-phase5b/backend/sql/001-schema.sql#L18)、[backend/sql/004-catalog.sql:8](../Finaltest-phase5b/backend/sql/004-catalog.sql#L8) |
| 入库单编号、日期、仓库、物品、数量 | inbound_records 指向 locations 和 products，仓库经库位取得。另有状态、确认单价快照、创建者、终结者、冲销原因与版本 | [backend/sql/004-catalog.sql:16](../Finaltest-phase5b/backend/sql/004-catalog.sql#L16)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:113](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L113)、[backend/sql/007-catalog-revisions.sql:21](../Finaltest-phase5b/backend/sql/007-catalog-revisions.sql#L21) |

四类仓库对应 RAW_MATERIAL（原材料）、SEMI_FINISHED（半成品）、FINISHED_GOODS（成品）、AUXILIARY_MATERIAL（辅助材料）。系统兼容原有通用类别。库存金额随在手量和计划单价算出，既有确认入库金额沿用快照。原件按关系描述字段，实现通过主键、外键和联接提供等价业务视图。
## SSM-01 Spring、Spring MVC、MyBatis 与事务入口

1. **功能与课程评分项**　原件经典 SSM 和基表业务，解释三层框架如何连接。
2. **实际演示操作**　打开 Java 入口及 POM，从 GET /products 在 Controller、Service、Mapper 各设跳转点。指出共享 DataSource 和 SQL 路径。
3. **页面或程序入口**　Tomcat 9 载入 nexus.war，NexusInitializer 以 Java 配置注册 DispatcherServlet。
4. **HTTP 接口**　GET /products 适合作为读路径。入库确认 POST /stock-records/{id}/confirm 适合作为事务例子。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/config/NexusInitializer.java:8](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusInitializer.java#L8)、[backend/src/main/java/dev/nexus/config/NexusConfig.java:31](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L31)、[backend/src/main/java/dev/nexus/config/NexusConfig.java:75](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L75)、[backend/src/main/java/dev/nexus/config/NexusConfig.java:89](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L89)、[backend/src/main/java/dev/nexus/config/NexusConfig.java:106](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L106)、[backend/pom.xml:9](../Finaltest-phase5b/backend/pom.xml#L9)。
6. **上下游调用关系**　浏览器 → DispatcherServlet → Controller → 受 Spring 容器管理的 Service 与事务代理 → MyBatis Mapper 代理 → JDBC/Hikari → MySQL。
7. **核心代码**

[backend/src/main/java/dev/nexus/config/NexusConfig.java:89](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L89)（第 89–102 行）

```java
    public SqlSessionFactory sqlSessionFactory(DataSource dataSource) throws Exception {
        var factory = new SqlSessionFactoryBean();
        factory.setDataSource(dataSource);
        factory.setMapperLocations(new PathMatchingResourcePatternResolver().getResources("classpath*:dev/nexus/store/*Mapper.xml"));
        var configuration = new org.apache.ibatis.session.Configuration();
        configuration.setArgNameBasedConstructorAutoMapping(true);
        factory.setConfiguration(configuration);
        var paging = new PageInterceptor();
        var pagingOptions = new Properties();
        pagingOptions.setProperty("helperDialect", "mysql");
        pagingOptions.setProperty("reasonable", "false");
        paging.setProperties(pagingOptions);
        factory.setPlugins(paging);
        return factory.getObject();
```

8. **按执行顺序读代码**

   1. Spring 装配组件与 TransactionManager。Spring MVC 做路径映射、请求解析、JSON 与异常响应。
   2. MyBatis 以接口方法名寻找对应 XML statement ID，绑定 JDBC 参数并把查询列映射为 record。
   3. Service 定义事务边界，持有同一数据源的 Mapper 写入在同一事务中提交。未处理的 ApiProblem 属运行时异常，可触发默认回滚。

9. **输入、输出及数据库变化**　输入 HTTP 与 Spring Environment 配置。读请求输出响应信封；写请求事务跨多条 SQL 维护一致状态。
10. **实现理由**　Controller 负责协议、认证及基本格式。Service 持有业务状态与事务。SQL 和聚合在 Mapper，便于独立核对每个数据操作。
11. **现场问答**　为什么没有实现 CatalogMapperImpl？MapperScan 生成代理，XML namespace、statement ID 和接口方法对齐，SqlSessionFactory 使用相同 DataSource。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/config/NexusInitializer.java:8](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusInitializer.java#L8) → [backend/src/main/java/dev/nexus/config/NexusConfig.java:34](../Finaltest-phase5b/backend/src/main/java/dev/nexus/config/NexusConfig.java#L34) → [backend/src/main/java/dev/nexus/web/CatalogController.java:27](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L27) → [backend/src/main/java/dev/nexus/service/CatalogService.java:25](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L25) → [backend/src/main/java/dev/nexus/store/CatalogMapper.java:8](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L8) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:3](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L3)。

## SSM-02 仓库 CRUD 与类别

1. **功能与课程评分项**　项目 9 仓库关系、四种类型、增删改查。
2. **实际演示操作**　管理员建一个空仓，查详情、更新类别、归档，确认列表隐藏。用有库位仓验证归档冲突。
3. **页面或程序入口**　/nexus/warehouses，WarehousesView 和 WarehouseEditor。
4. **HTTP 接口**　GET、POST /warehouses，GET、PATCH、DELETE /warehouses/{id}。GET、POST /locations 用于库位。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/NexusController.java:57](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/NexusController.java#L57)、[backend/src/main/java/dev/nexus/web/CatalogController.java:48](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L48)、[backend/src/main/java/dev/nexus/web/CatalogController.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L55)、[backend/src/main/java/dev/nexus/web/CatalogController.java:63](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L63)、[backend/src/main/java/dev/nexus/service/CatalogService.java:64](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L64)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:22](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L22)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:46](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L46)。
6. **上下游调用关系**　列表走 WarehouseService.warehouses 与 WarehouseMapper；详情、创建、修改和归档走 CatalogService 与 CatalogMapper。
7. **核心代码**

[backend/src/main/java/dev/nexus/service/CatalogService.java:64](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L64)（第 64–72 行）

```java
    public void archiveWarehouse(String id, long revision) {
        var existing = lockWarehouse(id);
        requireRevision(revision, existing.revision());
        if (catalog.hasLocations(id)) {
            throw conflict("RESOURCE_IN_USE", "A warehouse with storage locations cannot be archived.");
        }
        catalog.warehouseSettings(id, existing.kind(), true);
        catalog.advanceWarehouse(id);
    }
```

8. **按执行顺序读代码**

   1. 先插入 warehouses 再写设置，详情以联接回读。
   2. 更新先锁仓库并比较修订号，再改名称及类别。
   3. 归档先查库位引用，有引用抛 RESOURCE_IN_USE；无引用写 archived 并推进 revision。

9. **输入、输出及数据库变化**　输入编号、名称、类别和更新时的修订号。查询输出库存金额等字段；写入 warehouses 与 warehouse_settings，归档保留主键。
10. **实现理由**　归档保留关系和历史。库存金额通过库位、商品和存量算出，避免库存金额副本与真实库存不同步。
11. **现场问答**　怎样保证创建库位不会和归档交错？createLocation 也走 lockWarehouse，两个操作围绕同一个仓库行串行检查。
12. **IDE 跳转顺序**　[web/src/features/warehouse/WarehouseEditor.vue:33](../Finaltest-phase5b/web/src/features/warehouse/WarehouseEditor.vue#L33) → [backend/src/main/java/dev/nexus/web/CatalogController.java:42](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L42) → [backend/src/main/java/dev/nexus/service/CatalogService.java:50](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L50) → [backend/src/main/java/dev/nexus/service/CatalogService.java:56](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L56) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:50](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L50)。

## SSM-03 商品 CRUD 与仓库库存视图

1. **功能与课程评分项**　项目 9 物品关系、单位、仓库、数量、计划单价与完整 CRUD。
2. **实际演示操作**　管理员创建商品，查回单位与计划单价，修改并归档。另打开有库存商品，展示每仓数量和归档保护。
3. **页面或程序入口**　/nexus/products，ProductsView 与 ProductEditor。
4. **HTTP 接口**　GET、POST /products；GET、PATCH、DELETE /products/{id}。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:102](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L102)、[backend/src/main/java/dev/nexus/web/CatalogController.java:95](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L95)、[backend/src/main/java/dev/nexus/web/CatalogController.java:110](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L110)、[backend/src/main/java/dev/nexus/web/CatalogController.java:118](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L118)、[backend/src/main/java/dev/nexus/service/CatalogService.java:99](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L99)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:35](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L35)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:87](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L87)。
6. **上下游调用关系**　CatalogController → CatalogService.product/products/createProduct/updateProduct/archiveProduct → CatalogMapper.product/productStock/insertProduct/updateProduct/productSettings/productInUse。
7. **核心代码**

[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:87](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L87)（第 87–93 行）

```xml
    <select id="productStock" resultType="dev.nexus.store.CatalogMapper$StockByWarehouse">
        SELECT l.warehouse_id AS warehouseId, SUM(i.on_hand) AS quantity
        FROM locations l JOIN inventory i ON i.location_id = l.id
        WHERE i.product_id = #{id}
        <if test="warehouseId != null">AND l.warehouse_id = #{warehouseId}</if>
        GROUP BY l.warehouse_id ORDER BY l.warehouse_id
    </select>
```

8. **按执行顺序读代码**

   1. 商品字段保存在 products、product_settings。
   2. productStock 按 location_id 联接，按仓聚合库存 on_hand。一种商品可以在多个仓存放。
   3. 更新锁商品并查 revision，归档拒绝仍有库存、草稿引用或活动调拨引用的商品。

9. **输入、输出及数据库变化**　输入商品 ID、名称、单位及计划单价，输出目录记录和 stocks。写目录时更新主表和设置；增加库存使用入库确认。
10. **实现理由**　规范化关系支持同一物品在多个仓和库位存在。更新目录与更新库存各自维护不同业务约束。
11. **现场问答**　归档如何知道有在用引用？productInUse 查正数在手量、DRAFT 入库及 PLANNED、APPROVED、EXECUTING 调拨。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/service/CatalogService.java:105](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L105) → [backend/src/main/java/dev/nexus/service/CatalogService.java:114](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L114) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:97](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L97) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:102](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L102)。

## SSM-04 入库单 CRUD 与归属权限

1. **功能与课程评分项**　项目 9 入库单关系与完整 CRUD。
2. **实际演示操作**　操作员建立草稿，按日期或货位调整，查看列表与详情；对同一张未确认的草稿执行 Void，复查 Inventory。保留另一张草稿供确认。
3. **页面或程序入口**　/nexus/stock-records，InboundView、InboundForm 和 InboundActions。
4. **HTTP 接口**　GET、POST /stock-records；GET、PATCH、DELETE /stock-records/{id}。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:142](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L142)、[backend/src/main/java/dev/nexus/web/CatalogController.java:149](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L149)、[backend/src/main/java/dev/nexus/web/CatalogController.java:157](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L157)、[backend/src/main/java/dev/nexus/service/CatalogService.java:132](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L132)、[backend/src/main/java/dev/nexus/service/CatalogService.java:123](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L123)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:49](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L49)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:134](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L134)。
6. **上下游调用关系**　表单 → CatalogController.inboundInput → CatalogService 的读、建、改、作废 → CatalogMapper 同名写入和 finalizeInbound。
7. **核心代码**

[backend/src/main/java/dev/nexus/service/CatalogService.java:154](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L154)（第 154–160 行）

```java
    public void voidInbound(String id, String actor, boolean administrator, long revision) {
        Inbound row = ownedInbound(id, actor, administrator);
        if (replayed(row, "VOIDED", actor, revision)) return;
        requireRevision(revision, row.revision());
        requireDraft(row);
        catalog.finalizeInbound(id, "VOIDED", null, actor, null);
    }
```

8. **按执行顺序读代码**

   1. Controller 拆分日期、库位、商品、数量，服务端从库位推导仓库。
   2. 新建默认为 DRAFT。改与作废在锁内核对归属、角色、版本和 DRAFT 状态。
   3. 作废用 VOIDED 并在普通读查询过滤，保留历史行。

9. **输入、输出及数据库变化**　草稿输入编号、日期、库位、物品、数量。影响 inbound_records，草稿 CRUD 对 inventory 的变动为零。
10. **实现理由**　单据先记录意图，审核后才影响在手量。两个阶段可独立校验和展示。
11. **现场问答**　为什么列表里不见作废记录？inboundFilters 排除 VOIDED，底层仍可通过锁定读识别合法重试。
12. **IDE 跳转顺序**　[web/src/features/inbound/InboundForm.vue:11](../Finaltest-phase5b/web/src/features/inbound/InboundForm.vue#L11) → [backend/src/main/java/dev/nexus/web/CatalogController.java:208](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L208) → [backend/src/main/java/dev/nexus/service/CatalogService.java:251](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L251) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:138](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L138) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:143](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L143)。

## SSM-05 确认、冲销、库存守恒与异常回滚

1. **功能与课程评分项**　项目 9 入库扩展与本项目事务、并发验证。
2. **实际演示操作**　先记录同一货位商品的实际/预留值。管理员确认数量为 2 的草稿，实际量增 2。填理由冲销后复查回到前值。容量用独立草稿演示拒绝。
3. **页面或程序入口**　InboundActions 触发确认或冲销，InventoryView 读取实际量。
4. **HTTP 接口**　POST /stock-records/{id}/confirm、POST /stock-records/{id}/reverse，均带 If-Match。GET /inventory 核实实际量。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:164](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L164)、[backend/src/main/java/dev/nexus/service/CatalogService.java:162](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L162)、[backend/src/main/java/dev/nexus/service/CatalogService.java:177](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L177)、[backend/src/main/java/dev/nexus/store/WarehouseMapper.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/WarehouseMapper.java#L38)、[backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:68](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L68)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:53](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L53)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:148](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L148)。
6. **上下游调用关系**　确认锁单据 → 校验状态和版本 → 锁商品和库位 → 容量检查 → receive → finalizeInbound。冲销锁同类资源 → 有条件扣减 → finalizeInbound。
7. **核心代码**

[backend/src/main/java/dev/nexus/service/CatalogService.java:162](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L162)（第 162–175 行）

```java
    public InboundView confirmInbound(String id, String actor, long revision) {
        Inbound row = requireInbound(catalog.lockInbound(id));
        if (replayed(row, "CONFIRMED", actor, revision)) return inboundView(row);
        requireRevision(revision, row.revision());
        requireDraft(row);
        ProductInfo product = lockProduct(row.productId());
        var location = stock.lockLocation(row.locationId());
        if (stock.actualAt(row.locationId()) + row.quantity() > location.capacity()) {
            throw conflict("TARGET_CAPACITY", "The location has insufficient free capacity.");
        }
        stock.receive(row.locationId(), row.productId(), row.quantity());
        catalog.finalizeInbound(id, "CONFIRMED", product.plannedUnitPrice(), actor, null);
        return inbound(id);
    }
```

8. **按执行顺序读代码**

   1. 首次确认将 DRAFT 推至 CONFIRMED 并快照计划单价。容量用货位全部 on_hand 与本次数量的和检查。
   2. 冲销仅允许 CONFIRMED，SQL 要求 on_hand − reserved 至少为冲销量，影响行数必须为 1。冲销把状态改成 REVERSED，保留价格快照和理由。
   3. 同一操作者同意图的旧版本重放在 replayed 命中时返回已提交结果。锁、版本和原子 UPDATE 防止重复增减，异常由事务回滚。

9. **输入、输出及数据库变化**　没有其他库存动作时，初始 H → 草稿 H → 确认 H+q → 冲销 H，reserved 不随此流程改变。确认、冲销只触及入库单与库存；调拨另写 stock_ledger。容量拒绝、版本冲突等失败不提交业务更新。
10. **实现理由**　单据状态与库存增量必须成对提交。锁粒度按单据、商品和库位，防止并发超容量或一张单多入。用货位占用量和单商品可用量分别守住不同约束。
11. **现场问答**　为什么冲销可能失败？货可能已出库或被预留，可用量不够时整次冲销不生效。故障注入的目标流水写失败属于调拨回归，入库专项有容量、版本、权限及重复命令证据。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/service/CatalogService.java:162](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L162) → [backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:25](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L25) → [backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:68](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L68) → [backend/src/main/java/dev/nexus/service/CatalogService.java:177](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L177) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:148](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L148) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:143](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L143)。

## SSM-06 统计一 按仓查看平均、最大与最小库存金额

1. **功能与课程评分项**　项目 9 扩展第 1 项。
2. **实际演示操作**　在 Analytics 选择有货仓，记录均值、最高与最低。切到空仓观察 0 项和 null。另展示全仓卡片以解释统计粒度。
3. **页面或程序入口**　/nexus/statistics，AnalyticsView 的仓库选择与价值显示。
4. **HTTP 接口**　GET /statistics/warehouse-values/{id}。GET /statistics/warehouse-values 给全仓的聚合。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:188](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L188)、[backend/src/main/java/dev/nexus/service/CatalogService.java:202](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L202)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:56](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L56)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:31](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L31)。
6. **上下游调用关系**　指定仓库 → 校验仓存在 → 按该仓物品汇总金额 → COUNT、AVG、MIN、MAX → 金额字符串。
7. **核心代码**

[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:31](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L31)（第 31–41 行）

```xml
    <select id="warehouseProductValues" resultType="dev.nexus.store.CatalogMapper$WarehouseProductValues">
        WITH values_by_product AS (
            SELECT i.product_id, SUM(i.on_hand * COALESCE(ps.planned_unit_price, 0)) AS amount
            FROM locations l JOIN inventory i ON i.location_id = l.id
            LEFT JOIN product_settings ps ON ps.product_id = i.product_id
            WHERE l.warehouse_id = #{warehouseId} AND NOT COALESCE(ps.archived, FALSE)
            GROUP BY i.product_id
        )
        SELECT COUNT(*) AS productCount, AVG(amount) AS average, MIN(amount) AS minimum, MAX(amount) AS maximum
        FROM values_by_product
    </select>
```

8. **按执行顺序读代码**

   1. 从 locations 与 inventory 找该仓正库存，按商品求量乘计划单价之和。
   2. 再对该仓出现的商品金额集合做平均与最值。全仓接口先得每仓总额，再对仓库做同类统计。
   3. Service 用 BigDecimal 的 toPlainString 保留十进制输出。空集合返回 null 聚合。

9. **输入、输出及数据库变化**　输入 warehouseId，输出 productCount 和均值、最小值、最大值；只读 locations、inventory、product_settings。实测指定仓三种物品均值 100,000.00、最小 99,999.99、最大 100,000.01。
10. **实现理由**　双口径可解释“按仓库”下的组内统计以及跨仓统计，组内按有货商品，跨仓按活跃仓库。
11. **现场问答**　为什么空仓单仓均值是 null，全仓平均却计入空仓？单仓子查询没有有货商品行，跨仓左联接保留仓本身且金额补 0。
12. **IDE 跳转顺序**　[web/src/features/analytics/AnalyticsView.vue:28](../Finaltest-phase5b/web/src/features/analytics/AnalyticsView.vue#L28) → [backend/src/main/java/dev/nexus/web/CatalogController.java:188](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L188) → [backend/src/main/java/dev/nexus/service/CatalogService.java:202](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L202) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:31](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L31)。

## SSM-07 统计二 超过仓库平均金额的仓库数

1. **功能与课程评分项**　项目 9 扩展第 2 项。
2. **实际演示操作**　在 Analytics 读取平均与 Above average 值，和已有五仓实测输出对照。
3. **页面或程序入口**　/nexus/statistics 的全仓库存估值。
4. **HTTP 接口**　GET /statistics/warehouse-values，返回 aboveAverage。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:182](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L182)、[backend/src/main/java/dev/nexus/service/CatalogService.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L194)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L55)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:4](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L4)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:21](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L21)。
6. **上下游调用关系**　CatalogController.warehouseValues → CatalogService.warehouseStats → CatalogMapper.warehouseValues 与 allWarehouseValues → 前端显示。
7. **核心代码**

[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:21](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L21)（第 21–30 行）

```xml
    <select id="warehouseValues" resultType="dev.nexus.store.CatalogMapper$WarehouseValues">
        WITH values_by_warehouse AS (<include refid="warehouseValuations"/>),
             summary AS (SELECT COUNT(*) AS warehouseCount, SUM(inventoryValue) AS total,
                                AVG(inventoryValue) AS average, MIN(inventoryValue) AS minimum,
                                MAX(inventoryValue) AS maximum FROM values_by_warehouse)
        SELECT s.warehouseCount, s.average, s.minimum, s.maximum,
               (SELECT COUNT(*) FROM values_by_warehouse v WHERE v.inventoryValue * s.warehouseCount &gt; s.total) AS aboveAverage,
               (SELECT COUNT(*) FROM values_by_warehouse v WHERE v.inventoryValue &gt; 1000000.00) AS aboveOneMillion
        FROM summary s
    </select>
```

8. **按执行顺序读代码**

   1. 按活跃仓左联接库存及商品设置，空仓金额补零。
   2. 先得总额和仓数，再比较 单仓金额×仓数 > 总额，不用已四舍五入的平均做阈值。
   3. 严格大于计数，等于平均不计入。

9. **输入、输出及数据库变化**　无额外参数。读取仓库与库位、库存、商品设置，输出 aboveAverage。五仓私有实测有 1 仓高于均值。
10. **实现理由**　比较总额避免除法及显示精度引入的临界误判。
11. **现场问答**　为什么上面要乘仓数？在仓数大于零时，把 amount > total / count 两边同乘 count，保持严格关系。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/web/CatalogController.java:182](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L182) → [backend/src/main/java/dev/nexus/service/CatalogService.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L194) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:4](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L4) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:21](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L21)。

## SSM-08 统计三 严格高于 100 万元的仓库数

1. **功能与课程评分项**　项目 9 扩展第 3 项。
2. **实际演示操作**　显示同一个 Analytics 全仓响应中 aboveOneMillion，结合恰好 100 万元的回归边界说明。
3. **页面或程序入口**　/nexus/statistics。
4. **HTTP 接口**　GET /statistics/warehouse-values，返回 aboveOneMillion。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:182](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L182)、[backend/src/main/java/dev/nexus/service/CatalogService.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L194)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L55)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:28](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L28)。
6. **上下游调用关系**　沿用统计二的 values_by_warehouse 与相同的 Mapper 入口，通过固定十进制阈值给出另一计数。
7. **核心代码**

[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:28](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L28)（第 28–29 行）

```xml
               (SELECT COUNT(*) FROM values_by_warehouse v WHERE v.inventoryValue &gt; 1000000.00) AS aboveOneMillion
        FROM summary s
```

8. **按执行顺序读代码**

   1. 值来自仓库存货量×计划单价的聚合。
   2. 在 SQL 以 DECIMAL 数值和 1000000.00 做严格比较。
   3. COALESCE 把无命中计数处理成 0，Service 保留独立字段。

9. **输入、输出及数据库变化**　无需输入额外阈值。只读相同基表，返回 aboveOneMillion。五仓实测为 1，恰好 100 万不计。
10. **实现理由**　复用同一估值口径，减少分别计算时出现范围不一致。
11. **现场问答**　仓库存货总值用了可用库存吗？统计以 on_hand 为基数，reserved 表示已预留但仍然在手的部分。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/service/CatalogService.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L194) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:4](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L4) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:28](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L28)。

## SSM-09 统计四 各物品平均入库金额对比 10 万元

1. **功能与课程评分项**　项目 9 扩展第 4 项及原题双分支展示。
2. **实际演示操作**　Analytics 查看 Above、Equal、Below 和 No data。要求中文原句时，打开历史展示输出及脚本，展示大于走 ABOVE，等于或小于走原题“否则”。
3. **页面或程序入口**　/nexus/statistics。独立的中文展示脚本 evidence/phase-4/recipes/ssm-display.mjs。
4. **HTTP 接口**　GET /statistics/inbound-values，可选 comparison=ABOVE、BELOW、EQUAL、NO_DATA、AT_OR_BELOW。
5. **完整相对路径、符号与行号**　[backend/src/main/java/dev/nexus/web/CatalogController.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L194)、[backend/src/main/java/dev/nexus/service/CatalogService.java:210](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L210)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:58](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L58)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:153](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L153)、[evidence/phase-4/recipes/ssm-display.mjs:59](../Finaltest-phase5b/evidence/phase-4/recipes/ssm-display.mjs#L59)。
6. **上下游调用关系**　Controller 固定比较枚举 → CatalogService.inboundStats → XML 按商品聚合 → 独立展示脚本将 ABOVE 与 AT_OR_BELOW 映射为题目文案。
7. **核心代码**

[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:157](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L157)（第 157–164 行）

```xml
                   CASE WHEN COUNT(r.id) = 0 THEN 'NO_DATA'
                        WHEN SUM(r.quantity * r.unit_price) &gt; 100000.00 * COUNT(r.id) THEN 'ABOVE'
                        WHEN SUM(r.quantity * r.unit_price) &lt; 100000.00 * COUNT(r.id) THEN 'BELOW'
                        ELSE 'EQUAL' END AS comparison
            FROM products p LEFT JOIN product_settings ps ON ps.product_id = p.id
            LEFT JOIN inbound_records r ON r.product_id = p.id AND r.state = 'CONFIRMED'
            WHERE NOT COALESCE(ps.archived,FALSE)
            GROUP BY p.id,p.name
```

8. **按执行顺序读代码**

   1. 按确认且仍为 CONFIRMED 的入库记录计算每条金额＝quantity×unit_price。
   2. 用 SUM 与 100000.00×COUNT 比较，保留 ABOVE、BELOW、EQUAL 和 NO_DATA。
   3. 原件“否则”对应 AT_OR_BELOW。等值仍保留 EQUAL 和金额，中文“平均入库金额小于10万元”沿用题面分支。

9. **输入、输出及数据库变化**　输入比较器，输出各商品记录数、平均金额、比较类别。只读 products、product_settings 和 inbound_records。已有结果 100,000.01 / 100,000.00 / 99,999.99 分别为 ABOVE / EQUAL / BELOW。
10. **实现理由**　以确认时的单价保留历史金额，更新现行计划单价不追改历史，冲销退出统计。
11. **现场问答**　严格小于与“否则”如何区分？BELOW 只含小于，AT_OR_BELOW 含 BELOW 和 EQUAL，NO_DATA 单独显示。
12. **IDE 跳转顺序**　[backend/src/main/java/dev/nexus/web/CatalogController.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L194) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:153](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L153) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:168](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L168) → [evidence/phase-4/recipes/ssm-display.mjs:59](../Finaltest-phase5b/evidence/phase-4/recipes/ssm-display.mjs#L59)。
## 项目 9 Controller、Service、Mapper、SQL 速查

按一行从左到右跳。名称后的路径定位到方法声明或 XML statement。仓库列表使用 WarehouseMapper，其余目录和统计主要使用 CatalogMapper。

| 用例 | Controller → Service | Mapper 接口 → XML statement | 涉及表 |
| --- | --- | --- | --- |
| 仓库增 | createWarehouse [backend/src/main/java/dev/nexus/web/CatalogController.java:48](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L48) → createWarehouse [backend/src/main/java/dev/nexus/service/CatalogService.java:50](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L50) | CatalogMapper.insertWarehouse、warehouseSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:24](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L24) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:43](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L43)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:46](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L46) | warehouses、warehouse_settings |
| 仓库查 | warehouses / warehouse [backend/src/main/java/dev/nexus/web/NexusController.java:57](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/NexusController.java#L57)、[backend/src/main/java/dev/nexus/web/CatalogController.java:42](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L42) → [backend/src/main/java/dev/nexus/service/WarehouseService.java:20](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/WarehouseService.java#L20)、[backend/src/main/java/dev/nexus/service/CatalogService.java:48](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L48) | WarehouseMapper.listWarehouses 与 countWarehouses [backend/src/main/java/dev/nexus/store/WarehouseMapper.java:19](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/WarehouseMapper.java#L19) → [backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:6](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L6)。CatalogMapper.warehouse [backend/src/main/java/dev/nexus/store/CatalogMapper.java:22](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L22) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:15](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L15) | warehouses、warehouse_settings；详情另联接 locations、inventory、product_settings |
| 仓库改 | updateWarehouse [backend/src/main/java/dev/nexus/web/CatalogController.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L55) → [backend/src/main/java/dev/nexus/service/CatalogService.java:56](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L56) | CatalogMapper.lockWarehouse、updateWarehouse、warehouseSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:26](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L26) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:42](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L42)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:44](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L44)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:46](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L46) | warehouses、warehouse_settings |
| 仓库删 | archiveWarehouse [backend/src/main/java/dev/nexus/web/CatalogController.java:63](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L63) → [backend/src/main/java/dev/nexus/service/CatalogService.java:64](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L64) | CatalogMapper.hasLocations、advanceWarehouse、warehouseSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:28](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L28) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:50](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L50)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:45](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L45)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:46](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L46) | locations、warehouse_settings、warehouses |
| 物品增 | createProduct [backend/src/main/java/dev/nexus/web/CatalogController.java:102](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L102) → [backend/src/main/java/dev/nexus/service/CatalogService.java:99](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L99) | CatalogMapper.insertProduct、productSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:36](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L36) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:94](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L94)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:97](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L97) | products、product_settings |
| 物品查 | products / product [backend/src/main/java/dev/nexus/web/CatalogController.java:84](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L84)、[backend/src/main/java/dev/nexus/web/CatalogController.java:95](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L95) → [backend/src/main/java/dev/nexus/service/CatalogService.java:86](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L86)、[backend/src/main/java/dev/nexus/service/CatalogService.java:95](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L95) | CatalogMapper.products、product、productStock [backend/src/main/java/dev/nexus/store/CatalogMapper.java:34](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L34)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:32](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L32) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:83](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L83)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:78](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L78)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:87](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L87) | products、product_settings、locations、inventory |
| 物品改 | updateProduct [backend/src/main/java/dev/nexus/web/CatalogController.java:110](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L110) → [backend/src/main/java/dev/nexus/service/CatalogService.java:105](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L105) | CatalogMapper.lockProduct、updateProduct、productSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L38) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:82](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L82)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:95](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L95)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:97](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L97) | products、product_settings |
| 物品删 | archiveProduct [backend/src/main/java/dev/nexus/web/CatalogController.java:118](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L118) → [backend/src/main/java/dev/nexus/service/CatalogService.java:114](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L114) | CatalogMapper.productInUse、advanceProduct、productSettings [backend/src/main/java/dev/nexus/store/CatalogMapper.java:41](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L41) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:102](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L102)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:96](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L96)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:97](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L97) | products、product_settings，引用检查读 inventory、inbound_records、transport_tasks |
| 入库增 | createInbound [backend/src/main/java/dev/nexus/web/CatalogController.java:142](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L142) → [backend/src/main/java/dev/nexus/service/CatalogService.java:132](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L132) | CatalogMapper.insertInbound [backend/src/main/java/dev/nexus/store/CatalogMapper.java:49](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L49) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:134](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L134) | inbound_records、products、locations |
| 入库查 | inbounds / inbound [backend/src/main/java/dev/nexus/web/CatalogController.java:125](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L125)、[backend/src/main/java/dev/nexus/web/CatalogController.java:136](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L136) → [backend/src/main/java/dev/nexus/service/CatalogService.java:123](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L123)、[backend/src/main/java/dev/nexus/service/CatalogService.java:130](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L130) | CatalogMapper.inbounds、countInbounds、inbound [backend/src/main/java/dev/nexus/store/CatalogMapper.java:45](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L45)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:43](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L43) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:129](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L129)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:133](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L133)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:117](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L117) | inbound_records、locations |
| 入库改 | updateInbound [backend/src/main/java/dev/nexus/web/CatalogController.java:149](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L149) → [backend/src/main/java/dev/nexus/service/CatalogService.java:140](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L140) | CatalogMapper.lockInbound、updateInbound [backend/src/main/java/dev/nexus/store/CatalogMapper.java:50](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L50) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:120](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L120)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:138](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L138) | inbound_records、locations、products |
| 入库删 | voidInbound [backend/src/main/java/dev/nexus/web/CatalogController.java:157](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L157) → [backend/src/main/java/dev/nexus/service/CatalogService.java:154](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L154) | CatalogMapper.lockInbound、finalizeInbound [backend/src/main/java/dev/nexus/store/CatalogMapper.java:51](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L51) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:120](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L120)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:143](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L143) | inbound_records，状态写 VOIDED |
| 入库确认／冲销 | confirmInbound / reverseInbound [backend/src/main/java/dev/nexus/web/CatalogController.java:164](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L164)、[backend/src/main/java/dev/nexus/web/CatalogController.java:169](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L169) → [backend/src/main/java/dev/nexus/service/CatalogService.java:162](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L162)、[backend/src/main/java/dev/nexus/service/CatalogService.java:177](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L177) | WarehouseMapper.receive、CatalogMapper.reverseStock 和 finalizeInbound [backend/src/main/java/dev/nexus/store/WarehouseMapper.java:38](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/WarehouseMapper.java#L38)、[backend/src/main/java/dev/nexus/store/CatalogMapper.java:53](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L53) → [backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml:68](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/WarehouseMapper.xml#L68)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:148](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L148)、[backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:143](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L143) | inbound_records、inventory，锁涉及 products、locations |
| 统计一 按仓看平均和最值 | warehouseProductValues [backend/src/main/java/dev/nexus/web/CatalogController.java:188](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L188) → [backend/src/main/java/dev/nexus/service/CatalogService.java:202](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L202) | CatalogMapper.warehouseProductValues [backend/src/main/java/dev/nexus/store/CatalogMapper.java:56](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L56) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:31](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L31) | locations、inventory、product_settings |
| 统计二和三 比较平均与 100 万 | warehouseValues [backend/src/main/java/dev/nexus/web/CatalogController.java:182](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L182) → [backend/src/main/java/dev/nexus/service/CatalogService.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L194) | CatalogMapper.warehouseValues [backend/src/main/java/dev/nexus/store/CatalogMapper.java:55](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L55) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:21](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L21) | warehouses、warehouse_settings、locations、inventory、product_settings |
| 统计四 平均入库金额 10 万 | inboundValues [backend/src/main/java/dev/nexus/web/CatalogController.java:194](../Finaltest-phase5b/backend/src/main/java/dev/nexus/web/CatalogController.java#L194) → [backend/src/main/java/dev/nexus/service/CatalogService.java:210](../Finaltest-phase5b/backend/src/main/java/dev/nexus/service/CatalogService.java#L210) | CatalogMapper.inboundValues [backend/src/main/java/dev/nexus/store/CatalogMapper.java:58](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L58) → [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:153](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L153) | products、product_settings、inbound_records |

## SQL 参数、事务与验证记录

- MyBatis 的 @Param 把 Java 参数命名，XML 的 #{...} 绑定预处理参数。动态 if/choose 选择固定 SQL 分支，库位、仓库、数量、阈值分类参数等作为值传递。检查 [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:71](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L71) 与 [backend/src/main/resources/dev/nexus/store/CatalogMapper.xml:148](../Finaltest-phase5b/backend/src/main/resources/dev/nexus/store/CatalogMapper.xml#L148)，再在 IDE 回到 [backend/src/main/java/dev/nexus/store/CatalogMapper.java:34](../Finaltest-phase5b/backend/src/main/java/dev/nexus/store/CatalogMapper.java#L34)。
- CatalogService 类级 READ_COMMITTED，读方法根据需要声明只读和隔离级别。单仓估值用 REPEATABLE_READ 来覆盖仓库存在检查和后续聚合；全仓综合响应的计数与明细来自两次读，READ_COMMITTED 下并发写可能让二者对应不同快照。
- 已验证的候选包浏览器实测草稿不变库存、确认加 2、冲销恢复。API 覆盖并发版本、所有权、单次状态变化，另有冻结后端覆盖例程。[候选入库浏览器](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/inbound-browser.txt) · [候选目录与入库 API](../NEXUS-Phase5B-WAR-65079bfc10e6/logs/catalog-inbound.txt) · [冻结后端 CRUD 与回滚](../Finaltest-phase5b/evidence/phase-5a/logs/candidate-backend.txt)
- 为第四项原题文案展示历史运行结果：[独立中文输出](../Finaltest-phase3/.local/private/ssm-display-final.txt)。Phase 4 配方会启动并销毁独立实例，适合在准备好依赖的专属演示环境复现。版本及输入按对应证据文档确认。
- 自查时画出库存复合键和入库单外键，口算一笔确认和冲销，再解释为什么仓库估值、历史入库估值和调拨流水是三种不同口径。
