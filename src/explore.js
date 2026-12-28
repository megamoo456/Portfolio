import { venues, activateVenue } from './venues.js'
import { museum, exhibit } from './museum.js'
import { createTransit } from './transit.js'
import { projection, daylight } from './coast.js'
import { playerRadius } from './walk.js'
import { reduced } from './motion.js'
import { movementControls } from './controls.js'
import * as T from 'three'
import { createTown } from './town.js'
import { penalty } from './keeper.js'
import { stamp } from './activities.js'
import { course, saveTime, rankings } from './swim.js'
import { avatar } from './avatar6.js'
import { summer } from './summer.js'
import { collect } from './passport.js'
import {
  createElement,
  House,
  BriefcaseBusiness,
  Goal,
  Signpost,
  CodeXml,
  Coffee,
  Mail,
  Waves,
  Map,
  ArrowLeft,
  X,
  Telescope,
  Sailboat,
  Film,
  Joystick,
  Landmark,
  TramFront,
  Bike,
  Sunset,
  Sun,
  Moon,
  Volume2,
  VolumeX,
} from 'lucide'
import './explore.css'

const stops = [
  ['studio', 'Home office', -6, 10, House],
  ['work', 'Project bench', 2, 3, BriefcaseBusiness],
  ['talentoo', 'Talentoo', 4, -8, Goal],
  ['career', 'Career trail', -10, -9, Signpost],
  ['tools', 'Tool shed', -17, 1, CodeXml],
  ['about', 'About café', -17.12, 15.77, Coffee],
  ['contact', 'Post office', 3, 17, Mail],
  ['race', 'Mansoura swim', 10, 20, Waves],
  ['fortress', 'Fort lookout', -14, -19.7, Telescope],
  ['train', 'Coastal train', -1.6, 13, TramFront],
  ['scooter', 'Scooter rental', 6.8, 9, Bike],
  ['cinema', 'Summer cinema', 9.7, -26, Film],
  ['arcade', 'Game arcade', -29, 0, Joystick],
  ['museum', 'Engineering museum', -29, 10.8, Landmark],
  ['marina', 'Marina', 10, -12.5, Sailboat],
]
const clamp = T.MathUtils.clamp
export function createExplorer({ show, exit, play, audio, localMusic }) {
  const el = document.createElement('section')
  el.id = 'explorer'
  el.setAttribute('aria-label', 'Kélibia summer town')
  el.innerHTML = `<div class="gamebar"><button id="goHome">Studio</button><b>Kélibia <small>Summer in Cap Bon</small></b></div>
 <div id="pins"></div><div id="atlas"><button id="mapToggle">Map <kbd>M</kbd></button>
 <div class="minimap"><img alt="Kélibia from above"><span id="you"></span></div><div id="places"></div></div>
 <div id="goal" hidden>Goal!</div>
 <div id="cafeTable" hidden><button id="readMenu">E · Open menu</button><button id="drink">Sip coffee</button><button id="stepAway">Leave</button></div>
 <div class="townControls"><button id="townLight" aria-label="Switch day and night"></button><button id="sunset" title="Golden hour" aria-label="Golden hour" aria-pressed="false"></button><button id="townAudio" aria-label="Toggle music"></button></div>
 <button id="near"></button><div id="walkHint">ZQSD / WASD · Move &nbsp; E · Interact &nbsp; M · Map</div>
 <div id="stick" aria-label="Drag to walk or swim"><span></span></div>
 <div id="touchZoom"><button id="closer" aria-label="Zoom in">+</button><button id="farther" aria-label="Zoom out">−</button></div>
 <div id="clock"><b></b><span></span><progress max="40" value="0"></progress></div>
 <button id="quitSwim">Leave swim</button>`
  document.body.append(el)
  const $ = (s) => el.querySelector(s)
  const mobile = matchMedia('(pointer: coarse), (max-width: 700px)').matches
  if (mobile) {
    el.classList.add('touch-town')
    $('#readMenu').textContent = 'Open menu'
  }
  $('#goHome').prepend(createElement(ArrowLeft))
  $('#mapToggle').prepend(createElement(Map))
  $('#quitSwim').prepend(createElement(X))
  const scene = new T.Scene()
  scene.background = new T.Color(0x70d6dd)
  const renderer = new T.WebGLRenderer({
    antialias: !mobile || devicePixelRatio < 1.5,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.5))
  const canvas = renderer.domElement
  el.prepend(canvas)
  const camera = new T.OrthographicCamera(-15, 15, 10, -10, 0.1, 160)
  const sun = new T.DirectionalLight(0xfff1da, 2)
  sun.position.set(12, 24, 10)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048)
  Object.assign(sun.shadow.camera, {
    left: -39,
    right: 39,
    top: 42,
    bottom: -42,
    near: 0.1,
    far: 115,
  })
  sun.position.multiplyScalar(2.5)
  sun.shadow.normalBias = 0.029
  sun.shadow.bias = -0.00022
  const sky = new T.HemisphereLight(0xfff9ee, 0xffdfc9, 1.85)
  scene.add(sun, sky)
  const town = createTown(scene),
    player = avatar(scene),
    pos = player.root.position,
    swim = course(scene)
  const shootout = penalty(scene, town.ball, el, play, player)
  let playing = false,
    shotView = false,
    trainAngle = 0,
    cafeAngle = 0
  const screen = projection(scene, el, resetInput, player)
  const cycle = daylight({ scene, el, sky, sun, town })
  $('#sunset').append(createElement(Sunset))
  $('#sunset').onclick = () => {
    if (cycle.active) light(document.body.classList.contains('night'))
    else cycle.begin()
  }
  function light(night) {
    cycle.stop()
    town.setNight(night)
    sky.color.set(night ? 0x909cff : 0xfff9ee)
    sky.groundColor.set(night ? 0x835b94 : 0xffdfc9)
    sky.intensity = night ? 0.72 : 1.85
    sun.color.set(night ? 0x8ba6ff : 0xfff1da)
    sun.intensity = night ? 0.69 : 2
    scene.background.set(night ? 0x101833 : 0x70d6dd)
    $('#townLight').replaceChildren(createElement(night ? Moon : Sun))
    el.classList.toggle('afterDark', night)
  }
  function audioIcon() {
    $('#townAudio').replaceChildren(
      createElement(
        document.querySelector('#sound').getAttribute('aria-pressed') === 'true'
          ? Volume2
          : VolumeX,
      ),
    )
  }
  $('#townAudio').onclick = () => {
    document.querySelector('#sound').click()
    audioIcon()
  }
  $('#townLight').onclick = () => document.querySelector('#light').click()
  function challenge() {
    resetInput()
    mapToggle(false)
    flight = null
    playing = true
    pos.set(3.4, 0, -7)
    player.root.rotation.y = Math.PI
    player.animate(0, 0, false)
    shootout.begin()
  }
  function leavePitch() {
    playing = false
    shootout.end()
    town.resetBall()
    arrive(4, -8)
  }
  $('#leavePitch').onclick = leavePitch
  // Render the town itself once so the map cannot drift out of sync with the streets.
  const overhead = new T.OrthographicCamera(-32, 32, 32, -32, 0.1, 110)
  overhead.position.set(-2, 70, 0)
  overhead.up.set(0, 0, -1)
  overhead.lookAt(-2, 0, 0)
  renderer.setSize(560, 560)
  player.root.visible = false
  renderer.render(scene, overhead)
  $('.minimap img').src = canvas.toDataURL('image/jpeg', 0.9)
  player.root.visible = true
  // Keep the avatar legible even when a roof falls between it and the camera.
  const outline = new T.Mesh(
    new T.CapsuleGeometry(0.34, 0.89, 4, 10),
    new T.MeshBasicMaterial({
      color: 0xff752c,
      depthFunc: T.GreaterDepth,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  )
  outline.position.set(0.265, 1.81, 0.93)
  outline.renderOrder = 8
  player.root.add(outline)
  let goalUntil = 0
  const focus = new T.Vector3(),
    v = new T.Vector3()
  let enabled = false,
    frame,
    last,
    nearest,
    run,
    zoom = 1,
    targetZoom = 1,
    elapsed = 0,
    arrival = 0,
    flight,
    lockUntil = 0
  const keys = new Set()
  const isModal = () => !!document.querySelector('dialog[open]')
  const expanded = () => el.classList.contains('expanded')
  function resetInput() {
    keys.clear()
    controls.reset()
    v.set(0, 0, 0)
  }
  const transit = createTransit({
    scene,
    el,
    player,
    pos,
    free,
    stops,
    play,
    resetInput,
  })
  function mapToggle(on) {
    resetInput()
    el.classList.toggle('expanded', on)
    $('#mapToggle').setAttribute('aria-expanded', String(on))
  }
  function free(x, z) {
    return (
      x >= -32 &&
      x <= 11.4 &&
      z >= -30 &&
      z <= 30 &&
      !town.colliders.some(
        (c) =>
          Math.abs(x - c.x) < c.w * 0.5 + playerRadius &&
          Math.abs(z - c.z) < c.d * 0.5 + playerRadius,
      )
    )
  }
  function arrive(x, z) {
    resetInput()
    for (let radius = 1.55; radius < 8; radius += 0.32) {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          px = x + radius * Math.sin(a),
          pz = z + radius * Math.cos(a)
        if (free(px, pz)) {
          pos.set(px, 0, pz)
          player.root.rotation.y = a + Math.PI
          return
        }
      }
    }
    pos.set(-4, 0, 13)
  }
  function go(stop, open = false, sip = false) {
    if (run || playing || screen.active || (flight?.open && !sip)) return
    if (transit.active) transit.stop()
    nearest = null
    $('#cafeTable').hidden = true
    $('#near').hidden = true
    mapToggle(false)
    const [id, , x, z] = stop
    const from = pos.clone()
    arrive(x, z)
    // Reserve space for the player's radius outside the café table.
    // Keep arrive's safe spawn if the street layout changes.
    if (id === 'about' && free(x + 0.54, z + 1.24))
      pos.set(x + 0.54, 0, z + 1.24)
    if (id === 'contact') pos.set(4.58, 0, 17.75)
    const end = pos.clone()
    const begin =
      from.distanceTo(end) < 3.1
        ? from
        : end.clone().add(new T.Vector3(0, 0, id === 'about' ? 1.85 : 0.76))
    if (open && id === 'about' && !sip && from.distanceTo(end) < 0.5)
      begin.z += 1.25
    if (open && !sip && !reduced) pos.copy(begin)
    if (open) town.action(sip ? 'sip' : id, elapsed)
    play(480)
    const now = performance.now()
    const duration = reduced
      ? 0
      : !open
        ? 680
        : sip
          ? 1850
          : id === 'about'
            ? 2200
            : id === 'contact'
              ? 1700
              : 1380
    flight = {
      until: now + duration,
      open,
      id,
      begin,
      end,
      x,
      z,
      sip,
      start: now,
    }
    el.classList.toggle('cinematic', open)
    arrival = now
  }
  function interact(id) {
    if (id === 'train' || id === 'scooter') {
      stamp(id)
      transit.start(id)
      return
    }
    if (id === 'studio') {
      exit()
      return
    }
    if (id === 'museum') {
      show(id, museum)
      exhibit()
    } else if (venues[id]) {
      show(id, venues[id])
      activateVenue(id)
    } else if (id === 'race') show('race', rankings())
    else show(id)
  }
  const pins = stops.map((s, i) => {
    const [id, label, x, z, icon] = s
    function button(parent, cls, text, action) {
      const b = document.createElement('button')
      b.className = cls
      b.dataset.stop = id
      b.ariaLabel = label
      b.title = label
      b.append(createElement(icon))
      if (text) {
        const span = document.createElement('span')
        span.textContent = label
        b.append(span)
      }
      b.onclick = action
      $(parent).append(b)
      return b
    }
    const pin = button('#pins', 'pin', true, () => go(s, true))
    const dot = button('.minimap', 'dot', false, () => go(s))
    dot.style.left = ((x + 34) / 64) * 100 + '%'
    dot.style.top = ((z + 32) / 64) * 100 + '%'
    button('#places', 'place', true, () => go(s))
    return { pin, point: new T.Vector3(x, i === 0 ? 4.3 : 3.15, z) }
  })
  $('#mapToggle').onclick = () => mapToggle(!expanded())
  $('#goHome').onclick = exit
  $('#near').onclick = () => nearest && go(nearest, true)
  function table(menu) {
    $('#cafeTable').hidden = true
    el.classList.remove('cinematic')
    flight = null
    if (menu) interact('about')
  }
  $('#readMenu').onclick = () => table(true)
  $('#stepAway').onclick = () => table(false)
  $('#drink').onclick = () => {
    collect('coffee')
    $('#cafeTable').hidden = true
    go(
      stops.find((s) => s[0] === 'about'),
      true,
      true,
    )
  }
  function endRace() {
    run = null
    el.classList.remove('racing')
    arrive(10, 20)
    targetZoom = 1
  }
  $('#quitSwim').onclick = endRace
  function startRace() {
    resetInput()
    pos.set(20, 0, 20)
    player.root.rotation.y = Math.PI
    run = { start: 0, hits: 0, slow: 0, immune: 0 }
    el.classList.add('racing')
    play(720)
  }
  const valid = [
    'z',
    'q',
    's',
    'd',
    'w',
    'a',
    'arrowup',
    'arrowleft',
    'arrowdown',
    'arrowright',
  ]
  window.addEventListener('keydown', (e) => {
    if (!enabled || isModal() || e.metaKey || e.ctrlKey || e.altKey) return
    const key = e.key.toLowerCase()
    if (guide.active) {
      guide.key(e)
      return
    }
    if (screen.active) {
      if (key === 'escape') screen.stop()
      return
    }
    if (transit.active && key === 'escape' && !expanded()) {
      transit.stop()
      return
    }
    if (flight?.table) {
      if (key === 'escape') table(false)
      if (key === 'e' && !e.repeat) table(true)
      return
    }
    if (playing) {
      if (key === 'escape') leavePitch()
      else if (!e.repeat) shootout.key(key)
      e.preventDefault()
      return
    }
    if (flight?.open && key === 'escape') {
      pos.copy(flight.end)
      flight = null
      el.classList.remove('cinematic')
      return
    }
    if (flight?.open) return
    if (key === 'escape') {
      if (run) endRace()
      else if (expanded()) mapToggle(false)
      else exit()
    }
    if (!run && key === 'm' && !e.repeat) mapToggle(!expanded())
    if (expanded()) return
    if (!run && !transit.active && !flight && !e.repeat) {
      if (key === 'g') guide.home()
      if (key === ' ' && e.target === document.body) {
        player.act('jump')
        e.preventDefault()
      }
      if (key === 'shift') keys.add(key)
    }
    if (!run && key === 'e' && nearest && !e.repeat) go(nearest, true)
    if (valid.includes(key)) {
      controls.cancelPath()
      keys.add(key)
      e.preventDefault()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', resetInput)
  const controls = movementControls({
    el,
    canvas,
    camera,
    pos,
    free,
    colliders: town.colliders,
    scene,
    stops,
    go,
    swimming: () => !!run,
    riding: () => !!transit.active,
    zoom(value) {
      if (value !== undefined) targetZoom = clamp(value, 0.7, 1.5)
      return targetZoom
    },
    active() {
      if (guide.active) return false
      if (flight?.table && enabled && !isModal()) {
        table(true)
        return false
      }
      if (
        !enabled ||
        isModal() ||
        playing ||
        flight?.open ||
        screen.active ||
        transit.active === 'train'
      )
        return false
      if (expanded()) {
        mapToggle(false)
        return false
      }
      return !flight
    },
  })
  const guide = summer({
    el,
    scene,
    renderer,
    camera,
    player,
    pos,
    resetInput,
    play,
    show,
    interact,
    go,
    stops,
    audio,
    free,
    mobile,
  })
  $('#closer').onclick = () => (targetZoom = Math.min(1.5, targetZoom + 0.2))
  $('#farther').onclick = () => (targetZoom = Math.max(0.7, targetZoom - 0.2))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetInput()
      guide.mute()
    }
  })
  function resize() {
    controls.reset()
    const w = innerWidth,
      h = innerHeight,
      k = Math.max(18 / w, 17 / h, Math.min(30 / w, 24 / h))
    camera.left = (-w * k) / 2
    camera.right = -camera.left
    camera.top = (h * k) / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
  }
  window.addEventListener('resize', resize)
  function move(dt, now) {
    const has = (...s) => +s.some((k) => keys.has(k))
    let x = has('d', 'arrowright') - has('q', 'a', 'arrowleft') + controls.u
    let z = has('s', 'arrowdown') - has('z', 'w', 'arrowup') + controls.v
    const length = Math.max(1, Math.hypot(x, z))
    x /= length
    z /= length
    if (!run) [x, z] = [x * 0.961 + z * 0.276, z * 0.961 - x * 0.276]
    if (transit.active) {
      transit.update(dt, x, z)
      return
    }
    if (
      run &&
      !run.start &&
      (controls.navigating || z < -0.05 || Math.abs(x) > 0.05)
    )
      run.start = now
    const speed = run
      ? run.slow > now
        ? 0.98
        : 3.65
      : keys.has('shift') || Math.hypot(controls.u, controls.v) > 0.94
        ? 7.6
        : 5.9
    const k = 1 - Math.exp(-dt * 12)
    if (!controls.follow(dt, speed, v)) {
      v.x += (x * speed - v.x) * k
      v.z += (z * speed - v.z) * k
      const nx = pos.x + v.x * dt,
        nz = pos.z + v.z * dt
      if (run) {
        pos.x = clamp(nx, 13.45, 27.05)
        pos.z = clamp(nz, -20, 20)
      } else {
        if (free(nx, pos.z)) pos.x = nx
        else {
          if (Math.abs(v.x) > 2) player.act('hit')
          v.x = 0
        }
        if (free(pos.x, nz)) pos.z = nz
        else {
          if (Math.abs(v.z) > 2) player.act('hit')
          v.z = 0
        }
      }
    }
    if (v.length() > 0.08) {
      const delta = Math.atan2(v.x, v.z) - player.root.rotation.y
      player.root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * k
    }
    player.animate(dt, v.length(), !!run)
  }
  // Lower the pixel budget on slower phones and recover after sustained headroom.
  const lookTarget = new T.Vector3()
  const projected = new T.Vector3()
  const head = new T.Vector3()
  let samples = 0,
    sampleTime = 0
  function render(now) {
    if (!enabled) return
    frame = requestAnimationFrame(render)
    const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
    last = now
    if (isModal()) {
      guide.mute()
      resetInput()
      return
    }
    if (mobile && dt > 0) {
      samples++
      sampleTime += dt
      if (sampleTime >= 2) {
        const fps = samples / sampleTime
        const ratio = renderer.getPixelRatio()
        const next = clamp(
          ratio + (fps < 27 ? -0.2 : fps > 53 ? 0.1 : 0),
          0.95,
          Math.min(devicePixelRatio, 1.35),
        )
        if (Math.abs(next - ratio) > 0.01) renderer.setPixelRatio(next)
        sampleTime = samples = 0
      }
    }
    elapsed += dt
    if (audio() && Math.floor(elapsed * 6) !== Math.floor((elapsed - dt) * 6))
      localMusic(pos.x, pos.z)
    cycle.tick(dt)
    if (screen.active) {
      guide.mute()
      screen.draw(renderer)
      return
    }
    outline.visible = !run && !transit.active && !guide.active
    if (
      guide.tick(
        dt,
        elapsed,
        v.length(),
        run || playing || expanded() || flight || transit.active,
      )
    )
      return
    if (flight?.open) {
      const a =
        reduced || flight.table ? 1 : clamp((now - flight.start) / 950, 0, 1)
      pos.lerpVectors(
        flight.begin,
        flight.end,
        flight.sip ? 1 : a * a * (3 - 2 * a),
      )
      player.root.rotation.y = Math.atan2(flight.x - pos.x, flight.z - pos.z)
      if (flight.id === 'about') player.root.rotation.y = Math.PI
      player.animate(dt, flight.sip ? 0 : Math.sin(a * Math.PI) * 2.5, false)
      if (flight.sip) player.sip((now - flight.start) / 1000)
    }
    if (flight && now >= flight.until) {
      const f = flight
      if (f.open && f.id === 'about' && !f.sip) {
        pos.copy(f.end)
        f.table = true
        f.until = Infinity
        $('#cafeTable').hidden = false
        stamp('about')
      } else {
        flight = null
        el.classList.remove('cinematic')
        if (f.open) {
          pos.copy(f.end)
          interact(f.id)
          return
        }
      }
    }
    if (flight?.table) town.action('about', elapsed - 1)
    if (!expanded() && !flight && !playing) move(dt, now)
    town.update(elapsed, pos, dt)
    if (playing) {
      player.animate(dt, 0, false)
      shootout.tick(elapsed, dt)
    } else if (!transit.active && town.dribble(dt, pos, elapsed)) {
      goalUntil = now + 1200
      play(840)
    }
    $('#goal').hidden = now > goalUntil
    const hit = swim(elapsed, pos, !!run)
    if (run) {
      if (hit && run.immune < now) {
        player.act('hit')
        run.immune = now + 2050
        run.slow = now + 1250
        run.hits++
        v.multiplyScalar(0.15)
        play(95)
      }
      const time = run.start ? (now - run.start) / 1000 : 0
      $('#clock b').textContent = time.toFixed(2) + ' s'
      const message = !run.start
        ? 'Swim forward to start'
        : run.slow > now
          ? 'Collision · slowed!'
          : '↑ Petit Paris'
      if (run.message !== message) {
        run.message = message
        $('#clock span').textContent = message
      }
      $('#clock progress').value = 20 - pos.z
      if (pos.z <= -20) {
        const result = { time, hits: run.hits }
        saveTime(time)
        stamp('finish')
        collect('swimmer')
        endRace()
        play(820)
        show('race', rankings(result))
        return
      }
    }
    const damp = reduced ? 1 : 1 - Math.exp(-dt * 7)
    const inFlight = clamp((now - arrival) / 680, 0, 1)
    zoom +=
      ((playing
        ? Math.min(2.55, camera.top / 4.3)
        : run
          ? 0.96
          : flight?.open
            ? flight.id === 'about' || flight.sip
              ? 3.1
              : 2.35
            : transit.active === 'train'
              ? 1.23
              : targetZoom) -
        zoom) *
      damp
    camera.zoom = zoom * (reduced ? 1 : 1 - 0.22 * Math.sin(Math.PI * inFlight))
    camera.updateProjectionMatrix()
    focus.lerp(
      playing
        ? lookTarget.set(3.4, 0, -9.5)
        : flight?.open
          ? lookTarget.set(flight.x, 1, flight.z + 0.65)
          : lookTarget.set(pos.x, 0, pos.z - (run ? 4 : 1.35)),
      damp,
    )
    shotView += (+(playing || !!flight?.open) - shotView) * damp
    cafeAngle +=
      ((flight?.open && flight.id === 'about' ? 1 : 0) - cafeAngle) * damp
    trainAngle += (Number(transit.active === 'train') - trainAngle) * damp
    camera.position
      .set(
        run ? 0 : 12 * (1 - shotView) - 27 * cafeAngle,
        39 - shotView * 12 + 5 * cafeAngle + 28 * trainAngle,
        42 - 12 * cafeAngle - 21 * trainAngle,
      )
      .add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    if (!run) {
      let best = 4
      nearest = null
      head.copy(pos).setY(1.9).project(camera)
      const halfWidth = innerWidth / 2,
        halfHeight = innerHeight / 2
      pins.forEach(({ point, pin }, i) => {
        const p = projected.copy(point).project(camera)
        const dist = Math.hypot(pos.x - point.x, pos.z - point.z)
        if (
          dist < best &&
          !(
            (transit.active && stops[i][0] === transit.active) ||
            transit.active === 'train'
          )
        ) {
          nearest = stops[i]
          best = dist
        }
        // Lift nearby labels clear of the avatar as the camera tracks it.
        if (mobile && dist < 6) {
          const dx = Math.abs(p.x - head.x) * halfWidth
          const dy = (head.y - p.y) * halfHeight
          const lift =
            clamp(dy + 16, 0, 96) *
            clamp((125 - dx) / 32, 0, 1) *
            clamp((6 - dist) / 1.5, 0, 1)
          p.y += lift / halfHeight
        }
        pin.style.left = (1 + p.x) * 50 + '%'
        pin.style.top = (1 - p.y) * 50 + '%'
        pin.hidden = Math.abs(p.x) > 0.95 || Math.abs(p.y) > 0.87
        pin.classList.toggle('close', dist < 6)
      })
      $('#you').style.left = ((pos.x + 34) / 64) * 100 + '%'
      $('#you').style.top = ((pos.z + 32) / 64) * 100 + '%'
      $('#near').hidden = !nearest || !!flight
      if (nearest && $('#near').dataset.destination !== nearest[0]) {
        $('#near').dataset.destination = nearest[0]
        $('#near').textContent = (mobile ? '' : 'E  ·  ') + nearest[1] + '  ↗'
      }
    }
    renderer.render(scene, camera)
  }
  return {
    inside: () => guide.active,
    returnOutside: guide.stop,
    visit: guide.visit,
    startRace,
    light,
    challenge,
    sip() {
      go(
        stops.find((s) => s[0] === 'about'),
        true,
        true,
      )
    },
    enter() {
      collect('town')
      light(document.body.classList.contains('night'))
      audioIcon()
      enabled = true
      last = arrival = performance.now()
      lockUntil = last + 1100
      resize()
      el.classList.add('visible')
      mapToggle(false)
      flight = null
      pos.set(-1.6, 0, 10.7)
      if (!free(-1.6, 10.7)) arrive(-1.6, 10.7)
      focus.copy(pos)
      zoom = reduced ? 1 : 0.46
      targetZoom = 1
      render(last)
    },
    wheel(delta) {
      if (guide.active) return
      if (
        performance.now() < lockUntil ||
        run ||
        expanded() ||
        screen.active ||
        transit.active
      )
        return
      if (delta < 0 && targetZoom <= 0.72) {
        exit()
        return
      }
      targetZoom = clamp(targetZoom - delta * 0.001, 0.7, 1.5)
    },
    leave() {
      localMusic()
      guide.leave()
      if (playing) leavePitch()
      screen.stop()
      transit.stop()
      el.classList.remove('cinematic')
      flight = null
      $('#cafeTable').hidden = true
      enabled = false
      cancelAnimationFrame(frame)
      resetInput()
      mapToggle(false)
      if (run) endRace()
      el.classList.remove('visible')
    },
  }
}
