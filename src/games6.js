import {
  createElement,
  Bike,
  Fish,
  Goal,
  Sailboat,
  Castle,
  Camera,
  X,
  Pause,
  Play,
  LayoutGrid,
  Medal,
} from 'lucide'
import { reduced } from './motion.js'
import './games6.css'

const text = (en, fr, ar) => ({ fr, ar })[document.documentElement.lang] || en
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const point = (x, y) => ({ x, y })
const W = 480,
  H = 300
const ink = '#143047',
  coral = '#ff5d33',
  cream = '#fff8db',
  lime = '#effb7e',
  teal = '#048380'
function catalog() {
  return {
    delivery: [
      Bike,
      text('Kélibia delivery', 'Livraison à Kélibia', 'توصيل قليبية'),
      text(
        'Tap road junctions to ride. Reach four parcels before time runs out. Traffic slows you down.',
        'Touchez les carrefours pour avancer. Trouvez quatre colis avant la fin. Évitez les voitures.',
        'المس التقاطعات للقيادة. اجمع أربعة طرود قبل انتهاء الوقت وتجنب السيارات.',
      ),
    ],
    fishing: [
      Fish,
      text('Mediterranean fishing', 'Pêche en Méditerranée', 'صيد المتوسط'),
      text(
        'Hold to reel when the fish bites. Release before the line snaps. Catch three fish.',
        'Moulinez dès la touche. Relâchez avant la rupture. Attrapez trois poissons.',
        'اضغط للسحب عند العضّ. أفلت قبل انقطاع الخيط. اصطد ثلاث سمكات.',
      ),
    ],
    football: [
      Goal,
      text('Beach football', 'Foot de plage', 'كرة الشاطئ'),
      text(
        'Drag to move your blue player. Get close to the ball and shoot at the right goal. First to two wins.',
        'Glissez pour guider le joueur bleu. Approchez le ballon et tirez à droite. Deux buts pour gagner.',
        'اسحب لتحريك اللاعب الأزرق. اقترب من الكرة وسدد نحو اليمين. أول من يسجل هدفين يفوز.',
      ),
    ],
    windsurf: [
      Sailboat,
      text('Mansoura slalom', 'Slalom à Mansoura', 'تعرج المنصورة'),
      text(
        'Drag left or right against the wind. Pass between the buoys at six of eight gates.',
        'Glissez à gauche ou à droite contre le vent. Passez six portes sur huit entre les bouées.',
        'اسحب يمينا ويسارا عكس الرياح. اعبر بين العوامات في ست بوابات من ثمان.',
      ),
    ],
    treasure: [
      Castle,
      text('Fortress treasure', 'Trésor du fort', 'كنز القلعة'),
      text(
        'Follow the clues. Tap the right landmark on the chart. A wrong answer costs five seconds.',
        'Suivez les indices. Touchez le bon repère sur la carte. Une erreur coûte cinq secondes.',
        'اتبع الأدلة. المس المعلم الصحيح على الخريطة. الخطأ يكلفك خمس ثوان.',
      ),
    ],
    drone: [
      Camera,
      text('Drone photography', 'Photos par drone', 'تصوير جوي'),
      text(
        'Tap to pilot the drone. Frame the named landmark inside your viewfinder, then take a photo. Watch the wind.',
        'Touchez pour piloter le drone. Cadrez le site demandé puis prenez la photo. Gare au vent.',
        'المس لقيادة الطائرة. ضع المعلم المطلوب وسط الإطار ثم التقط الصورة. انتبه للرياح.',
      ),
    ],
  }
}

function earned(id) {
  try {
    return localStorage.getItem('summer-club-' + id) === '1'
  } catch {
    return false
  }
}

