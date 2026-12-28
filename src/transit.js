import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { reduced } from './motion.js'
import './transit.css'

const teal = 0x087e83,
  navy = 0x142e47,
  brass = 0xffb636,
  cream = 0xfff2d2,
  red = 0xe74227

// Bake each vehicle into one vertex-coloured draw. Wheels and hubs are concentric.
function fleet(scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const parts = []
  function add(geo, color, x, y, z, rx = 0, rz = 0) {
    const tint = new T.Color(color)
    const rgb = new Float32Array(3 * geo.attributes.position.count)
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(geo.rotateX(rx).rotateZ(rz).translate(x, y, z))
  }
  const box = (c, x, y, z, w, h, d, rx) =>
    add(new T.BoxGeometry(w, h, d), c, x, y, z, rx)
  const tube = (c, x, y, z, r, h, rx, rz) =>
    add(new T.CylinderGeometry(r, r, h, 14), c, x, y, z, rx, rz)
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    for (const part of parts) part.dispose()
    parts.length = 0
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  const half = Math.PI / 2
  function wheels(x, z, r) {
    tube(navy, x, r, z, r, 0.16, 0, half)
    tube(cream, x, r, z, r * 0.65, 0.175, 0, half)
    tube(red, x, r, z, r * 0.36, 0.19, 0, half)
  }
  function base(length) {
    box(navy, 0, 0.34, 0, 1.1, 0.19, length)
    box(red, 0, 0.445, 0, 1.21, 0.085, length)
    box(brass, 0, 0.32, -length / 2, 0.21, 0.09, 0.55)
    for (const k of [-1, 1]) {
      wheels(k * 0.56, 0.31 * length, 0.256)
      wheels(k * 0.56, -0.31 * length, 0.256)
    }
  }
  base(2.47)
  // Open cab, striped boiler, flared stack and pilot.
  box(teal, 0, 0.75, -0.35, 1.1, 0.52, 0.17)
  for (const k of [-1, 1]) {
    box(teal, k * 0.55, 0.61, -0.75, 0.1, 0.28, 0.86)
    box(brass, k * 0.55, 1.05, -1.09, 0.081, 1.12, 0.08)
    box(red, k * 0.55, 1.58, -0.85, 0.12, 0.2, 0.56)
  }
  box(cream, 0, 1.57, -1.1, 1.15, 0.16, 0.14)
  tube(teal, 0, 0.91, 0.53, 0.432, 1.49, half)
  for (const z of [-0.17, 0.25, 1, 1.25])
    tube(brass, 0, 0.91, z, 0.45, 0.072, half)
  tube(navy, 0, 0.91, 1.3, 0.379, 0.118, half)
  tube(cream, 0, 0.91, 1.368, 0.21, 0.086, half)
  tube(navy, 0, 1.56, 0.87, 0.153, 0.67)
  tube(red, 0, 1.89, 0.87, 0.233, 0.18)
  tube(brass, 0, 1.98, 0.87, 0.248, 0.065)
  tube(brass, 0, 1.36, 0.15, 0.15, 0.24)
  box(red, 0, 0.34, 1.31, 1.15, 0.24, 0.26)
  for (let i = -2; i <= 2; i++)
    box(brass, i * 0.2, 0.34, 1.45, 0.07, 0.21, 0.03)
  const engine = finish()
  base(1.88)
  for (const k of [-1, 1]) {
    box(teal, 0, 0.66, k * 0.8, 1.12, 0.37, 0.14)
    box(cream, 0, 0.66, k * 0.62, 0.99, 0.12, 0.38)
    for (const j of [-1, 1])
      box(brass, k * 0.51, 1.1, j * 0.82, 0.067, 1.28, 0.067)
  }
  for (let i = -3; i <= 3; i++)
    box(
      i % 2 ? red : cream,
      0,
      1.76 - 0.011 * i * i,
      i * 0.3,
      1.43,
      0.147,
      0.302,
      0.067 * i,
    )
  const coach = finish()
  wheels(0, 0.635, 0.19)
  wheels(0, -0.635, 0.19)
  box(teal, 0, 0.16, 0, 0.49, 0.123, 1.13)
  box(brass, 0, 0.22, 0, 0.41, 0.026, 0.92)
  for (const k of [-1, 1]) {
    box(teal, k * 0.105, 0.32, 0.63, 0.055, 0.29, 0.062, -0.12)
    box(navy, k * 0.327, 1.31, 0.595, 0.28, 0.091, 0.097)
  }
  box(teal, 0, 0.84, 0.609, 0.135, 0.96, 0.135, -0.07)
  box(teal, 0, 1.31, 0.595, 0.63, 0.108, 0.094)
  tube(cream, 0, 1.26, 0.699, 0.115, 0.117, half)
  box(red, 0, 0.393, -0.62, 0.175, 0.075, 0.31, 0.14)
  const scooter = finish()
  function stand(color) {
    tube(navy, 0, 0.048, 0, 0.29, 0.096)
    tube(cream, 0, 0.87, 0, 0.074, 1.7)
    tube(color, 0, 1.73, 0, 0.388, 0.16, half)
    tube(cream, 0, 1.73, 0, 0.305, 0.182, half)
    box(color, 0, 1.73, 0, 0.11, 0.43, 0.204)
    if (color === teal) box(color, 0, 1.9, 0, 0.39, 0.093, 0.204)
    else box(color, 0, 1.73, 0, 0.345, 0.095, 0.204)
    return finish()
  }
  return { engine, coach, scooter, depot: stand(teal), dock: stand(red) }
}

