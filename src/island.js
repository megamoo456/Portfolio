import * as T from 'three'
import { L } from './passport.js'
import { reduced } from './motion.js'

// A single instance buffer for residents, props and the stray that follows you.
export function island({ scene, el, pos, player, audio, mobile, free }) {
  const people = [
    [
      'Sami',
      'marina',
      10,
      -10,
      'fishing',
      () =>
        L(
          'My nets are drying. Can you land a fish before the tide turns?',
          'Mes filets sèchent. Une prise avant la marée ?',
          'شباكي تجف. هل تصطاد سمكة قبل المد؟',
        ),
      () => L('Go fishing', 'Pêcher', 'صيد السمك'),
    ],
    [
      'Yasmine',
      'fortress',
      -12,
      -17,
      'treasure',
      () =>
        L(
          'See the fort? I hid a trail of clues beneath its walls.',
          'J’ai caché des indices au pied du fort.',
          'خبأت أدلة عند أسوار البرج.',
        ),
      () => L('Follow the clues', 'Suivre les indices', 'اتبع الأدلة'),
    ],
    [
      'Nour',
      'about',
      -14,
      17,
      'delivery',
      () =>
        L(
          'Our lunch orders are ready. Will you ride the scooter?',
          'Les commandes sont prêtes. Tu prends le scooter ?',
          'الطلبات جاهزة. هل توصلها بالدراجة؟',
        ),
      () => L('Deliver orders', 'Livrer', 'توصيل الطلبات'),
    ],
    [
      'Aziz',
      'talentoo',
      6,
      -5,
      'football',
      () =>
        L(
          'One player short! Join our match on the sand.',
          'Il manque un joueur ! Viens jouer sur le sable.',
          'ينقصنا لاعب! انضم إلينا على الرمل.',
        ),
      () => L('Join the team', 'Jouer', 'العب معنا'),
    ],
    [
      'Rim',
      'race',
      10,
      24,
      'windsurf',
      () =>
        L(
          'The wind has turned. Race me around the buoys!',
          'Le vent tourne. On fait la course ?',
          'تغيرت الريح. تسابق معي حول العوامات!',
        ),
      () => L('Set sail', 'Naviguer', 'أبحر'),
    ],
  ].map(([name, stop, x, z, game, line, task], i) => {
    for (let r = 0; r < 6; r += 0.4)
      for (let a = 0; a < 6.28; a += 0.5) {
        const px = x + r * Math.cos(a),
          pz = z + r * Math.sin(a)
        if (free(px, pz))
          return { name, stop, x: px, z: pz, game, line, task, i }
      }
    return { name, stop, x, z, game, line, task, i }
  })
  let onTalk,
    near = -1,
    tracked = -1,
    weather = 'auto'
  const talk = document.createElement('button')
  talk.id = 'chat6'
  talk.hidden = true
  el.append(talk)
  talk.onclick = () => {
    if (near >= 0) onTalk(near)
  }
  const residents = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    110,
  )
  residents.frustumCulled = false
  residents.castShadow = true
  const o = new T.Object3D(),
    col = new T.Color()
  scene.add(residents)
  function block(x, y, z, w, h, d, color, a = 0) {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(0, 0, a)
    o.updateMatrix()
    residents.setMatrixAt(residents.count, o.matrix)
    residents.setColorAt(residents.count++, col.set(color))
  }
  let cx = -2,
    cz = 10
  function locals(dt, t, blocked) {
    residents.count = 0
    let best = 3.2,
      index = -1
    for (const { x, z, i } of people) {
      const dist = Math.hypot(pos.x - x, pos.z - z)
      if (dist < best) {
        index = i
        best = dist
      }
      const wave = dist < 4 ? Math.sin(t * 5) * 0.34 + 2.45 : 0
      const navy = 0x153249,
        skin = 0xba7045,
        shirt = [0xfeb329, 0x00a88b, 0xe04548, 0x2461ad, 0xef8242][i]
      block(x, 0.8, z, 0.52, 0.62, 0.36, shirt)
      block(x, 1.36, z, 0.45, 0.48, 0.43, skin)
      block(x, 1.6, z, 0.51, 0.16, 0.47, navy)
      block(x, 1.55, z + 0.24, 0.53, 0.07, 0.18, shirt)
      for (const s of [-1, 1]) {
        block(x + 0.11 * s, 1.37, z + 0.225, 0.05, 0.065, 0.025, navy)
        block(x + 0.14 * s, 0.28, z, 0.19, 0.53, 0.24, navy)
        block(x + 0.14 * s, 0.08, z + 0.04, 0.22, 0.14, 0.34, 0xffffff)
        const angle = s === 1 ? wave : 0
        block(
          x + 0.34 * s + Math.sin(angle) * 0.23,
          1 - 0.23 * Math.cos(angle),
          z,
          0.135,
          0.57,
          0.19,
          skin,
          angle,
        )
      }
      block(
        x,
        2.08 + 0.07 * Math.sin(t * 3 + i),
        z,
        0.24,
        0.24,
        0.24,
        0xffc62c,
        Math.PI / 4,
      )
    }
    if (
      tracked >= 0 &&
      Math.hypot(pos.x - people[tracked].x, pos.z - people[tracked].z) < 4
    ) {
      index = tracked
      tracked = -1
    }
    if (near !== index) {
      near = index
      if (near >= 0) talk.textContent = '💬  ' + people[index].name
    }
    talk.hidden = blocked || near < 0
    const dx = pos.x - cx,
      dz = pos.z - cz,
      d = Math.hypot(dx, dz)
    if (d > 1.55 && d < 13) {
      const x = cx + (dt * dx * 3) / d,
        z = cz + (dt * dz * 3) / d
      if (free(x, cz)) cx = x
      if (free(cx, z)) cz = z
    }
    const ginger = 0xe2883c
    block(cx, 0.28, cz, 0.29, 0.3, 0.54, ginger)
    block(cx, 0.47, cz + 0.24, 0.32, 0.29, 0.26, ginger)
    for (const s of [-1, 1]) {
      block(cx + s * 0.11, 0.63, cz + 0.24, 0.07, 0.12, 0.08, ginger)
      block(cx + s * 0.08, 0.5, cz + 0.38, 0.04, 0.05, 0.02, 0x192d35)
      block(cx + s * 0.1, 0.11, cz + 0.1 * s, 0.08, 0.21, 0.09, 0xfff1cb)
    }
    block(cx, 0.52, cz - 0.26, 0.07, 0.47, 0.07, ginger, Math.sin(t * 4) * 0.55)
    residents.instanceMatrix.needsUpdate =
      residents.instanceColor.needsUpdate = true
  }
  const rainCount = mobile ? 220 : 460,
    rainGeom = new T.BufferGeometry(),
    drops = new Float32Array(rainCount * 6)
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = Math.random() * 28 - 14
    drops[i + 2] = drops[i + 5] = Math.random() * 30 - 15
    drops[i + 1] = Math.random() * 14
    drops[i + 3] = drops[i] + 0.09
  }
  rainGeom.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    rainGeom,
    new T.LineBasicMaterial({
      color: 0xd7f6ff,
      opacity: 0.6,
      transparent: true,
      depthWrite: false,
    }),
  )
  rain.frustumCulled = false
  const puddles = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x83c9df,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
    40,
  )
  for (let i = 0; i < 40; i++) {
    o.position.set(
      i < 20 ? -1.6 + Math.sin(i) * 0.5 : -23.8,
      0.045,
      -6 + (i % 20) * 1.4,
    )
    o.scale.set(0.32 + Math.random() * 0.58, 1, 0.26 + Math.random() * 0.39)
    o.rotation.set(0, i, 0)
    o.updateMatrix()
    puddles.setMatrixAt(i, o.matrix)
  }
  const sparks = new Float32Array(3 * 90),
    sparkGeo = new T.BufferGeometry()
  sparkGeo.setAttribute('position', new T.BufferAttribute(sparks, 3))
  const fire = new T.Points(
    sparkGeo,
    new T.PointsMaterial({
      color: 0xfccc62,
      size: mobile ? 4 : 6,
      sizeAttenuation: false,
      transparent: true,
      depthWrite: false,
    }),
  )
  fire.frustumCulled = false
  scene.add(rain, fire, puddles)
  const clouds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial({ color: 0xf5fbff }),
    24,
  )
  clouds.raycast = () => {}
  for (let i = 0; i < 24; i++) {
    const group = Math.floor(i / 4)
    o.position.set(
      group % 2 ? -32 : 29,
      6 + group * 0.7,
      -35 + group * 11 + (i % 4) * 1.35,
    )
    o.scale.set(1.5 + 0.3 * (i % 3), 0.8 + 0.4 * Math.sin(i), 1.95)
    o.rotation.set(0, i * 0.56, 0)
    o.updateMatrix()
    clouds.setMatrixAt(i, o.matrix)
  }
  scene.add(clouds)
  const glints = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xddeaff,
      transparent: true,
      opacity: 0.5,
    }),
    52,
  )
  for (let i = 0; i < 52; i++) {
    o.position.set(14 + Math.random() * 16, -0.074, Math.random() * 4 - 2)
    o.rotation.set(0, 0, 0)
    o.scale.set(0.12 + Math.random() * 0.8, 1, 0.05)
    o.updateMatrix()
    glints.setMatrixAt(i, o.matrix)
  }
  scene.add(glints)
  const ball = new T.Mesh(
    new T.IcosahedronGeometry(0.23, 1),
    new T.MeshStandardMaterial({ color: 0xff6b24, flatShading: true }),
  )
  ball.castShadow = true
  ball.visible = false
  scene.add(ball)
  let hold = 0
  const velocity = new T.Vector3()
  function toss() {
    player.act('pickup')
    hold = 0.7
    ball.visible = true
  }
  function physics(dt) {
    if (!ball.visible) return
    const p = ball.position
    if (hold > 0) {
      hold -= dt
      const a = player.root.rotation.y
      p.set(
        pos.x + 0.4 * Math.sin(a),
        0.28 + Math.max(0, 0.6 - hold) * 1.7,
        pos.z + 0.4 * Math.cos(a),
      )
      if (hold <= 0) {
        player.act('throw')
        velocity.set(6 * Math.sin(a), 5, 6 * Math.cos(a))
      }
      return
    }
    const nx = p.x + velocity.x * dt,
      nz = p.z + velocity.z * dt
    if (free(nx, p.z)) p.x = nx
    else velocity.x *= -0.64
    if (free(p.x, nz)) p.z = nz
    else velocity.z *= -0.64
    velocity.y -= 13 * dt
    p.y += velocity.y * dt
    if (p.y < 0.23) {
      p.y = 0.23
      velocity.y = Math.abs(velocity.y) * 0.58
      velocity.x *= 0.85
      velocity.z *= 0.85
      if (Math.hypot(p.x - pos.x, p.z - pos.z) < 0.78 && velocity.length() < 1)
        toss()
    }
  }
  const sound = ambience(audio)
  return {
    people,
    toss,
    onTalk(fn) {
      onTalk = fn
    },
    track(i) {
      tracked = i
    },
    weather(key) {
      if (key) weather = key
      return weather
    },
    mute: sound.mute,
    update(dt, t, speed, camera, blocked) {
      const dark = el.classList.contains('afterDark')
      const wet = weather === 'rain' || (weather === 'auto' && t % 210 > 185)
      scene.userData.breeze = reduced
        ? 0
        : weather === 'wind'
          ? 2.3
          : wet
            ? 1.7
            : 1
      clouds.position.z = reduced ? 0 : Math.sin(t * 0.058) * 8
      clouds.material.color.set(wet ? 0x8b9ebd : 0xf5fbff)
      locals(dt, reduced ? 0 : t, !!blocked)
      if (!blocked) physics(dt)
      sound.update(dt, t, pos, speed, wet)
      rain.visible = wet && !reduced
      puddles.visible = wet
      if (rain.visible) {
        rain.position.set(pos.x, 0, pos.z)
        for (let i = 0; i < drops.length; i += 6) {
          drops[i + 1] = (drops[i + 1] + 14 - dt * 12) % 14
          drops[i + 4] = drops[i + 1] + 0.39
        }
        rainGeom.attributes.position.needsUpdate = true
      }
      glints.visible = dark
      glints.position.z = pos.z - 6
      glints.material.opacity = 0.39 + 0.13 * Math.sin(t * 2)
      fire.visible =
        !reduced &&
        (weather === 'fire' || (dark && weather === 'auto' && t % 45 > 37))
      if (fire.visible) {
        const k = (t % 2) / 2,
          n = Math.floor(t / 2)
        fire.position.set(pos.x + Math.sin(n * 12) * 4, 6, pos.z + 2)
        fire.material.color.setHSL((n * 0.31) % 1, 0.96, 0.68)
        fire.material.opacity = 1 - k * k
        for (let i = 0; i < 90; i++) {
          const r = 4 * Math.sqrt(k) * Math.sin(i * 3.4)
          sparks[i * 3] = r * Math.cos(i * 2.4)
          sparks[i * 3 + 1] = r * Math.sin(i * 2.4) - 2 * k * k
          sparks[i * 3 + 2] = Math.cos(i) * 3 * k
        }
        sparkGeo.attributes.position.needsUpdate = true
      }
    },
  }
}
// Position-sensitive surf, rain and surface-dependent step transients share one buffer.
function ambience(audio) {
  let ctx,
    bus,
    noise,
    sea,
    pan,
    step = 0,
    filter
  function mute() {
    if (bus && bus.gain.value !== 0) bus.gain.value = 0
  }
  return {
    mute,
    update(dt, t, pos, speed, wet) {
      if (!audio() || document.hidden) return mute()
      if (!ctx) {
        ctx = audio()
        bus = ctx.createGain()
        bus.connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1
        const src = ctx.createBufferSource()
        src.buffer = noise
        src.loop = true
        filter = ctx.createBiquadFilter()
        sea = ctx.createGain()
        pan = ctx.createStereoPanner()
        src.connect(filter).connect(sea).connect(pan).connect(bus)
        src.start()
      }
      bus.gain.value = 0.32
      pan.pan.value = wet ? 0 : T.MathUtils.clamp((15 - pos.x) / 22, -1, 1)
      filter.frequency.value = wet ? 4300 : 720 + 200 * Math.sin(t * 1.3)
      sea.gain.value = wet
        ? 0.31
        : Math.max(0, 1 - Math.abs(17 - pos.x) / 24) *
          (0.32 + 0.14 * Math.sin(t * 1.3))
      step += dt * speed
      if (step > 1.43 && speed > 0.4) {
        step = 0
        const a = ctx.createBufferSource(),
          g = ctx.createGain(),
          f = ctx.createBiquadFilter()
        a.buffer = noise
        f.frequency.value = pos.x > 8 ? 1450 : 420
        g.gain.setValueAtTime(0.52, ctx.currentTime)
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11)
        a.connect(f).connect(g).connect(bus)
        a.start(0, Math.random(), 0.12)
      }
    },
  }
}