export function openGames(first) {
  if (document.querySelector('#summerGames')) return
  const root = document.createElement('dialog')
  root.id = 'summerGames'
  root.setAttribute('aria-labelledby', 'summerTitle')
  const games = catalog()
  let dispose = () => {}
  document.body.append(root)
  root.onclose = () => {
    dispose()
    root.remove()
  }
  const $ = (s) => root.querySelector(s)
  function button(el, icon, label, fn) {
    const b = document.createElement('button')
    b.type = 'button'
    if (icon) b.append(createElement(icon, { 'aria-hidden': 'true' }))
    b.ariaLabel = label
    b.title = label
    b.onclick = fn
    el.append(b)
    return b
  }
  function frame(title, game = false) {
    dispose()
    root.replaceChildren()
    root.innerHTML =
      '<div class="scHead"><div class="scBrand"><small>KÉLIBIA · SUMMER CLUB</small><strong id="summerTitle"></strong></div></div>'
    root.scrollTop = 0
    $('#summerTitle').textContent = title
    const head = $('.scHead')
    if (game)
      button(
        head,
        LayoutGrid,
        text('All games', 'Tous les jeux', 'كل الألعاب'),
        menu,
      )
    button(head, X, text('Close', 'Fermer', 'إغلاق'), () => root.close())
    return head
  }
  function menu() {
    frame(text('Pick a challenge', 'Choisissez un défi', 'اختر تحديًا'))
    const cards = document.createElement('div')
    cards.className = 'scCards'
    root.append(cards)
    Object.entries(games).forEach(([id, [icon, title]], i) => {
      const b = button(cards, icon, title, () => match(id))
      b.dataset.challenge = id
      const num = document.createElement('small')
      num.textContent = '0' + (i + 1)
      const label = document.createElement('strong')
      label.textContent = title
      b.append(num, label)
      if (earned(id)) {
        b.append(createElement(Medal))
        b.ariaLabel = title + ' · ' + text('Won', 'Gagné', 'فوز')
      }
    })
    cards.firstChild.focus()
  }

  function match(id) {
    const [, title, brief] = games[id]
    const head = frame(title, true)
    const pause = button(head, Pause, text('Pause', 'Pause', 'توقّف'), () => {
      if (active) overlay(text('Paused', 'En pause', 'متوقف'), true)
    })
    head.insertBefore(pause, pause.previousElementSibling)
    root.insertAdjacentHTML(
      'beforeend',
      '<div class="scPlay"><canvas width="960" height="600"></canvas><div class="scSide"><div class="scScore"><b dir="ltr"></b><time dir="ltr"></time></div><div class="scCue" role="status"></div><div class="scAction"></div></div></div>',
    )
    const canvas = $('canvas'),
      ctx = canvas.getContext('2d'),
      cue = $('.scCue'),
      score = $('b'),
      clock = $('time'),
      actions = $('.scAction')
    canvas.ariaLabel = title
    canvas.tabIndex = 0
    cue.id = 'summerCue'
    canvas.setAttribute('aria-describedby', cue.id)
    if (id === 'windsurf') cue.setAttribute('aria-live', 'off')
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = W * scale
    canvas.height = H * scale
    ctx.scale(scale, scale)
    const keys = new Set()
    let active = false,
      done = false,
      pointer = null,
      held = false,
      raf,
      last,
      elapsed = 0
    const controls = {
      get held() {
        return held || keys.has(' ')
      },
      get x() {
        return Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
      },
      get y() {
        return Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
      },
      get elapsed() {
        return elapsed
      },
      end(won) {
        done = true
        if (won) {
          try {
            localStorage.setItem('summer-club-' + id, '1')
          } catch {}
          window.dispatchEvent(
            new CustomEvent('summer-win', {
              detail: { id, score: score.textContent },
            }),
          )
        }
        overlay(
          won
            ? text('Challenge complete!', 'Défi réussi !', 'نجاح التحدي!')
            : text('Round over', 'Fin de manche', 'انتهت الجولة'),
          false,
        )
      },
      hud(value, hint, time) {
        if (score.textContent !== value) score.textContent = value
        if (cue.textContent !== hint) cue.textContent = hint
        const s = time == null ? '' : Math.ceil(Math.max(0, time)) + ' s'
        if (clock.textContent !== s) clock.textContent = s
      },
    }
    const game = createGame(id, controls)
    function clear() {
      keys.clear()
      held = false
      pointer = null
    }
    function overlay(message, resume) {
      cancelAnimationFrame(raf)
      active = false
      pause.disabled = true
      clear()
      actions.replaceChildren()
      cue.textContent = message
      const label = resume
        ? text('Resume', 'Reprendre', 'متابعة')
        : done
          ? text('Play again', 'Rejouer', 'إعادة اللعب')
          : text('Start', 'Jouer', 'ابدأ')
      // A long press on Reel can end the game before the finger is lifted.
      // Ignore its synthetic click if it lands on the new replay button.
      let armed = false
      const start = button(actions, Play, label, (e) => {
        if (done && e.detail && !armed) return
        if (done) return match(id)
        active = true
        pause.disabled = false
        actions.replaceChildren()
        canvas.focus({ preventScroll: true })
        if (game.action) {
          const a = button(actions, null, game.action, () => game.fire?.())
          a.textContent = game.action
          a.onpointerdown = (e) => {
            held = true
            a.setPointerCapture(e.pointerId)
          }
          a.onpointerup =
            a.onlostpointercapture =
            a.onpointercancel =
              () => {
                held = false
              }
        }
        last = performance.now()
        raf = requestAnimationFrame(step)
      })
      start.onpointerdown = () => {
        armed = true
      }
      start.append(label)
      start.focus({ preventScroll: true })
    }
    function step(now) {
      if (!active) return
      const dt = clamp((now - last) * 0.001, 0, 0.06)
      last = now
      elapsed += dt
      game.update(dt)
      game.draw(ctx)
      if (active) raf = requestAnimationFrame(step)
    }
    function aim(e) {
      const r = canvas.getBoundingClientRect()
      return point(
        clamp(((e.clientX - r.left) * W) / r.width, 0, W),
        clamp(((e.clientY - r.top) * H) / r.height, 0, H),
      )
    }
    canvas.onpointerdown = (e) => {
      if (!active || pointer !== null) return
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      game.aim?.(aim(e))
    }
    canvas.onpointermove = (e) => {
      if (e.pointerId === pointer && active) game.drag?.(aim(e))
    }
    canvas.onpointercancel =
      canvas.onpointerup =
      canvas.onlostpointercapture =
        (e) => {
          if (pointer === e.pointerId) pointer = null
        }
    root.onkeydown = (e) => {
      e.stopPropagation()
      if (
        !active ||
        !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(
          e.key,
        )
      )
        return
      e.preventDefault()
      if (!e.repeat) {
        keys.add(e.key)
        if (e.key === ' ') game.fire?.()
        else game.key?.()
      }
    }
    root.onkeyup = (e) => keys.delete(e.key)
    const blur = () => {
      if (active) pause.click()
    }
    window.addEventListener('blur', blur)
    dispose = () => {
      cancelAnimationFrame(raf)
      root.onkeydown = root.onkeyup = null
      window.removeEventListener('blur', blur)
    }
    game.draw(ctx)
    const tips = []
    if (id !== 'fishing')
      tips.push(
        text('Arrow keys to steer', 'Flèches pour bouger', 'الأسهم للتحريك'),
      )
    if (game.action)
      tips.push(text('Space', 'Espace', 'مسافة') + ' · ' + game.action)
    const keyboard = matchMedia('(pointer:fine)').matches
      ? ' ' + tips.join('. ') + '.'
      : ''
    overlay(brief + keyboard, false)
  }
  if (Object.hasOwn(games, first)) match(first)
  else menu()
  root.showModal()
}

