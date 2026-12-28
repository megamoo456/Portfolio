import * as T from 'three'
import { L, collect, rooms, logbook } from './passport.js'
import { reduced } from './motion.js'
import { workMedia } from './sections.js'

// All seven rooms share the town renderer, rig and a single box batch.
export function interiors({ renderer, player, btn, play, show, interact, el }) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 90)
  const light = new T.DirectionalLight(0xffebbe, 2.25),
    amb = new T.HemisphereLight(0xfff8df, 0xd0b59a, 1.95)
  light.position.set(4, 9, 5)
  const cube = new T.BoxGeometry(),
    material = new T.MeshLambertMaterial(),
    batch = new T.InstancedMesh(cube, material, 580)
  batch.frustumCulled = false
  const movable = new T.Mesh(
    cube,
    new T.MeshLambertMaterial({ color: 0xbc613d }),
  )
  const shell = new T.Mesh(
    new T.OctahedronGeometry(0.23),
    new T.MeshStandardMaterial({ color: 0xff5d8d, flatShading: true }),
  )
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const ink = canvas.getContext('2d'),
    poster = new T.CanvasTexture(canvas)
  poster.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(
    new T.PlaneGeometry(5.5, 2.06),
    new T.MeshBasicMaterial({ map: poster }),
  )
  const ground = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    o = new T.Object3D(),
    color = new T.Color()
  const target = new T.Vector3(),
    pos = player.root.position,
    prev = new T.Vector3()
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.42, 18).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x291922,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  )
  scene.add(light, amb, batch, movable, shell, sign, shadow)
  let parent,
    angle,
    room,
    root,
    toolbar,
    accent,
    action,
    age = 0,
    opened = false,
    step = 0,
    movie,
    videoTexture,
    sitting = false,
    theme = 0,
    focus = 0,
    sipUntil = 0
  const cream = 0xffebbd,
    navy = 0x153745,
    wood = 0xbb6b43,
    teal = 0x198684
  function box(x, y, z, w, h, d, c, rz = 0) {
    o.position.set(x, y, z)
    o.rotation.set(0, 0, rz)
    o.scale.set(w, h, d)
    o.updateMatrix()
    batch.setMatrixAt(batch.count, o.matrix)
    batch.setColorAt(batch.count++, color.set(c))
  }
  function label() {
    const names = rooms()
    ink.fillStyle = '#102f42'
    ink.fillRect(0, 0, 1024, 384)
    ink.fillStyle = '#ffbd65'
    ink.fillRect(38, 36, 92, 10)
    ink.font = 'bold 32px monospace'
    ink.textAlign = 'left'
    ink.fillText(
      'KÉLIBIA    /    0' + (Object.keys(names).indexOf(room) + 1),
      40,
      104,
    )
    ink.font = 'bold 83px sans-serif'
    ink.fillStyle = '#fff1d2'
    ink.fillText(names[room], 37, 216, 930)
    ink.fillStyle = '#70d5c1'
    ink.font = 'bold 40px monospace'
    ink.fillText(
      {
        about: 'ESPRESSO    •    CITRONNADE',
        studio: 'AMIN BEN CHEIKH    /    DESK',
        work: '>  AminOS    _',
        tools: 'UI   →   API   →   SQL',
        cinema: 'TALENTOO    /    MYTHOS',
        museum: '01  •  02  •  03',
        contact: 'KÉLIBIA    ✉    8090',
      }[room],
      42,
      321,
      930,
    )
    poster.needsUpdate = true
  }
  function furnish() {
    batch.count = 0
    accent = {
      work: 0x17619a,
      about: 0x0f756f,
      tools: 0xe98239,
      cinema: 0x7d243e,
      museum: 0x205671,
      contact: 0xecab31,
      studio: [0x396d92, 0xc64932, 0x2b8262][theme],
    }[room]
    scene.background = new T.Color(room === 'cinema' ? 0x221529 : 0x89c4c4)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 10; j++)
        box(
          i - 5.5,
          -0.16,
          j - 4.5,
          0.99,
          0.32,
          0.99,
          (i + j) % 2 ? 0xefce9a : 0xf8deb4,
        )
    box(0, 2.65, -5, 12, 0.1 + 5.2, 0.25, accent)
    box(-6, 2.65, 0, 0.26, 5.3, 10, 0xffebce)
    box(0, 5.3, -5, 12, 0.14, 0.38, cream)
    box(-6, 5.3, 0, 0.38, 0.14, 10, accent)
    for (let i = 0; i < 17; i++)
      box(-5.72 + i * 0.71, 0.8, -4.83, 0.08, 1.6, 0.12, wood)
    box(-5.83, 3.15, 0, 0.11, 2.65, 4.5, 0x6adddf)
    for (let i = -2; i <= 2; i++) box(-5.73, 3.15, i, 0.13, 2.7, 0.09, accent)
    box(-5.68, 1.77, 0, 0.45, 0.13, 4.6, wood)
    for (const x of [-4.4, 4.4]) {
      for (let i = 0; i < 4; i++) {
        box(x, 1 + i * 0.95, -4.39, 2, 0.1, 0.76, wood)
        for (let j = 0; j < 6; j++)
          box(
            x - 0.8 + j * 0.31,
            1.37 + i * 0.95,
            -4.4,
            0.26,
            0.65 - 0.06 * (j % 3),
            0.41,
            [cream, teal, 0xf37940, navy][(j + i) % 4],
          )
      }
      box(x, 0.6, -1, 0.85, 1.16, 0.85, 0xcd6540)
      for (let i = -2; i <= 2; i++)
        box(
          x + i * 0.2,
          1.56,
          -1,
          0.29,
          1.26,
          0.38,
          i % 2 ? 0x369961 : 0x176652,
          -i * 0.37,
        )
      box(x, 4.6, -0.9, 0.06, 1.3, 0.06, navy)
      box(x, 4, -0.9, 1, 0.5, 1, 0xf6aa36)
      box(x, 3.7, -0.9, 0.56, 0.19, 0.56, 0xfff7bc)
    }
    box(0, 0.016, 1.7, 7, 0.025, 4, accent)
    for (let i = -4; i <= 4; i++)
      for (const z of [0, 3.45])
        box(i * 0.58, 0.038, z, 0.25, 0.018, 0.25, cream)
    for (const x of [-3, 3])
      for (const d of [0, 0.18]) box(x + d, 0.037, 1.7, 0.085, 0.02, 4, cream)
    if (room === 'cinema') {
      for (const x of [-4.5, 4.5])
        for (let i = -4; i <= 4; i++)
          box(
            x + i * 0.29,
            2.61,
            -3.85,
            0.32,
            5.2,
            0.43 + (i % 2) * 0.1,
            i % 2 ? 0x7e1936 : 0xa52944,
          )
      for (let i = -2; i <= 2; i++)
        for (let r = 0; r < 2; r++) {
          box(i * 1.66, 0.4, r * 2 - 0.8, 1.4, 0.8, 1.2, 0x9a2944)
          box(i * 1.66, 0.78, r * 2 - 0.2, 1.4, 0.74, 0.3, 0xc03946)
        }
    } else {
      for (const x of [-2.3, 2.3]) box(x, 0.66, -2, 0.2, 1.32, 1.5, navy)
      box(0, 1.37, -2, 5.2, 0.18, 1.7, wood)
      if (room === 'about') {
        for (let i = -5; i <= 5; i++)
          box(0.52 * i, 5, -4.14, 0.52, 0.39, 1.18, i % 2 ? cream : 0xdf4c38)
        for (const x of [-4.8, 4.8]) {
          box(x, 0.58, 3, 0.18, 1.12, 0.18, navy)
          box(x, 1.18, 3, 1.6, 0.13, 1.6, wood)
          box(x, 1.32, 3, 0.52, 0.11, 0.47, cream)
          box(x, 1.5, 3, 0.27, 0.27, 0.27, 0xffffff)
        }
        for (const x of [-1.5, 0, 1.5]) {
          box(x, 1.49, -1.75, 0.54, 0.05, 0.47, cream)
          box(x, 1.65, -1.75, 0.29, 0.3, 0.29, 0xffffff)
          box(x, 1.81, -1.75, 0.24, 0.02, 0.24, 0x573021)
        }
        box(0, 0.45, -0.34, 1, 0.74, 0.96, wood)
      } else if (room === 'studio' || room === 'work') {
        box(0, 1.81, -2.2, 0.16, 0.8, 0.16, navy)
        box(0, 2.25, -2.2, 2, 1.1, 0.2, navy)
        box(0, 2.25, -2.08, 1.87, 0.96, 0.05, 0x43ced9)
        for (let i = 0; i < 4; i++)
          box(-0.5 + i * 0.08, 2.53 - i * 0.17, -2.04, 0.62, 0.06, 0.03, cream)
        box(0, 1.5, -1.5, 1.4, 0.07, 0.44, navy)
      } else if (room === 'contact') {
        for (const x of [-4.45, 4.45])
          for (let j = 0; j < 3; j++)
            for (let i = -1; i <= 1; i++) {
              box(x + 0.66 * i, 1.15 + j * 0.94, -3.88, 0.61, 0.9, 0.51, navy)
              box(x + 0.66 * i, 1.24 + j * 0.94, -3.6, 0.45, 0.08, 0.04, cream)
            }
        box(1.5, 2, -2, 0.94, 1.08, 0.92, 0xd54933)
        box(1.5, 2.25, -1.53, 0.7, 0.09, 0.05, navy)
        for (let i = 0; i < 6; i++)
          box(-1, 1.5 + i * 0.07, -1.8, 1, 0.06, 0.68, i % 2 ? cream : 0xffffff)
      } else {
        if (room === 'tools') {
          for (let i = 0; i < 9; i++) {
            const x = -2.3 + i * 0.57
            box(x, 2, -3.9, 0.12, 1, 0.14, navy)
            box(x, 2.5, -3.9, 0.46, 0.18, 0.16, cream)
          }
        }
        for (let i = -1; i <= 1; i++) {
          box(i * 1.5, 1.7, -2, 1, 0.46, 1, cream)
          box(
            i * 1.5,
            2.18,
            -2,
            0.62,
            0.62,
            0.62,
            room === 'tools' && step > i + 1
              ? 0x23bd73
              : [teal, navy, 0xe35933][i + 1],
            i * 0.25,
          )
        }
      }
    }
    movable.visible = room === 'studio'
    movable.scale.set(1.2, 0.55, 0.8)
    shell.visible =
      ['about', 'contact', 'museum'].includes(room) &&
      !logbook.has('secret:' + room)
    shell.position.set(4.42, 1.3, 1.85)
    if (shell.visible) box(4.42, 0.55, 1.85, 0.8, 1.1, 0.8, cream)
    sign.position.set(0, 3.76, -4.78)
    sign.scale.setScalar(room === 'cinema' ? 1.15 : 1)
    label()
    batch.instanceMatrix.needsUpdate = batch.instanceColor.needsUpdate = true
  }
  function walk(x, z, fn) {
    sitting = false
    player.act('idle')
    target.set(
      T.MathUtils.clamp(x, -3.72, 3.72),
      0,
      T.MathUtils.clamp(z, room === 'cinema' ? 2.15 : 0.42, 4.25),
    )
    action = fn
    focus = 0
  }
  function note(text) {
    const n = document.createElement('span')
    n.className = 'caption6'
    n.textContent = text
    toolbar.prepend(n)
  }
  function sit(x, z) {
    sitting = true
    pos.set(x, 0, z)
    target.copy(pos)
    player.root.rotation.y = Math.PI
    player.act('sit')
    focus = 1
  }
  function stopFilm() {
    if (!movie) return
    movie.pause()
    movie.removeAttribute('src')
    movie.load()
    movie = null
    videoTexture.dispose()
    sign.material.map = poster
    sign.material.needsUpdate = true
    sign.scale.setScalar(1.15)
    amb.intensity = 1.95
    light.intensity = 2.25
  }
  function film(src) {
    stopFilm()
    movie = document.createElement('video')
    movie.onloadedmetadata = () => {
      if (movie?.videoWidth)
        sign.scale.y =
          (5.5 * sign.scale.x * movie.videoHeight) / movie.videoWidth / 2.06
    }
    movie.playsInline = true
    movie.muted = true
    movie.loop = true
    movie.src = workMedia(src)
    videoTexture = new T.VideoTexture(movie)
    videoTexture.colorSpace = T.SRGBColorSpace
    sign.material.map = videoTexture
    sign.material.needsUpdate = true
    movie.play().catch(() => {})
    amb.intensity = 0.53
    light.intensity = 0.68
    if (!sitting) sit(0, 1.1)
    toolbar.replaceChildren()
    btn(toolbar, 'Ⅱ / ▶', () =>
      movie.paused ? movie.play().catch(() => {}) : movie.pause(),
    )
    btn(toolbar, L('Lights', 'Lumières', 'إضاءة'), () => {
      stopFilm()
      controls()
    })
  }
  function letter() {
    if (root.querySelector('form')) return
    player.act('phone')
    const form = document.createElement('form')
    form.innerHTML =
      '<b>✉  Amin Ben Cheikh</b><textarea required maxlength="900"></textarea>'
    const text = form.querySelector('textarea')
    text.placeholder = text.ariaLabel = L(
      'Write a note…',
      'Votre message…',
      'رسالتك…',
    )
    root.append(form)
    const seal = btn(
      form,
      L('Seal letter', 'Fermer la lettre', 'اختم الرسالة'),
      () => {},
    )
    seal.type = 'submit'
    btn(form, '×', () => form.remove()).type = 'button'
    form.onsubmit = (e) => {
      e.preventDefault()
      if (form.classList.contains('sealed')) {
        location.href =
          'mailto:amin.bencheikh97@gmail.com?subject=K%C3%A9libia&body=' +
          encodeURIComponent(text.value)
        return
      }
      form.classList.add('sealed')
      text.readOnly = true
      play(540)
      seal.textContent = L(
        'Open email app ↗',
        'Ouvrir la messagerie ↗',
        'افتح البريد ↗',
      )
    }
  }
  function assemble() {
    toolbar.replaceChildren()
    note(
      step === 3
        ? L('Connected!', 'Connecté !', 'تم الربط!')
        : L(
            'Connect the client to the database',
            'Relie le client à la base',
            'اربط الواجهة بقاعدة البيانات',
          ),
    )
    if (step === 3) {
      collect('engineer')
      player.act('dance')
      btn(toolbar, L('My tools', 'Mes outils', 'أدواتي'), () => show('tools'))
      return
    }
    for (const [i, name] of ['UI', 'API', 'SQL'].entries()) {
      const b = btn(toolbar, name, () => {
        if (i !== step) {
          play(96)
          return
        }
        player.act('pickup')
        play(440 + step * 140)
        step++
        furnish()
        assemble()
      })
      b.disabled = i < step
    }
  }
  function primary() {
    if (room === 'cinema') {
      sit(0, 1.1)
      return
    }
    walk(0, 0.65, () => {
      player.root.rotation.y = Math.PI
      if (room === 'about') {
        sit(0, -0.34)
        collect('coffee')
        sipUntil = age + 1.6
        player.sip(0)
        play(560)
      } else if (room === 'contact') letter()
      else if (room === 'tools') assemble()
      else if (room === 'museum') interact(room)
      else show('aminos')
    })
  }
  function controls() {
    toolbar.replaceChildren()
    if (room === 'cinema') {
      btn(toolbar, 'Talentoo', () => film('talentoo-tour.mp4'))
      btn(toolbar, 'Mythos', () => film('mythos-tour.mp4'))
      btn(toolbar, L('Seat', 'Siège', 'مقعد'), primary)
      return
    }
    if (room === 'studio') {
      btn(toolbar, L('Drawer', 'Tiroir', 'درج'), () =>
        walk(1.6, 0.62, () => {
          opened = !opened
          player.act('pickup')
          play(310)
        }),
      )
      btn(toolbar, L('Paint', 'Peinture', 'طلاء'), () => {
        theme = (theme + 1) % 3
        furnish()
      })
    }
    btn(
      toolbar,
      {
        about: L('Menu', 'Carte', 'القائمة'),
        studio: L('Projects', 'Projets', 'المشاريع'),
        work: L('Projects', 'Projets', 'المشاريع'),
        tools: L('Tools', 'Outils', 'أدوات'),
        contact: L('Contact', 'Contact', 'تواصل'),
        museum: L('Exhibits', 'Expositions', 'المعروضات'),
      }[room],
      () => interact(room === 'studio' ? 'work' : room),
    )
    btn(
      toolbar,
      {
        about: L('Coffee', 'Café', 'قهوة'),
        tools: L('Assemble', 'Assembler', 'تركيب'),
        contact: L('Write', 'Écrire', 'اكتب'),
        museum: L('Inspect', 'Examiner', 'استكشف'),
      }[room] || 'AminOS',
      primary,
    )
  }
  return {
    enter(id, overlay, bar) {
      room = id
      root = overlay
      step = age = focus = sipUntil = 0
      opened = sitting = false
      action = null
      parent = player.root.parent
      prev.copy(pos)
      angle = player.root.rotation.y
      scene.add(player.root)
      pos.set(0, 0, 4.1)
      player.act('idle')
      walk(0, room === 'cinema' ? 2.8 : 1.8)
      const tag = document.createElement('span')
      tag.className = 'caption6'
      tag.textContent = rooms()[room]
      bar.append(tag)
      const stage = document.createElement('div')
      stage.className = 'lens6'
      root.append(stage)
      toolbar = document.createElement('div')
      toolbar.className = 'tools6'
      root.append(toolbar)
      furnish()
      controls()
      stage.onclick = (e) => {
        if (movie) return
        ray.setFromCamera(
          {
            x: (e.clientX / innerWidth) * 2 - 1,
            y: 1 - (e.clientY / innerHeight) * 2,
          },
          cam,
        )
        if (shell.visible && ray.ray.distanceToPoint(shell.position) < 0.68) {
          walk(3.6, 1.9, () => {
            player.act('pickup')
            collect('secret:' + room)
            shell.visible = false
            play(920)
            note(L('Shell found!', 'Coquillage trouvé !', 'وجدت صدفة!'))
          })
          return
        }
        if (!ray.ray.intersectPlane(ground, point)) return
        if (room === 'cinema' && point.z < 2) {
          sit(
            Math.round(T.MathUtils.clamp(point.x / 1.66, -2, 2)) * 1.66,
            point.z < 0 ? -0.8 : 1.2,
          )
          return
        }
        if (point.z < 0.3 && Math.abs(point.x) < 3) {
          primary()
          return
        }
        walk(point.x, point.z)
      }
    },
    key(e) {
      if (e.target.tagName === 'TEXTAREA' || movie) return
      const dir = {
        z: [0, -1],
        w: [0, -1],
        s: [0, 1],
        a: [-1, 0],
        q: [-1, 0],
        d: [1, 0],
        arrowleft: [-1, 0],
        arrowright: [1, 0],
        arrowup: [0, -1],
        arrowdown: [0, 1],
      }[e.key.toLowerCase()]
      if (dir) {
        e.preventDefault()
        walk(target.x + dir[0] * 0.67, target.z + dir[1] * 0.67)
      }
      if (e.key === 'e') primary()
    },
    leave() {
      stopFilm()
      parent.add(player.root)
      pos.copy(prev)
      player.root.rotation.y = angle
      player.act('idle')
      action = null
    },
    draw(dt) {
      age += dt
      const distance = target.distanceTo(pos)
      if (distance > 0.001) {
        player.root.rotation.y = Math.atan2(target.x - pos.x, target.z - pos.z)
        pos.lerp(target, reduced ? 1 : Math.min(1, (dt * 4) / distance))
      } else if (action) {
        const fn = action
        action = null
        fn()
      }
      player.animate(dt, distance > 0.001 ? 4 : 0, false)
      shadow.position.set(pos.x, 0.056, pos.z)
      if (sipUntil && age >= sipUntil) {
        sipUntil = 0
        if (sitting) player.act('sit')
      }
      shell.rotation.y += dt * 2
      movable.position.set(1.36, 0.96, -1.5 + (opened ? 0.8 : 0))
      const zoom = reduced ? 1 : 1 + 0.18 * Math.exp(-age * 3)
      const k =
        Math.max(
          (movie ? 7.8 : 15) / innerWidth,
          (movie ? 6.6 : innerHeight < 500 ? 14.5 : 11.5) / innerHeight,
        ) * zoom
      cam.left = -(cam.right = (innerWidth * k) / 2)
      cam.bottom = -(cam.top = (innerHeight * k) / 2)
      cam.position.set(movie ? 0 : 4 - focus * 2, movie ? 6 : 14, 18)
      cam.lookAt(0, movie ? 3.46 : 1.2, movie ? -4.65 : 0)
      cam.updateProjectionMatrix()
      renderer.render(scene, cam)
    },
  }
}
