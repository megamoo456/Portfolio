import * as T from 'three'

const { sin, cos, abs, PI, hypot } = Math
const tau = PI * 2
const navy = 0x142b43,
  white = 0xfffaf0,
  blue = 0x1866bd,
  gold = 0xffb330
const red = 0xe1483f,
  turquoise = 0x12b8a3,
  black = 0x182531,
  sand = 0xe9a560

// A route is measured in metres. Small quarter-circles keep turning vehicles
// tangent to the street while leaving both sidewalks clear.
function circuit(left, top, right, bottom, r) {
  const segments = []
  let length = 0
  for (const [x, z, angle, straight] of [
    [left + r, top + r, PI, right - left - r * 2],
    [right - r, top + r, 1.5 * PI, bottom - top - r * 2],
    [right - r, bottom - r, 2 * PI, right - left - r * 2],
    [left + r, bottom - r, 2.5 * PI, bottom - top - r * 2],
  ]) {
    segments.push({ x, z, angle, start: length })
    length += (r * PI) / 2 + straight
  }
  function position(distance, out) {
    const s = ((distance % length) + length) % length
    let i = 3
    while (segments[i].start > s && i > 0) i--
    const { x, z, angle, start } = segments[i]
    const turn = Math.min((s - start) / r, PI / 2)
    const a = angle + turn,
      offset = s - start - r * turn
    out.x = x + r * cos(a) - offset * sin(a)
    out.z = z + r * sin(a) + offset * cos(a)
    out.heading = -a
    return out
  }
  return { position, length }
}