// Small, cached charts share the same local coordinate system as the touch targets.
function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color
  if (!r) c.fillRect(x, y, w, h)
  else {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
}
function dot(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}
function stroke(c, x, y, u, v, color, width = 2) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
function label(c, x, y, str, color = ink, size = 13) {
  c.fillStyle = color
  c.font = '800 ' + size + 'px "Manrope Variable", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(str, x, y)
}
function sea(c, offset = 0) {
  rect(c, 0, 0, W, H, '#23b9bb')
  for (let j = -1; j < 9; j++)
    for (let i = 0; i < 10; i++) {
      const x = 52 * i + Math.sin(j * 50 + i) * 15,
        y = j * 40 + 9 * Math.sin(i * 15) + (offset % 40)
      stroke(c, x, y, x + 10, y, '#99f3dd', 2)
      stroke(c, x + 6, y + 5, x + 25, y + 5, '#129da6', 2)
    }
}
function palm(c, x, y) {
  dot(c, x + 6, y + 6, 12, '#16382726')
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    dot(
      c,
      x + 6 * Math.cos(a),
      y + 6 * Math.sin(a),
      5,
      i % 2 ? '#199071' : '#55b64b',
    )
  }
  dot(c, x, y, 3, lime)
}
function boat(c, x, y) {
  rect(c, x - 7, y - 21, 16, 44, teal, 8)
  rect(c, x - 9, y - 24, 16, 44, cream, 8)
  rect(c, x - 6, y - 16, 10, 28, coral, 4)
  rect(c, x - 6, y - 8, 10, 5, cream)
}
function landmarks() {
  return [
    [
      79,
      60,
      text('Fort', 'Fort', 'القلعة'),
      text(
        'I guard the coast behind battlements.',
        'Mes remparts protègent la côte.',
        'أحمي الساحل خلف أسواري.',
      ),
    ],
    [
      303,
      60,
      text('Lighthouse', 'Phare', 'المنارة'),
      text(
        'My striped tower guides ships home.',
        'Ma tour rayée guide les navires.',
        'برجي المخطط يرشد السفن.',
      ),
    ],
    [
      190,
      150,
      text('Pitch', 'Terrain', 'الملعب'),
      text(
        'Two goals, one ball.',
        'Deux buts et un ballon.',
        'مرميان وكرة واحدة.',
      ),
    ],
    [
      416,
      210,
      text('Boat', 'Bateau', 'القارب'),
      text(
        'I float beside a wooden pier.',
        'Je flotte près du ponton.',
        'أطفو قرب الرصيف الخشبي.',
      ),
    ],
    [
      79,
      240,
      text('Oasis', 'Oasis', 'الواحة'),
      text(
        'Three palms shade a pool.',
        'Trois palmiers ombragent un bassin.',
        'ثلاث نخلات تظلل بركة.',
      ),
    ],
    [
      303,
      240,
      text('Market', 'Marché', 'السوق'),
      text(
        'Buy oranges under my striped awning.',
        'Mes oranges sont sous un auvent rayé.',
        'اشتر البرتقال تحت مظلتي المخططة.',
      ),
    ],
  ].map(([x, y, name, clue]) => ({ x, y, name, clue }))
}
const xs = [24, 135, 246, 357],
  ys = [15, 105, 195, 285]
