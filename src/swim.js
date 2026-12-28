import * as T from 'three'

const orange = 0xff5729,
  white = 0xfff6db,
  navy = 0x162e48,
  skin = 0xc2784c
function shape(group, geometry, color, x, y, z) {
  const part = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color, flatShading: true }),
  )
  part.position.set(x, y, z)
  part.castShadow = true
  group.add(part)
  return part
}
function block(group, color, x, y, z, w, h, d) {
  return shape(group, new T.BoxGeometry(w, h, d), color, x, y, z)
}
function round(group, color, x, y, z, w, h, d) {
  const part = shape(group, new T.SphereGeometry(1, 12, 9), color, x, y, z)
  part.scale.set(w, h, d)
  return part
}

export function avatar(scene) {
  const root = new T.Group(),
    torso = new T.Group()
  root.add(torso)
  scene.add(root)
  round(torso, orange, 0, 0.12, 0, 0.34, 0.42, 0.24)
  round(torso, skin, 0, 0.67, 0, 0.32, 0.34, 0.31)
  round(torso, navy, 0, 0.84, -0.012, 0.344, 0.235, 0.34)
  round(torso, orange, 0, 0.94, 0, 0.36, 0.194, 0.365)
  round(torso, orange, 0, 0.89, 0.27, 0.32, 0.048, 0.29)
  block(torso, navy, 0, 0.68, 0.275, 0.51, 0.093, 0.057)
  round(torso, navy, 0, 0.14, -0.19, 0.27, 0.32, 0.14)
  block(torso, 0x148b9f, 0, 0.1, -0.31, 0.32, 0.24, 0.08)
  const limbs = []
  for (const s of [-1, 1]) {
    round(torso, navy, s * 0.153, 0.68, 0.26, 0.125, 0.11, 0.08)
    round(torso, skin, s * 0.3, 0.65, 0, 0.07, 0.095, 0.068)
    const arm = new T.Group(),
      leg = new T.Group()
    torso.add(arm, leg)
    arm.position.set(0.345 * s, 0.34, 0)
    leg.position.set(0.15 * s, -0.15, 0)
    const knee = new T.Group(),
      elbow = new T.Group()
    leg.add(knee)
    knee.position.y = -0.26
    arm.add(elbow)
    elbow.position.y = -0.26
    round(arm, skin, 0, -0.2, 0, 0.105, 0.135, 0.11)
    round(elbow, skin, 0, -0.128, 0, 0.1, 0.199, 0.106)
    round(arm, orange, 0, -0.077, 0, 0.137, 0.18, 0.141)
    round(knee, skin, 0, -0.1, 0, 0.115, 0.234, 0.12)
    block(leg, navy, 0, -0.125, 0, 0.267, 0.34, 0.335)
    round(knee, white, 0, -0.267, 0.04, 0.145, 0.116, 0.207)
    limbs.push({ arm, leg, knee, elbow, s })
  }
  let phase = 0,
    effort = 0,
    breath = 0
  return {
    root,
    ride() {
      torso.rotation.x = 0.07
      for (const { arm, elbow } of limbs) {
        arm.rotation.x = -1.53
        elbow.rotation.x = -0.14
        arm.rotation.z = 0
      }
    },
    sip(t) {
      const lift = Math.min(1, t / 0.56, Math.max(0, (1.65 - t) / 0.62))
      limbs[1].arm.rotation.x = -1.72 * lift
      limbs[1].arm.rotation.z = 0.14 - 0.6 * lift
      torso.rotation.x = 0.11 * lift
    },
    animate(dt, speed, swim) {
      effort = T.MathUtils.damp(effort, Math.min(1, speed / 4), 13, dt)
      breath += dt * 2.6
      phase += dt * (swim ? 1.4 + speed * 1.65 : speed * 2.47)
      const cycle = Math.sin(phase) * effort
      torso.rotation.x = swim ? 1.34 : 0.14 * effort
      torso.rotation.y = swim ? 0.21 * Math.cos(phase) : -0.12 * cycle
      torso.rotation.z = swim ? 0.08 * cycle : 0.045 * cycle
      torso.position.y = swim
        ? 0.056 + 0.055 * Math.cos(phase * 2)
        : 0.789 + 0.065 * Math.abs(cycle) + 0.009 * Math.sin(breath)
      for (const { arm, leg, knee, elbow, s } of limbs) {
        const swing = s * cycle
        arm.rotation.z = s * (swim ? 0.42 : 0.13 + 0.06 * effort)
        arm.rotation.x = swim
          ? phase + (s > 0 ? Math.PI : 0)
          : swing * 0.77 + 0.32 * effort
        elbow.rotation.x = swim ? -0.5 + 0.32 * swing : -0.1 - 0.88 * effort
        leg.rotation.x = -swing * (swim ? 0.32 : 0.76) - 0.15 * effort
        knee.rotation.x = swim
          ? 0.2 + 0.17 * swing
          : 0.06 + effort * (0.5 + 0.48 * s * Math.cos(phase))
      }
    },
  }
}
const scoreKey = 'kelibia-swim-v1'
let scores = []
try {
  scores = JSON.parse(localStorage.getItem(scoreKey) || '[]')
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 10)
} catch {}
export function rankings(result) {
  const heading = result
    ? `Finished in ${result.time.toFixed(2)} s`
    : 'Mansoura → Petit Paris'
  return [
    'Coastal swim',
    heading,
    `<p>${result ? `${result.hits} collisions · ${result.hits === 0 ? 'Clear water all the way!' : 'Dodge the sails and crates to keep your speed.'}` : 'Swim through the buoy lane to the checkered finish. Hold Z, W or ↑ to swim forward. Steer with Q / D or ← / →. On touch, push the thumbstick up and steer sideways, or tap the water to swim there. Your first stroke starts the clock.'}</p>
 <button id="startRace" class="cta">${result ? 'Swim again' : 'Start swim'} →</button>
 <h3>Top 10 on this device</h3><ol class="times">${scores.map((n, i) => `<li><span>${['Gold', 'Silver', 'Bronze'][i] || 'Swim ' + (i + 1)}</span> ${n.toFixed(2)} s</li>`).join('') || '<p>Set the first time on this course.</p>'}</ol>`,
  ]
}

