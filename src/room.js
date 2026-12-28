import { reduced } from './motion.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'
import { host } from './host.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { World, Body, Sphere, Box, Vec3 } from 'cannon-es'

function rigidProps(objects) {
  const ball = objects.ball
  const world = new World({ gravity: new Vec3(0, -12, 0), allowSleep: true })
  world.defaultContactMaterial.restitution = 0.65
  world.defaultContactMaterial.friction = 0.4
  const body = new Body({
    mass: 0.62,
    shape: new Sphere(0.38),
    linearDamping: 0.52,
    angularDamping: 0.62,
  })
  body.position.copy(ball.position)
  world.addBody(body)
  const blocks = ['cube0', 'cube1', 'cube2'].map((name) => {
    const mesh = objects[name]
    const cube = new Body({
      mass: 0.21,
      shape: new Box(new Vec3(0.175, 0.175, 0.175)),
      angularDamping: 0.55,
      linearDamping: 0.45,
    })
    cube.position.copy(mesh.position)
    world.addBody(cube)
    return { cube, mesh }
  })
  function wall(x, y, z, w, h, d) {
    const solid = new Body({
      shape: new Box(new Vec3(w, h, d)),
      position: new Vec3(x, y, z),
    })
    world.addBody(solid)
    return solid
  }
  wall(0, -0.43, 0, 4, 0.5, 4)
  for (const sign of [-1, 1]) {
    wall(3.3 * sign, 2, 0, 0.1, 2, 3)
    wall(0, 2, 2.9 * sign, 4, 2, 0.1)
  }
  wall(0, 0.76, -1.7, 1.95, 0.69, 0.76)
  wall(-2.49, 0.6, 0.14, 0.52, 0.56, 1.58)
  const seat = wall(0.02, 0.88, 0, 0.53, 0.78, 0.51)
  const home = objects.chair.position.z
  wall(2.48, 0.53, -1.54, 0.39, 0.48, 0.39)
  wall(-2.36, 0.5, 2.2, 0.27, 0.44, 0.28)
  wall(0.38, 0.1, 0.709, 1.88, 0.037, 1.325)
  return {
    kick(name) {
      const block = blocks.find((b) => b.mesh.name === name)
      if (block) {
        const { cube } = block
        cube.wakeUp()
        cube.velocity.set(
          cube.position.x < 0 ? 1.75 : -1.75,
          4.65,
          cube.position.z > 1.8 ? -1.4 : 1.65,
        )
        cube.angularVelocity.set(6, 4, 8)
        return
      }
      body.wakeUp()
      body.velocity.set(
        body.position.x > 1 ? -2.3 : 2.5,
        5.6,
        body.position.z > 1.7 ? -1.2 : 1.3,
      )
      body.angularVelocity.set(2, 3, -5)
    },
    tap(dx, dz) {
      body.wakeUp()
      const scale = 2.45 / Math.max(0.1, Math.hypot(dx, dz))
      body.velocity.set(dx * scale, 4.4, dz * scale)
      body.angularVelocity.set(dz * 6, 1, -dx * 6)
    },
    update(dt) {
      seat.position.z = objects.chair.position.z - home
      seat.aabbNeedsUpdate = true
      world.step(1 / 60, dt, 5)
      ball.position.copy(body.position)
      ball.quaternion.copy(body.quaternion)
      for (const { cube, mesh } of blocks) {
        mesh.position.copy(cube.position)
        mesh.quaternion.copy(cube.quaternion)
      }
      return (
        body.sleepState !== Body.SLEEPING ||
        blocks.some((b) => b.cube.sleepState !== Body.SLEEPING)
      )
    },
  }
}
export async function mount(el, pick) {
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync('/office.glb')
  const objects = Object.fromEntries(scene.children.map((o) => [o.name, o]))
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 50)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = true
    o.material.side = T.FrontSide
  })
  const sun = new T.DirectionalLight(0xffedcf, 2.16)
  sun.position.set(4, 8, 3)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    near: 0.1,
    far: 20,
  })
  const mobile = matchMedia('(pointer: coarse), (max-width: 700px)').matches
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048)
  sun.shadow.normalBias = 0.015
  sun.shadow.bias = -0.00016
  sun.shadow.radius = 4
  const sky = new T.HemisphereLight(0xfff9ee, 0xffc29e, 1.78)
  const lamp = new T.PointLight(0xffab44, 0, 5)
  lamp.position.set(-1.28, 2.09, -1.65)
  const monitor = new T.PointLight(0x7cbfff, 0, 3)
  monitor.position.set(-0.13, 2, -1.5)
  scene.add(sun, sky, lamp, monitor)
  const physics = rigidProps(objects)
  const resident = host(scene, objects, physics)
  let asleep = false,
    idle
  const center = new T.Vector3(0, 1.91, 0),
    aim = center.clone(),
    destination = center.clone()
  let magnify = 1
  const focusPoints = {
    work: 'work',
    career: 'clock',
    tools: 'keyboard',
    town: 'window',
    about: 'about',
    contact: 'contact',
    talentoo: 'talent',
  }
  const springs = new Map()
  function impulse(name) {
    const obj = objects[name]
    if (!springs.has(obj))
      springs.set(obj, { velocity: 0, angle: 0, rest: obj.rotation.z })
    springs.get(obj).velocity = 1.65
  }
  // Feathered contact shadows keep the little props grounded in both light modes.
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const ctx = shade.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#301404a8')
  gradient.addColorStop(0.46, '#32120a56')
  gradient.addColorStop(1, '#33120000')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(shade)
  function shadow(x, y, z, w, h) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    )
    plane.rotation.x = -Math.PI / 2
    plane.position.set(x, y, z)
    plane.raycast = () => {}
    scene.add(plane)
    return plane
  }
  shadow(2.48, 0.073, -1.54, 1.46, 1.46)
  shadow(-2.35, 0.073, 2.2, 1.05, 1.05)
  shadow(0, 0.141, 0, 1.66, 1.46)
  shadow(-1.53, 1.445, -1.74, 0.64, 0.64)
  shadow(-0.18, 1.445, -2, 1.56, 0.92)
  shadow(1.26, 1.445, -1.83, 1.36, 1.1)
  const ballShade = shadow(0, 0, 0, 0.94, 0.94)
  const labels = [...el.querySelectorAll('.spot')]
  const points = [
    [-0.17, 2.26, -1.88],
    [1.98, 2.93, -2.32],
    [1.47, 1.54, -1.2],
  ].map((p) => new T.Vector3(...p))
  const home = Math.atan2(8, 11)
  let angle = home,
    target = home,
    start,
    rot,
    frame,
    last = 0,
    width,
    height,
    spin = 0
  const ray = new T.Raycaster()
  const tips = {
    work: 'AminOS',
    desk: 'Project archive',
    talent: 'Talentoo · Watch the tour',
    library: 'Career journey',
    clock: '3+ years · Career journey',
    notebooks: 'Career journey',
    mug: 'Coffee with Amin',
    about: 'About me',
    contact: 'Get in touch',
    lamp: 'Switch the lamp',
    window: 'Change the light',
    lights: 'Switch the lights',
    board: 'Explore Kélibia',
    shelf: '15+ technologies',
    keyboard: 'Tools of the trade',
    chair: 'Spin the chair',
    ball: 'Bounce',
    radio: 'Toggle sound',
    palm: 'Shake',
    cactus: 'Shake',
    rug: 'Shake',
    cube0: 'Toss a block',
    cube1: 'Toss a block',
    cube2: 'Toss a block',
  }
  const tip = document.createElement('span')
  tip.className = 'prop-tip'
  tip.hidden = true
  el.append(tip)
  el.onpointerleave = () => (tip.hidden = true)
  const priority = new Set([
    'talent',
    'ball',
    'cube0',
    'cube1',
    'cube2',
    'mug',
    'lamp',
    'clock',
    'keyboard',
    'radio',
    'notebooks',
    'contact',
    'board',
    'cactus',
  ])
  function hit(e) {
    const r = el.getBoundingClientRect()
    const direct = trace(e.clientX, e.clientY, r)
    if (e.pointerType !== 'touch' || priority.has(direct)) return direct
    // Small props are often narrower than a fingertip. Probe a halo around
    // the contact point without selecting objects behind the walls.
    const loose =
      !direct || direct === 'shell' || direct === 'desk' || direct === 'rug'
    for (const radius of loose ? [6, 12] : [5]) {
      for (const [dx, dy] of [
        [0, -1],
        [-1, 0],
        [1, 0],
        [0, 1],
      ]) {
        const candidate = trace(
          e.clientX + dx * radius,
          e.clientY + dy * radius,
          r,
        )
        if (
          priority.has(candidate) ||
          ((!direct || direct === 'shell') && tips[candidate])
        )
          return candidate
      }
    }
    return direct
  }
  function trace(clientX, clientY, r) {
    ray.setFromCamera(
      {
        x: (2 * (clientX - r.left)) / r.width - 1,
        y: 1 - (2 * (clientY - r.top)) / r.height,
      },
      camera,
    )
    let obj = ray.intersectObjects(scene.children)[0]?.object
    while (obj && obj.parent !== scene) obj = obj.parent
    return obj?.name
  }
  function draw(t) {
    frame = 0
    if (asleep) return
    const dt = Math.min(0.05, (t - last) / 1000)
    last = t
    const moving = physics.update(dt)
    const busy = !reduced && resident.step(dt)
    const { x, y, z } = objects.ball.position
    ballShade.position.set(
      x,
      x >= -1.5 && x <= 2.26 && z >= -0.61 && z <= 2.03 ? 0.14 : 0.073,
      z,
    )
    ballShade.material.opacity = Math.min(1, 0.24 / (y * y))
    angle += (target - angle) * (reduced ? 1 : 1 - Math.exp(-12 * dt))
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 9)
    aim.lerp(destination, blend)
    camera.zoom += (magnify - camera.zoom) * blend
    camera.updateProjectionMatrix()
    camera.position
      .set(Math.sin(angle) * 13.6, 7.69, Math.cos(angle) * 13.6)
      .add(aim)
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    points.forEach((point, i) => {
      const p = point.clone().project(camera)
      const offset = mobile ? [-12, 6, 10][i] : 0
      labels[i].style.left = ((p.x + 1) * width) / 2 + offset + 'px'
      labels[i].style.top =
        ((1 - p.y) * height) / 2 - (mobile ? [29, 0, -7][i] : 0) + 'px'
    })
    if (spin > 0) {
      const step = Math.min(spin, dt * (spin * 3 + 0.6))
      objects.chair.rotation.y += step
      spin -= step
    }
    for (const [obj, s] of springs) {
      s.velocity += (-110 * s.angle - 7 * s.velocity) * dt
      s.angle += s.velocity * dt
      obj.rotation.z = s.rest + s.angle
      if (Math.abs(s.angle) + Math.abs(s.velocity) < 0.001) {
        obj.rotation.z = s.rest
        springs.delete(obj)
      }
    }
    renderer.render(scene, camera)
    if (
      moving ||
      busy ||
      spin ||
      springs.size ||
      Math.abs(angle - target) > 0.0001 ||
      Math.abs(camera.zoom - magnify) > 0.0001 ||
      aim.distanceTo(destination) > 0.001
    )
      invalidate()
    else if (!reduced) idle = setTimeout(invalidate, 80)
  }
  function invalidate() {
    clearTimeout(idle)
    frame ||= requestAnimationFrame(draw)
  }
  function resize() {
    width = el.clientWidth
    height = el.clientHeight
    const k = Math.max(9.23 / width, 8.96 / height)
    camera.left = (-width * k) / 2
    camera.right = -camera.left
    camera.top = (height * k) / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.8))
    renderer.setSize(width, height)
    invalidate()
  }
  window.addEventListener('studio-motion', invalidate)
  renderer.domElement.addEventListener('webglcontextrestored', invalidate)
  new ResizeObserver(resize).observe(el)
  // Touch already activates the captured marker on release. Leave keyboard
  // and mouse clicks to the standard button handler.
  el.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' && e.target.closest('.spot'))
      e.stopPropagation()
  })
  el.onpointerdown = (e) => {
    tip.hidden = true
    const hotspot = e.target.closest('button')
    if (start || e.button !== 0 || (hotspot && e.pointerType !== 'touch'))
      return
    // A marker may move between finger-down and release as the camera
    // settles. Capture on the room and keep the original touch target.
    start = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      slop: e.pointerType === 'touch' ? 14 : 6,
      name: hotspot?.dataset.page || hit(e),
      marker: !!hotspot,
    }
    rot = target
    el.setPointerCapture(e.pointerId)
  }
  el.onpointermove = (e) => {
    if (!start) {
      if (e.pointerType === 'touch') return
      const name = hit(e)
      tip.hidden = !tips[name] || !!e.target.closest('button')
      if (!tip.hidden) {
        const r = el.getBoundingClientRect()
        tip.textContent = tips[name]
        tip.style.left =
          T.MathUtils.clamp(e.clientX - r.left, 92, r.width - 92) + 'px'
        tip.style.top = Math.max(45, e.clientY - r.top) + 'px'
      }
      el.style.cursor = name && name !== 'shell' ? 'pointer' : 'grab'
      return
    }
    if (start.id !== e.pointerId) return
    if (
      !start.moved &&
      Math.hypot(e.clientX - start.x, e.clientY - start.y) <= start.slop
    )
      return
    start.moved = true
    target = T.MathUtils.clamp(
      rot - ((e.clientX - start.x) * 2) / width,
      0.15,
      1.35,
    )
    invalidate()
  }
  el.onpointercancel = el.onlostpointercapture = (e) => {
    if (start?.id === e.pointerId) start = null
  }
  el.onpointerup = (e) => {
    if (start?.id !== e.pointerId) return
    const { name, slop, moved, marker } = start
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y
    start = null
    if (dy < -60 && Math.abs(dx) < -dy * 0.55) {
      pick('town')
      return
    }
    if (moved || Math.hypot(dx, dy) > slop) return
    activate(name, !marker)
  }
  function activate(name, physical = false) {
    if (!name || name === 'shell') return
    el.dataset.lastObject = name
    pick(name === 'work' && physical ? 'aminos' : name)
    if (name === 'ball' || name.startsWith('cube')) physics.kick(name)
    if (name === 'ball' && !reduced) resident.act('ball')
    if (!reduced) {
      if (name === 'chair') spin += Math.PI * 2
      if (
        [
          'palm',
          'cactus',
          'rug',
          'radio',
          'mug',
          'notebooks',
          'lamp',
          'board',
          'keyboard',
          'clock',
          'about',
          'contact',
        ].includes(name)
      )
        impulse(name)
    }
    invalidate()
  }
  resize()
  draw(performance.now())
  el.prepend(renderer.domElement)
  el.querySelector('img').hidden = true
  return {
    actions(container, close) {
      for (const [name, label] of Object.entries({
        ball: 'Bounce ball',
        chair: 'Spin chair',
        radio: 'Toggle music',
        cube0: 'Toss block',
        lamp: 'Switch lamp',
        palm: 'Shake palm',
        keyboard: 'Tools',
        talent: 'Talentoo',
        clock: 'Career',
        mug: 'About me',
        contact: 'Contact',
        work: 'Projects',
      })) {
        const button = document.createElement('button')
        button.textContent = label
        button.onclick = () => {
          close()
          activate(name)
        }
        container.append(button)
      }
    },
    music() {
      if (!reduced) resident.act('music')
      invalidate()
    },
    sleep(state) {
      asleep = state
      if (!state) invalidate()
    },
    focus(name) {
      tip.hidden = true
      const obj = objects[focusPoints[name]]
      destination.copy(obj?.position || center)
      magnify = obj ? (name === 'town' ? 2.9 : 1.85) : 1
      if (name === 'town') target = 1.23
      if (!name) target = home
      invalidate()
    },
    reset() {
      target = home
      invalidate()
    },
    light(night) {
      sky.color.set(night ? 0x859fff : 0xfff9ee)
      sky.intensity = night ? 0.74 : 1.78
      sun.color.set(night ? 0x9bb8ff : 0xffedcf)
      sun.intensity = night ? 0.77 : 2.16
      lamp.intensity = night ? 3.4 : 0
      monitor.intensity = night ? 1.3 : 0
      invalidate()
    },
  }
}