function townChart() {
  const map = document.createElement('canvas')
  map.width = W * 2
  map.height = H * 2
  const c = map.getContext('2d')
  c.scale(2, 2)
  sea(c)
  rect(c, -60, -50, 455, 420, '#8be6cb', 90)
  rect(c, -60, -50, 447, 420, '#ffdf9a', 90)
  for (const x of xs) {
    rect(c, x - 13, 0, 26, H, '#d59461')
    for (let j = 0; j < H; j += 16) rect(c, x, j, 2, 8, cream)
  }
  for (const y of ys) {
    rect(c, 0, y - 13, 370, 26, '#d59461')
    for (let i = 0; i < 368; i += 16) rect(c, i, y, 8, 2, cream)
  }
  for (const x of [79, 190, 303])
    for (const y of [60, 150, 240]) {
      rect(c, x - 39, y - 28, 78, 56, '#e9bb77', 7)
      if ((x === 190) === (y === 150)) continue
      for (const offset of [-18, 17]) {
        rect(c, x + offset - 12, y - 15, 32, 39, '#a47850', 4)
        rect(c, x + offset - 16, y - 20, 32, 38, cream, 4)
        rect(c, x + offset - 12, y - 17, 24, 29, '#93cede', 2)
        dot(c, x + offset + 4, y, 6, '#167aa7')
      }
      palm(c, x - 34, y + 15)
    }
  rect(c, 50, 44, 58, 35, '#a76b42')
  rect(c, 52, 41, 54, 27, '#dba35d')
  for (let i = 0; i < 5; i++) rect(c, 52 + i * 11, 35, 9, 10, '#dba35d')
  rect(c, 72, 56, 14, 22, ink, 6)
  stroke(c, 78, 35, 78, 20, ink)
  rect(c, 78, 20, 15, 10, coral)
  rect(c, 291, 39, 24, 44, cream, 4)
  rect(c, 289, 32, 28, 10, ink, 4)
  rect(c, 295, 25, 16, 10, lime)
  for (const y of [46, 64]) rect(c, 291, y, 24, 8, coral)
  rect(c, 154, 126, 72, 48, '#59ac54', 4)
  stroke(c, 190, 126, 190, 174, cream)
  dot(c, 190, 150, 12, cream)
  dot(c, 190, 150, 10, '#59ac54')
  rect(c, 154, 141, 8, 18, cream)
  rect(c, 218, 141, 8, 18, cream)
  for (let i = 0; i < 7; i++) rect(c, 371 + i * 7, 200, 6, 14, '#96552f')
  boat(c, 425, 205)
  dot(c, 79, 240, 23, '#46baad')
  palm(c, 56, 235)
  palm(c, 77, 222)
  palm(c, 100, 250)
  rect(c, 272, 232, 63, 24, '#905640')
  for (let i = 0; i < 7; i++) {
    rect(c, 272 + 9 * i, 219, 9, 20, i % 2 ? cream : coral, 3)
    dot(c, 277 + 9 * i, 247, 4, '#ffb341')
  }
  return map
}
function approach(a, b, speed) {
  const d = distance(a, b)
  if (d <= speed) {
    Object.assign(a, b)
    return true
  }
  a.x += ((b.x - a.x) * speed) / d
  a.y += ((b.y - a.y) * speed) / d
  return false
}
function createGame(id, g) {
  if (id === 'fishing') return fishing(g)
  if (id === 'football') return football(g)
  if (id === 'windsurf') return windsurf(g)
  const map = townChart()
  if (id === 'delivery') return delivery(g, map)
  return hunt(g, map, id === 'drone')
}