// A clockwise street tour with rounded junctions. Both vehicles follow the
// same arc-length curve so the carriage stays on the road through each turn.
function loop(x, z) {
  const path = new T.CurvePath()
  const corners = [
    [x, z],
    [-13.4, z],
    [-13.4, -18],
    [x, -18],
  ].map(([a, b]) => new T.Vector3(a, 0, b))
  let last = corners[0].clone().add(new T.Vector3(0, 0, -1.75))
  corners.forEach((point, i) => {
    const towards = (offset) =>
      point
        .clone()
        .addScaledVector(
          corners[(i + offset) % 4].clone().sub(point).normalize(),
          1.75,
        )
    const a = towards(3),
      b = towards(1)
    if (i) path.add(new T.LineCurve3(last, a))
    path.add(new T.QuadraticBezierCurve3(a, point, b))
    last = b
  })
  path.add(new T.LineCurve3(last, path.curves[0].v0))
  return path
}

const tour = [
  [
    0,
    'Welcome aboard',
    'Bienvenue à bord',
    'أهلاً بكم على متن القطار',
    'I’m Amin Ben Cheikh. Join me for a 90-second tour of my portfolio through Kélibia.',
    'Je suis Amin Ben Cheikh. Découvrez mon portfolio en 90 secondes à travers Kélibia.',
    'أنا أمين بن الشيخ. لنستكشف أعمالي في جولة مدتها 90 ثانية في قليبية.',
  ],
  [
    10,
    'About café',
    'Café du portrait',
    'مقهى التعارف',
    'I build web and mobile products in Tunis. The café menu tells my story.',
    'À Tunis, je développe des applications web et mobiles. La carte du café raconte mon parcours.',
    'أطوّر تطبيقات الويب والهاتف في تونس. ستجدون قصتي في قائمة المقهى.',
  ],
  [
    21,
    'Tool shed',
    'Atelier',
    'الورشة',
    'My usual tools are React and TypeScript for interfaces, Node.js for services and React Native for mobile.',
    'Je travaille avec React et TypeScript pour les interfaces, Node.js pour les services et React Native sur mobile.',
    'أستخدم React وTypeScript للواجهات وNode.js للخدمات وReact Native لتطبيقات الهاتف.',
  ],
  [
    32,
    'Career trail',
    'Parcours professionnel',
    'المسار المهني',
    'From PHP support portals to enterprise apps at Digital Identity, follow the signpost for my work history.',
    'Du portail d’assistance en PHP aux applications de Digital Identity, le panneau retrace mes expériences.',
    'من بوابة دعم بلغة PHP إلى تطبيقات المؤسسات في Digital Identity، تعرض اللافتة مسيرتي المهنية.',
  ],
  [
    43,
    'Fort lookout',
    'Belvédère du fort',
    'شرفة الحصن',
    'Look towards the fort. This is my playful take on my hometown, from stone ramparts to the beaches.',
    'Voici le fort. J’ai réimaginé ma ville natale en miniature, des remparts aux plages.',
    'هذا هو الحصن. أعدت تخيّل مدينتي في عالم مصغّر من الأسوار إلى الشواطئ.',
  ],
  [
    54,
    'Talentoo',
    'Talentoo',
    'Talentoo',
    'On the pitch, Talentoo helps young footballers share highlights with scouts. Parents manage junior accounts.',
    'Sur le terrain, Talentoo permet aux jeunes de partager leurs vidéos avec les recruteurs. Les parents gèrent les comptes juniors.',
    'يساعد Talentoo اللاعبين الصغار على مشاركة لقطاتهم مع الكشافين. يدير الآباء حسابات الناشئين.',
  ],
  [
    66,
    'Project bench',
    'Bureau des projets',
    'مكتب المشاريع',
    'Open the computer to explore the Sellia CRM, browse product walkthroughs or watch both versions of Mythos.',
    'Sur l’ordinateur, découvrez le CRM Sellia, les visites guidées et les deux versions de Mythos.',
    'افتح الحاسوب لاستكشاف نظام Sellia وجولات المنتجات ومشاهدة نسختي Mythos.',
  ],
  [
    78,
    'Back to the studio',
    'Retour au studio',
    'العودة إلى الاستوديو',
    'Thanks for riding! Visit the post office for my CV, contact details and a way to start a conversation.',
    'Merci pour la balade ! À la poste, vous trouverez mon CV et mes coordonnées pour me contacter.',
    'شكراً لمرافقتي! يمكنكم زيارة مكتب البريد للحصول على سيرتي الذاتية ووسائل التواصل معي.',
  ],
]

