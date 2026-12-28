import * as T from 'three'
import { createLife } from './life.js'

// Tile the static geometry so streets outside the camera cost no draw calls.
// Coordinates are in metres. All furniture and walls share the same palette.
export function createTown(scene) {
  const colliders = []
  const panes = [],
    lamps = []
  const tiles = new Map(),
    palette = new Map(),
    shapes = new Map()
  const cloth = { p: [], c: [], slack: [] }
  const blue = 0x1562bd,
    sky = 0x30a7e4,
    ink = 0x143e66,
    navy = 0x172f48
  const cream = 0xfff3d9,
    white = 0xfdfcfa,
    clay = 0xce6541,
    gold = 0xffb630
  const wood = 0xb36a3c,
    oak = 0xe59f5b,
    mint = 0x0eae98,
    red = 0xea4540
  const pink = 0xf43c83,
    leaf = 0x22804c,
    lime = 0x82c844
  const tau = Math.PI * 2,
    { sin, cos } = Math
  let seed = 4321
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const pick = (a) => a[Math.floor(rand() * a.length)]
  function wall(x, z, w, d) {
    colliders.push({ x, z, w, d })
  }
  function batch(x, z) {
    const id = Math.floor(x / 14) + ':' + Math.floor(z / 14)
    if (!tiles.has(id)) tiles.set(id, { p: [], c: [] })
    return tiles.get(id)
  }
  function color(c) {
    if (!palette.has(c)) palette.set(c, new T.Color(c))
    return palette.get(c)
  }
  const mat = new T.Matrix4(),
    rot = new T.Quaternion(),
    angles = new T.Euler()
  const pos = new T.Vector3(),
    scale = new T.Vector3(),
    pt = new T.Vector3()
  function stamp(g, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
    const b = batch(x, z),
      tone = color(c)
    mat.compose(
      pos.set(x, y, z),
      rot.setFromEuler(angles.set(rx, ry, rz, 'YXZ')),
      scale.set(w, h, d),
    )
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i).applyMatrix4(mat)
      b.p.push(pt.x, pt.y, pt.z)
      b.c.push(tone.r, tone.g, tone.b)
    }
  }
  const block = new T.BoxGeometry().toNonIndexed()
  const gem = new T.IcosahedronGeometry(),
    bud = new T.OctahedronGeometry()
  function box(...args) {
    stamp(block, ...args)
  }
  function blob(...args) {
    stamp(args[3] < 0.17 ? bud : gem, ...args)
  }
  function drum(x, y, z, r, h, c, top = 1, n = 10, rx = 0, rz = 0) {
    const key = n + '-' + top
    if (!shapes.has(key))
      shapes.set(key, new T.CylinderGeometry(top, 1, 1, n).toNonIndexed())
    stamp(shapes.get(key), x, y, z, r, h, r, c, rx, 0, rz)
  }
  function tri(c, a, b, d) {
    const t = batch(a[0], a[2]),
      tone = color(c)
    t.p.push(...a, ...b, ...d)
    for (let i = 0; i < 3; i++) t.c.push(tone.r, tone.g, tone.b)
  }
  function quad(c, a, b, d, e) {
    tri(c, a, b, d)
    tri(c, a, d, e)
  }
  function pennant(c, ...points) {
    const tone = color(c)
    for (const [x, y, z, slack] of points) {
      cloth.p.push(x, y, z)
      cloth.c.push(tone.r, tone.g, tone.b)
      cloth.slack.push(slack)
    }
  }

  // Warm limestone lanes and a scalloped sandbar, edged with wet sand.
  box(-13.1, -0.41, 0, 41.8, 0.8, 64, 0xecc59a)
  for (let z = -32; z < 32; z++) {
    const edge = (z) => 12 + 0.35 * sin(z * 0.54) + 0.18 * cos(z * 1.27)
    const a = edge(z),
      b = edge(z + 1)
    quad(
      0xffdb94,
      [7.8, -0.01, z],
      [7.8, -0.01, z + 1],
      [b, 0, z + 1],
      [a, 0, z],
    )
    quad(
      0xf0bb7e,
      [a, 0, z],
      [b, 0, z + 1],
      [b + 0.6, -0.12, z + 1],
      [a + 0.6, -0.12, z],
    )
  }
  const streets = [-24, -13, -1.6, 7.1],
    cross = [-18, -6.8, 3.3, 12.8, 21.5]
  for (const x of streets) {
    const w = x === 7.1 ? 1.45 : 2.8
    box(x, -0.03, 0, w, 0.05, 64, 0xffdfb6)
    for (let z = -31.5; z < 32; z++) {
      if (cross.some((v) => Math.abs(v - z) < 1.85)) continue
      for (const k of [-1, 1])
        box(x + (k * w) / 2, 0.015, z, 0.2, 0.08, 0.96, cream)
    }
  }
  for (const z of cross) {
    box(-13.1, -0.022, z, 41.8, 0.05, 2.7, 0xffdfb6)
    for (let x = -33.5; x < 7; x++) {
      if ((z === -6.8 && x > 0) || streets.some((v) => Math.abs(v - x) < 1.85))
        continue
      for (const k of [-1, 1])
        box(x, 0.015, z + k * 1.34, 0.96, 0.08, 0.2, cream)
    }
  }
  for (let i = 0; i < 990; i++) {
    const x = -33.5 + rand() * 45,
      z = -31.6 + rand() * 63
    const shore = x > 7.8
    box(
      x,
      0.005,
      z,
      0.06 + rand() * (shore ? 0.11 : 0.26),
      0.009,
      0.06 + rand() * 0.09,
      pick(shore ? [cream, 0xeeb978] : [0xe2b88d, 0xf7d2ab, 0xffeaca]),
      0,
      shore ? rand() * tau : 0,
    )
  }
  function bush(x, z, r = 0.48, bloom = false, y = 0) {
    blob(
      x,
      y + r * 0.53,
      z,
      r,
      r * 0.82,
      r * 0.86,
      pick([leaf, 0x489d45, 0x76ac39]),
      0,
      rand(),
    )
    if (bloom)
      for (let i = 0; i < 6; i++) {
        const a = i * 2.42
        blob(
          x + cos(a) * r * 0.65,
          y + r * (0.87 + rand() * 0.32),
          z + sin(a) * r * 0.62,
          r * 0.29,
          r * 0.3,
          r * 0.29,
          pick([pink, 0xff80a0, 0xdf286f, cream]),
        )
      }
  }
  function planter(x, z, r = 0.35, c = clay) {
    drum(x, r * 0.68, z, r * 0.7, r * 1.36, c, 1.36)
    drum(x, r * 1.28, z, r * 1.04, r * 0.26, c)
    drum(x, r * 1.08, z, r * 0.98, r * 0.12, cream)
    bush(x, z, r * 1.3, true, r * 1.32)
  }
  function palm(x, z, h = 3.1) {
    wall(x, z, 0.47, 0.47)
    drum(x, h * 0.5, z, 0.2, h, wood, 0.56, 7)
    for (let i = 0; i < 8; i++)
      drum(x, (h * (i + 0.5)) / 8, z, 0.208 - i * 0.01, h * 0.06, oak, 0.75, 7)
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4,
        len = h * (0.48 + rand() * 0.17) * (i < 8 ? 1 : 0.68)
      const c =
        i < 8 ? pick([0x128456, 0x2fa342, 0x46ab49]) : pick([lime, 0x63c242])
      const p = (u, v, w) => [
        x + len * (u * cos(angle) - v * sin(angle)),
        h + w * len,
        z + len * (u * sin(angle) + v * cos(angle)),
      ]
      const lift = i < 8 ? 0 : 0.44
      const start = p(0, 0, 0),
        mid = p(0.46, 0, 0.24 + lift * 0.55),
        tip = p(1, 0, -0.23 + lift)
      for (const k of [-1, 1]) {
        const side = p(0.45, k * 0.154, 0.15 + lift * 0.55),
          end = p(0.78, k * 0.099, 0.02 + lift * 0.84)
        tri(c, start, mid, side)
        tri(c, side, mid, end)
        tri(c, end, mid, tip)
      }
    }
    for (let i = 0; i < 3; i++)
      blob(
        x + 0.16 * cos(i * 2),
        h - 0.14,
        z + 0.16 * sin(i * 2),
        0.17,
        0.23,
        0.17,
        0x925131,
      )
    bush(x + 0.24, z, 0.33)
  }
  function banner(x, y, z, w, c) {
    const count = Math.round(w / 0.42)
    for (let i = 0; i < count; i++) {
      const sx = x - w / 2 + ((i + 0.5) * w) / count,
        tone = i % 2 ? cream : c
      box(sx, y, z, w / count, 0.11, 1.36, tone, 0.27)
      box(sx, y - 0.28, z + 0.645, w / count, 0.24, 0.065, tone)
    }
  }
  // Sunken roof terraces, striped awnings, wooden shutters and brass-studded doors.
  function house(x, z, w, d, h, c = blue, kind = '') {
    wall(x, z, w, d)
    const front = z + d / 2,
      right = x + w / 2
    const plaster = pick([white, 0xfaf8ef, 0xfffcf4])
    box(x, h / 2, z, w, h, d, plaster)
    box(x, 0.17, z, w + 0.04, 0.34, d + 0.04, 0xd8dedc)
    box(x, h - 0.19, z, w + 0.12, 0.11, d + 0.12, c)
    box(x, h - 0.04, z, w + 0.26, 0.15, d + 0.26, white)
    box(x, h + 0.044, z, w - 0.14, 0.06, d - 0.14, 0xe3d6c5)
    for (const k of [-1, 1]) {
      box(x + k * (w / 2 - 0.07), h + 0.16, z, 0.18, 0.31, d, white)
      box(x, h + 0.16, z + k * (d / 2 - 0.07), w, 0.31, 0.18, white)
    }
    const roof = x - w * 0.22
    if (kind === 'home' || (!kind && rand() < 0.38)) {
      box(roof, h + 0.5, z - 0.42, w * 0.43, 1, d * 0.48, white)
      box(roof, h + 1, z - 0.42, w * 0.46, 0.14, d * 0.51, c)
      const r = Math.min(w * 0.18, d * 0.24)
      drum(roof, h + 1.14, z - 0.42, r * 1.025, 0.14, white, 1, 16)
      drum(roof, h + 1.415, z - 0.42, r, 0.41, c, 0.89, 16)
      drum(roof, h + 1.735, z - 0.42, r * 0.89, 0.23, c, 0.6, 16)
      drum(roof, h + 1.945, z - 0.42, r * 0.6, 0.19, c, 0, 16)
      drum(roof, h + 2.1, z - 0.42, 0.045, 0.34, gold)
      blob(roof, h + 2.28, z - 0.42, 0.1, 0.1, 0.1, gold)
    } else {
      box(roof, h + 0.49, z - 0.6, 0.57, 0.93, 0.54, cream)
      box(roof, h + 0.94, z - 0.6, 0.7, 0.12, 0.66, clay)
      const roofX = right - 1.32,
        roofZ = z - 0.37
      drum(roofX, h + 0.25, roofZ, 0.25, 0.45, clay, 1.35)
      blob(roofX, h + 0.65, roofZ, 0.45, 0.39, 0.42, leaf)
      for (let j = 0; j < 4; j++)
        blob(
          roofX + 0.29 * cos(1.55 * j),
          h + 0.81,
          roofZ + 0.28 * sin(1.55 * j),
          0.12,
          0.12,
          0.12,
          gold,
        )
      if (kind) {
        // Rooftop pergolas shade the shop terraces.
        for (const k of [-1, 1])
          for (const j of [-1, 1]) {
            box(x + 0.9 * k, h + 0.64, z + 0.68 * j, 0.1, 1.19, 0.1, wood)
          }
        for (const k of [-1, 1])
          box(x, h + 1.2, z + 0.68 * k, 2.28, 0.12, 0.12, wood)
        for (let i = -4; i <= 4; i++)
          box(x + i * 0.25, h + 1.32, z, 0.15, 0.13, 1.89, oak)
        box(x, h + 0.1, z, 1.61, 0.04, 1.19, c)
        drum(x, h + 0.32, z, 0.38, 0.4, cream)
      } else if (Math.abs(Math.round(x + z)) % 3) {
        // Sun-dried linens give the blank terraces different silhouettes.
        for (const k of [-1, 1])
          box(x + k * 1.16, h + 0.65, z + 0.72, 0.064, 1.23, 0.066, ink)
        box(x, h + 1.23, z + 0.72, 2.4, 0.043, 0.055, ink)
        for (let i = -1; i <= 1; i++) {
          const hh = i === -1 ? 0.49 : 0.76
          box(
            x + i * 0.73,
            h + 1.23 - hh / 2,
            z + 0.75,
            0.58,
            hh,
            0.06,
            [c, white, 0xf59372][i + 1],
            -0.08,
          )
          box(
            x + i * 0.73,
            h + 1.34 - hh,
            z + 0.816,
            0.59,
            0.047,
            0.017,
            i === 0 ? c : white,
          )
        }
      } else {
        // A blue and ivory geometric mosaic around a terracotta planter.
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) {
            const tile = (Math.abs(i) + Math.abs(j)) % 2 ? c : white
            box(
              x + i * 0.31,
              h + 0.093,
              z + j * 0.31,
              0.302,
              0.027,
              0.302,
              tile,
            )
          }
        drum(x, h + 0.39, z, 0.36, 0.59, clay, 1.28)
        for (let i = -2; i <= 2; i++)
          blob(
            x + i * 0.135,
            h + 0.97,
            z,
            0.18,
            0.53 - Math.abs(i) * 0.12,
            0.2,
            leaf,
            0,
            0,
            -i * 0.31,
          )
      }
    }
    const shop = kind === 'cafe' || kind === 'tools'
    if (shop) {
      box(x, 1.26, front, w - 0.72, 2.36, 0.13, ink)
      box(x, 0.69, front + 0.12, w - 0.62, 1.36, 0.44, c)
      box(x, 1.39, front + 0.12, w - 0.48, 0.14, 0.54, oak)
      banner(
        x,
        kind === 'tools' ? 2.89 : 2.58,
        front + (kind === 'tools' ? 0.21 : 0.53),
        w - 0.16,
        c,
      )
      for (let k = -2; k <= 2; k++) {
        box(
          x + k * 0.71,
          1.68,
          front + 0.18,
          0.39,
          0.45,
          0.2,
          pick([red, gold, white, sky]),
        )
        box(x + k * 0.71, 1.9, front + 0.18, 0.39, 0.08, 0.2, oak)
      }
    } else {
      drum(x, 1.58, front, 0.78, 0.14, 0xe6d7bd, 1, 20, Math.PI / 2)
      box(x, 0.79, front, 1.56, 1.58, 0.14, 0xe6d7bd)
      drum(x, 1.55, front + 0.06, 0.61, 0.16, c, 1, 20, Math.PI / 2)
      box(x, 0.78, front + 0.06, 1.22, 1.56, 0.16, c)
      box(x, 1, front + 0.15, 0.028, 2, 0.04, ink)
      for (const k of [-1, 1]) {
        for (const y of [0.35, 0.56, 1.48, 1.68])
          box(x + k * 0.32, y, front + 0.15, 0.34, 0.036, 0.04, ink)
        blob(x + k * 0.16, 1.08, front + 0.19, 0.07, 0.07, 0.07, gold)
        const wx = x + w * 0.325 * k
        box(wx, 1.5, front, 0.86, 1.07, 0.16, c)
        box(wx, 1.5, front + 0.07, 0.53, 0.89, 0.07, navy)
        panes.push([wx, 1.5, front + 0.109, 0.53, 0.89, 0.008])
        box(wx, 1.5, front + 0.12, 0.043, 0.93, 0.04, white)
        box(wx, 1.5, front + 0.12, 0.55, 0.05, 0.04, white)
        box(wx, 0.91, front + 0.13, 1, 0.15, 0.4, white)
        for (let i = -1; i <= 1; i++)
          bush(wx + i * 0.28, front + 0.18, 0.21, true, 0.97)
      }
      box(x, 0.062, front + 0.24, 1.74, 0.14, 0.64, cream)
    }
    for (const k of [-1, 1]) {
      const wz = z + k * d * 0.24
      box(right, 1.59, wz, 0.12, 1.28, 0.86, c)
      box(right + 0.07, 1.59, wz, 0.08, 1.06, 0.63, ink)
      for (let i = -2; i <= 2; i++)
        box(right + 0.12, 1.58 + i * 0.19, wz, 0.12, 0.1, 0.66, c)
      box(right + 0.1, 0.93, wz, 0.31, 0.12, 1, white)
    }
    planter(right - 0.38, front + 0.44, 0.36)
    if (kind === 'home' || rand() < 0.45) {
      for (let i = 0; i < 6; i++)
        bush(right - 0.16, front + 0.18, 0.52, true, (i * h) / 6 + 0.13)
      for (let i = 1; i < 5; i++)
        bush(right - i * 0.43, front, 0.48, true, h - 0.36 + sin(i) * 0.22)
    }
  }
  house(-6, 7.46, 5.4, 4, 3.02, blue, 'home')
  house(-17, -0.98, 4.8, 3.45, 3.17, 0x137c95, 'tools')
  house(-19, 11.54, 5.4, 3.68, 3.05, red, 'cafe')
  for (const row of [
    [-19, -12],
    [-8, -14],
    [-6, -2],
    [-20.74, 6.25],
    [-8, 16.95],
    [2, 26.7],
    [-18, 26.4],
    [-29, 6],
    [-29, 16],
    [-29, -5],
    [-29, -14],
    [-29, 26],
    [-7, 27],
    [-29, -26],
    [2, -24],
  ])
    house(
      ...row,
      4.8 + rand() * 1.4,
      3.7 + rand() * 0.48,
      2.8 + rand() * 0.84,
      pick([blue, 0x087f98, 0x2450a5]),
    )

  // A laptop and drawing board in the courtyard.
  function desk(x, z) {
    wall(x, z, 3, 1.12)
    for (const k of [-1, 1]) {
      box(x + k * 1.24, 0.51, z, 0.21, 1, 0.86, wood)
      box(x + k * 1.24, 0.16, z, 0.32, 0.16, 1, oak)
      box(x + k * 1.48, 1.35, z - 0.48, 0.12, 2.7, 0.12, wood)
    }
    box(x, 1.04, z, 3.1, 0.17, 1.12, oak)
    box(x, 2.69, z - 0.48, 3.2, 0.15, 0.16, wood)
    for (let i = 0; i < 8; i++) {
      const u = x - 1.4 + i * 0.4
      tri(
        [red, cream, sky, gold][i % 4],
        [u - 0.19, 2.71, z - 0.38],
        [u, 2.32, z - 0.38],
        [u + 0.19, 2.71, z - 0.38],
      )
    }
    box(x, 1.17, z + 0.08, 1.42, 0.085, 0.78, navy)
    for (let i = 0; i < 3; i++) {
      box(x, 1.218, z + 0.06 + i * 0.1, 1.14, 0.014, 0.06, 0x647c92)
      box(
        x + 1.04,
        1.18 + i * 0.11,
        z,
        0.46,
        0.1,
        0.62,
        [red, blue, gold][i],
        0,
        i * 0.16,
      )
    }
    drum(x - 1.03, 1.3, z + 0.2, 0.16, 0.34, red)
    drum(x - 1.03, 1.48, z + 0.2, 0.129, 0.02, wood)
    planter(x - 1.8, z, 0.41, blue)
  }
  desk(2, 2.63)
  // Workshop cog above the striped awning.
  drum(-17, 3.27, 0.91, 0.54, 0.16, gold, 1, 12, Math.PI / 2)
  drum(-17, 3.27, 1, 0.27, 0.1, ink, 1, 12, Math.PI / 2)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    box(
      -17 + 0.56 * cos(a),
      3.27 + 0.56 * sin(a),
      0.91,
      0.23,
      0.24,
      0.16,
      gold,
      0,
      0,
      a,
    )
  }
  function signpost(x, z) {
    wall(x, z, 0.51, 0.51)
    drum(x, 1.44, z, 0.116, 2.88, wood)
    drum(x, 0.13, z, 0.35, 0.26, cream)
    blob(x, 2.88, z, 0.16, 0.22, 0.16, gold)
    for (let i = 0; i < 3; i++) {
      const k = i === 1 ? -1 : 1,
        y = 2.39 - i * 0.57,
        c = [blue, mint, clay][i]
      box(x + k * 0.14, y, z + 0.12, 1.62, 0.45, 0.14, c)
      box(x + k * 0.94, y, z + 0.12, 0.32, 0.32, 0.14, c, 0, 0, 0.7854)
      box(x + k * 0.26, y, z + 0.21, 0.94, 0.054, 0.04, cream)
      for (const s of [-1, 1])
        box(
          x + k * 0.64,
          y + s * 0.068,
          z + 0.21,
          0.205,
          0.05,
          0.04,
          cream,
          0,
          0,
          -k * s * 0.72,
        )
    }
    bush(x - 0.42, z, 0.3, true)
  }
  signpost(-10, -9)
  // Yellow letter box with a blue enamel envelope.
  wall(3, 17, 1, 0.78)
  box(3, 0.12, 17, 0.91, 0.24, 0.88, ink)
  box(3, 0.6, 17, 0.43, 0.96, 0.5, blue)
  box(3, 1.45, 17, 1.14, 1.15, 0.8, gold)
  drum(3, 2, 17, 0.4, 1.15, gold, 1, 14, 0, Math.PI / 2)
  box(3, 1.82, 17.42, 0.84, 0.135, 0.06, navy)
  box(3, 1.96, 17.48, 1, 0.087, 0.24, blue, 0.2)
  box(3, 1.29, 17.41, 0.66, 0.414, 0.06, white)
  for (const k of [-1, 1])
    box(3 + k * 0.145, 1.37, 17.45, 0.347, 0.04, 0.035, blue, 0, 0, k * 0.62)
  bush(3.65, 16.87, 0.48, true)
  bush(2.37, 16.84, 0.33, true)

  function parasol(x, z, r, c, h = 2.45) {
    drum(x, h * 0.5, z, 0.052, h, oak)
    drum(x, 0.086, z, 0.31, 0.16, cream)
    const rim = (a, y, rad) => [x + rad * cos(a), h + y, z + rad * sin(a)]
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12,
        b = (tau * (i + 1)) / 12,
        tone = i % 2 ? c : white
      const m = rim(a, 0.29, r * 0.51),
        n = rim(b, 0.29, r * 0.51),
        u = rim(a, 0, r),
        v = rim(b, 0, r)
      tri(tone, [x, h + 0.46, z], m, n)
      quad(tone, m, n, v, u)
      quad(tone, u, v, rim(b, -0.15, r), rim(a, -0.15, r))
    }
    blob(x, h + 0.48, z, 0.09, 0.09, 0.09, wood)
  }
  for (const x of [-20.72, -17.12]) {
    const z = 15.77
    wall(x, z, 1.42, 1.5)
    drum(x, 0.43, z, 0.082, 0.86, ink)
    drum(x, 0.8, z, 0.66, 0.132, cream)
    drum(x, 0.19, z, 0.38, 0.12, ink)
    for (const k of [-1, 1]) {
      if (x !== -17.12 || k !== 1) drum(x + 0.37 * k, 0.98, z, 0.105, 0.21, red)
      if (x === -17.12 && k === 1) continue
      box(x + 0.25 * k, 0.41, z + 0.91 * k, 0.62, 0.11, 0.59, blue)
      box(x + 0.25 * k, 0.73, z + 1.17 * k, 0.62, 0.6, 0.09, sky)
      for (const l of [-1, 1])
        box(x + 0.25 * k + l * 0.23, 0.2, z + 0.91 * k, 0.08, 0.42, 0.5, ink)
    }
    if (x !== -17.12) parasol(x, z, 1.25, red)
  }
  // Summer cinema, with the active projection surface supplied by coast.js.
  wall(9.7, -26.25, 4, 0.45)
  box(9.7, 2.06, -26.22, 3.94, 2.34, 0.22, navy)
  for (const x of [7.8, 11.6]) {
    box(x, 1.72, -26.31, 0.14, 3.44, 0.14, wood)
    box(x, 0.32, -26.31, 0.49, 0.64, 0.44, cream)
    for (let i = 0; i < 5; i++)
      drum(x, 1.15 + i * 0.43, -26.07, 0.045, 0.08, gold, 1, 8, Math.PI / 2)
  }
  for (let i = -5; i <= 5; i++)
    blob(
      9.7 + i * 0.35,
      3.33 + 0.012 * i * i,
      -26.23,
      0.071,
      0.092,
      0.071,
      i % 2 ? gold : cream,
    )
  for (const x of [8.6, 9.7, 10.8]) {
    for (let i = -2; i <= 2; i++)
      box(
        x + i * 0.16,
        0.036,
        -24.42,
        0.158,
        0.035,
        1.55,
        i % 2 ? cream : x === 9.7 ? mint : red,
      )
    box(x, 0.12, -23.85, 0.73, 0.16, 0.32, cream, 0.11)
  }

  // Three working cabinets under a striped canopy.
  wall(-29, 0, 4, 1.5)
  box(-29, 0.09, 0, 4.18, 0.18, 1.95, navy)
  for (let i = -1; i <= 1; i++) {
    const x = -29 + i * 1.3,
      c = [pink, sky, gold][i + 1]
    box(x, 1.13, 0, 1.11, 1.96, 0.94, navy)
    box(x, 1.47, 0.49, 0.95, 0.76, 0.08, ink)
    box(x, 2.06, 0.16, 1.2, 0.32, 1.21, c)
    for (const k of [-1, 1]) {
      box(x + k * 0.535, 1.08, 0.04, 0.074, 1.8, 1.13, c)
      box(x + k * 0.19, 1.52, 0.54, 0.09, 0.25, 0.06, cream)
      drum(x + 0.23 + k * 0.1, 1.09, 0.75, 0.062, 0.061, k === 1 ? red : gold)
    }
    box(x, 0.94, 0.63, 1.09, 0.18, 0.56, c, 0.12)
    drum(x - 0.26, 1.12, 0.73, 0.037, 0.23, ink)
    blob(x - 0.26, 1.26, 0.73, 0.096, 0.096, 0.096, red)
  }
  banner(-29, 2.65, 0, 4.1, pink)

  // A limestone portico with a copper circuit motif on its pediment.
  wall(-29, 10.45, 4.9, 2.28)
  for (let i = 0; i < 3; i++)
    box(
      -29,
      0.07 + i * 0.13,
      10.7,
      5.35 - i * 0.29,
      0.14,
      2.93 - i * 0.32,
      i === 1 ? clay : cream,
    )
  box(-29, 1.34, 10.03, 4.62, 2.31, 1.47, white)
  box(-29, 1.35, 10.81, 1.42, 2.05, 0.18, mint)
  for (const dx of [-2.02, -1, 1, 2.02]) {
    drum(-29 + dx, 1.55, 11.43, 0.182, 2.3, cream, 0.78)
    for (const y of [0.52, 2.56])
      box(-29 + dx, y, 11.43, 0.48, 0.19, 0.46, white)
  }
  box(-29, 2.79, 10.56, 5.15, 0.38, 2.62, ink)
  box(-29, 3.03, 10.56, 5.34, 0.15, 2.8, cream)
  for (let i = -2; i <= 2; i++) {
    box(-29 + i * 0.52, 2.79, 11.9, 0.47, 0.04, 0.04, gold)
    drum(-29 + i * 0.52, 2.79, 11.94, 0.09, 0.06, gold, 1, 10, Math.PI / 2)
  }
  for (let i = 0; i < 4; i++)
    drum(-29, 3.21 + 0.19 * i, 10.39, 1.05 - 0.13 * i, 0.2, mint, 0.88, 16)
  drum(-29, 3.98, 10.39, 0.29, 0.22, gold)

  // Five-a-side pitch, small enough to traverse on foot.
  const px = 3.4,
    pz = -8
  for (let i = 0; i < 10; i++)
    box(
      px,
      0.005,
      pz - 4.14 + i * 0.92,
      5.71,
      0.046,
      0.92,
      i % 2 ? 0x65b95f : 0x78c865,
    )
  function line(x, z, w, d) {
    box(px + x, 0.035, pz + z, w, 0.011, d, white)
  }
  line(0, 0, 5.24, 0.07)
  for (const k of [-1, 1]) {
    line(k * 2.59, 0, 0.07, 8.52)
    line(0, k * 4.22, 5.26, 0.07)
    line(0, k * 2.85, 3.28, 0.07)
    for (const j of [-1, 1]) line(j * 1.61, k * 3.54, 0.07, 1.37)
    const z = pz + k * 4.23
    wall(px, z, 2.27, 0.26)
    for (let i = -1; i <= 1; i += 2) {
      box(px + i * 1.09, 0.64, z, 0.095, 1.27, 0.095, white)
      box(
        px + i * 1.09,
        0.62,
        z + k * 0.29,
        0.057,
        1.36,
        0.057,
        cream,
        -k * 0.45,
      )
    }
    for (let i = -5; i <= 5; i++)
      box(
        px + i * 0.2,
        0.63,
        z + k * 0.29,
        0.027,
        1.33,
        0.027,
        cream,
        -k * 0.45,
      )
    for (let i = 1; i <= 4; i++)
      box(px, i * 0.25, z + k * (0.57 - 0.115 * i), 2.19, 0.025, 0.025, cream)
    box(px, 1.27, z, 2.26, 0.1, 0.105, white)
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    box(
      px + 0.94 * cos(a),
      0.038,
      pz + 0.94 * sin(a),
      0.208,
      0.01,
      0.066,
      white,
      0,
      -a + Math.PI / 2,
    )
  }
  const ball = new T.Mesh(
    new T.IcosahedronGeometry(0.34, 1),
    new T.MeshStandardMaterial({ color: white, flatShading: true }),
  )
  ball.position.set(px, 0.36, pz)
  ball.castShadow = true
  const patch = new T.CircleGeometry(0.11, 5)
  const black = new T.MeshStandardMaterial({ color: navy })
  for (let i = 0; i < 12; i++) {
    const face = new T.Mesh(patch, black)
    const lat = Math.acos(1 - (2 * (i + 0.5)) / 12)
    face.position.setFromSphericalCoords(0.346, lat, i * 2.4)
    face.lookAt(face.position.clone().multiplyScalar(2))
    ball.add(face)
  }
  scene.add(ball)
  const velocity = new T.Vector3()
  let resetAt = 0
  function dribble(dt, player, t) {
    if (resetAt > t) return false
    if (resetAt) {
      ball.position.set(px, 0.36, pz)
      velocity.set(0, 0, 0)
      resetAt = 0
    }
    const p = ball.position
    const dx = p.x - player.x,
      dz = p.z - player.z
    const d = Math.hypot(dx, dz)
    if (d < 0.84 && d > 0.001) velocity.set((6 * dx) / d, 0, (6 * dz) / d)
    p.addScaledVector(velocity, dt)
    ball.rotation.x += (velocity.z * dt) / 0.34
    ball.rotation.z -= (velocity.x * dt) / 0.34
    velocity.multiplyScalar(Math.exp(-1.04 * dt))
    if (Math.abs(p.x - px) > 2.5) {
      velocity.x *= -0.69
      p.x = px + Math.sign(p.x - px) * 2.5
    }
    if (Math.abs(p.z - pz) > 4.04) {
      p.z = pz + Math.sign(p.z - pz) * 4.04
      if (Math.abs(p.x - px) < 1) {
        resetAt = t + 1.25
        return true
      }
      velocity.z *= -0.69
    }
    return false
  }

  // The hilltop kasbah and beacon on the northern skyline.
  function kasbah(x, z) {
    const stone = 0xdb9b5e,
      sand = 0xefba7e
    wall(x, z, 13.6, 9.4)
    box(x, 1, z, 12, 2, 8, stone)
    for (let i = -5; i <= 5; i++) {
      for (const k of [-1, 1]) {
        blob(
          x + i * 1.13,
          0.31,
          z + k * 3.67,
          1.48,
          0.95 + rand(),
          1.28,
          pick([stone, sand, 0xc5814e]),
        )
        box(x + i, 4.32, z + k * 3.5, 0.64, 0.82, 0.65, sand)
      }
    }
    box(x, 2.82, z, 10.94, 2.47, 7, sand)
    box(x, 3.83, z, 11.16, 0.19, 7.2, stone)
    box(x, 4.08, z, 10.6, 0.09, 6.7, 0xb8774c)
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        const u = x + k * 5.48,
          v = z + j * 3.4
        drum(u, 2.48, v, 1.6, 4.86, sand, 0.77, 8)
        drum(u, 4.8, v, 1.4, 0.33, stone, 1, 8)
        for (let i = 0; i < 8; i++)
          box(
            u + 1.06 * cos(i * 0.7854),
            5.16,
            v + 1.06 * sin(i * 0.7854),
            0.53,
            0.43,
            0.48,
            sand,
            0,
            -i * 0.7854,
          )
        box(u, 3.96, v + 1.31, 0.18, 0.62, 0.079, navy)
      }
    drum(x, 1.64, z + 3.88, 1.14, 1.64, navy, 1, 16, Math.PI / 2)
    box(x, 0.82, z + 4.08, 2.28, 1.65, 1.24, navy)
    drum(x, 5.44, z, 0.98, 2.9, white, 0.76)
    drum(x, 6.96, z, 0.93, 0.27, blue)
    drum(x, 7.47, z, 0.63, 0.91, gold)
    drum(x, 8.15, z, 0.93, 0.48, clay, 0)
    drum(x + 2.8, 5.85, z, 0.043, 3.75, ink)
    const flag = (u, v, d = 0) => [
      x + 2.8 + u,
      7.11 + v,
      z + d,
      (u * 1.45) / 1.8,
    ]
    for (let i = 0; i < 10; i++) {
      const u = i * 0.18,
        v = u + 0.18
      pennant(red, flag(u, -0.585), flag(v, -0.585), flag(v, 0.585))
      pennant(red, flag(u, -0.585), flag(v, 0.585), flag(u, 0.585))
    }
    const badge = [
      [0.9, 0.357, white, 0.017],
      [0.9, 0.245, red, 0.038],
      [0.958, 0.197, white, 0.059],
    ]
    for (const side of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        const a = (i * tau) / 24
        const b = ((i + 1) * tau) / 24
        for (const [u, r, c, depth] of badge)
          pennant(
            c,
            flag(u, 0, side * depth),
            flag(u + r * cos(a), r * sin(a), side * depth),
            flag(u + r * cos(b), r * sin(b), side * depth),
          )
      }
    }
    for (const side of [-1, 1]) {
      const star = (i) => {
        const a = (i * tau) / 10,
          r = i % 2 ? 0.044 : 0.104
        return flag(0.995 + r * cos(a), r * sin(a), side * 0.074)
      }
      for (let i = 0; i < 10; i++)
        pennant(red, flag(0.995, 0, side * 0.074), star(i), star(i + 1))
    }
  }
  kasbah(-14, -25)
  // The telescope and sail rig sit outside the walls and swimming lane.
  wall(-14, -19.7, 0.8, 0.76)
  drum(-14, 0.094, -19.7, 0.58, 0.19, ink)
  drum(-14, 0.81, -19.7, 0.123, 1.48, blue)
  for (const y of [0.22, 0.37, 1.34]) drum(-14, y, -19.7, 0.16, 0.088, gold)
  blob(-14, 1.51, -19.7, 0.25, 0.23, 0.23, ink)
  wall(10, -12.5, 3.22, 0.82)
  for (let i = -3; i <= 3; i++) {
    box(10, 0.024, -12.5 + i * 0.29, 3.76, 0.075, 0.269, i % 2 ? oak : wood)
  }
  for (const k of [-1, 1]) {
    box(10 + k * 1.43, 0.87, -12.68, 0.12, 1.7, 0.15, oak)
    box(10 + k * 1.43, 0.19, -12.5, 0.23, 0.21, 0.91, wood)
  }
  for (const y of [0.39, 1.43]) box(10, y, -12.76, 3.21, 0.14, 0.15, wood)
  for (let i = 0; i < 3; i++) {
    const x = 8.86 + i * 0.59,
      c = [red, gold, sky][i]
    const h = [2.44, 2.82, 2.53][i]
    box(x, h / 2, -12.54, 0.48, h - 0.42, 0.15, c)
    for (const k of [-1, 1]) {
      drum(
        x,
        h / 2 + (k * (h - 0.42)) / 2,
        -12.54,
        0.24,
        0.15,
        c,
        1,
        12,
        Math.PI / 2,
      )
      box(
        x,
        h * 0.69 + k * 0.135,
        -12.448,
        0.48,
        0.107,
        0.031,
        white,
        0,
        0,
        0.28,
      )
    }
    box(x, 1.04, -12.44, 0.097, 1.68, 0.027, cream)
  }
  // Slender striped sail with a translucent-looking blue panel.
  drum(10.36, 1.71, -12.54, 0.036, 3.4, ink)
  tri(red, [10.4, 3.4, -12.54], [10.4, 2.27, -12.54], [11.05, 2.54, -12.54])
  quad(
    white,
    [10.4, 2.27, -12.54],
    [11.05, 2.54, -12.54],
    [11.26, 2.24, -12.54],
    [10.4, 1.99, -12.54],
  )
  quad(
    sky,
    [10.4, 1.99, -12.54],
    [11.26, 2.24, -12.54],
    [11.62, 1.17, -12.54],
    [10.4, 0.79, -12.54],
  )
  tri(red, [10.4, 0.79, -12.54], [11.62, 1.17, -12.54], [10.4, 0.27, -12.54])
  box(11, 1.23, -12.39, 1.36, 0.055, 0.072, ink, 0, 0, -0.19)
  for (const [x, z] of [
    [-10, 8.7],
    [-10.4, 15.4],
    [-3.7, 18.57],
    [0.61, 9.3],
    [5.48, 5.54],
    [5.2, 15.41],
    [8.74, 10],
    [9.3, 24.7],
    [8.42, -2.64],
    [9.65, -16.23],
    [5.86, -27],
    [-3.86, -10.5],
    [-9.7, 0.81],
    [-18, -4.58],
    [-21.3, 1.08],
    [-21.85, 17.74],
    [-13.75, 19.43],
    [-21.4, -9.7],
    [-26.2, 10],
    [-21.75, -19.8],
    [-26, -9.3],
    [-3.8, -21.8],
    [-3.6, 24.8],
    [-26.8, 23.2],
    [5.7, 28.6],
    [-10.2, 29.6],
  ])
    palm(x, z, 2.9 + rand() * 1.2)
  for (const [x, z] of [
    [-10, 6.45],
    [3.54, 9.88],
    [-5.21, 19.56],
    [-19.3, -15.76],
    [-6.5, -10],
    [-16.85, 18.98],
    [-30, -20.2],
    [-26.94, 19.65],
    [-8.85, 23.8],
    [-22, 23.67],
  ]) {
    box(x, 0.18, z, 3.26, 0.42, 1, cream)
    wall(x, z, 3.18, 1)
    for (let i = -2; i <= 2; i++)
      bush(x + i * 0.57, z, 0.49 + rand() * 0.27, true, 0.38)
  }
  for (const [x, z] of [
    [9.6, 13.9],
    [10, 4.25],
    [9.65, -7.27],
    [9.52, -30.4],
    [9.6, 28.6],
  ]) {
    parasol(x, z, 1.37, pick([red, gold, sky]), 2.02)
    wall(x, z, 0.42, 0.42)
    const c = pick([red, mint, sky])
    box(x + 0.66, 0.023, z + 1.06, 0.91, 0.036, 1.88, c)
    for (const k of [-1, 1])
      box(x + 0.66, 0.045, z + 1.06 + 0.74 * k, 0.91, 0.015, 0.1, white)
  }
  for (const k of [-1, 1]) {
    const z = k * 20
    for (let i = -4; i <= 4; i++)
      box(10, 0.03, z + i * 0.3, 3.65, 0.085, 0.282, i % 2 ? oak : 0xd78b45)
    for (const j of [-1, 1]) {
      const x = 10 + 1.68 * j
      drum(x, 1.48, z, 0.079, 3, ink)
      wall(x, z, 0.16, 0.16)
      blob(x, 3, z, 0.135, 0.135, 0.135, gold)
    }
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) {
        box(
          10 + (i - 5.5) * 0.28,
          2.52 + j * 0.28,
          z,
          0.28,
          0.28,
          0.065,
          (i + j) % 2 ? white : k === 1 ? blue : navy,
        )
      }
  }

  // Rocky breakwaters on the far sides of the peninsula.
  function outcrop(x, z, r) {
    blob(
      x,
      -0.31,
      z,
      r,
      0.72 + r * 0.46,
      r * 0.91,
      pick([0xc29a7b, 0xd9ac81, 0xe1bd94]),
      0,
      rand() * tau,
    )
    blob(
      x + rand() * 0.92,
      -0.24,
      z + 0.59,
      r * 0.81,
      0.62 + r * 0.29,
      r * 0.63,
      0xebc89b,
    )
    if (rand() < 0.38) {
      bush(x, z, 0.48 + r * 0.11, false, r * 0.52)
      bush(x + 0.42, z + 0.14, 0.34, true, r * 0.42)
    }
  }
  for (let z = -32; z <= 32; z += 1.18)
    outcrop(-34.3 - 0.49 * cos(z), z, 1.1 + rand())
  for (const k of [-1, 1]) {
    for (let x = -34; x < 10; x += 1.23) {
      outcrop(x, k * (32.36 + 0.35 * sin(x * 0.88)), 0.9 + rand() * 1.49)
      if (rand() < 0.44)
        blob(x, -0.16, k * (35 + rand() * 1.89), 1.2, 0.63, 0.81, 0xc29a7b)
    }
  }
  // Garden oranges and iron lanterns.
  function orange(x, z) {
    wall(x, z, 0.62, 0.62)
    drum(x, 0.71, z, 0.18, 1.46, wood, 0.74, 7)
    blob(x, 1.88, z, 1.16, 1.15, 1.1, 0x318c46)
    blob(x - 0.34, 2.26, z - 0.22, 0.94, 0.9, 0.86, 0x61ae44)
    blob(x + 0.41, 2.32, z + 0.37, 0.89, 0.82, 0.8, 0x72b941)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        y = 1.66 + (i % 3) * 0.45
      blob(x + 0.91 * cos(a), y, z + 0.91 * sin(a), 0.17, 0.17, 0.17, 0xff9921)
    }
    bush(x + 0.28, z + 0.04, 0.39)
  }
  for (const [x, z] of [
    [-10.43, 1],
    [-3.85, 14.9],
    [-10.36, -4.55],
    [-4.51, -15.88],
    [-21.34, 5.32],
    [-26.42, 1.29],
    [-4.94, 24.23],
    [4.9, -14.53],
    [4.45, 24.24],
    [-21.85, -2.55],
    [-16, 24],
    [-26.21, -22.12],
    [4.72, -27.7],
    [-30.78, -29.6],
    [-21.4, 29.1],
  ])
    orange(x, z)
  for (const [x, z] of [
    [0.52, 5.58],
    [-10.28, 10.1],
    [-15.28, 4.91],
    [-21.6, -4.9],
    [-4.25, -5.15],
    [0.34, 18.95],
    [8.25, -11.65],
    [-16.2, -19.7],
    [-11.8, -19.7],
    [5.9, 22.95],
    [-25.7, -5.45],
    [-25.72, 14.22],
    [-11.13, 23],
    [-3.25, -16.28],
  ]) {
    wall(x, z, 0.29, 0.29)
    drum(x, 0.23, z, 0.19, 0.46, ink, 0.78)
    drum(x, 1.43, z, 0.071, 2.6, ink)
    drum(x, 2.49, z, 0.17, 0.43, 0xffce63, 1.38, 6)
    lamps.push([x, z])
    drum(x, 2.83, z, 0.34, 0.26, ink, 0.18, 6)
    drum(x, 2.26, z, 0.21, 0.08, ink)
    blob(x, 3, z, 0.076, 0.1, 0.076, gold)
  }
  // A garland leads into the project square from the main lane.
  function bunting(x, z, w) {
    for (const k of [-1, 1]) {
      const u = x + w * 0.5 * k
      wall(u, z, 0.16, 0.16)
      drum(u, 1.64, z, 0.06, 3.28, ink)
      blob(u, 3.31, z, 0.1, 0.14, 0.1, gold)
    }
    const n = Math.round(w / 0.55)
    const curve = (u) => 3.2 - 0.52 * sin((u * Math.PI) / n)
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + (i * w) / n,
        y = curve(i),
        v = curve(i + 1)
      box(
        u + w / (n * 2),
        (y + v) / 2,
        z,
        w / n + 0.023,
        0.034,
        0.034,
        ink,
        0,
        0,
        Math.atan2(v - y, w / n),
      )
      pennant(
        [red, cream, sky, gold, mint][i % 5],
        [u + 0.04, y, z, 0],
        [u + w / (2 * n), y - 0.44, z, 1],
        [u + w / n - 0.04, v, z, 0],
      )
    }
  }
  bunting(0.62, 6.47, 7.6)
  bunting(-16.32, -4.6, 8.01)
  bunting(-14, 22.94, 7.2)

  // The sea extends underneath the island, with alternating strips of shallows.
  const seaP = [],
    seaC = []
  const depths = [-100, -40, -36, -34, 11, 12.8, 14, 16, 20, 27, 39, 100]
  const tides = [
    0x1279ae, 0x159db9, 0x21c3c0, 0x84e6d3, 0x98ecd6, 0x72e1c9, 0x39d1c2,
    0x14c8c1, 0x0bb5bf, 0x14a6c2, 0x1284b9, 0x1279ae,
  ]
  function seaPoint(i, z) {
    const x = depths[i] + (i === 5 ? 0.24 : 0.57) * sin(z * 0.63 + i * 0.42)
    const c = color(tides[i]),
      deep = color(0x0a93bc)
    const mix = T.MathUtils.smoothstep(Math.abs(z) + sin(i * 2), 32, 47)
    seaP.push(x, -0.12, z)
    seaC.push(
      c.r + (deep.r - c.r) * mix,
      c.g + (deep.g - c.g) * mix,
      c.b + (deep.b - c.b) * mix,
    )
  }
  for (let i = 0; i < depths.length - 1; i++)
    for (let z = -100; z < 100; z += 2) {
      seaPoint(i, z)
      seaPoint(i, z + 2)
      seaPoint(i + 1, z)
      seaPoint(i + 1, z)
      seaPoint(i, z + 2)
      seaPoint(i + 1, z + 2)
    }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  function build(p, c, shadow, surface = material) {
    const geom = new T.BufferGeometry()
    geom.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    const rgb = new Uint8Array(c.length)
    for (let i = 0; i < c.length; i++) rgb[i] = Math.round(c[i] * 255)
    geom.setAttribute('color', new T.BufferAttribute(rgb, 3, true))
    geom.computeVertexNormals()
    const normals = geom.attributes.normal.array
    const packed = new Int8Array(normals.length)
    for (let i = 0; i < normals.length; i++)
      packed[i] = Math.round(normals[i] * 127)
    geom.setAttribute('normal', new T.BufferAttribute(packed, 3, true))
    const mesh = new T.Mesh(geom, surface)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    scene.add(mesh)
    return geom
  }
  build(seaP, seaC, false)
  for (const b of tiles.values()) build(b.p, b.c, true)
  tiles.clear()
  // The cloth slack keeps tied vertices still and gives the free edges a gust.
  const time = { value: 0 }
  const breeze = { value: 1 },
    wet = { value: 0 }
  // Shared world coordinates keep the cloud shadows continuous across tiles.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { townTime: time, breeze, wet })
    shader.vertexShader =
      'uniform float townTime,breeze; varying float shade6;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=position.x*.21+townTime*.15;
      shade6=smoothstep(.6,1.8,sin(phase)+cos(position.z*.42+phase*.6));
      if(position.y>2. && color.g>color.r*1.6 && color.g>color.b*1.3){
        transformed.x+=breeze*.07*sin(position.z*.62+townTime*2.);
      }
      if(position.y<-.11) transformed.y+=.026*breeze*sin(position.x*2.+townTime*1.6+position.z*.22);
    `,
      )
    shader.fragmentShader =
      'uniform float wet; varying float shade6;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.rgb*=1.-.18*shade6-.24*wet;
    `,
      )
  }
  const wind = material.clone()
  wind.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.uniforms.townTime = time
    shader.vertexShader =
      `uniform float townTime,breeze; attribute float slack;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float gust = sin(townTime * 4.2 + position.x * 2.1 + position.z * 0.76);
          transformed.z += breeze * slack * (0.15 * gust + 0.06 * sin(townTime * 7.9 + position.x));
        transformed.y += slack * 0.065 * gust;
      `,
      )
  }
  const flags = build(cloth.p, cloth.c, false, wind)
  flags.setAttribute('slack', new T.Float32BufferAttribute(cloth.slack, 1))
  // Soft contact shading remains attached to props when shadow resolution is low.
  const foot = [],
    tint = []
  for (const { x, z, w, d } of colliders) {
    if (d < 0.24 || w > 10) continue
    const pad = Math.min(0.75, 0.4 + 0.08 * w)
    const vertex = (i, outer) => {
      const a = (tau * i) / 16,
        radius = outer ? pad : 0
      const u = cos(a),
        v = sin(a)
      foot.push(
        x + u * radius + Math.sign(u) * w * 0.5,
        0.016,
        z + v * radius + Math.sign(v) * d * 0.5,
      )
      tint.push(0.18, 0.067, 0.03, outer ? 0 : 0.21)
    }
    for (let i = 0; i < 16; i++) {
      vertex(i, false)
      vertex(i + 1, false)
      vertex(i, true)
      vertex(i, true)
      vertex(i + 1, false)
      vertex(i + 1, true)
    }
  }
  const shade = new T.BufferGeometry()
  shade.setAttribute('position', new T.Float32BufferAttribute(foot, 3))
  shade.setAttribute('color', new T.Float32BufferAttribute(tint, 4))
  scene.add(
    new T.Mesh(
      shade,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
      }),
    ),
  )
  // A single draw call for moving whitecaps and shoreline foam.
  const waves = []
  for (let i = 0; i < 660; i++) {
    const shore = i < 112,
      z = shore ? i * 0.565 - 31.52 : rand() * 89 - 44.5
    const x = shore
      ? 12.61 + 0.35 * sin(z * 0.54) + 0.18 * cos(z * 1.27)
      : 13 + rand() * 35
    waves.push({
      x,
      z,
      shore,
      phase: shore ? z * 0.91 : rand() * tau,
      r: rand(),
      tone: shore ? white : pick([0x65deda, 0xc8fcf1, 0x6ee9e5]),
    })
  }
  for (let i = 0; i < 230; i++) {
    const x = i < 90 ? -35 - rand() * 18 : -34 + rand() * 47
    const z = i < 90 ? rand() * 90 - 45 : (i % 2 ? 1 : -1) * (33 + rand() * 16)
    waves.push({
      x,
      z,
      shore: false,
      phase: rand() * tau,
      r: rand(),
      tone: pick([0x65deda, 0xc8fcf1, 0x6ee9e5]),
    })
  }
  const foam = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  const water = new T.MeshBasicMaterial()
  water.onBeforeCompile = (shader) => {
    shader.uniforms.townTime = time
    shader.vertexShader =
      `uniform float townTime; attribute vec3 foamShape;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float crest = townTime * 1.39 + foamShape.x;
        float pulse = 0.52 + sin(crest) * 0.48;
        float shore = foamShape.z;
        transformed.x *= mix(0.05 + foamShape.y * 0.07, 0.09 + pulse * 0.1, shore);
        transformed.x += mix(0.42, 0.14, shore) * cos(crest);
        transformed.z *= mix((0.19 + foamShape.y) * pulse, 0.63, shore);
      `,
      )
  }
  const froth = new T.InstancedMesh(foam, water, waves.length)
  const foamShape = new Float32Array(waves.length * 3)
  waves.forEach(({ x, z, shore, phase, r, tone }, i) => {
    froth.setMatrixAt(i, mat.makeTranslation(x, shore ? -0.081 : -0.101, z))
    froth.setColorAt(i, color(tone))
    foamShape.set([phase, r, Number(shore)], i * 3)
  })
  foam.setAttribute('foamShape', new T.InstancedBufferAttribute(foamShape, 3))
  froth.frustumCulled = false
  scene.add(froth)
  const life = createLife(scene, colliders, panes, lamps)
  function update(t, player, dt) {
    breeze.value = scene.userData.breeze ?? 1
    wet.value = Number(!!scene.userData.wet)
    life.update(t, player, dt)
    time.value = t
  }
  update(0)
  return {
    colliders,
    update,
    dribble,
    ball,
    resetBall() {
      velocity.set(0, 0, 0)
      resetAt = 0
      ball.position.set(px, 0.36, pz)
    },
    setNight: life.setNight,
    action: life.action,
  }
}