function delivery(g, map) {
  const player = point(xs[0], ys[3])
  const parcels = [
    point(xs[2], ys[1]),
    point(xs[0], ys[0]),
    point(xs[1], ys[3]),
    point(xs[3], ys[2]),
  ]
  const cars = [
    { x: 257, y: 105, v: -72 },
    { x: 100, y: 195, v: 96 },
    { x: 135, y: 244, v: -87, vertical: true },
  ]
  let goal = point(player.x, player.y),
    score = 0,
    slow = 0,
    time = 23
  const snap = (p, roads) =>
    roads.reduce((best, k) => (Math.abs(k - p) < Math.abs(best - p) ? k : best))
  const close = (a, b) => Math.abs(a - b) < 0.01
  const align = (value, values, dest) => {
    if (close(snap(value, values), value)) return dest
    return (
      values.find((k) => k > value && k <= dest) ??
      values.findLast((k) => k < value && k >= dest) ??
      snap(value, values)
    )
  }
  function aim(p) {
    goal = point(snap(p.x, xs), snap(p.y, ys))
  }
  function key() {
    const i = xs.indexOf(goal.x),
      j = ys.indexOf(goal.y)
    goal = point(xs[clamp(i + g.x, 0, 3)], ys[clamp(j + g.y, 0, 3)])
  }
  function next() {
    if (!close(snap(player.y, ys), player.y))
      return point(player.x, align(player.y, ys, goal.y))
    if (!close(player.x, goal.x)) return point(goal.x, player.y)
    return goal
  }
  function update(dt) {
    time -= dt
    slow = Math.max(0, slow - dt)
    approach(player, next(), (slow > 0 ? 30 : 120) * dt)
    for (const car of cars) {
      const axis = car.vertical ? 'y' : 'x',
        length = car.vertical ? 330 : 410
      car[axis] = ((car[axis] + car.v * dt + 20 + length) % length) - 20
      if (!slow && distance(car, player) < 21) {
        time -= 1.5
        slow = 1
      }
    }
    if (distance(player, parcels[score]) < 8) score++
    const hint = slow
      ? text('Traffic! −1.5 s', 'Collision ! −1,5 s', 'اصطدام! −١٫٥ ث')
      : text(
          'Tap a junction to steer to the yellow parcel.',
          'Touchez un carrefour pour rejoindre le colis jaune.',
          'المس تقاطعًا للوصول إلى الطرد الأصفر.',
        )
    g.hud(score + ' / 4', hint, time)
    if (score === 4 || time <= 0) g.end(score === 4)
  }
  function draw(c) {
    c.drawImage(map, 0, 0, W, H)
    for (const x of xs) for (const y of ys) dot(c, x, y, 4, '#fff6cd')
    if (distance(player, goal) > 2) {
      c.setLineDash([5, 4])
      const n = next()
      stroke(c, player.x, player.y, n.x, n.y, teal, 4)
      c.setLineDash([])
      dot(c, goal.x, goal.y, 10, teal)
      dot(c, goal.x, goal.y, 6, cream)
    }
    for (const car of cars) {
      c.save()
      c.translate(car.x, car.y)
      if (car.vertical) c.rotate(Math.PI * 0.5)
      rect(c, -16, -8, 32, 17, coral, 5)
      rect(c, -10, -7, 20, 14, ink, 4)
      rect(c, -5, -7, 10, 14, cream, 2)
      c.restore()
    }
    if (parcels[score]) {
      const { x, y } = parcels[score]
      dot(c, x, y, 19, ink)
      dot(c, x, y, 16, lime)
      rect(c, x - 9, y - 8, 18, 16, '#b77a28', 2)
      rect(c, x - 2, y - 8, 4, 16, cream)
      rect(c, x - 9, y - 3, 18, 2, cream)
    }
    const { x, y } = player
    c.save()
    c.translate(x, y)
    if (distance(player, goal) > 2) {
      const n = next()
      c.rotate(Math.atan2(n.y - y, n.x - x))
    }
    dot(c, 0, 0, 16, slow ? coral : cream)
    rect(c, -14, -5, 29, 10, ink, 4)
    rect(c, -12, -7, 22, 14, '#0886ad', 4)
    rect(c, 8, -9, 3, 18, ink, 2)
    dot(c, -3, 0, 7, ink)
    dot(c, -3, 0, 5, lime)
    c.restore()
  }
  return { aim, key, update, draw }
}