export function createTransit({
  scene,
  el,
  player,
  pos,
  free,
  stops,
  play,
  resetInput,
}) {
  const { engine, coach, scooter, depot, dock } = fleet(scene)
  const station = (id) => stops.find((s) => s[0] === id)
  const [, , tx, tz] = station('train'),
    [, , sx, sz] = station('scooter')
  depot.position.set(tx + 1.28, 0, tz)
  dock.position.set(sx + 0.92, 0, sz)
  const path = loop(tx, tz)
  const length = path.getLength()
  const direction = new T.Vector3()
  function track(mesh, distance) {
    const t = (distance / length + 1) % 1
    path.getPoint(t, mesh.position)
    path.getPoint((t + 0.001) % 1, direction)
    direction.sub(mesh.position)
    mesh.rotation.y = Math.atan2(direction.x, direction.z)
  }
  function park() {
    track(engine, 5.54)
    track(coach, 3.06)
    scooter.position.set(sx, 0, sz)
    scooter.rotation.set(0, -0.53, 0)
  }
  park()
  const hud = document.createElement('div')
  hud.id = 'transit'
  hud.hidden = true
  hud.innerHTML = `<div class="journey"><div class="rideTitle"><b></b><output aria-live="off"></output></div><p></p><progress max="90" value="0"></progress></div><div class="rideActions"><button id="rideBrake"></button><button id="rideNext"></button><button id="rideStop"></button></div>`
  el.append(hud)
  const $ = (selector) => hud.querySelector(selector)
  const title = $('b'),
    note = $('p'),
    counter = $('output'),
    bar = $('progress')
  const brake = $('#rideBrake'),
    next = $('#rideNext'),
    leave = $('#rideStop')
  let active = null,
    time = 0,
    chapter = -1,
    held = false,
    paused = false,
    lang = 0
  const velocity = new T.Vector2()
  function caption() {
    const row = tour[chapter]
    title.textContent = row[1 + lang]
    note.textContent = row[4 + lang]
    next.hidden = chapter === tour.length - 1
  }
  function labels() {
    brake.textContent =
      active === 'scooter'
        ? ['Brake', 'Freiner', 'فرامل'][lang]
        : paused
          ? ['Resume', 'Reprendre', 'تابع'][lang]
          : ['Pause', 'Pause', 'توقّف'][lang]
    next.textContent = ['Next stop', 'Étape suivante', 'المحطة التالية'][lang]
    leave.textContent =
      active === 'train'
        ? ['Leave train', 'Descendre', 'انزل من القطار'][lang]
        : ['Park', 'Garer', 'اركن'][lang]
  }
  function stop() {
    if (!active) return
    hud.hidden = true
    el.classList.remove('on-transit', 'on-train')
    held = paused = false
    active = null
    player.root.rotation.z = 0
    pos.y = 0
    park()
    // Step off to the side when exiting beside the station.
    if (
      pos.distanceTo(engine.position) < 1.9 ||
      pos.distanceTo(coach.position) < 1.6 ||
      pos.distanceTo(scooter.position) < 1
    ) {
      for (const [dx, dz] of [
        [0, 1.4],
        [0, -1.4],
        [1.35, 0],
        [-1.35, 0],
      ]) {
        if (free(pos.x + dx, pos.z + dz)) {
          pos.x += dx
          pos.z += dz
          break
        }
      }
    }
    player.animate(0, 0, false)
    resetInput()
  }
  function scooterCopy() {
    title.textContent = ['Scooter', 'Trottinette', 'سكوتر'][lang]
    if (el.classList.contains('touch-town')) {
      note.textContent = [
        'Steer with the stick. Hold Brake to stop.',
        'Dirigez au joystick. Maintenez Freiner pour arrêter.',
        'وجّه بالعصا واضغط مطوّلًا على الفرامل للتوقف.',
      ][lang]
      return
    }
    note.textContent = [
      'Drag or use arrow keys to steer. Hold to brake.',
      'Glissez ou utilisez les flèches. Maintenez pour freiner.',
      'اسحب أو استخدم الأسهم للتوجيه. اضغط مطوّلاً للفرملة.',
    ][lang]
  }
  function showSpeed() {
    const speed = Math.round(velocity.length() * 3.6)
    const reading = speed + [' km/h', ' km/h', ' كم/س'][lang]
    if (counter.textContent !== reading) counter.textContent = reading
  }
  function train(dt) {
    if (!paused) time = Math.min(90, time + dt)
    const distance = 5.54 + (time * length) / 90
    track(engine, distance)
    track(coach, distance - 2.48)
    player.root.rotation.y = engine.rotation.y
    pos.copy(engine.position)
    pos.x -= Math.sin(engine.rotation.y) * 0.78
    pos.z -= Math.cos(engine.rotation.y) * 0.78
    pos.y = 0.485
    if (time === 90) {
      stop()
      play(670)
      return
    }
    if (tour[chapter + 1]?.[0] <= time) {
      chapter++
      caption()
      play(495)
    }
    const seconds = Math.ceil(90 - time)
    const reading =
      Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    if (counter.textContent !== reading) {
      counter.textContent = reading
      bar.value = 90 - seconds
    }
  }
  function ride(dt, x, z) {
    const power = Math.min(1, Math.hypot(x, z))
    const rate = held ? 13 : power ? 3.1 : 2.5
    const target = held ? 0 : 10.6
    velocity.x = T.MathUtils.damp(velocity.x, x * target, rate, dt)
    velocity.y = T.MathUtils.damp(velocity.y, z * target, rate, dt)
    if (!power && velocity.lengthSq() < 0.006) velocity.set(0, 0)
    // Bound travel per step to prevent tunnelling through slim posts.
    const steps = Math.max(1, Math.ceil((velocity.length() * dt) / 0.16))
    for (let i = 0; i < steps; i++) {
      const nx = pos.x + (velocity.x * dt) / steps
      const nz = pos.z + (velocity.y * dt) / steps
      if (free(nx, pos.z)) pos.x = nx
      else velocity.x = 0
      if (free(pos.x, nz)) pos.z = nz
      else velocity.y = 0
    }
    const yaw = player.root.rotation.y
    const delta =
      velocity.lengthSq() > 0.05 ? Math.atan2(velocity.x, velocity.y) - yaw : 0
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    player.root.rotation.y += turn * (1 - Math.exp(-dt * 12))
    player.root.rotation.z = T.MathUtils.damp(
      player.root.rotation.z,
      reduced
        ? 0
        : -Math.sin(turn) * Math.min(1, velocity.length() * 0.17) * 0.24,
      8,
      dt,
    )
    pos.y = 0.227
    player.ride?.()
    scooter.position.set(pos.x, 0, pos.z)
    scooter.rotation.copy(player.root.rotation)
    showSpeed()
  }
  function update(dt, x = 0, z = 0) {
    if (!active) return
    const locale = { fr: 1, ar: 2 }[document.documentElement.lang] || 0
    if (locale !== lang) {
      lang = locale
      labels()
      if (active === 'train') caption()
      else scooterCopy()
    }
    player.animate(dt, 0, false)
    if (active === 'train') train(dt)
    else ride(dt, x, z)
  }
  function start(id) {
    if (id !== 'train' && id !== 'scooter') return
    if (active) stop()
    active = id
    lang = { fr: 1, ar: 2 }[document.documentElement.lang] || 0
    resetInput()
    velocity.set(0, 0)
    el.classList.add('on-transit')
    const guided = id === 'train'
    el.classList.toggle('on-train', guided)
    bar.hidden = next.hidden = !guided
    time = 0
    chapter = -1
    if (!guided) {
      if (free(sx, sz)) pos.set(sx, 0, sz)
      player.root.rotation.y = scooter.rotation.y
      scooterCopy()
      play(390)
    }
    labels()
    hud.hidden = false
    update(0)
  }
  leave.onclick = stop
  brake.onclick = () => {
    if (active !== 'train') return
    paused = !paused
    labels()
  }
  brake.onpointerdown = (e) => {
    if (active !== 'scooter') return
    brake.setPointerCapture(e.pointerId)
    held = true
  }
  brake.onkeydown = (e) => {
    if (active === 'scooter' && [' ', 'Enter'].includes(e.key)) held = true
  }
  function releaseBrake() {
    held = false
  }
  brake.onblur = brake.onkeyup = brake.onlostpointercapture = releaseBrake
  brake.onpointercancel = brake.onpointerup = releaseBrake
  window.addEventListener('blur', releaseBrake)
  next.onclick = () => {
    if (active === 'train' && tour[chapter + 1]) {
      time = tour[chapter + 1][0]
      train(0)
    }
  }
  return {
    start,
    stop,
    update,
    get active() {
      return active
    },
  }
}