export function course(scene) {
  const obstacles = []
  for (let i = 0; i < 10; i++) {
    const boat = i % 3 === 1,
      group = new T.Group()
    scene.add(group)
    group.position.set(
      [20, 16, 24, 17, 21, 20.5, 15, 20, 23, 19][i],
      0,
      15 - i * 3.45,
    )
    if (boat) {
      round(group, white, 0, 0, 0, 1.57, 0.16, 0.44)
      block(group, navy, 0, 1.39, 0, 0.066, 2.81, 0.066)
      for (const [lo, hi, color] of [
        [0.34, 0.93, orange],
        [0.93, 1.18, white],
        [1.18, 2.71, 0xffc726],
      ]) {
        const geo = new T.BufferGeometry(),
          width = (y) => (2.8 - y) * 0.59
        geo.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            [
              0,
              lo,
              0,
              -width(lo),
              lo,
              0,
              0,
              hi,
              0,
              -width(hi),
              hi,
              0,
              0,
              hi,
              0,
              -width(lo),
              lo,
              0,
            ],
            3,
          ),
        )
        geo.computeVertexNormals()
        shape(group, geo, color, 0, 0, 0).material.side = T.DoubleSide
      }
      round(group, navy, 0.41, 0.62, 0, 0.15, 0.57, 0.16).rotation.z = -0.24
      round(group, skin, 0.53, 1.26, 0, 0.18, 0.19, 0.18)
      block(group, skin, 0.235, 0.89, 0, 0.55, 0.097, 0.099)
    } else {
      block(group, 0xb5632e, 0, 0.14, 0, 1.23, 1.01, 1.23)
      for (const s of [-1, 1]) {
        block(group, 0xf2b158, s * 0.426, 0.15, 0, 0.125, 1.06, 1.27)
        block(group, 0xf2b158, 0, 0.15, s * 0.426, 1.28, 1.06, 0.125)
      }
      group.rotation.y = i * 0.7
    }
    obstacles.push({ group, boat })
  }
  for (const x of [12.9, 27.6]) {
    for (let z = -20; z <= 20; z += 2)
      round(scene, z % 4 ? white : orange, x, -0.04, z, 0.205, 0.215, 0.205)
    block(scene, navy, x, 1.29, -20, 0.13, 2.9, 0.13)
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 32; i++)
      block(
        scene,
        (j + i) % 2 ? navy : white,
        13.13 + 0.46 * i,
        2.37 + j * 0.43,
        -20,
        0.46,
        0.43,
        0.07,
      )
  const spray = Array.from({ length: 14 }, () =>
    round(scene, white, 0, 0, 0, 0.07, 0.038, 0.09),
  )
  return function update(t, pos, active) {
    let hit = false
    obstacles.forEach(({ boat, group: g }, i) => {
      if (boat) {
        const phase = t * 0.84 + i
        g.position.x = 20.3 + 6.4 * Math.sin(phase)
        g.rotation.y = Math.cos(phase) > 0 ? Math.PI : 0
      }
      g.position.y = 0.025 + 0.063 * Math.sin(t * 3 + i)
      g.rotation.z = 0.076 * Math.sin(t * 2 + i)
      if (
        active &&
        Math.abs(g.position.x - pos.x) < (boat ? 1.72 : 0.94) &&
        Math.abs(g.position.z - pos.z) < 0.87
      )
        hit = true
    })
    spray.forEach((drop, i) => {
      drop.visible = active
      const f = (t * 1.65 + i / 14) % 1
      drop.position.set(
        pos.x + (i % 2 ? 1 : -1) * (0.3 + f * 0.66),
        0.08 + Math.sin(f * Math.PI) * 0.25,
        pos.z + f * 1.6,
      )
    })
    return hit
  }
}
export function saveTime(seconds) {
  scores = [...scores, seconds].sort((a, b) => a - b).slice(0, 10)
  try {
    localStorage.setItem(scoreKey, JSON.stringify(scores))
  } catch {}
}