function hunt(g, map, drone) {
  const sites = landmarks()
  // Sample without replacement so each clue appears only once per round.
  for (let i = sites.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[sites[i], sites[j]] = [sites[j], sites[i]]
  }
  const cursor = point(W / 2, H / 2),
    goal = { ...cursor },
    total = drone ? 3 : 5
  let time = drone ? 35 : 45,
    score = 0,
    flash = 0,
    wrong = 0
  const framed = () => sites[score] && distance(cursor, sites[score]) < 29
  function fire() {
    if (framed()) {
      score++
      flash = 0.28
      wrong = 0
      if (score === total) {
        g.hud(score + ' / ' + total, '', time)
        g.end(true)
      }
    } else {
      time -= drone ? 2 : 5
      wrong = 0.7
    }
  }
  function aim(p) {
    if (drone) Object.assign(goal, p)
    else {
      const closest = sites.reduce((a, b) =>
        distance(p, a) < distance(p, b) ? a : b,
      )
      Object.assign(cursor, distance(p, closest) < 45 ? closest : p)
      fire()
    }
  }
  function update(dt) {
    time -= dt
    flash = Math.max(0, flash - dt)
    wrong = Math.max(0, wrong - dt)
    if (g.x || g.y) {
      cursor.x = clamp(cursor.x + g.x * 130 * dt, 5, W - 5)
      cursor.y = clamp(cursor.y + g.y * 130 * dt, 5, H - 5)
      Object.assign(goal, cursor)
    } else if (drone) {
      const wind = 16 * Math.sin(g.elapsed * 2.7)
      approach(
        cursor,
        point(goal.x + wind, goal.y + 9 * Math.cos(g.elapsed * 3)),
        128 * dt,
      )
    }
    const hint = drone
      ? text('Frame', 'Cadrez', 'صوّر') + ' · ' + sites[score].name
      : sites[score].clue
    g.hud(
      score + ' / ' + total,
      wrong
        ? text('Missed', 'Raté', 'خطأ') + (drone ? ' −2 s' : ' −5 s')
        : hint,
      time,
    )
    if (time <= 0) g.end(false)
  }
  function draw(c) {
    c.drawImage(map, 0, 0, W, H)
    if (!drone) {
      rect(c, 0, 0, W, H, '#ffbf4018')
      sites.forEach(({ x, y }, i) => {
        if (i < score) {
          dot(c, x, y, 13, ink)
          label(c, x, y, '✓', lime, 18)
        } else {
          dot(c, x + 27, y - 17, 10, ink)
          label(c, x + 27, y - 17, '?', cream)
        }
      })
    }
    const { x, y } = cursor,
      color = wrong ? coral : framed() && drone ? lime : cream
    if (drone) {
      rect(c, 0, 0, W, y - 31, '#00375155')
      rect(c, 0, y + 31, W, H, '#00375155')
      rect(c, 0, y - 31, x - 39, 62, '#00375155')
      rect(c, x + 39, y - 31, W - x, 62, '#00375155')
    }
    c.save()
    c.shadowColor = ink
    c.shadowBlur = 5
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        stroke(c, x + 39 * a, y + 31 * b, x + 26 * a, y + 31 * b, color, 3)
        stroke(c, x + 39 * a, y + 31 * b, x + 39 * a, y + 18 * b, color, 3)
      }
    stroke(c, x - 6, y, x + 6, y, color)
    stroke(c, x, y - 6, x, y + 6, color)
    c.restore()
    if (!reduced && flash > 0)
      rect(c, 0, 0, W, H, 'rgb(255 255 255 / ' + flash + ')')
  }
  return {
    aim,
    drag: drone ? aim : null,
    fire,
    draw,
    update,
    action: drone
      ? text('Take photo', 'Photographier', 'التقط صورة')
      : text('Check', 'Vérifier', 'تحقق'),
  }
}

function fishing(g) {
  const catchNames = [
    text('Sardine', 'Sardine', 'سردين'),
    text('Sea bream', 'Dorade', 'دنيس'),
    text('Sea bass', 'Loup de mer', 'قاروص'),
  ]
  let score = 0,
    tension = 0,
    progress = 0,
    delay = 1.2,
    broken = false,
    time = 42
  function update(dt) {
    time -= dt
    if (delay > 0) {
      delay -= dt
    } else {
      broken = false
      const pull = 10 * Math.sin(g.elapsed * 5) + score * 6
      tension = Math.max(0, tension + dt * (g.held ? 40 + pull : -53 + pull))
      progress = clamp(progress + dt * (g.held ? 42 - score * 5 : -5), 0, 100)
      if (tension >= 100 || progress >= 100) {
        broken = tension >= 100
        if (!broken) score++
        delay = broken ? 1.6 : 1
        tension = progress = 0
      }
    }
    const hint = broken
      ? text(
          'Line snapped! Recasting…',
          'Fil cassé ! Nouvelle tentative…',
          'انقطع الخيط! نحاول مجددًا…',
        )
      : delay > 0
        ? text('Waiting for a bite…', 'On attend la touche…', 'انتظر السمكة…')
        : tension > 67
          ? text('Release!', 'Relâchez !', 'أفلت!')
          : catchNames[score] +
            ' · ' +
            text('Hold to reel', 'Maintenez pour mouliner', 'اضغط للسحب')
    g.hud(score + ' / 3', hint, time)
    if (score === 3 || time <= 0) g.end(score === 3)
  }
  function draw(c) {
    sea(c, reduced ? 0 : g.elapsed * 6)
    rect(c, 0, 0, W, 80, '#ffefc0')
    dot(c, 365, 45, 25, '#ffa860')
    rect(c, 0, 60, 140, 22, '#c79d72', 8)
    for (let i = 0; i < 5; i++) rect(c, 10 + i * 26, 44, 17, 32, '#c79d72')
    for (let i = 0; i < 6; i++)
      rect(c, 145 + i * 25, 67 - (i % 3) * 5, 27, 17 + (i % 3) * 5, cream)
    for (let i = 0; i < 4; i++) palm(c, 120 + i * 40, 65)
    for (let i = 0; i < 7; i++) rect(c, i * 20, 194, 18, 80, '#98552d', 3)
    for (let i = 0; i < 2; i++) rect(c, i * 120, 174, 15, 108, '#713d2b', 4)
    dot(c, 90, 165, 15, ink)
    rect(c, 76, 175, 30, 35, coral, 6)
    rect(c, 69, 153, 42, 7, lime, 3)
    const x = 350 - progress * 1.95,
      y = 205 + Math.sin(g.elapsed * 6) * 5
    stroke(c, 98, 185, 203, 100, ink, 6)
    stroke(c, 203, 100, x, y, tension > 67 ? coral : cream, 2)
    dot(c, x, y, 8, cream)
    dot(c, x, y - 3, 6, coral)
    if (delay <= 0) {
      const fish = ['#d2f5ec', '#ffe378', '#a1eaff'][score] || cream
      c.save()
      c.translate(x + 23, y + 13)
      c.rotate(Math.sin(g.elapsed * 13) * 0.19)
      c.beginPath()
      c.moveTo(13, 0)
      c.lineTo(33, 11)
      c.lineTo(33, -11)
      c.fillStyle = fish
      c.fill()
      rect(c, -21, -11, 42, 22, fish, 11)
      dot(c, -11, -3, 3, ink)
      c.restore()
    }
    for (const [i, v, color] of [
      [0, progress, lime],
      [1, tension, tension > 67 ? coral : '#ffb66e'],
    ]) {
      rect(c, 145, 242 + i * 24, 317, 23, ink, 10)
      label(
        c,
        194,
        254 + i * 24,
        i ? text('Tension', 'Tension', 'شدّ') : text('Catch', 'Prise', 'صيد'),
        cream,
        17,
      )
      rect(c, 242, 248 + i * 24, (208 * v) / 100, 10, color, 5)
    }
  }
  return {
    draw,
    update,
    action: text('Hold to reel', 'Maintenir', 'اضغط للسحب'),
  }
}

