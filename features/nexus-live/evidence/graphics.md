# 计算机图形学源码答辩手册

源码行号绑定完整提交 `65079bfc10e6feb185f51fda12d5d92698761af9`。正文源码链接打开同一 Git 仓库的分支工作树 `../Finaltest-phase5b/`，与冻结提交的业务源码一致。下文 HTTP 接口以 `/nexus/api/v1` 为前缀，页面路径以 `/nexus/` 为基础。运行与证据口径见 [全工程源码学习导览](00_全工程源码学习导览.md)。

## 独立程序和现场顺序

选题对应原件“基于 OpenGL 的 3D 场景构建与交互式渲染系统”。从候选解包目录 native/ 运行 Nexus.exe，同目录保持 warehouse-demo.json。程序用本地文件完成渲染，全程无需 Web 服务与 MySQL。共享 JSON 可来自后端场景接口并另存后交给 --scene，现场评分画面使用原生程序。Console FloorScene 是 Canvas 2D 上的投影视图，其入口为 [web/src/features/simulation/FloorScene.vue:114](../Finaltest-phase5b/web/src/features/simulation/FloorScene.vue#L114)。

1. 开场使用 1 总览，拖拽和滚轮调整镜头，点出地板、货架箱体、圆柱轮和货位。
2. 在总览用 F1/F2/F3/F6/F7 分别比较深度、光照、纹理、阴影和光源位置。每次先恢复基线，再切换下一项。
3. 用 2 看转角，F4 切线性路径。用 3 看目标框，F5 切不透明。用 4 跟随 AGV，F8 分离升降台及货物来展示父子运动。
4. 按住 Space 暂停，R 复位时间，Esc 退出。严格同条件比较展示已有固定相机、固定时间的 PNG 与 CSV。
## GFX-01 Visual Studio 工程、初始化与主循环

1. **功能与课程评分项**　功能演示与工程规范 10 分，动画与交互中的实时运行。
2. **实际演示操作**　从解包目录启动 EXE，演示读同目录场景。IDE 打开 Nexus.sln，在 wmain 找 OpenGL 版本和循环。
3. **页面或程序入口**　graphics/Nexus.sln → graphics/Nexus.vcxproj → graphics/src/main.cpp 的 wmain。
4. **HTTP 接口**　不适用。离线输入本地 JSON。
5. **完整相对路径、符号与行号**　[graphics/Nexus.sln:5](../Finaltest-phase5b/graphics/Nexus.sln#L5)、[graphics/Nexus.vcxproj:4](../Finaltest-phase5b/graphics/Nexus.vcxproj#L4)、[graphics/src/main.cpp:210](../Finaltest-phase5b/graphics/src/main.cpp#L210)、[graphics/src/Scene.cpp:121](../Finaltest-phase5b/graphics/src/Scene.cpp#L121)、[graphics/src/Renderer.cpp:235](../Finaltest-phase5b/graphics/src/Renderer.cpp#L235)。
6. **上下游调用关系**　wmain → 解析参数及 loadScene → glfwInit / glfwCreateWindow → 激活上下文、gladLoadGL → Renderer 初始化 → draw / swap / poll。
7. **核心代码**

[graphics/src/main.cpp:250](../Finaltest-phase5b/graphics/src/main.cpp#L250)（第 250–261 行）

```cpp
        glfwWindowHint(GLFW_CONTEXT_VERSION_MAJOR, 3);
        glfwWindowHint(GLFW_CONTEXT_VERSION_MINOR, 3);
        glfwWindowHint(GLFW_OPENGL_PROFILE, GLFW_OPENGL_CORE_PROFILE);
        glfwWindowHint(GLFW_VISIBLE, verify ? GLFW_FALSE : GLFW_TRUE);
        std::unique_ptr<GLFWwindow, decltype(&glfwDestroyWindow)> window(
            glfwCreateWindow(verify ? verifyWidth : 1080, verify ? verifyHeight : 720, "NEXUS Warehouse Simulator", nullptr, nullptr),
            &glfwDestroyWindow);
        if (!window) throw std::runtime_error("Unable to create an OpenGL 3.3 core context");
        glfwMakeContextCurrent(window.get());
        if (!gladLoadGL(glfwGetProcAddress) || !GLAD_GL_VERSION_3_3) throw std::runtime_error("OpenGL 3.3 functions unavailable");
        GLint profile = 0;
        glGetIntegerv(GL_CONTEXT_PROFILE_MASK, &profile);
```

8. **按执行顺序读代码**

   1. 工程用 VS 2022 v143、Release x64、C++17，编译四个业务 cpp、GLAD 与 GLFW 源文件，链接 opengl32 等系统库。GLM 负责矩阵，nlohmann/json 解析场景。
   2. wmain 读取路径或默认找 exe 旁 JSON，再建 GLFW OpenGL 3.3 Core 上下文并由 GLAD 加载入口。
   3. 循环轮询输入，更新 elapsed 和相机，按 framebuffer 尺寸绘制并交换缓冲。verify 模式隐藏窗口并固定参数。

9. **输入、输出及数据库变化**　输入 JSON 和参数，输出实时窗口或验证模式读回。无数据库访问。
10. **实现理由**　场景数据与渲染器解耦，Release 可在 IDE 外运行。源工程的 PostBuild 拷贝示例场景，便于双击。
11. **现场问答**　为什么先 MakeContextCurrent 再 gladLoadGL？当前线程先关联图形上下文，随后才可查找并使用该上下文支持的 OpenGL 函数。
12. **IDE 跳转顺序**　[graphics/Nexus.vcxproj:19](../Finaltest-phase5b/graphics/Nexus.vcxproj#L19) → [graphics/src/main.cpp:210](../Finaltest-phase5b/graphics/src/main.cpp#L210) → [graphics/src/Scene.cpp:121](../Finaltest-phase5b/graphics/src/Scene.cpp#L121) → [graphics/src/main.cpp:259](../Finaltest-phase5b/graphics/src/main.cpp#L259) → [graphics/src/main.cpp:287](../Finaltest-phase5b/graphics/src/main.cpp#L287)。

## GFX-02 几何体、VAO/VBO、着色器入口

1. **功能与课程评分项**　几何建模与消隐 15 分中的几何，现场问答的着色器原理。
2. **实际演示操作**　总览指认地面、货架长方体和圆柱轮，IDE 打开三个顶点函数和 upload，指认三种属性绑定。
3. **页面或程序入口**　Renderer 构造器初始化 cube、plane、cylinder，Renderer::drawPart 分派模型。
4. **HTTP 接口**　不适用。
5. **完整相对路径、符号与行号**　[graphics/src/Renderer.cpp:137](../Finaltest-phase5b/graphics/src/Renderer.cpp#L137)、[graphics/src/Renderer.cpp:155](../Finaltest-phase5b/graphics/src/Renderer.cpp#L155)、[graphics/src/Renderer.cpp:167](../Finaltest-phase5b/graphics/src/Renderer.cpp#L167)、[graphics/src/Renderer.cpp:218](../Finaltest-phase5b/graphics/src/Renderer.cpp#L218)、[graphics/src/Renderer.cpp:284](../Finaltest-phase5b/graphics/src/Renderer.cpp#L284)、[graphics/src/Renderer.cpp:107](../Finaltest-phase5b/graphics/src/Renderer.cpp#L107)。
6. **上下游调用关系**　顶点函数组装数组 → upload 分配并填充 VAO/VBO → 编译、链接 GLSL → drawPart 按 Shape 选择缓冲并绘制。
7. **核心代码**

[graphics/src/Renderer.cpp:222](../Finaltest-phase5b/graphics/src/Renderer.cpp#L222)（第 222–232 行）

```cpp
    glBindVertexArray(mesh.vao);
    glGenBuffers(1, &mesh.vbo);
    glBindBuffer(GL_ARRAY_BUFFER, mesh.vbo);
    glBufferData(GL_ARRAY_BUFFER, static_cast<GLsizeiptr>(vertices.size() * sizeof(float)), vertices.data(), GL_STATIC_DRAW);
    for (GLuint attribute = 0; attribute < 3; ++attribute) {
        const int size = attribute == 2 ? 2 : 3;
        glVertexAttribPointer(attribute, size, GL_FLOAT, GL_FALSE, 8 * sizeof(float),
            reinterpret_cast<void*>(static_cast<size_t>(attribute) * 3 * sizeof(float)));
        glEnableVertexAttribArray(attribute);
    }
    return mesh;
```

8. **按执行顺序读代码**

   1. 箱体按六个面定义法线和四角，平面两三角形，圆柱 24 段构成侧面和顶底盖。
   2. 交错存储 xyz、法线 xyz 和 uv，步长八个 float。VAO 保存属性布局，VBO 保存数组。
   3. 顶点着色器的 location 0/1/2 与绑定一致，drawPart 调 glDrawArrays(GL_TRIANGLES,...)。

9. **输入、输出及数据库变化**　输入 CPU 顶点、法线、纹理坐标，输出 GPU 可复用的网格及每次绘制的三角形。无数据库访问。
10. **实现理由**　通用网格一次上传，多实例靠不同 Model 矩阵和材质重用。
11. **现场问答**　为什么箱体每面需要独立顶点数据？面的法线和 UV 不同，位置相同的角点也可能有多个属性组合。
12. **IDE 跳转顺序**　[graphics/src/Renderer.cpp:137](../Finaltest-phase5b/graphics/src/Renderer.cpp#L137) → [graphics/src/Renderer.cpp:167](../Finaltest-phase5b/graphics/src/Renderer.cpp#L167) → [graphics/src/Renderer.cpp:218](../Finaltest-phase5b/graphics/src/Renderer.cpp#L218) → [graphics/src/Renderer.cpp:16](../Finaltest-phase5b/graphics/src/Renderer.cpp#L16) → [graphics/src/Renderer.cpp:284](../Finaltest-phase5b/graphics/src/Renderer.cpp#L284)。

## GFX-03 MVP、法线矩阵和 Z-buffer

1. **功能与课程评分项**　几何建模与消隐 15 分，控制变量实验与问答。
2. **实际演示操作**　按 1 固定总览，切换 F1 观察遮挡。拖拽、滚轮仅改变观察构型；严格对照打开同组捕获。
3. **页面或程序入口**　Renderer::draw 生成视图与投影，drawPart 设置各部件 Model。
4. **HTTP 接口**　不适用。
5. **完整相对路径、符号与行号**　[graphics/src/SceneGraph.cpp:19](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L19)、[graphics/src/SceneGraph.cpp:88](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L88)、[graphics/src/Renderer.cpp:318](../Finaltest-phase5b/graphics/src/Renderer.cpp#L318)、[graphics/src/Renderer.cpp:33](../Finaltest-phase5b/graphics/src/Renderer.cpp#L33)、[graphics/src/Renderer.cpp:349](../Finaltest-phase5b/graphics/src/Renderer.cpp#L349)。
6. **上下游调用关系**　局部 TRS → 父子递归得到世界矩阵 → Renderer 提交 Model 和 P×V → 顶点变换 → 深度测试、颜色输出。
7. **核心代码**

[graphics/src/Renderer.cpp:28](../Finaltest-phase5b/graphics/src/Renderer.cpp#L28)（第 28–34 行）

```glsl
    vec4 world = model * vec4(position, 1.0);
    worldPosition = world.xyz;
    worldNormal = transpose(inverse(mat3(model))) * normal;
    lightPosition = lightSpace * world;
    uv = textureCoord;
    gl_Position = viewProjection * world;
}
```

8. **按执行顺序读代码**

   1. 列向量约定下先作用局部缩放再旋转和平移，父矩阵左乘子矩阵。
   2. 顶点先到世界坐标，再乘 P×V 到裁剪空间，后续透视除法和视口映射产生窗口深度。法线乘 Model 线性部分的逆转置，保持与变换后切向垂直。
   3. 主通道清深度缓冲，F1 只切主通道 GL_DEPTH_TEST。深度比较通过的片元才能覆盖当前近处深度，写入还受 depth mask 控制。

9. **输入、输出及数据库变化**　输入对象姿态、相机、宽高和模型顶点。输出裁剪空间位置 p_clip = P·V·M·p_local 以及按深度消隐后的帧。
10. **实现理由**　变换空间明确便于跨节点复用，Z-buffer 让最终可见性按片元深度决定。
11. **现场问答**　近处物体为何能挡住后绘制的远处物体？正确深度测试会让更远片元无法通过，F1 关闭后提交顺序可能覆盖近处物体。
12. **IDE 跳转顺序**　[graphics/src/SceneGraph.cpp:88](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L88) → [graphics/src/Renderer.cpp:318](../Finaltest-phase5b/graphics/src/Renderer.cpp#L318) → [graphics/src/Renderer.cpp:16](../Finaltest-phase5b/graphics/src/Renderer.cpp#L16) → [graphics/src/Renderer.cpp:349](../Finaltest-phase5b/graphics/src/Renderer.cpp#L349)。

## GFX-04 Phong 光照、UV 纹理与两种对照

1. **功能与课程评分项**　真实感渲染 15 分、对比截图与数据分析 10 分。
2. **实际演示操作**　用 1 固定视角分别按 F2、F3 和 F7，看高光、材质细节与亮区变化，切换前都恢复基线。
3. **页面或程序入口**　Renderer.cpp 的 fragmentSource 与 surfaceTexture。
4. **HTTP 接口**　不适用。
5. **完整相对路径、符号与行号**　[graphics/src/Renderer.cpp:38](../Finaltest-phase5b/graphics/src/Renderer.cpp#L38)、[graphics/src/Renderer.cpp:74](../Finaltest-phase5b/graphics/src/Renderer.cpp#L74)、[graphics/src/Renderer.cpp:194](../Finaltest-phase5b/graphics/src/Renderer.cpp#L194)、[graphics/src/Renderer.cpp:323](../Finaltest-phase5b/graphics/src/Renderer.cpp#L323)、[graphics/src/Renderer.cpp:362](../Finaltest-phase5b/graphics/src/Renderer.cpp#L362)。
6. **上下游调用关系**　网格提供 UV → 顶点着色器传法线、世界坐标和 UV → 片段采样纹理及计算光照 → 输出颜色。
7. **核心代码**

[graphics/src/Renderer.cpp:73](../Finaltest-phase5b/graphics/src/Renderer.cpp#L73)（第 73–81 行）

```glsl
    if (textureScale > 0.0) color *= texture(surfaceTexture, uv * textureScale).rgb;
    float diffuse = max(dot(normal, toLight), 0.0);
    float specular = diffuse > 0.0
        ? pow(max(dot(toCamera, reflect(-toLight, normal)), 0.0), 24.0)
        : 0.0;
    float visible = shadowEnabled ? 1.0 - 0.60 * shadowAmount(normal, toLight) : 1.0;
    if (phongEnabled) color = 0.40 * color + visible * (0.60 * diffuse * color + vec3(0.23 * specular));
    fragment = vec4(color, baseColor.a);
}
```

8. **按执行顺序读代码**

   1. 程序在 CPU 生成 64×64 灰度纹理，经 OpenGL 上传、设置重复与 mipmap；不同网格按 UV 和 textureScale 采样。
   2. Phong 以常量环境项、max(N·L,0) 漫反射和 max(V·R,0)^24 的高光着色，R 为反射方向。环境颜色权重 0.40，漫反射 0.60，高光 0.23。
   3. F2 切换 Phong，F3 停用 UV 采样，F7 改世界光源坐标并同时改变其阴影视角。

9. **输入、输出及数据库变化**　输入位置、法线、材质、UV、光源和视点，输出 RGBA。纹理由程序生成，提交包保留场景资源。
10. **实现理由**　Phong 易于分项验证，纹理坐标与几何共享，能观测独立开关的影响。
11. **现场问答**　移动相机与移动光源分别改变什么？相机改变视向和投影视图，光源改变入射方向、反射方向以及阴影图的光源视角。
12. **IDE 跳转顺序**　[graphics/src/Renderer.cpp:194](../Finaltest-phase5b/graphics/src/Renderer.cpp#L194) → [graphics/src/Renderer.cpp:16](../Finaltest-phase5b/graphics/src/Renderer.cpp#L16) → [graphics/src/Renderer.cpp:38](../Finaltest-phase5b/graphics/src/Renderer.cpp#L38) → [graphics/src/Renderer.cpp:323](../Finaltest-phase5b/graphics/src/Renderer.cpp#L323)。

## GFX-05 Scene Graph、车辆运动、曲线插值与交互

1. **功能与课程评分项**　层次化系统 10 分，动画与交互 10 分，高级特性 10 分。
2. **实际演示操作**　用 4 跟随 AGV，按 F8 展开层级。用 2 和 F4 对比转角轨迹，使用箭头、滚轮、按住 Space 暂停与 R 复位。
3. **页面或程序入口**　wmain 的键鼠循环 → buildSceneGraph 和 robot。
4. **HTTP 接口**　不适用。
5. **完整相对路径、符号与行号**　[graphics/src/main.cpp:179](../Finaltest-phase5b/graphics/src/main.cpp#L179)、[graphics/src/SceneGraph.cpp:117](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L117)、[graphics/src/SceneGraph.cpp:49](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L49)、[graphics/src/SceneGraph.cpp:88](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L88)、[graphics/src/SceneGraph.cpp:31](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L31)、[graphics/src/SceneGraph.cpp:166](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L166)。
6. **上下游调用关系**　GLFW 事件更新相机和实验开关 → draw 用 elapsed 每帧构建节点 → robot 计算位置朝向、轮转和升降 → collect 形成渲染部件。
7. **核心代码**

[graphics/src/SceneGraph.cpp:38](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L38)（第 38–43 行）

```cpp
    const auto enter = glm::mix(center, scene.center(path[waypoint - 1]), cornerRadius);
    const auto leave = glm::mix(center, scene.center(path[waypoint + 1]), cornerRadius);
    const float t = (relative + cornerRadius) / (2.f * cornerRadius);
    // 三个控制点均在该可通行单元格内，二次贝塞尔段始终位于控制点的凸包。
    return glm::mix(glm::mix(enter, center, t), glm::mix(center, leave, t), t);
}
```

8. **按执行顺序读代码**

   1. 车体节点有底盘、各轮、升降台等子节点，货物再挂升降台。collect 用 parent×local 传递，让货物随车和升降运动。
   2. 已规划或执行的车辆按时间和单位速度推进；到达后的完成态定在末点。两次邻近路径采样得切向，atan2 将切向转为车头角。
   3. 转角附近用入点、格中心、出点做二次 Bézier，代码做嵌套 glm::mix，等价于 B(t) = (1−t)²·enter + 2(1−t)t·center + t²·leave。其控制凸包在可走格，直段则线性。F4 关闭圆角，F8 仅改层级局部高度。

9. **输入、输出及数据库变化**　输入 scene、elapsed、开关与相机状态，输出节点世界姿态、路线与连续动画。离线无 HTTP 或数据库变更。
10. **实现理由**　用时间驱动可在不同帧率取同一时间点的姿态。路径平滑仅改变展示，服务端四邻接路线维持其离散语义。
11. **现场问答**　如何验证父子变换和曲线？verifyGraph 检查父平移旋转乘子缩放、按段采样格内路径，再比 30 FPS 与 120 FPS 同一时刻姿态。
12. **IDE 跳转顺序**　[graphics/src/main.cpp:179](../Finaltest-phase5b/graphics/src/main.cpp#L179) → [graphics/src/SceneGraph.cpp:117](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L117) → [graphics/src/SceneGraph.cpp:49](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L49) → [graphics/src/SceneGraph.cpp:31](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L31) → [graphics/src/SceneGraph.cpp:88](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L88) → [graphics/src/SceneGraph.cpp:166](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L166)。

## GFX-06 Shadow Mapping 与透明混合

1. **功能与课程评分项**　高级特性 10 分和控制变量截图。
2. **实际演示操作**　用 1 与 F6 对比地板阴影，用 3 和 F5 对比目标框能否看到后面的货物。
3. **页面或程序入口**　Renderer::draw 的阴影通道、相机不透明及透明通道。
4. **HTTP 接口**　不适用。
5. **完整相对路径、符号与行号**　[graphics/src/Renderer.cpp:13](../Finaltest-phase5b/graphics/src/Renderer.cpp#L13)、[graphics/src/Renderer.cpp:84](../Finaltest-phase5b/graphics/src/Renderer.cpp#L84)、[graphics/src/Renderer.cpp:53](../Finaltest-phase5b/graphics/src/Renderer.cpp#L53)、[graphics/src/Renderer.cpp:332](../Finaltest-phase5b/graphics/src/Renderer.cpp#L332)、[graphics/src/Renderer.cpp:380](../Finaltest-phase5b/graphics/src/Renderer.cpp#L380)。
6. **上下游调用关系**　从光源先画不透明物的深度 → 主相机片段采样阴影图 → 画不透明物 → 排序后画透明物 → 恢复渲染状态。
7. **核心代码**

[graphics/src/Renderer.cpp:380](../Finaltest-phase5b/graphics/src/Renderer.cpp#L380)（第 380–385 行）

```cpp
    glBlendFunc(GL_SRC_ALPHA, GL_ONE_MINUS_SRC_ALPHA);
    glDepthMask(GL_FALSE);
    for (auto* part : translucent) drawSurface(*part, part->surface.opacity);
    glDepthMask(GL_TRUE);
    glDisable(GL_BLEND);
    glDisable(GL_CULL_FACE);
```

8. **按执行顺序读代码**

   1. 1024² 深度纹理挂到 FBO，光源用正交投影，先生成最靠近光源的深度。
   2. 相机片段用光空间坐标比较 3×3 邻近深度，带偏移减少自阴影。多个样本均值让边缘变化缓和。
   3. 透明物按视距远到近，保留当前相机通道的深度测试配置。用源 alpha 混合，颜色 C_out = α·C_src + (1−α)·C_dst。绘制罩壳时剔除背面并关深度写入，绘完恢复写入。

9. **输入、输出及数据库变化**　输入世界物体、光空间矩阵、相机、opacity。输出主帧与临时阴影图，状态局限于渲染上下文。
10. **实现理由**　深度图让遮挡判断来自光源视点。透明最后排序和关写入，可以在通过测试的片元处与已绘颜色混合。
11. **现场问答**　为什么透明仍要用深度测试？近处的不透明物应该挡住透明件。禁止深度写入让透明片元按排序混合，通用复杂交叉透明仍可能有排序近似。
12. **IDE 跳转顺序**　[graphics/src/Renderer.cpp:84](../Finaltest-phase5b/graphics/src/Renderer.cpp#L84) → [graphics/src/Renderer.cpp:332](../Finaltest-phase5b/graphics/src/Renderer.cpp#L332) → [graphics/src/Renderer.cpp:53](../Finaltest-phase5b/graphics/src/Renderer.cpp#L53) → [graphics/src/Renderer.cpp:380](../Finaltest-phase5b/graphics/src/Renderer.cpp#L380)。

## GFX-07 控制变量、真实读回与证据解释

1. **功能与课程评分项**　对比截图与数据分析 10 分，工程规范证据。
2. **实际演示操作**　打开已有 CSV 和对应 PNG，同机位对照。需要本地复核时，用候选 EXE 与同一 fixture 跑 verify 参数，使用新捕获目录。
3. **页面或程序入口**　wmain 的 verify 分支、verifyFrame、Measure-NexusGraphics.ps1。
4. **HTTP 接口**　不适用。程序参数 --verify、--camera、--size、--time、--experiment、--capture。
5. **完整相对路径、符号与行号**　[graphics/src/main.cpp:58](../Finaltest-phase5b/graphics/src/main.cpp#L58)、[graphics/src/main.cpp:125](../Finaltest-phase5b/graphics/src/main.cpp#L125)、[graphics/src/main.cpp:128](../Finaltest-phase5b/graphics/src/main.cpp#L128)、[tools/Measure-NexusGraphics.ps1:42](../Finaltest-phase5b/tools/Measure-NexusGraphics.ps1#L42)、[graphics/src/main.cpp:149](../Finaltest-phase5b/graphics/src/main.cpp#L149)。
6. **上下游调用关系**　脚本按机位循环 baseline 与实验变量 → wmain 固定参数画帧 → glReadPixels / BMP → 脚本算变化像素、RGB 绝对差与帧哈希。
7. **核心代码**

[tools/Measure-NexusGraphics.ps1:46](../Finaltest-phase5b/tools/Measure-NexusGraphics.ps1#L46)（第 46–52 行）

```powershell
        $lines = @(& $exe --verify --camera $camera --size 1920x1080 --time $time --experiment $mode --capture $bmp)
        if ($LASTEXITCODE -ne 0) { throw "Rendering failed for $camera/$mode." }
        $frame = $lines | Select-Object -Last 1
        if ($frame -notmatch '1920x1080, geometryPixels=([0-9]+), frameHash=([0-9a-f]{16})') {
            throw "Invalid framebuffer evidence for $camera/$mode."
        }
        $geometry = [int]$Matches[1]
```

8. **按执行顺序读代码**

   1. 固定 fixture、相机、分辨率和时间。先运行 CPU 层次、曲线、安全路径和相机控制检查。
   2. 在真正 OpenGL 帧缓冲读回颜色。脚本以相同机位基线为对照，任一 RGB 通道变化记一个 changedPixels。
   3. rgbAbsoluteSum 是三通道绝对差之和。观察差异区域与原理一起解释，GPU 驱动变化可能改变哈希。

9. **输入、输出及数据库变化**　输入固定场景和控制变量，输出截图、frameHash、像素差及日志，无数据库变化。
10. **实现理由**　自动固定影响因素使实验可重现，绝对差和变化像素从不同角度量化画面变化。
11. **现场问答**　变化像素多就表示渲染正确吗？变化只表明帧确实不同。判断正确需要结合画面区域、预期物理效果和已有数值验证。
12. **IDE 跳转顺序**　[tools/Measure-NexusGraphics.ps1:42](../Finaltest-phase5b/tools/Measure-NexusGraphics.ps1#L42) → [graphics/src/main.cpp:58](../Finaltest-phase5b/graphics/src/main.cpp#L58) → [graphics/src/main.cpp:125](../Finaltest-phase5b/graphics/src/main.cpp#L125) → [graphics/src/SceneGraph.cpp:166](../Finaltest-phase5b/graphics/src/SceneGraph.cpp#L166)。
## 原生帧差记录

1920×1080，合计 2,073,600 像素。每行与同一机位基线比较。候选原生 EXE 的 5-A 帧读回日志与 Phase 4 CSV 中各帧哈希一致，Phase 5-B Windows 包沿用同一原生二进制。候选 EXE SHA-256 为 dcfdc9d5145be867f466dd34ef8903e9e7b11cfeec623bef880c996ad0aed134。实测 OpenGL 3.3 Core、NVIDIA RTX 5070 Ti / 621.24。测试环境与其他 Windows 机器分开记录。[帧差 CSV](../Finaltest-phase5b/evidence/phase-4/graphics/frame-differences.csv) · [候选原生帧日志](../Finaltest-phase5b/evidence/phase-5a/logs/native-candidate-frames.txt) · [重建帧日志](../Finaltest-phase5b/evidence/phase-5a/logs/native-rebuilt-frames.txt) · [原生 EXE 清单](../NEXUS-Phase5B-WAR-65079bfc10e6/payload/release.json)

| 机位 / 时间 | 开关 | 单一设置变动 | 变化像素 | RGB 绝对差和 |
| --- | --- | --- | ---: | ---: |
| 总览 / 0.75 s | F1 no-depth | 主相机深度测试 | 33,698 | 2,329,453 |
| 总览 / 0.75 s | F2 no-phong | Phong 光照分支 | 500,411 | 20,988,321 |
| 总览 / 0.75 s | F3 no-texture | UV 采样 | 502,445 | 23,741,383 |
| 总览 / 0.75 s | F6 no-shadows | 阴影开关 | 228,169 | 5,432,617 |
| 总览 / 0.75 s | F7 shifted-light | 世界光源位置 | 497,246 | 19,092,413 |
| 转角 / 1.40 s | F4 linear-path | 二次曲线切线性插值 | 3,720 | 344,624 |
| 目标 / 0.75 s | F5 opaque | 透明目标框的混合 | 177,112 | 27,668,946 |
| 跟随 / 0.75 s | F8 exploded | 升降台和货物垂直分离 | 169,178 | 22,445,963 |

深度差异主要用仓库货架、地板等遮挡位置解释。改光源位置会在同一变量下同时改变直射光项和阴影投影。转角组差异集中在局部拖迹和车辆位置。透明组比较目标框后方货物是否可见。可直接打开 [原生实验拼图](../Finaltest-phase5b/evidence/phase-4/graphics/review-sheet.png) 及 [同机原生帧目录](../Finaltest-phase5a/.local/final-evidence/native-candidate/)。

正式报告需要按考核方案整理中文注释、原理、插图数据和 15 页版式，现场问答按照老师实际抽查完成。 [评分与证据映射](06_四科评分要求与实际功能映射.md)
