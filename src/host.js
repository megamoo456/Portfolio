import * as T from 'three'

// Joint pivots use the hip as the rig origin. Local +Z is the face direction.
export function host(scene, props, physics) {
  const root = new T.Group()
  root.name = 'chair'
  scene.add(root)
  const ink = 0x202339,
    skin = 0xc47c49,
    blue = 0x237b87,
    white = 0xfff3dc
  function joint(parent, x, y, z) {
    const p = new T.Group()
    parent.add(p)
    p.position.set(x, y, z)
    return p
  }
  function oval(parent, c, x, y, z, w, h, d) {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 16, 12),
      new T.MeshStandardMaterial({ color: c, flatShading: true }),
    )
    parent.add(m)
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    m.castShadow = true
    return m
  }
  const chest = joint(root, 0, 0, 0)
  oval(chest, blue, 0, 0.38, 0, 0.338, 0.469, 0.236)
  oval(chest, ink, 0, 0.012, 0, 0.3, 0.156, 0.212)
  const head = joint(chest, 0, 0.94, 0.025)
  oval(head, skin, 0, 0.086, 0, 0.316, 0.345, 0.305)
  oval(head, ink, 0, 0.227, -0.057, 0.35, 0.3, 0.325)
  for (let i = -2; i <= 2; i++)
    oval(head, ink, i * 0.115, 0.37 - 0.024 * i * i, 0.109, 0.139, 0.152, 0.145)
  oval(head, skin, 0, 0.04, 0.296, 0.058, 0.056, 0.059)
  oval(head, ink, 0, -0.083, 0.256, 0.064, 0.015, 0.016)
  const pairs = []
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.302, 0.063, 0.006, 0.055, 0.082, 0.056)
    oval(head, ink, s * 0.127, 0.11, 0.277, 0.029, 0.043, 0.026)
    oval(head, ink, s * 0.13, 0.196, 0.27, 0.062, 0.017, 0.02)
    const arm = joint(chest, s * 0.301, 0.635, 0),
      elbow = joint(arm, 0, -0.336, 0)
    oval(arm, blue, 0, -0.14, 0, 0.119, 0.231, 0.131)
    oval(elbow, skin, 0, -0.148, 0, 0.084, 0.235, 0.086)
    oval(elbow, skin, 0, -0.363, 0.013, 0.099, 0.122, 0.099)
    const hip = joint(root, s * 0.154, 0, 0),
      knee = joint(hip, 0, -0.466, 0)
    oval(hip, ink, 0, -0.221, 0, 0.14, 0.333, 0.142)
    oval(knee, ink, 0, -0.214, 0, 0.124, 0.303, 0.126)
    oval(knee, white, 0, -0.464, 0.062, 0.137, 0.119, 0.211)
    pairs.push({ s, hip, knee, arm, elbow })
  }
  let mode = 'sit',
    time = 0,
    clock = 0,
    seat = 1,
    dance = 0,
    timeout = 0,
    playAgain = 0,
    after,
    chair = props.chair
  const home = chair.position.clone(),
    floor = 0.136
  const mirror = new T.Vector3(0.02, 0, -0.13),
    goal = new T.Vector3()
  root.rotation.y = Math.PI
  function change(m) {
    mode = m
    time = 0
  }
  // Route around the rolled-back chair. The tangent keeps the path outside
  // its clearance circle even when a second click reverses the ball.
  let velocity = 0,
    gait = 0,
    drive = 0,
    crouch = 0,
    touch = 0
  function walk(x, z, dt, speed = 2.35) {
    goal.set(x, 0, z).sub(mirror)
    const d = goal.length()
    if (d < 0.035) return true
    goal.divideScalar(d)
    const rx = mirror.x - 0.02,
      rz = mirror.z - 1.04
    const along = -(rx * goal.x + rz * goal.z)
    const across = rx * goal.z - rz * goal.x
    const radius = 0.91
    if (along > 0 && along < d && Math.abs(across) < radius) {
      const sign = across >= 0 ? 1 : -1
      const r = Math.hypot(rx, rz)
      const inward = Math.sqrt(Math.max(0, r * r - radius * radius))
      goal
        .set(
          -rx * inward - sign * rz * radius,
          0,
          -rz * inward + sign * rx * radius,
        )
        .normalize()
    }
    const yaw = Math.atan2(goal.x, goal.z)
    turn(yaw, dt)
    const forward = Math.max(0.12, Math.cos(yaw - root.rotation.y))
    velocity = T.MathUtils.damp(
      velocity,
      Math.min(speed, Math.sqrt(15 * d)) * forward,
      12,
      dt,
    )
    const distance = Math.min(d, velocity * dt)
    mirror.addScaledVector(goal, distance)
    gait += distance * 4.35
    return false
  }
  function turn(a, dt) {
    const d = a - root.rotation.y
    root.rotation.y +=
      Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 11))
  }
  function act(type) {
    after = type
    timeout = clock + 6.8
    touch = 0
    if (mode === 'sit' || mode === 'sitdown') change('rise')
    else if (mode !== 'rise' && mode !== 'out') change('route')
  }
  function step(dt) {
    time += dt
    clock += dt
    let danceTarget = 0,
      reach = 0,
      moving = 0,
      bend = 0
    function to(x, z, speed) {
      moving = 1
      return walk(x, z, dt, speed)
    }
    switch (mode) {
      case 'sit':
        seat = 1
        root.rotation.y = Math.PI + chair.rotation.y
        break
      case 'rise':
        seat = Math.max(0, seat - dt * 1.8)
        mirror.z = -0.13 + 0.19 * (1 - seat)
        if (!seat) change('out')
        break
      case 'out':
        if (to(after === 'music' ? -1.1 : 1.08, 0.05)) change('route')
        break
      case 'route':
        if (after !== 'music') change('chase')
        else if (to(-1.32, -0.27)) change('radio')
        break
      case 'radio':
        turn(-2.1, dt)
        reach = Math.min(1, time * 3)
        if (time > 0.77) change('dance')
        break
      case 'dance':
        turn(0.55, dt)
        danceTarget = 1
        if (time > 2.35) change('back')
        break
      case 'chase': {
        const p = props.ball.position
        const dx = p.x - mirror.x,
          dz = p.z - mirror.z
        const distance = Math.hypot(dx, dz)
        const yaw = Math.atan2(dx, dz)
        if (distance > 0.84) {
          touch = 0
          const x = T.MathUtils.clamp(p.x, -1.58, 2.56)
          const z = T.MathUtils.clamp(p.z, -0.52, 2.29)
          to(x, z, Math.min(3, Math.max(0.45, (distance - 0.74) * 6)))
        } else {
          turn(yaw, dt)
          if (
            clock > playAgain &&
            p.y < 0.92 &&
            Math.cos(yaw - root.rotation.y) > 0.88 &&
            clock < timeout - 1
          ) {
            touch += dt
            if (touch >= 0.18) {
              physics.tap(dx, dz)
              playAgain = clock + 1.15
              touch = 0
            }
          } else touch = 0
        }
        bend =
          0.78 *
          T.MathUtils.smoothstep(1.32 - distance, 0, 0.54) *
          T.MathUtils.smoothstep(1.7 - p.y, 0, 0.95)
        reach = bend * 0.28
        if (clock > timeout) change('back')
        break
      }
      case 'back':
        if (to(0.02, 0.06)) change('seat')
        break
      case 'seat':
        turn(Math.PI, dt)
        if (Math.cos(root.rotation.y) < -0.99) change('sitdown')
        break
      case 'sitdown':
        turn(Math.PI, dt)
        seat = Math.min(1, seat + dt * 1.36)
        mirror.z = -0.13 + 0.19 * (1 - seat)
        if (seat === 1) change('sit')
        break
    }
    chair.position.z = home.z + 1.04 * (1 - seat)
    dance += (danceTarget - dance) * (1 - Math.exp(-dt * 9))
    if (!moving) velocity = T.MathUtils.damp(velocity, 0, 16, dt)
    drive = T.MathUtils.damp(drive, Math.min(1, velocity / 2.25), 14, dt)
    crouch = T.MathUtils.damp(crouch, bend, 12, dt)
    const beat = Math.sin(clock * 10),
      stride = Math.sin(gait) * drive
    root.position.set(
      mirror.x,
      floor +
        1.04 +
        seat * 0.034 +
        0.046 * Math.abs(stride) -
        0.32 * crouch +
        dance * 0.1 * Math.abs(beat),
      mirror.z,
    )
    chest.rotation.x = 0.116 * seat + crouch + 0.028 * Math.cos(clock * 2)
    chest.rotation.z = dance * 0.21 * beat
    head.rotation.y = 0.14 * Math.sin(clock * 1.4)
    head.rotation.x = 0.044 * Math.sin(clock * 3) + 0.15 * seat + 0.28 * crouch
    for (const { s, arm, hip, knee, elbow } of pairs) {
      hip.rotation.x =
        -seat * 1.5 + stride * 0.65 * s - 0.85 * crouch - 0.24 * dance
      knee.rotation.x =
        seat * 1.37 +
        1.7 * crouch +
        Math.max(0, -stride * s) * 0.69 +
        dance * 0.4
      arm.rotation.x =
        -seat * 0.91 -
        stride * 0.51 * s +
        crouch * 0.7 -
        reach * 1.18 -
        dance * 0.86
      arm.rotation.z = s * (0.124 + dance * (1.75 + s * beat * 0.5))
      elbow.rotation.x =
        -0.18 - seat * (0.74 + 0.13 * Math.sin(clock * 9 + s)) - dance * 0.78
    }
    return mode !== 'sit'
  }
  step(0)
  return { act, step }
}