function football(g) {
  const ball = point(240, 150),
    blue = point(117, 150),
    red = point(375, 150)
  const goal = { ...blue }
  let vx = 0,
    vy = 0,
    us = 0,
    them = 0,
    kick = 0,
    wait = 0,
    notice = 0
  function aim({ x, y }) {
    goal.x = clamp(x, 25, 455)
    goal.y = clamp(y, 31, 269)
  }
  function shoot(dir) {
    const end =
      dir === 1 ? (ball.y < 150 ? 184 : 116) : 123 + 54 * Math.random()
    const angle = Math.atan2(end - ball.y, dir > 0 ? 453 - ball.x : ball.x - 27)
    const force = dir === 1 ? 485 : 270
    vx = dir * Math.cos(angle) * force
    vy = Math.sin(angle) * force
    kick = 0.28
  }
  function fire() {
    if (distance(blue, ball) < 60 && wait <= 0) shoot(1)
    else notice = 0.6
  }
  function update(dt) {
    notice -= dt
    kick -= dt
    wait -= dt
    if (g.x || g.y) aim(point(blue.x + g.x * 30, blue.y + g.y * 30))
    approach(blue, goal, 195 * dt)
    if (wait <= 0) {
      approach(red, ball, dt * (ball.x > 260 ? 92 : 73))
      if (distance(blue, ball) < 25 && kick <= 0) {
        vx = (ball.x - blue.x) * 6
        vy = (ball.y - blue.y) * 6
      } else if (distance(red, ball) < 26 && kick <= 0) shoot(-1)
      ball.x += dt * vx
      ball.y += dt * vy
      vx *= Math.exp(-0.75 * dt)
      vy *= Math.exp(-0.75 * dt)
      if (ball.y < 30 || ball.y > 270) {
        vy *= -0.8
        ball.y = clamp(ball.y, 30, 270)
      }
      if (ball.x < 25 || ball.x > 455) {
        if (ball.y > 94 && ball.y < 206) {
          if (ball.x > 455) us++
          else them++
          Object.assign(ball, point(240, 150))
          Object.assign(blue, point(117, 150))
          Object.assign(goal, blue)
          Object.assign(red, point(375, 150))
          vx = vy = 0
          wait = 1
        } else {
          vx *= -0.8
          ball.x = clamp(ball.x, 25, 455)
        }
      }
    }
    const hint =
      wait > 0
        ? text('Goal!', 'But !', 'هدف!')
        : notice > 0
          ? text(
              'Get closer to the ball',
              'Approchez du ballon',
              'اقترب من الكرة',
            )
          : text(
              'Blue attacks right →',
              'Les bleus attaquent à droite →',
              'يهاجم الأزرق نحو اليمين',
            )
    g.hud(us + ' – ' + them, hint, 60 - g.elapsed)
    if (us === 2 || them === 2 || g.elapsed >= 60) g.end(us > them)
  }
  function draw(c) {
    rect(c, 0, 0, W, H, '#edbd72')
    rect(c, 15, 20, 450, 260, cream)
    rect(c, 18, 23, 444, 254, '#ffda95')
    dot(c, 240, 150, 53, cream)
    dot(c, 240, 150, 50, '#ffda95')
    stroke(c, 240, 20, 240, 280, cream, 3)
    for (const side of [0, 1]) {
      const x = side ? 462 : 18
      rect(c, side ? 405 : 16, 65, 59, 170, cream)
      rect(c, side ? 408 : 18, 68, 54, 164, '#ffda95')
      rect(c, side ? 462 : 0, 94, 18, 112, side ? coral : '#0d75ae')
      for (let i = 0; i < 9; i++)
        rect(c, side ? 462 : 0, 100 + i * 12, 18, 2, cream)
      for (const y of [94, 206]) dot(c, x, y, 6, cream)
    }
    for (let i = 0; i < 12; i++)
      for (const y of [8, 292]) {
        dot(c, 40 + i * 36, y, 7, i % 2 ? coral : teal)
        dot(c, 40 + i * 36, y, 4, '#8b5333')
      }
    if (distance(blue, ball) < 60) dot(c, blue.x, blue.y, 23, lime)
    for (const [p, color] of [
      [blue, '#146cba'],
      [red, coral],
    ]) {
      dot(c, p.x + 4, p.y + 4, 19, '#76481442')
      dot(c, p.x, p.y, 18, cream)
      dot(c, p.x, p.y, 16, color)
      dot(c, p.x, p.y, 10, '#b87546')
      dot(c, p.x - 1, p.y - 3, 8, ink)
    }
    dot(c, ball.x, ball.y, 11, ink)
    dot(c, ball.x, ball.y, 9, 'white')
    dot(c, ball.x, ball.y, 5, ink)
  }
  return {
    aim,
    drag: aim,
    fire,
    update,
    draw,
    action: text('Shoot', 'Tirer', 'سدّد'),
  }
}

