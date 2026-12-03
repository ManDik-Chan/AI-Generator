import "server-only";

/*
 * Native renderer evidence. Rows are evidence/phase-4/graphics/frame-differences.csv
 * (frozen Nexus.exe, SHA-256 7091f2da…6814), reproduced on 2026-12-03 with
 * tools/Measure-NexusGraphics.ps1 on the same machine: all twelve frame hashes matched.
 * Images under features/nexus-showcase/assets/native are those 1920×1080 captures, resized to WebP.
 */

export const nativeRun = {
  exeSha256: "7091f2dab528ae4ad896d9f5aad0bee5f2962c9724a5745048901b2e173e6814",
  gpu: "NVIDIA GeForce RTX 5070 Ti · driver 621.24",
  gl: "OpenGL 3.3.0 Core Profile",
  scene: "warehouse-demo · 20 × 12 网格 · 6 个障碍 · 7 个路径点",
  size: "1920 × 1080",
  totalPixels: 2_073_600,
  verified: [
    "场景层次、圆角路径采样与 30 / 120 FPS 动画一致",
    "相机输入：拖拽、滚轮、方向键、暂停、重置与缩放钳制",
  ],
} as const;

export type Camera = "overview" | "route" | "target" | "hierarchy";

export interface FrameRow {
  camera: Camera;
  experiment: string;
  timeSeconds: number;
  geometryPixels: number;
  changedPixels: number;
  rgbAbsoluteSum: number;
  frameHash: string;
}

export const frameRows: FrameRow[] = [
  { camera: "overview", experiment: "baseline", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 0, rgbAbsoluteSum: 0, frameHash: "c29e42d34d65bf9c" },
  { camera: "overview", experiment: "no-depth", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 33698, rgbAbsoluteSum: 2329453, frameHash: "335aeea31c0b8785" },
  { camera: "overview", experiment: "no-phong", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 500411, rgbAbsoluteSum: 20988321, frameHash: "c6b6902a608ff81f" },
  { camera: "overview", experiment: "no-texture", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 502445, rgbAbsoluteSum: 23741383, frameHash: "78708ab08e03cd4d" },
  { camera: "overview", experiment: "no-shadows", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 228169, rgbAbsoluteSum: 5432617, frameHash: "832bc3a84d2aaab1" },
  { camera: "overview", experiment: "shifted-light", timeSeconds: 0.75, geometryPixels: 504433, changedPixels: 497246, rgbAbsoluteSum: 19092413, frameHash: "b95a13cfa0c07181" },
  { camera: "route", experiment: "baseline", timeSeconds: 1.4, geometryPixels: 1194207, changedPixels: 0, rgbAbsoluteSum: 0, frameHash: "77284e24c841a722" },
  { camera: "route", experiment: "linear-path", timeSeconds: 1.4, geometryPixels: 1194207, changedPixels: 3720, rgbAbsoluteSum: 344624, frameHash: "67cb864a53e11cf0" },
  { camera: "target", experiment: "baseline", timeSeconds: 0.75, geometryPixels: 1943854, changedPixels: 0, rgbAbsoluteSum: 0, frameHash: "676b7e80b594a3c6" },
  { camera: "target", experiment: "opaque", timeSeconds: 0.75, geometryPixels: 1943854, changedPixels: 177112, rgbAbsoluteSum: 27668946, frameHash: "fdbee88edb0d51ae" },
  { camera: "hierarchy", experiment: "baseline", timeSeconds: 0.75, geometryPixels: 2038452, changedPixels: 0, rgbAbsoluteSum: 0, frameHash: "a354a9c6de2dfc40" },
  { camera: "hierarchy", experiment: "exploded", timeSeconds: 0.75, geometryPixels: 2043753, changedPixels: 169178, rgbAbsoluteSum: 22445963, frameHash: "42f83a076cb0739f" },
];

export interface Comparison {
  id: string;
  key: string;
  camera: Camera;
  title: string;
  variable: string;
  explanation: string;
}

