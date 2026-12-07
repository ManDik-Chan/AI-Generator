// Camera maths for the browser floor view. Pure functions only: no drawing and no requests.
// World units are grid cells. x runs along columns, y along rows, z up. Cell [c, r] has its centre at
// (c + 0.5, r + 0.5). This is the same right-handed mapping that contracts/README.md gives the native viewer.

export interface Camera {
  /** Rotation around the vertical axis, in degrees. 0 looks along +y with columns running left to right. */
  yaw: number
  /** Elevation in degrees: 90 looks straight down, lower values tilt towards the horizon. */
  pitch: number
  /** Pixels per grid cell. */
  zoom: number
  panX: number
  panY: number
}

export interface Viewport { width: number; height: number; columns: number; rows: number }
export interface Point3 { x: number; y: number; z: number }
export interface Projected { x: number; y: number; depth: number }

const ZOOM_LIMITS = [8, 120] as const

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value))
const radians = (degrees: number) => degrees * Math.PI / 180

/** A camera that fits the whole floor in the viewport at a three-quarter angle. */
export function fitCamera({ width, height, columns, rows }: Viewport, yaw = 18, pitch = 58): Camera {
  const camera = { yaw, pitch, zoom: 1, panX: 0, panY: 0 }
  const corners: Point3[] = [
    { x: 0, y: 0, z: 0 }, { x: columns, y: 0, z: 0 }, { x: 0, y: rows, z: 0 }, { x: columns, y: rows, z: 0 },
    { x: 0, y: 0, z: 1.5 }, { x: columns, y: rows, z: 1.5 }
  ]
  const unit = corners.map(point => project(point, camera, { width: 0, height: 0, columns, rows }))
  const spanX = Math.max(...unit.map(p => p.x)) - Math.min(...unit.map(p => p.x))
  const spanY = Math.max(...unit.map(p => p.y)) - Math.min(...unit.map(p => p.y))
  const zoom = clamp(Math.min((width - 32) / Math.max(spanX, 1), (height - 32) / Math.max(spanY, 1)), ZOOM_LIMITS)
  const middleY = (Math.max(...unit.map(p => p.y)) + Math.min(...unit.map(p => p.y))) / 2
  return { ...camera, zoom, panY: -middleY * zoom }
}

/**
 * Orthographic projection around the centre of the floor. A larger depth is nearer the viewer,
 * so drawing in ascending depth paints far objects first.
 */
export function project(point: Point3, camera: Camera, viewport: Viewport): Projected {
  const yaw = radians(camera.yaw)
  const pitch = radians(camera.pitch)
  const dx = point.x - viewport.columns / 2
  const dy = point.y - viewport.rows / 2
  const rx = dx * Math.cos(yaw) - dy * Math.sin(yaw)
  const ry = dx * Math.sin(yaw) + dy * Math.cos(yaw)
  return {
    x: viewport.width / 2 + camera.panX + camera.zoom * rx,
    y: viewport.height / 2 + camera.panY + camera.zoom * (ry * Math.sin(pitch) - point.z * Math.cos(pitch)),
    depth: ry * Math.cos(pitch) + point.z * Math.sin(pitch)
  }
}

/** The eight corners of an axis-aligned box standing on the floor. */
export function boxCorners(x: number, y: number, width: number, depth: number, height: number): Point3[] {
  return [0, height].flatMap(z => [[0, 0], [1, 0], [1, 1], [0, 1]]
    .map(([cx, cy]) => ({ x: x + (cx - 0.5) * width, y: y + (cy - 0.5) * depth, z })))
}