export function createLife(scene, colliders, panes, lamps) {
  // Local coordinate systems for moving parts. Each primitive type shares
  // one instanced draw call across the town, including cast shadows.
  const root = new T.Matrix4(),
    local = new T.Matrix4(),
    world = new T.Matrix4()
  const pos = new T.Vector3(),
    scale = new T.Vector3(),
    angles = new T.Euler(),
    q = new T.Quaternion()
  const palette = new Map()
  const lit = new T.MeshLambertMaterial()
  const bright = new T.MeshBasicMaterial()
  const batches = []
  function batch(geometry, capacity, material = lit) {
    const mesh = new T.InstancedMesh(geometry, material, capacity)
    const colors = new Array(capacity)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = material === lit
    scene.add(mesh)
    const entry = { mesh, colorsChanged: false }
    batches.push(entry)
    return (x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => {
      local.compose(
        pos.set(x, y, z),
        q.setFromEuler(angles.set(rx, ry, rz, 'YXZ')),
        scale.set(w, h, d),
      )
      const index = mesh.count++
      mesh.setMatrixAt(index, world.multiplyMatrices(root, local))
      if (colors[index] !== c) {
        if (!palette.has(c)) palette.set(c, new T.Color(c))
        mesh.setColorAt(index, palette.get(c))
        colors[index] = c
        entry.colorsChanged = true
      }
    }
  }
  function anchor(x, y, z, heading = 0, pitch = 0, roll = 0) {
    root.makeRotationFromEuler(angles.set(pitch, heading, roll, 'YXZ'))
    root.setPosition(x, y, z)
  }
  const cube = new T.BoxGeometry()
  const box = batch(cube, 640)
  const bulb = batch(cube, 144, bright)
  const gem = batch(new T.IcosahedronGeometry(), 448)
  const tube = batch(new T.CylinderGeometry(1, 1, 1, 10), 160)
  const twoSided = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const sailGeo = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3),
  )
  sailGeo.computeVertexNormals()
  const sail = batch(sailGeo, 24, twoSided)
  const wake = batch(new T.PlaneGeometry().rotateX(-PI / 2), 36, bright)
  const sides = []
  const rim = [
    [0, 0.44, 1.7],
    [-0.67, 0.38, 0.58],
    [-0.63, 0.33, -1.34],
    [0.63, 0.33, -1.34],
    [0.67, 0.38, 0.58],
  ]
  const keel = ([x, , z]) => [x * 0.65, -0.25, z * 0.78]
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i]
    const b = rim[(i + 1) % rim.length]
    sides.push(...a, ...b, ...keel(a), ...b, ...keel(b), ...keel(a))
    sides.push(...b, ...a, 0, 0.33, 0)
  }
  const hullGeo = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(sides, 3),
  )
  hullGeo.name = 'Harbor hulls'
  hullGeo.computeVertexNormals()
  const hull = batch(hullGeo, 5, twoSided)
  // The headlands and outer bay leave the full slalom free for competitors.
  const boats = [
    { x: 17.6, z: 26.6, rx: 3.3, rz: 2.25, turn: 0.14, phase: 1.6, paint: red },
    {
      x: 18.8,
      z: -27,
      rx: 4.1,
      rz: 2.44,
      turn: -0.13,
      phase: 0.9,
      paint: blue,
    },
    { x: 32.6, z: 5.8, rx: 2.4, rz: 8.5, turn: 0.1, phase: -2.2, paint: gold },
    {
      x: 36.1,
      z: -13.4,
      rx: 2.8,
      rz: 4.1,
      turn: -0.12,
      phase: 1.2,
      paint: red,
    },
    {
      x: -39.9,
      z: 2.2,
      rx: 2.1,
      rz: 7.2,
      turn: 0.1,
      phase: 2.1,
      paint: turquoise,
    },
  ]
  function harbor(t) {
    for (const [i, boat] of boats.entries()) {
      const a = t * boat.turn + boat.phase
      const x = boat.x + boat.rx * cos(a)
      const z = boat.z + boat.rz * sin(a)
      const heading = Math.atan2(
        -boat.rx * sin(a) * boat.turn,
        boat.rz * cos(a) * boat.turn,
      )
      anchor(x, -0.097, z, heading)
      for (const side of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const f = (t * 0.9 + j / 3) % 1
          wake(
            side * (0.36 + f * 0.68),
            0,
            -1.27 - f * 1.88,
            0.09 * (1 - f),
            1,
            (0.46 + f * 0.38) * sin(f * PI),
            j % 2 ? 0x74e8e3 : 0xa6efef,
            0,
            -side * 0.36,
          )
        }
      }
      anchor(
        x,
        0.045 + 0.065 * sin(t * 2.1 + i),
        z,
        heading,
        0.034 * sin(t * 1.75 + i),
        0.07 * cos(t * 1.3 + i),
      )
      hull(0, 0, 0, 1, 1, 1, boat.paint)
      box(0, 0.353, -0.32, 1.14, 0.055, 1.76, sand)
      for (const side of [-1, 1])
        box(
          side * 0.658,
          0.367,
          -0.38,
          0.077,
          0.068,
          1.89,
          white,
          0,
          -side * 0.021,
        )
      if (i === 0 || i === 3) {
        box(0, 0.66, 0.56, 0.81, 0.55, 0.77, white)
        box(0, 0.77, 0.57, 0.822, 0.21, 0.8, navy)
        box(0, 0.966, 0.56, 0.87, 0.13, 0.82, boat.paint)
        tube(0.3, 1.17, 0.36, 0.048, 0.45, 0.048, navy)
        for (const side of [-1, 1]) {
          box(
            side * 0.27,
            0.51,
            -0.68,
            0.38,
            0.26,
            0.43,
            side > 0 ? gold : blue,
          )
          tube(side * 0.66, 0.31, -0.49, 0.11, 0.24, 0.11, black)
        }
        if (i === 0) {
          // Haul the net from the stern. Inherit the roll of the hull.
          const haul = pulse(t % 5, 2.4, 3.2, 4.8)
          root.multiply(local.makeTranslation(0, 0.4, -1.09))
          root.multiply(local.makeRotationY(PI))
          root.scale(scale.setScalar(0.8))
          neighbor(blue, 0xba7047, 0.35 + haul * 0.65, 0, true)
          const y = -0.44 + haul * 0.84
          for (const side of [-1, 1]) {
            const hand = 0.67 + haul * 0.6
            const length = hand - y
            box(
              0.26 * side,
              (hand + y) / 2,
              0.71,
              0.023,
              hypot(0.54, length),
              0.023,
              sand,
              -Math.atan2(0.54, length),
            )
          }
          for (let j = 0; j < 4; j++) {
            const r = 0.32 - j * 0.043
            tube(0, y - j * 0.12, 0.98, r, 0.035, r, turquoise)
          }
          gem(0, y - 0.17, 0.98, 0.29, 0.103, 0.091, white)
        }
      } else {
        const breeze = 0.18 * sin(t * 1.4 + i) + 0.16
        tube(0, 1.99, 0.12, 0.043, 3.29, 0.043, sand)
        sail(0, 0.81, 0.12, 1.48, 2.72, 1, white, 0, PI / 2 + breeze)
        sail(0, 0.76, 0.19, 1.17, 2.09, 1, boat.paint, 0, -PI / 2 + breeze)
        sail(0, 3.26, 0.12, 0.54, 0.32, 1, boat.paint, 0, PI / 2 + 2 * breeze)
      }
    }
  }
  let night = false
  const starts = new Map()
  const action = (id, t) => starts.set(id, t)
  // Feathered light pools avoid an extra point-light calculation on every
  // town fragment, while the fixtures themselves stay fully emissive.
  const ring = new T.CircleGeometry(1, 24).rotateX(-PI / 2)
  const fade = new Float32Array(ring.attributes.position.count * 4).fill(1)
  for (let i = 1; i < ring.attributes.position.count; i++) fade[i * 4 + 3] = 0
  ring.setAttribute('color', new T.BufferAttribute(fade, 4))
  const pool = new T.InstancedMesh(
    ring,
    new T.MeshBasicMaterial({
      color: 0xffb254,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      opacity: 0.49,
      blending: T.AdditiveBlending,
    }),
    lamps.length + panes.length + 7,
  )
  scene.add(pool)
  pool.count = 0
  function light(x, z, w, d, y = 0.031) {
    pool.setMatrixAt(
      pool.count++,
      local.makeScale(w, 1, d).setPosition(x, y, z),
    )
  }
  for (const [x, z] of lamps) light(x, z, 2.12, 2.12)
  for (const [x, , z] of panes) light(x, z, 0.87, 1.42)
  for (const [x, z] of [
    [-17, 1],
    [-19, 13.5],
    [2, 2.6],
    [3, 17],
    [-14, -20],
    [10, -12.5],
    [10, 20],
  ])
    light(x, z, 2.75, 2.12, 0.084)
  pool.visible = false
  const lens = batch(new T.CylinderGeometry(1, 1, 1, 8), 32, bright)
  function lighting() {
    for (const [x, z] of lamps) lens(x, 2.49, z, 0.237, 0.433, 0.237, 0xffdf8a)
    for (const [x, y, z, w, h, d] of panes)
      bulb(x, y, z, w, h, d, x % 3 > 0.75 ? 0xffce79 : 0xffad52)
    for (const [x, z] of [
      [-17, 1.93],
      [-19, 14.54],
    ]) {
      for (let i = -3; i <= 3; i++)
        bulb(
          x + i * 0.57,
          2.12,
          z,
          0.088,
          0.13,
          0.093,
          i % 2 ? 0xffd172 : 0xff9752,
        )
    }
    lens(-14, 7.47, -25, 0.653, 0.9, 0.653, 0xffefb3)
    for (const z of [-20, 20])
      for (const x of [8.32, 11.68]) {
        lens(x, 3, z, 0.145, 0.18, 0.145, 0xffdb82)
      }
  }
  function setNight(on) {
    night = !!on
    pool.visible = night
  }

  const age = (id, t) => t - (starts.get(id) ?? -Infinity)
  const ease = (a, b, time) => T.MathUtils.smoothstep(time, a, b)
  const pulse = (s, peak, hold, end) =>
    ease(0, peak, s) * (1 - ease(hold, end, s))
  function stations(t) {
    // The laptop lid rotates about the rear hinge. Leave the screen readable
    // between visits, with a small closing movement before each reopen.
    const work = age('work', t)
    const shut = pulse(work, 0.19, 0.26, 0.73)
    anchor(2, 1.29, 2.355, 0, -0.225 + shut * 1.75)
    box(0, 0.463, 0, 1.46, 0.918, 0.106, navy)
    bulb(0, 0.46, 0.058, 1.321, 0.777, 0.017, work < 0.33 ? 0x144277 : 0x188bc4)
    for (let i = 0; i < 4; i++) {
      const w = 0.38 + i * 0.097
      bulb(
        -0.55 + w * 0.5,
        0.68 - i * 0.134,
        0.071,
        w,
        0.049,
        0.012,
        i === 1 ? 0xffd46e : white,
      )
    }
    bulb(0.449, 0.53, 0.074, 0.264, 0.35, 0.014, turquoise)
    bulb(0.449, 0.6, 0.083, 0.16, 0.046, 0.01, white)
    // Three sealed letters arc from the slot, flutter, settle, then fade
    // from view by shrinking against the pavement.
    for (let i = 0; i < 3; i++) {
      const s = age('contact', t) - i * 0.123
      if (s < 0 || s > 5) continue
      const u = Math.min(1, s / 0.98),
        spread = 1 - (1 - u) ** 2
      const size = 1 - ease(4.65, 5, s)
      const x = 3 + [-1.22, 0.38, 1.25][i] * spread
      const z = 17.47 + [1.05, 1.67, 0.91][i] * spread
      const y = 0.072 + 1.74 * (1 - u) + 5.15 * u * (1 - u)
      anchor(
        x,
        y,
        z,
        [-0.56, 0.29, 0.75][i] * spread,
        (-PI / 2) * u + 0.44 * sin(u * 4 * PI),
        0.31 * sin(u * tau),
      )
      root.scale(scale.setScalar(size))
      box(0, 0, 0, 0.79, 0.492, 0.04, white)
      for (const k of [-1, 1])
        box(0.178 * k, 0.106, 0.025, 0.421, 0.028, 0.019, blue, 0, 0, k * 0.565)
      box(0.266, 0.113, 0.036, 0.129, 0.14, 0.016, red)
      box(-0.188, -0.126, 0.034, 0.251, 0.025, 0.014, navy)
    }
    // Café menu opens above the table. The cup rises independently so
    // catching up to the table doesn't restart the drinking gesture.
    const open = pulse(age('about', t), 0.65, 3.4, 4.12)
    anchor(-17.28, 0.912, 15.9, 0, -PI / 2 + open * 1.18)
    box(0, 0.288, 0, 0.523, 0.58, 0.048, red)
    box(0, 0.283, 0.032, 0.464, 0.5, 0.015, white)
    for (let i = 0; i < 4; i++)
      box(
        -0.026,
        0.421 - i * 0.094,
        0.043,
        0.308,
        0.027,
        0.015,
        i === 0 ? red : navy,
      )
    const sip = age('sip', t),
      lift = pulse(sip, 0.59, 1.05, 1.64)
    const tilt = pulse(sip, 0.77, 0.93, 1.19)
    anchor(
      -16.75 + 0.075 * lift,
      1.014 + 0.37 * lift,
      15.77 + 0.64 * lift,
      0,
      0.67 * tilt,
    )
    tube(0, 0, 0, 0.155, 0.261, 0.155, red)
    tube(0, 0.132, 0, 0.155, 0.015, 0.155, white)
    tube(0, 0.141, 0, 0.129, 0.011, 0.129, 0x663624)
    for (const s of [-1, 1]) box(0.178, 0.07 * s, 0, 0.113, 0.04, 0.047, red)
    box(0.243, 0, 0, 0.04, 0.18, 0.048, red)
    if (lift < 0.3)
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.87 + i / 3) % 1,
          r = 0.028 * (1 - u)
        gem(0.037 * sin(u * tau), 0.175 + u * 0.39, 0, r, r * 1.61, r, white)
      }
    // Brass hammer, nails and short-lived sawdust at the workshop counter.
    const tools = age('tools', t)
    const swing = tools < 1.65 ? Math.max(0, sin(tools * PI * 3)) : 0
    anchor(-17, 1.49, 1.21)
    box(0, 0.021, 0, 1.64, 0.12, 0.29, sand)
    tube(-0.311, 0.152, 0, 0.043, 0.17, 0.043, navy)
    anchor(-16.65, 1.68, 1.21, 0, 0, -swing * 1.05)
    box(-0.32, 0, 0, 0.68, 0.08, 0.09, 0x995e35)
    box(-0.66, 0.021, 0, 0.178, 0.295, 0.146, navy)
    for (let i = 0; i < 6; i++) {
      const s = ((tools - 0.33) % 0.667) - i * 0.014
      if (tools < 0.33 || tools > 1.65 || s < 0 || s > 0.35) continue
      gem(
        -0.66 + cos(i * 2) * s * 2,
        3.95 * s - 11 * s * s,
        s * sin(i * 2),
        0.039,
        0.046,
        0.041,
        gold,
      )
    }
    // On activation, the brass telescope scans the bay.
    const scan = pulse(age('fortress', t), 0.84, 1.65, 2.65)
    anchor(-14, 1.71, -19.7, 1.26 - scan * 0.94, -0.27)
    tube(0, 0, 0.08, 0.192, 1.32, 0.192, gold, PI / 2)
    tube(0, 0, -0.64, 0.122, 0.28, 0.122, navy, PI / 2)
    tube(0, 0, 0.692, 0.251, 0.21, 0.251, navy, PI / 2)
    tube(0, 0, 0.806, 0.2, 0.024, 0.2, 0x51cfe9, PI / 2)
    for (const z of [0.21, -0.46])
      tube(0, 0, z, 0.207, 0.056, 0.207, navy, PI / 2)
    const liftBoard = pulse(age('marina', t), 0.56, 1.08, 1.76)
    anchor(
      10,
      0.59 + 0.37 * liftBoard,
      -12.11 + 0.29 * liftBoard,
      0.39 * liftBoard,
      0,
      0.18 * liftBoard,
    )
    box(0, 0, 0, 2.48, 0.347, 0.115, white)
    for (const j of [-1, 1])
      tube(1.24 * j, 0, 0, 0.173, 0.115, 0.173, white, PI / 2)
    for (let i = -1; i <= 1; i++)
      box(
        i * 0.18,
        0,
        0.063,
        0.092,
        0.347,
        0.034,
        [red, gold, blue][i + 1],
        0,
        0,
        -0.23,
      )
  }
  // Small vignettes reuse the pedestrian geometry and its existing draw calls.
  // Hands lift from the waist to eye level, knees fold on café chairs.
  function neighbor(top, skin, lift, kick = 0, hat = false, seated = false) {
    const h = seated ? -0.04 : 0
    gem(0, 0.82 + h, 0, 0.324, 0.393, 0.222, top)
    gem(0, 1.303 + h, 0, 0.289, 0.316, 0.287, skin)
    gem(0, 1.451 + h, -0.04, 0.31, 0.205, 0.292, navy)
    if (hat) {
      tube(0, 1.532 + h, 0, 0.4, 0.044, 0.4, sand)
      tube(0, 1.61 + h, 0, 0.27, 0.13, 0.27, gold)
    }
    for (const s of [-1, 1]) {
      const swing = s === 1 ? kick : 0
      box(0.103 * s, 1.31 + h, 0.25, 0.043, 0.068, 0.04, black)
      const angle = seated ? PI / 2 : swing
      gem(
        0.129 * s,
        0.534 - 0.19 * cos(angle) + h,
        0.18 * sin(angle),
        0.115,
        0.237,
        0.12,
        navy,
        -angle,
      )
      gem(
        0.129 * s,
        seated ? 0.24 : 0.12 + 0.31 * (1 - cos(swing)),
        0.036 + 0.36 * sin(angle),
        0.125,
        seated ? 0.23 : 0.115,
        0.16,
        seated ? navy : white,
      )
      gem(0.298 * s, 0.926 + h, 0.063, 0.111, 0.185, 0.13, top, -0.58)
      const reach = 1 + lift * 1.47
      gem(
        0.282 * s,
        0.896 + h - 0.165 * cos(reach),
        0.134 + 0.165 * sin(reach),
        0.09,
        0.241,
        0.1,
        skin,
        -reach,
      )
      gem(
        0.256 * s,
        0.896 + h - 0.34 * cos(reach),
        0.134 + 0.34 * sin(reach),
        0.088,
        0.1,
        0.096,
        skin,
      )
    }
  }

  let shutters = 0
  function neighbors(t, dt) {
    // At dusk the keeper pulls down the striped workshop shutters.
    shutters = T.MathUtils.damp(shutters, Number(night), 2.8, dt)
    anchor(-17, 0, 1.076)
    for (let i = 0; i < 8; i++) {
      const height = 0.014 + 0.12 * shutters
      box(
        0,
        2.547 - height * (i + 0.5),
        0,
        4.15,
        height,
        0.045,
        i % 2 ? blue : navy,
      )
    }
    box(
      0,
      2.54 - 8 * (0.014 + 0.12 * shutters),
      0.015,
      4.16,
      0.072,
      0.061,
      gold,
    )
    if (shutters < 0.999) {
      anchor(-18.23, 0, 1.62, PI * shutters + 0.23 * sin(t * 1.61))
      neighbor(turquoise, 0x975c3e, 0.35 + 0.26 * sin(t * 3) + shutters * 0.4)
      box(0, 0.804, 0.196, 0.358, 0.533, 0.045, sand)
    }

    // A conversation on the terrace. The empty table stays free for Amin.
    for (const side of [-1, 1]) {
      const talk = Math.max(0, side * sin(t * 1.32))
      anchor(
        -20.72 + side * 0.25,
        0.01,
        15.77 + side * 0.91,
        side > 0 ? PI + 0.2 : 0.2,
        0,
        talk * 0.09,
      )
      neighbor(
        side > 0 ? blue : red,
        side > 0 ? 0xecaa74 : 0x995334,
        talk * 0.63,
        false,
        false,
        true,
      )
      if (talk > 0.45) {
        for (let i = -1; i <= 1; i++) {
          const r = 0.088 * ease(0.45, 0.86, talk)
          gem(i * 0.16, 1.84 + 0.06 * sin(t * 9 + i), 0, r, r, r, white)
        }
      }
    }

    const shoot = pulse(t % 6, 1.22, 2.66, 3.48)
    anchor(-16.63, 0.01, -19.63, 2.74 + 0.18 * cos(t), 0, -0.054 * shoot)
    neighbor(gold, 0xcf8051, shoot, 0, true)
    const y = 0.82 + 0.469 * shoot
    box(0, y, 0.421, 0.439, 0.276, 0.167, navy)
    tube(0, y, 0.549, 0.105, 0.133, 0.105, black, PI / 2)
    tube(0, y, 0.619, 0.08, 0.015, 0.08, turquoise, PI / 2)
    if (t % 6 > 1.72 && t % 6 < 1.86)
      bulb(0.14, y + 0.11, 0.515, 0.156, 0.103, 0.1, white)

    // Children exchange passes until the visitor takes possession.
    if (!night) {
      const ball = balls[1]
      for (const side of [-1, 1]) {
        const x = 9.95 + side * 0.36,
          z = -1.21 + side * 1.86
        const dx = ball.x - x,
          dz = ball.z - z
        const near = hypot(dx, dz) < 0.77
        if (near && ball.y < 0.61 && ball.vy < 0.3 && ball.vz * side >= 0) {
          const targetX = 9.95 - side * 0.36
          ball.vx = (targetX - ball.x) * 1.44
          ball.vz = -side * 4.38
          ball.vy = 3.31
          ball.angle = Math.atan2(ball.vx, ball.vz)
          action('pass' + side, t)
        }
        const kick = pulse(age('pass' + side, t), 0.12, 0.18, 0.47)
        anchor(x, 0.011, z, Math.atan2(dx, dz))
        root.scale(scale.setScalar(0.71))
        neighbor(
          side > 0 ? red : blue,
          side > 0 ? 0xbd7544 : 0xedb082,
          0.23,
          1.21 * kick,
        )
      }
    }
  }

  // A single continuous one-way street. Cars yield at the player's position
  // and queue at a safe distance from the car ahead.
  const lane = circuit(-24, -6.8, -1.6, 21.5, 1.45)
  const cars = [0xffc023, 0x2fb6ab, 0xe74137, 0x3790df].map((paint, i) => {
    const distance = [6, 34, 46, 78][i]
    return lane.position(distance, { paint, distance, speed: 3.22 })
  })
  function traffic(dt, player) {
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i],
        next = cars[(i + 1) % cars.length]
      const distance =
        (next.distance - car.distance + lane.length) % lane.length
      let limit = ease(3, 5, distance)
      for (const crossing of crossings) {
        const ahead = (crossing.z - car.z) * cos(car.heading)
        if (crossing.active && abs(crossing.x - car.x) < 0.15 && ahead > 0)
          limit = Math.min(limit, ease(2.05, 4.18, ahead))
      }
      if (player) {
        const x = player.x - car.x,
          z = player.z - car.z
        const forward = x * sin(car.heading) + z * cos(car.heading)
        const side = x * cos(car.heading) - z * sin(car.heading)
        if (forward > -0.15 && abs(side) < 1.09)
          limit = Math.min(limit, ease(1.86, 3.5, forward))
      }
      car.speed = Math.min(3.22 * limit, car.speed + dt * 2.2)
      car.distance = (car.distance + car.speed * dt) % lane.length
      lane.position(car.distance, car)
      const { x, z, heading, paint } = car
      anchor(x, 0.025, z, heading)
      box(0, 0.458, 0, 1.26, 0.424, 2.24, paint)
      box(0, 0.817, -0.12, 1.081, 0.497, 1.29, 0x214259)
      box(0, 1.089, -0.11, 1.142, 0.111, 1.34, i % 2 ? white : paint)
      for (const k of [-1, 1]) {
        box(0, 0.305, 1.104 * k, 1.207, 0.137, 0.118, white)
        box(0.547 * k, 0.82, 0, 0.055, 0.48, 0.09, paint)
        box(0.548 * k, 0.816, -0.73, 0.066, 0.47, 0.137, paint)
        box(0.547 * k, 0.82, 0.487, 0.053, 0.49, 0.066, paint)
        box(0.65 * k, 0.759, 0.47, 0.16, 0.104, 0.114, paint)
        bulb(
          0.426 * k,
          0.531,
          1.13,
          0.217,
          0.138,
          0.049,
          night ? 0xffffc8 : 0xffe2a3,
        )
        bulb(
          0.467 * k,
          0.538,
          -1.13,
          0.194,
          0.121,
          0.044,
          car.speed < 2 ? 0xff5039 : 0xa01823,
        )
        for (const j of [-1, 1]) {
          tube(
            0.606 * k,
            0.234,
            j * 0.674,
            0.24,
            0.166,
            0.24,
            black,
            0,
            0,
            PI / 2,
          )
          tube(
            0.696 * k,
            0.234,
            j * 0.674,
            0.117,
            0.026,
            0.117,
            0xc3cfcd,
            0,
            0,
            PI / 2,
          )
          box(
            0.717 * k,
            0.234,
            j * 0.674,
            0.021,
            0.168,
            0.037,
            white,
            car.distance / 0.24,
          )
        }
      }
      if (i === 0) {
        box(0, 1.215, 0, 0.543, 0.17, 0.18, white)
        for (let j = -2; j <= 2; j++)
          box(0.092 * j, 1.211, 0.096, 0.05, 0.096, 0.015, black)
      } else if (i === 1) {
        // A little surf wagon, with the straps crossing both boards.
        for (const k of [-1, 1]) {
          gem(0.23 * k, 1.228, -0.09, 0.204, 0.085, 0.996, k === 1 ? red : gold)
          box(0, 1.31, k * 0.39, 0.96, 0.025, 0.074, navy)
        }
      }
    }
  }

  // Sidewalk loops run inside the traffic circuit, around the northern
  // blocks, and along the waterfront. Alternating phases vary each gait.
  const walks = [
    circuit(-22.87, -5.71, -2.69, 20.47, 0.73),
    circuit(-23.44, -17.62, -1.87, -8.14, 0.93),
    circuit(6.85, -17.4, 7.66, 21.6, 0.38),
    circuit(-14.02, 3.44, -11.91, 20.86, 0.72),
    circuit(11.1, 5.85, 11.71, 17.36, 0.28),
  ]
  const people = []
  const tops = [
    0x06766c, 0xd44756, 0x2977d9, 0xffb73e, 0xd8eceb, 0xf76895, 0x84429f,
  ]
  for (const [i, count] of [5, 3, 4, 2, 2].entries()) {
    const path = walks[i]
    for (let j = 0; j < count; j++) {
      const id = people.length,
        distance =
          (path.length * (j + [0.21, 0.33, 0.79, 0.41, 0.48][i])) / count
      people.push(
        path.position(distance, {
          id,
          path,
          distance,
          speed: i === 4 ? 0.71 + j * 0.08 : 0.83 + 0.09 * i,
          phase: id * 0.79,
          direction: i % 2 ? -1 : 1,
          skin: [0xb86b42, 0xf4bc8e, 0x8b4b37, 0xd68959][id % 4],
          top: tops[id % tops.length],
          beach: i === 4,
          greeting: 0,
        }),
      )
    }
  }
  // Wait for a gap before stepping out. Once a crossing starts, traffic
  // holds at the striped line even if the player pauses the pedestrian.
  const crossings = [
    { x: -24, z: 3.3, wait: 1 },
    { x: -1.6, z: 3.3, wait: 4 },
  ]
  for (const crossing of crossings) {
    crossing.active = false
    crossing.side = -1
    const path = {
      position(d, p) {
        const u = Math.min(1, d / 4.44)
        p.x = crossing.x + crossing.side * (0.5 - u) * 4.44
        p.z = crossing.z
        p.heading = (-crossing.side * PI) / 2
      },
    }
    const id = people.length
    const walker = {
      id,
      path,
      distance: 0,
      phase: 0,
      direction: 1,
      speed: 1.41,
      skin: 0xab643b,
      top: tops[id % tops.length],
      greeting: 0,
      crossing,
    }
    path.position(0, walker)
    people.push(walker)
  }
  function cross(p, dt) {
    const c = p.crossing
    anchor(c.x, 0.013, c.z)
    for (let i = -3; i <= 3; i++)
      box(i * 0.398, 0, 0, 0.232, 0.013, 1.18, white)
    if (c.active && p.distance >= 4.44) {
      c.side *= -1
      c.wait = 5.3
      c.active = false
      p.distance = 0
    }
    c.wait -= dt
    if (!c.active && c.wait <= 0)
      c.active = !cars.some(
        (car) => abs(car.x - c.x) < 0.6 && abs(car.z - c.z) < 2.52,
      )
    return c.active
  }
  function pedestrians(t, dt, player) {
    for (const p of people) {
      const { id, path, skin, top, direction } = p
      const playerDist = player
        ? hypot(p.x - player.x, p.z - player.z)
        : Infinity
      const near = playerDist < (p.greeting > 0.5 ? 1.98 : 1.56)
      const response = 1 - Math.exp(-dt * 8)
      p.greeting += (Number(near) - p.greeting) * response
      const moving = !p.crossing || cross(p, dt)
      const step = moving ? dt * p.speed * (1 - p.greeting) : 0
      p.distance += direction * step
      p.phase += step * 6.5
      path.position(p.distance, p)
      const heading = near
        ? Math.atan2(player.x - p.x, player.z - p.z)
        : p.heading + (direction < 0 ? PI : 0)
      p.facing ??= heading
      const turn = heading - p.facing
      p.facing += Math.atan2(sin(turn), cos(turn)) * response
      const swing = moving ? sin(p.phase) * (1 - p.greeting) : 0,
        bob = 0.04 * abs(swing)
      anchor(p.x, 0.035 + bob, p.z, p.facing)
      const size = id % 4 === 0 ? 0.82 : 0.94
      root.scale(scale.setScalar(size))
      gem(0, 0.818, 0, 0.327, 0.385, 0.222, top)
      gem(0, 1.308, 0, 0.286, 0.311, 0.283, skin)
      gem(0, 1.45, -0.046, 0.31, 0.203, 0.296, navy)
      if (id % 3 === 0 || p.beach) {
        tube(0, 1.549, 0, 0.384, 0.051, 0.38, sand)
        tube(0, 1.632, 0, 0.253, 0.122, 0.244, sand)
        tube(0, 1.591, 0, 0.256, 0.048, 0.253, red)
      } else if (id % 3 === 1) {
        gem(0, 1.571, -0.187, 0.165, 0.191, 0.188, navy)
        box(0, 0.856, -0.216, 0.362, 0.411, 0.123, sand)
      }
      for (const k of [-1, 1]) {
        const u = k * swing,
          wave = k === 1 ? p.greeting : 0
        box(0.104 * k, 1.326, 0.252, 0.042, 0.069, 0.039, black)
        gem(0.127 * k, 0.352, 0.095 * u, 0.107, 0.245, 0.12, navy, -0.42 * u)
        gem(0.127 * k, 0.115, 0.202 * u + 0.04, 0.126, 0.11, 0.173, white)
        gem(0.305 * k, 0.904, 0, 0.104, 0.181, 0.121, top)
        if (wave > 0.002) {
          gem(
            0.329 + 0.157 * wave,
            0.698 + 0.292 * wave,
            0.081 * wave - 0.127 * u,
            0.085,
            0.219 + 0.028 * wave,
            0.091,
            skin,
            0.58 * u,
            0,
            -0.82 * wave,
          )
          gem(
            0.33 + (0.3 + 0.054 * sin(t * 9)) * wave,
            0.54 + 0.676 * wave,
            0.088 * wave - 0.17 * u,
            0.094 * wave,
            0.168 * wave,
            0.091 * wave,
            skin,
            0,
            0,
            -0.36 * sin(t * 9) * wave,
          )
        } else {
          gem(0.329 * k, 0.698, -0.127 * u, 0.083, 0.219, 0.092, skin, 0.58 * u)
        }
      }
    }
  }

  // Shore birds glide above the water, while ground birds take flight
  // when approached and return to their original patch after a loop.
  const birds = [
    [-7, 11],
    [-7.66, 11.42],
    [3.2, 13.91],
    [2.47, 14.18],
    [-18.5, 14.74],
    [9.52, 7.9],
    [10.1, 8.17],
    [10.2, -4.88],
    [-17, -18.55],
    [-15.45, 4.81],
  ].map(([x, z], i) => ({ x, z, a: i * 2.36, start: -Infinity }))
  function bird(x, y, z, a, wing, large) {
    const tint = large ? white : 0x9ab3c2
    anchor(x, y, z, a)
    if (large) root.scale(scale.setScalar(1.34))
    gem(0, 0, 0, 0.114, 0.101, 0.231, tint)
    gem(0, 0.099, 0.143, 0.092, 0.11, 0.098, tint)
    box(0, 0.086, 0.261, 0.056, 0.048, 0.112, gold)
    for (const sign of [-1, 1]) {
      const span = 0.297 * cos(wing),
        lift = 0.297 * sin(wing)
      if (wing < -1) {
        gem(0.085 * sign, 0.017, -0.047, 0.056, 0.074, 0.167, 0x53647b, -0.13)
        box(0.05 * sign, -0.11, 0, 0.024, 0.096, 0.024, gold)
      } else {
        gem(
          sign * (0.059 + span),
          lift,
          0,
          0.343,
          0.036,
          0.106,
          tint,
          0,
          0,
          sign * wing,
        )
        gem(
          sign * (0.066 + 2 * span),
          lift * 2,
          -0.053,
          0.102,
          0.032,
          0.071,
          navy,
          0,
          0,
          sign * wing,
        )
      }
    }
  }
  function flock(t, player) {
    for (const b of birds) {
      if (
        t - b.start > 5.6 &&
        player &&
        hypot(player.x - b.x, player.z - b.z) < 2.3
      ) {
        b.start = t
        b.a = Math.atan2(b.x - player.x, b.z - player.z)
      }
      const s = t - b.start
      if (s < 5) {
        const a = (s * tau) / 5,
          rise = Math.pow(Math.max(0, sin(a / 2)), 0.61)
        const x = b.x + 2.16 * (cos(b.a) - cos(b.a + a))
        const z = b.z + 2.16 * (sin(b.a + a) - sin(b.a))
        bird(x, 0.169 + 5.6 * rise, z, b.a + a, 0.78 * sin(s * 17), false)
      } else bird(b.x, 0.169, b.z, b.a + 0.55 * sin(t * 0.86 + b.a), -2, false)
    }
    if (!night)
      for (let i = 0; i < 5; i++) {
        const a = t * 0.21 + i * 0.09 + (i > 2 ? 2.8 : 0)
        const x = 12.9 + (6 + i) * cos(a),
          z = 1 + 22 * sin(a)
        bird(
          x,
          5.8 + 0.61 * sin(3 * a) + i * 0.28,
          z,
          Math.atan2(-(6 + i) * sin(a), 22 * cos(a)),
          0.12 + 0.44 * sin(t * 6 + i) * Math.max(0, cos(a * 3)),
          true,
        )
      }
  }

  // Kicked beach balls use a short vertical bounce, rolling friction and
  // restitution against solid props. Separate zones keep them out of traffic.
  const balls = [
    [10.61, 10.86],
    [9.72, -2.53],
    [10.05, 16.12],
    [9.12, -26.4],
  ].map(([x, z], i) => ({
    x,
    z,
    y: 0.32,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    angle: 0,
    c: [red, blue, turquoise, gold][i],
  }))
  function beach(t, player, dt) {
    for (const b of balls) {
      if (player) {
        const dx = b.x - player.x,
          dz = b.z - player.z,
          d = hypot(dx, dz)
        if (
          d < 0.784 &&
          b.y < 0.65 &&
          b.vy < 0.4 &&
          dx * b.vx + dz * b.vz < 0.22
        ) {
          const gain = 4.8 / Math.max(0.001, d)
          b.vx = dx * gain
          b.vz = dz * gain
          b.vy = 3.63
          b.angle = Math.atan2(dx, dz)
        }
      }
      b.x += dt * b.vx
      b.z += dt * b.vz
      b.vy -= dt * 10.6
      b.y += dt * b.vy
      if (b.y < 0.322) {
        b.y = 0.322
        b.vy = b.vy < -0.91 ? -0.52 * b.vy : 0
      }
      const drag = Math.exp(-dt * (b.y > 0.322 ? 0.52 : 2.91))
      b.vx *= drag
      b.vz *= drag
      if (b.x < 8.31 || b.x > 11.49) {
        b.x = T.MathUtils.clamp(b.x, 8.31, 11.49)
        b.vx *= -0.65
      }
      if (abs(b.z) > 30.8) {
        b.z = Math.sign(b.z) * 30.8
        b.vz *= -0.65
      }
      for (const c of colliders) {
        if (c.x < 7.6) continue
        const x = b.x - c.x,
          z = b.z - c.z
        const ox = 0.31 + c.w / 2 - abs(x),
          oz = 0.31 + c.d / 2 - abs(z)
        if (ox <= 0 || oz <= 0) continue
        if (ox < oz) {
          b.x += Math.sign(x) * ox
          b.vx *= -0.74
        } else {
          b.z += Math.sign(z) * oz
          b.vz *= -0.74
        }
      }
      b.roll += (dt * hypot(b.vx, b.vz)) / 0.32
      anchor(b.x, b.y, b.z, b.angle, b.roll)
      gem(0, 0, 0, 0.333, 0.333, 0.333, b.c)
      gem(0, 0, 0, 0.351, 0.099, 0.351, white)
      gem(0, 0, 0, 0.101, 0.351, 0.351, white)
      gem(0, 0, 0.318, 0.073, 0.076, 0.042, gold)
    }
  }
  function update(t, player, dt = 0) {
    dt = T.MathUtils.clamp(dt, 0, 0.08)
    for (const { mesh } of batches) mesh.count = 0
    anchor(0, 0, 0)
    if (night) lighting()
    stations(t)
    traffic(dt, player)
    pedestrians(t, dt, player)
    neighbors(t, dt)
    flock(t, player)
    beach(t, player, dt)
    harbor(t)
    for (const entry of batches) {
      const { mesh } = entry
      if (!mesh.count) continue
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceMatrix.needsUpdate = true
      if (entry.colorsChanged) {
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceColor.addUpdateRange(0, mesh.count * 3)
        mesh.instanceColor.needsUpdate = true
        entry.colorsChanged = false
      }
    }
  }
  return { setNight, action, update }
}