function windsurf(g) {
  const gates = [240, 112, 330, 201, 382, 260, 105, 292]
  let x = 240,
    target = x,
    v = 0,
    scroll = 0,
    gate = 0,
    score = 0,
    wind = 0,
    penalty = 0
  function aim(p) {
    target = clamp(p.x, 30, 450)
  }
  function update(dt) {
    wind = 56 * Math.sin(g.elapsed * 1.8) + 22 * Math.cos(g.elapsed * 0.8)
    if (g.x) target = clamp(target + dt * 295 * g.x, 30, 450)
    v +=
      (clamp((target - x) * 7, -205, 205) + wind - v) * (1 - Math.exp(-dt * 8))
    x = clamp(x + v * dt, 20, 460)
    scroll += dt * (122 + Math.abs(wind) * 0.18 + gate * 4)
    penalty = Math.max(0, penalty - dt)
    if (scroll - gate * 255 >= 230) {
      if (Math.abs(gates[gate] - x) < 53) score++
      else penalty = 0.65
      gate++
    }
    g.hud(
      score + ' / 8',
      penalty
        ? text('Missed gate', 'Porte manquée', 'فاتتك البوابة')
        : text('Wind', 'Vent', 'الرياح') +
            ' ' +
            (wind > 0 ? '→' : '←') +
            ' ' +
            Math.round(Math.abs(wind) / 4) +
            ' km/h',
      null,
    )
    if (gate === gates.length) g.end(score >= 6)
  }
  function draw(c) {
    sea(c, scroll)
    for (let i = 0; i < 8; i++) {
      const y = scroll - i * 255
      if (y > 320 || y < -20) continue
      const center = gates[i]
      stroke(c, center - 54, y, center + 54, y, '#e4ffdca1', 4)
      for (const b of [center - 62, center + 62]) {
        dot(c, b + 4, y + 4, 13, teal)
        dot(c, b, y, 12, cream)
        dot(c, b, y, 9, coral)
        dot(c, b - 2, y - 2, 3, cream)
      }
      label(c, center, y - 15, i + 1 + ' / 8', ink)
    }
    c.save()
    c.translate(x, 230)
    c.rotate(v / 550)
    stroke(c, 0, 16, -18, 76, '#b7ffea', 5)
    stroke(c, 0, 16, 18, 76, '#b7ffea', 5)
    rect(c, -8, -31, 16, 62, penalty ? coral : cream, 8)
    c.beginPath()
    c.moveTo(0, -24)
    c.lineTo(wind < 0 ? -34 : 34, 8)
    c.lineTo(0, 20)
    c.fillStyle = lime
    c.fill()
    stroke(c, 0, -24, 0, 20, ink, 3)
    dot(c, 0, 10, 9, coral)
    dot(c, 0, 10, 6, ink)
    c.restore()
  }
  return { update, aim, drag: aim, draw }
}
