import * as T from 'three'

const sides = 8
const step = (2 * Math.PI) / sides
const radius = 0.89
const center = 0.23
const setback = 0.123
const paneRadius = 0.648
const frameDepth = 0.017
const bevel = 0.0015
export const glassDepth = -0.042
// Display-space tint and base opacity of the markings on the glass.
export const glassInk = new T.Vector4(0.37, 0.83, 1, 0.37)

function corner(r: number, index: number, inset = 0) {
  const angle = index * step
  return new T.Vector2(
    r * Math.cos(angle) - inset * Math.sin(angle),
    center + r * Math.sin(angle) + inset * Math.cos(angle),
  )
}

// Set the straight runs back equally on either side of each vertex.
function rounded(points: T.Vector2[], setback: number) {
  const path = new T.Shape()
  for (let i = 0; i < points.length; i++) {
    const point = points[i]
    const cut = (toward: T.Vector2) =>
      point.clone().lerp(toward, setback / point.distanceTo(toward))
    const start = cut(points[(i + points.length - 1) % points.length])
    const end = cut(points[(i + 1) % points.length])
    if (i) path.lineTo(start.x, start.y)
    else path.moveTo(start.x, start.y)
    path.quadraticCurveTo(point.x, point.y, end.x, end.y)
  }
  path.closePath()
  return path
}

function octagon(r: number) {
  return rounded(
    Array.from({ length: sides }, (_, i) => corner(r, i)),
    setback,
  )
}

// Each cutout is convex and wound counterclockwise. Its inward-facing edge
// planes give the clearance to the closest strut, including rounded corners.
function windowSightlines(frame: T.Shape, camera: T.PerspectiveCamera) {
  const openings = frame.holes.map((hole) => {
    const points = hole.getPoints(12)
    return points.slice(1).map((b, i) => {
      const a = points[i]
      const normal = new T.Vector3(a.y - b.y, b.x - a.x, 0).normalize()
      return new T.Plane().setFromNormalAndCoplanarPoint(normal, new T.Vector3(a.x, a.y, 0))
    })
  })
  const front = new T.Plane(new T.Vector3(0, 0, 1), -(glassDepth + frameDepth))
  const back = new T.Plane(new T.Vector3(0, 0, 1), -glassDepth)
  const entry = new T.Vector3()
  const exit = new T.Vector3()
  const source = new T.Vector2()
  const sight = new T.Raycaster()
  const coreRadius = 0.005

  return ({ x, y, z }: T.Vector3) => {
    if (Math.abs(z) > 1 || Math.abs(x) > 1.01 || Math.abs(y) > 1.01) return 0
    sight.setFromCamera(source.set(x, y), camera)
    sight.ray.intersectPlane(front, entry)
    sight.ray.intersectPlane(back, exit)
    // The same pane must admit the ray at both faces of the recessed frame.
    for (const edges of openings) {
      let clearance = Infinity
      for (const edge of edges) {
        clearance = Math.min(clearance, edge.distanceToPoint(entry), edge.distanceToPoint(exit))
        if (clearance <= bevel - coreRadius) break
      }
      if (clearance > bevel - coreRadius)
        return T.MathUtils.smoothstep(clearance - bevel, -coreRadius, coreRadius)
    }
    return 0
  }
}

// Follow the same tangent points as the right edge of the octagon,
// then ease the two sloping sections into the floor and ceiling.
export function ribProfile(floor: number, ceiling: number) {
  const r = radius + 0.04
  const tip = corner(r, 0)
  const slope = corner(r, 1).sub(tip).normalize()
  const tangent = tip.clone().addScaledVector(slope, setback)
  const shoulder = corner(r, 1)
  const bend = tip.clone().addScaledVector(slope, 0.56)
  const path = new T.Path()
  path.moveTo(shoulder.x, floor)
  path.lineTo(shoulder.x, 2 * center - shoulder.y - 0.16)
  path.quadraticCurveTo(shoulder.x, 2 * center - shoulder.y, bend.x, 2 * center - bend.y)
  path.lineTo(tangent.x, 2 * center - tangent.y)
  path.quadraticCurveTo(tip.x, tip.y, tangent.x, tangent.y)
  path.lineTo(bend.x, bend.y)
  path.quadraticCurveTo(shoulder.x, shoulder.y, shoulder.x, shoulder.y + 0.16)
  path.lineTo(shoulder.x, ceiling)
  return path.getPoints(12)
}

export function windowBay(
  hull: T.Group,
  plate: T.MeshStandardMaterial,
  aluminum: T.MeshStandardMaterial,
  camera: T.PerspectiveCamera,
) {
  const wall = new T.Shape([
    new T.Vector2(-2.5, -1),
    new T.Vector2(2.5, -1),
    new T.Vector2(2.5, 1.7),
    new T.Vector2(-2.5, 1.7),
  ])
  wall.holes.push(octagon(radius))
  hull.add(new T.Mesh(new T.ShapeGeometry(wall), plate))

  function press(shape: T.Shape, finish: T.Material, z: number, depth: number) {
    const section = new T.ExtrudeGeometry(shape, {
      bevelSegments: 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      depth,
    })
    const part = new T.Mesh(section, finish)
    part.position.z = z
    hull.add(part)
  }

  // The opening keeps its cross-section all the way back to the glass.
  const lining = new T.MeshStandardMaterial({ color: 0x6c7d98, metalness: 0.35, roughness: 0.49 })
  const tunnel = octagon(radius + 0.02)
  tunnel.holes.push(octagon(radius))
  press(tunnel, lining, glassDepth, -glassDepth)
  const lip = octagon(radius + 0.012)
  lip.holes.push(octagon(radius - 0.003))
  press(lip, aluminum, -0.01, 0.011)

  // Cut all nine panes from one frame, including the fillet where each
  // divider meets the central pane and the edge of the window.
  const frame = octagon(radius)
  frame.holes.push(octagon(paneRadius - 0.008))
  for (let i = 0; i < sides; i++) {
    const inset = 0.007
    frame.holes.push(
      rounded(
        [
          corner(paneRadius + 0.011, i, inset),
          corner(radius - 0.018, i, inset),
          corner(radius - 0.018, i + 1, -inset),
          corner(paneRadius + 0.011, i + 1, -inset),
        ],
        0.044,
      ),
    )
  }
  const framing = new T.MeshStandardMaterial({ color: 0x38455c, metalness: 0.52, roughness: 0.37 })
  press(frame, framing, glassDepth, frameDepth)
  return {
    panes: new T.ShapeGeometry(octagon(radius)),
    flareVisibility: windowSightlines(frame, camera),
  }
}