/** The single changed variable per pair, from graphics/EXPERIMENTS.md (F1–F8). */
export const comparisons: Comparison[] = [
  { id: "no-depth", key: "F1", camera: "overview", title: "深度测试", variable: "相机通道的深度测试", explanation: "关闭后，可见性改由绘制顺序决定；地面在场景图中最后绘制，正是为了让这一错误可见。" },
  { id: "no-phong", key: "F2", camera: "overview", title: "Phong 光照", variable: "环境光、漫反射与高光", explanation: "关闭环境光、漫反射与高光这一组光照项，其余着色不变。" },
  { id: "no-texture", key: "F3", camera: "overview", title: "纹理采样", variable: "UV 纹理采样", explanation: "关闭 UV 纹理采样，表面只保留材质基色。" },
  { id: "no-shadows", key: "F6", camera: "overview", title: "阴影", variable: "光源深度图阴影采样（3×3 PCF）", explanation: "关闭光源深度图的比较，遮挡比例 s 恒为 0，投影消失。" },
  { id: "shifted-light", key: "F7", camera: "overview", title: "光源位置", variable: "世界空间光源位置", explanation: "只移动世界空间中的光源位置：漫反射、高光与阴影一起随之改变。" },
  { id: "linear-path", key: "F4", camera: "route", title: "路径插值", variable: "转角的二次 Bézier 插值", explanation: "服务端路线仍是四邻域离散格；关闭圆角后轨迹在转角处变为直角折线。只改动 3,720 个像素。" },
  { id: "opaque", key: "F5", camera: "target", title: "透明混合", variable: "目标罩的 alpha 混合", explanation: "开启时罩壳 α = 0.35、关闭深度写入、在不透明几何之后绘制，能看到罩内两只货箱；关闭后罩壳成为不透明立方体。" },
  { id: "exploded", key: "F8", camera: "hierarchy", title: "场景层次", variable: "同一层次中升降台与货物的竖直分离", explanation: "车体、车轮、升降台、货物是同一棵树：分解后升降台和货物仍继承车体的位置与朝向。" },
];

export function frameRow(camera: Camera, experiment: string) {
  return frameRows.find((row) => row.camera === camera && row.experiment === experiment);
}

export const sequenceTimes = ["0.00", "0.75", "1.50", "2.25", "3.00", "3.75", "4.50", "5.25"] as const;

/** Native frames captured with `Nexus.exe --verify --camera <c> --size 1280x720 --time <t>` on 2026-12-03. */
export const sequenceHashes: Record<"hierarchy" | "overview", string[]> = {
  hierarchy: ["e68a0d66629048d7", "b0fff5fe6ef32ec3", "1143628bfa32fd2a", "cfef6760fb3ee116", "d0a6df165e16bb40", "3cd8f725e97240bf", "1125e59ebcbbce37", "b4bfa4738e3aba83"],
  overview: ["a91e8311c2046b2e", "507c503d47d95c6b", "7e89e92b3037d8b5", "cb5a51562a16ac7e", "04c19c16c465723d", "06fd547686abc94e", "5a09553a9b3e0872", "a8b6dc4b651bee25"],
};

export const formulas: [string, string][] = [
  ["层次变换", "M = T·R·S，W = W_parent·M，p_clip = P·V·W·p"],
  ["法线矩阵", "n_w = normalize((mat3(W)⁻¹)ᵀ·n)"],
  ["Phong", "D = max(n·l, 0)，S = max(v·reflect(−l, n), 0)²⁴"],
  ["着色输出", "0.40·C + V·(0.60·D·C + 0.23·S)，V = 1 − 0.60·s"],
  ["透明混合", "C_out = α·C_s + (1 − α)·C_d，α = 0.35"],
  ["转角插值", "B(t) = (1−t)²P₀ + 2(1−t)t·P₁ + t²P₂，半径 0.44 格"],
];

/** Mirrors buildSceneGraph() and robot() in graphics/src/SceneGraph.cpp at the frozen commit. */
export const sceneTree = [
  { name: "root", depth: 0, detail: "buildSceneGraph(scene, elapsed, …)" },
  { name: "blocked ×6", depth: 1, detail: "障碍单元上的盒体（场景 JSON 的 blocked）" },
  { name: "locations ×4", depth: 1, detail: "A-01 · B-02 · C-03 · D-04 的通道格标记" },
  { name: "path ×7", depth: 1, detail: "任务路径格标记，可选第一个转角附近的轨迹条" },
  { name: "target", depth: 1, detail: "两只货箱 + α = 0.35 的罩壳" },
  { name: "AGV-01 body", depth: 1, detail: "位置与朝向来自圆角路径，按时间循环" },
  { name: "chassis", depth: 2, detail: "盒体，继承车体变换" },
  { name: "wheels ×4", depth: 2, detail: "圆柱体，随行驶距离滚动" },
  { name: "lift", depth: 2, detail: "只改变局部高度（分解模式 +0.39 格）" },
  { name: "platform · cargo", depth: 3, detail: "继承 车体 → 升降台 两级变换" },
  { name: "floor", depth: 1, detail: "最后绘制，便于观察关闭深度测试的错误" },
] as const;
