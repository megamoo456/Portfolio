import * as T from 'three'
import {
  createElement,
  Compass,
  Camera,
  Gamepad2,
  BookOpen,
  DoorOpen,
  Hand,
  CloudSun,
  Users,
  Monitor,
  MapPin,
} from 'lucide'
import { L, logbook, collect, badges, rooms } from './passport.js'
import { reduced } from './motion.js'
import { island } from './island.js'
export function summer({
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
}) {
  const panel = document.createElement('dialog'),
    overlay = document.createElement('div')
  panel.id = 'travelGuide'
  overlay.id = 'summerView'
  overlay.hidden = true
  document.body.append(panel)
  el.append(overlay)
  const world = island({ scene, el, pos, player, audio, mobile, free })
  const entry = document.createElement('button')
  entry.id = 'guide6'
  entry.append(createElement(Compass))
  el.querySelector('.townControls').append(entry)
  let mode = '',
    room,
    photo,
    opening = false
  const title = () => L('Summer guide', 'Guide d’été', 'دليل الصيف')
  function refresh() {
    entry.title = entry.ariaLabel = title()
  }
  refresh()
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  })
  const close = () => panel.close()
  panel.addEventListener('click', (e) => {
    if (e.target !== panel) return
    const r = panel.getBoundingClientRect()
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close()
  })
  function btn(root, label, fn, icon) {
    const b = document.createElement('button')
    b.textContent = label
    if (icon) b.prepend(createElement(icon))
    b.onclick = fn
    root.append(b)
    return b
  }
  function page(name, back = home) {
    resetInput()
    panel.innerHTML =
      '<div class="guideHead"><small>CAP BON  /  06</small></div><h2></h2><div class="guideList"></div>'
    const head = panel.querySelector('.guideHead')
    if (back) btn(head, '←', back).ariaLabel = L('Back', 'Retour', 'رجوع')
    btn(head, '×', close).ariaLabel = L('Close', 'Fermer', 'أغلق')
    panel.querySelector('h2').textContent = name
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
    return panel.lastElementChild
  }
  function home() {
    const root = page(title(), null)
    btn(
      root,
      L('Enter a building', 'Entrer dans un lieu', 'دخول مبنى'),
      () => chooseRoom(),
      DoorOpen,
    )
    btn(
      root,
      L('Play six games', 'Six jeux', 'ست ألعاب'),
      () => visit('arcade'),
      Gamepad2,
    )
    btn(
      root,
      L('Drone & photo', 'Drone et photo', 'تصوير جوي'),
      () => start('photo'),
      Camera,
    )
    btn(
      root,
      L('My passport', 'Mon passeport', 'جواز سفري'),
      passport,
      BookOpen,
    )
    btn(
      root,
      L('Meet the locals', 'Les habitants', 'قابل السكان'),
      locals,
      Users,
    )
    btn(
      root,
      L('Poses & outfits', 'Gestes et tenues', 'حركات وأزياء'),
      actions,
      Hand,
    )
    btn(root, L('Sky & sea', 'Ciel et mer', 'السماء والبحر'), sky, CloudSun)
    btn(
      root,
      'AminOS',
      () => {
        close()
        show('aminos')
      },
      Monitor,
    )
  }
  entry.onclick = home
  function chooseRoom() {
    const root = page(L('Step inside', 'À l’intérieur', 'استكشف الداخل'))
    for (const [id, name] of Object.entries(rooms()))
      btn(root, name, () => visit(id), DoorOpen)
  }
  function sky() {
    const root = page(L('Sky & sea', 'Ciel et mer', 'السماء والبحر'))
    for (const [key, label] of [
      ['auto', L('Local weather cycle', 'Cycle météo', 'طقس متغير')],
      ['clear', L('Clear', 'Dégagé', 'صافٍ')],
      ['wind', L('Sea breeze', 'Brise marine', 'نسيم البحر')],
      ['rain', L('Summer shower', 'Averse', 'أمطار صيفية')],
      ['fire', L('Fireworks', 'Feu d’artifice', 'ألعاب نارية')],
    ]) {
      btn(
        root,
        label,
        () => {
          world.weather(key)
          if (key === 'fire' && !el.classList.contains('afterDark'))
            el.querySelector('#townLight').click()
          close()
        },
        CloudSun,
      ).setAttribute('aria-pressed', world.weather() === key)
    }
    btn(root, L('Day / night', 'Jour / nuit', 'ليل / نهار'), () => {
      el.querySelector('#townLight').click()
      close()
    })
    btn(root, L('Sunset cycle', 'Cycle solaire', 'دورة الشمس'), () => {
      el.querySelector('#sunset').click()
      close()
    })
  }
  function passport() {
    const list = badges(),
      done = list.filter((b) => b.done).length
    const root = page(
      L('Passport', 'Passeport', 'جواز السفر') + '  ·  ' + done + '/10',
    )
    root.classList.add('stamps6')
    for (const item of list) {
      const stamp = document.createElement('div')
      stamp.className = item.done ? 'inked' : ''
      stamp.innerHTML =
        '<b>' + item.code + (item.done ? ' ✓' : '') + '</b>' + item.title
      root.append(stamp)
    }
    const hints = document.createElement('p')
    hints.textContent = L(
      'Search the café, post office and museum for pink shells. Progress stays on this device.',
      'Cherche les coquillages roses au café, à la poste et au musée. Progression sur cet appareil.',
      'ابحث عن الصدفات الوردية في المقهى والبريد والمتحف. يُحفظ التقدم على جهازك.',
    )
    root.append(hints)
  }
  const poses = () => ({
    wave: L('Wave', 'Saluer', 'لوّح'),
    jump: L('Jump', 'Sauter', 'اقفز'),
    sit: L('Sit', 'S’asseoir', 'اجلس'),
    dance: L('Dance', 'Danser', 'ارقص'),
    phone: L('Phone', 'Téléphone', 'الهاتف'),
    idle: L('Stand', 'Debout', 'قف'),
  })
  function actions() {
    const root = page(L('Make a move', 'En mouvement', 'تحرّك'))
    for (const [key, label] of Object.entries(poses()))
      btn(root, label, () => {
        close()
        player.act(key)
      })
    btn(root, L('Throw a ball', 'Lancer le ballon', 'ارم الكرة'), () => {
      close()
      world.toss()
    })
    const done = badges().filter((b) => b.done).length
    ;[
      L('Clementine', 'Orange', 'برتقالي'),
      L('Lagoon', 'Lagune', 'فيروزي'),
      L('Lemon', 'Citron', 'ليموني'),
      L('Midnight', 'Minuit', 'منتصف الليل'),
    ].forEach((name, i) => {
      const locked = done < i * 2
      const b = btn(root, name + (locked ? ' · ' + i * 2 + ' ✓' : ''), () => {
        player.outfit(i)
        close()
      })
      b.disabled = locked
    })
  }
  function locals() {
    const root = page(L('Meet the locals', 'Les habitants', 'قابل السكان'))
    world.people.forEach((p, i) =>
      btn(
        root,
        p.name + (logbook.has('friend:' + i) ? ' ✓' : ''),
        () => {
          close()
          go([p.stop, p.name, p.x, p.z])
          world.track(i)
        },
        MapPin,
      ),
    )
  }
  function talk(i) {
    const p = world.people[i]
    collect('friend:' + i)
    player.act('wave')
    const root = page(p.name)
    const text = document.createElement('p')
    text.textContent = p.line()
    root.append(text)
    btn(root, p.task(), () => visit(p.game), Gamepad2)
    if (logbook.has('game:' + p.game))
      btn(
        root,
        L('Mission complete ✓', 'Mission accomplie ✓', 'اكتملت المهمة ✓'),
        () => {
          close()
          player.act('dance')
        },
      )
  }
  world.onTalk(talk)
  function start(key) {
    if (mode) stop()
    close()
    resetInput()
    mode = key
    overlay.hidden = false
    overlay.replaceChildren()
    el.classList.add('inside6')
    const bar = document.createElement('div')
    bar.className = 'top6'
    overlay.append(bar)
    btn(bar, '← ' + L('Town', 'Ville', 'المدينة'), stop)
    if (key === 'photo')
      photo = drone({
        overlay,
        bar,
        btn,
        scene,
        renderer,
        pos,
        player,
        poses,
        el,
        play,
      })
    else room.enter(key, overlay, bar)
  }
  async function visit(key) {
    if (opening) return
    opening = true
    try {
      if (key in rooms()) {
        if (!room)
          room = (await import('./interiors.js')).interiors({
            renderer,
            player,
            btn,
            play,
            show,
            interact,
            el,
          })
        if (el.classList.contains('visible')) start(key)
      } else {
        const { openGames } = await import('./games6.js')
        close()
        resetInput()
        openGames(key === 'arcade' ? undefined : key)
      }
    } finally {
      opening = false
    }
  }
  function stop() {
    if (!mode) return
    if (mode === 'photo') photo.close()
    else room.leave()
    mode = ''
    overlay.hidden = true
    overlay.replaceChildren()
    el.classList.remove('inside6')
    resetInput()
  }
  return {
    visit,
    get active() {
      return !!mode
    },
    stop,
    home,
    key(e) {
      if (e.key === 'Escape') stop()
      else if (mode === 'photo') photo.key(e)
      else room.key(e)
    },
    tick(dt, t, speed, blocked) {
      if (el.classList.contains('afterDark')) collect('night')
      if (mode && mode !== 'photo') {
        world.mute()
        room.draw(dt)
        return true
      }
      world.update(dt, t, speed, camera, !!mode || blocked)
      if (mode === 'photo') {
        photo.draw(dt)
        return true
      }
      return false
    },
    mute: world.mute,
    leave() {
      close()
      stop()
      world.mute()
    },
  }
}
function drone({
  overlay,
  bar,
  btn,
  scene,
  renderer,
  pos,
  player,
  poses,
  el,
  play,
}) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
  const aim = pos.clone(),
    target = aim.clone(),
    stage = document.createElement('div'),
    tools = document.createElement('div')
  stage.className = 'lens6'
  tools.className = 'tools6'
  overlay.append(stage, tools)
  let yaw = 0.28,
    pitch = 0.78,
    size = 18,
    mark = true,
    drag,
    save = false
  const markBtn = btn(bar, '© Amin ✓', () => {
    mark = !mark
    markBtn.textContent = '© Amin ' + (mark ? '✓' : '–')
  })
  btn(bar, '☀ / ☾', () => el.querySelector('#townLight').click())
  function pan(dx, dy) {
    target.x = T.MathUtils.clamp(
      target.x + dx * Math.cos(yaw) + dy * Math.sin(yaw),
      -29,
      26,
    )
    target.z = T.MathUtils.clamp(
      target.z + dy * Math.cos(yaw) - dx * Math.sin(yaw),
      -28,
      28,
    )
  }
  stage.onpointerdown = (e) => {
    stage.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  stage.onpointermove = (e) => {
    if (!drag) return
    const k = size / Math.min(innerWidth, innerHeight)
    pan(
      (drag[0] - e.clientX) * k,
      ((drag[1] - e.clientY) * k) / Math.sin(pitch),
    )
    drag = [e.clientX, e.clientY]
  }
  stage.onpointerup = stage.onpointercancel = () => (drag = null)
  btn(tools, '↶', () => (yaw -= 0.36))
  btn(tools, '↷', () => (yaw += 0.36))
  btn(tools, '−', () => (size = Math.min(65, size * 1.3)))
  btn(tools, '+', () => (size = Math.max(5, size / 1.3)))
  btn(
    tools,
    L('Angle', 'Angle', 'زاوية'),
    () => (pitch = pitch > 1.4 ? 0.38 : pitch + 0.4),
  )
  btn(tools, L('Pose', 'Pose', 'وضعية'), () => {
    target.copy(pos)
    target.y = 1
    yaw = pos.x > 8 ? Math.PI / 2 : 0.28
    pitch = 0.55
    player.root.rotation.y = yaw
    size = 7
    player.act(Object.keys(poses())[pose++ % 6])
  })
  let pose = 0
  btn(tools, L('Save', 'Enregistrer', 'حفظ'), () => (save = true), Camera)
  return {
    key(e) {
      const move = {
        ArrowUp: [0, -2],
        ArrowDown: [0, 2],
        ArrowLeft: [-2, 0],
        ArrowRight: [2, 0],
      }[e.key]
      if (move) pan(...move)
    },
    close() {
      player.act('idle')
    },
    draw(dt) {
      player.animate(dt, 0, false)
      const w = innerWidth,
        h = innerHeight,
        k = size / Math.min(w, h)
      aim.lerp(target, reduced ? 1 : 1 - Math.exp(-dt * 14))
      cam.position
        .set(
          Math.sin(yaw) * Math.cos(pitch),
          Math.sin(pitch),
          Math.cos(yaw) * Math.cos(pitch),
        )
        .multiplyScalar(75)
        .add(aim)
      cam.lookAt(aim)
      cam.left = -(cam.right = (w * k) / 2)
      cam.bottom = -(cam.top = (h * k) / 2)
      cam.updateProjectionMatrix()
      renderer.render(scene, cam)
      if (!save) return
      save = false
      const c = document.createElement('canvas'),
        s = renderer.domElement
      c.width = s.width
      c.height = s.height
      const ctx = c.getContext('2d')
      ctx.drawImage(s, 0, 0)
      if (mark) {
        ctx.font =
          'bold ' + Math.max(14, Math.round(c.width / 36)) + 'px sans-serif'
        ctx.shadowBlur = 6
        ctx.shadowColor = 'black'
        ctx.fillStyle = 'white'
        ctx.fillText(
          'KÉLIBIA   /   Amin Ben Cheikh',
          c.width * 0.05,
          c.height * 0.93,
        )
      }
      c.toBlob(
        (blob) => {
          if (!blob) return
          const a = document.createElement('a')
          a.download = 'kelibia.jpg'
          a.href = URL.createObjectURL(blob)
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 30000)
          collect('photo')
          play(800)
        },
        'image/jpeg',
        0.95,
      )
    },
  }
}
