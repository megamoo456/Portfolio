import './aminos.css'
import {
  createElement,
  FolderOpen,
  Image,
  Clapperboard,
  Gamepad2,
  Terminal,
  FileText,
  BriefcaseBusiness,
  Mail,
  ArrowLeft,
  Maximize2,
  X,
  Download,
  House,
  Play,
  ArrowUpRight,
  Braces,
  RotateCcw,
} from 'lucide'
import { projects } from './projects.js'
import { workMedia } from './sections.js'
import { tours, destinations } from './tours.js'

const shell = '<div id="aminos"></div>'
export const osPages = {
  aminos: ['AminOS · Kélibia', 'AminOS', shell],
  quick: ['Amin Ben Cheikh', 'Senior Full Stack Engineer', shell],
}
const ui = (en, fr, ar) => ({ fr, ar })[document.documentElement.lang] || en
const ico = (shape) => createElement(shape, { 'aria-hidden': 'true' }).outerHTML
const cv = () =>
  `<a class="osPrimary" download="Amin-Ben-Cheikh-CV.pdf" href="${window.portfolioCV || '/Amin-Ben-Cheikh-CV.pdf'}">${ico(Download)} ${ui('Download CV', 'Télécharger le CV', 'تحميل السيرة الذاتية')}</a>`
const keys = [
  'Talentoo',
  'Mythos · Two ways to play',
  'MegaState AI',
  'Medlike',
  'The Ridge',
  'World Conquest AR',
]
const demos = keys.map((key) => projects.findIndex(([title]) => title === key))
const mail = 'amin.bencheikh97@gmail.com'
const report = (index) =>
  document.dispatchEvent(
    new CustomEvent('os-project', { detail: { title: projects[index][0] } }),
  )
const wallpaper = `<svg class="osSea" aria-hidden="true" viewBox="0 0 960 610" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="osSky" x2="0" y2="1"><stop stop-color="#26758c"/><stop offset=".63" stop-color="#ffd68b"/><stop offset="1" stop-color="#ff7357"/></linearGradient>
<linearGradient id="osWater" x2="0" y2="1"><stop stop-color="#348995"/><stop offset="1" stop-color="#102d46"/></linearGradient></defs>
<path fill="url(#osSky)" d="M0 0h960v610H0z"/>
<circle fill="#fff1b0" cx="591" cy="328" r="110"/>
<path fill="#5e8290" d="M0 190q136 0 212 110l116 9 74 53H0z"/>
<path fill="url(#osWater)" d="M0 346h960v264H0z"/>
<g stroke="#ffd79c" stroke-linecap="round" fill="none">
<path stroke-width="6" d="M493 355h166m-132 10h152m-175 11h97m26 0h32m-92 17h84m-120 17h59m16 17h55m-91 29h39m10 17h40m-57 24h35"/>
<path d="M220 392h63m-41 19h85m62-39h50m-98 90h102m258-85h28m-5 18h58m-102 33h79"/></g>
<g fill="#143449"><path d="M960 246 865 265 791 320 755 402 677 425 745 460 633 521 514 544 485 610h475z"/>
<path d="M0 340 96 384 143 435 302 497 339 549 449 610H0z"/>
<path d="M785 179h63v10h-63zm3-42 29-19 29 19zm8 1h42v40h-42z"/></g>
<path fill="#fff1c4" d="M800 144h19v26h-19zm-3 45h36l10 105-63 46z"/>
<path fill="#ed674c" d="m795 218 41-6 2 27-47 9zm-7 54 52-8 3 30-59 13z"/>
<path fill="#17384a" d="M819 189h15l12 107-25 15z"/>
<path fill="#fff4d1" d="M443 342v50h-29zm6 16v34h19z"/><path fill="#162f44" d="M410 396h61l-8 8h-45z"/>
<g fill="none" stroke="#17384a" stroke-linecap="round" stroke-width="4"><path d="M470 157q15-1 22 11 6-14 21-17m-76 34q9-1 13 7 7-9 16-11m62-62q9 0 14 7 5-11 18-12"/></g></svg>`

function labels() {
  return {
    files: [FolderOpen, ui('Projects', 'Projets', 'المشاريع'), '#ffb761'],
    lab: [Gamepad2, ui('Playground', 'Démos', 'التجارب'), '#ef795f'],
    gallery: [Image, ui('Gallery', 'Galerie', 'المعرض'), '#62cbb7'],
    video: [Clapperboard, ui('Showreel', 'Vidéos', 'الفيديوهات'), '#c7aeff'],
    terminal: [Terminal, ui('Terminal', 'Terminal', 'الطرفية'), '#20384a'],
    cv: [FileText, ui('Résumé', 'CV', 'السيرة الذاتية'), '#faedc5'],
    experience: [
      BriefcaseBusiness,
      ui('Experience', 'Parcours', 'الخبرة'),
      '#ffd389',
    ],
    contact: [Mail, ui('Contact', 'Contact', 'التواصل'), '#8bd2ff'],
  }
}
const appButton = (id, [shape, title, color]) =>
  `<button data-app="${id}" style="--tile:${color}"><span>${ico(shape)}</span>${title}</button>`
const fullArchive = () =>
  `<button data-page="work">${ico(FolderOpen)} ${ui('Full archive', 'Toutes les archives', 'الأرشيف الكامل')}</button>`
const playground = (i) =>
  `<button class="osPrimary" data-demo="${i}">${ico(Play)} ${ui('Try simulation', 'Essayer la simulation', 'جرّب المحاكاة')}</button>`
const about =
  () => `<div class="osBio"><small>Tunis · Tunisia</small><h3>Amin Ben Cheikh</h3><b>Senior Full Stack Engineer</b><p>${ui('I build web and mobile products at Digital Identity, from real-time business tools to React Native apps.', 'Chez Digital Identity, je développe des produits web et mobiles, des outils métier en temps réel aux applications React Native.', 'أطوّر في Digital Identity منتجات للويب والهواتف، من أدوات العمل الآنية إلى تطبيقات React Native.')}</p>
<div class="osRow">${cv()}<button data-page="contact">${ico(Mail)} ${ui('Get in touch', 'Me contacter', 'تواصل معي')}</button></div></div>`
const pathButtons = () =>
  `<div class="osRow"><button data-page="career">${ico(BriefcaseBusiness)} ${labels().experience[1]}</button><button data-page="tools">${ico(Braces)} ${ui('Tech stack', 'Technologies', 'التقنيات')}</button>${fullArchive()}</div>`
function quick(root) {
  root.innerHTML = `${about()}${pathButtons()}<h4>${ui('Selected projects', 'Projets choisis', 'مشاريع مختارة')}</h4>
 <div class="osHighlights">${[0, 1, 2].map((i) => `<button data-open="${i}"><img loading="lazy" decoding="async" src="${workMedia(projects[i][3])}" alt=""><b>${projects[i][0]} ↗</b><span>${projects[i][2]}</span></button>`).join('')}</div>`
  root.querySelectorAll('[data-open]').forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.open)
        report(i)
        document.querySelector('#aminos [data-page=work]').click()
        document.querySelector('[data-project="' + i + '"]')?.click()
      }),
  )
}

export function mountOS(name) {
  if (!(name in osPages)) return
  const root = document.querySelector('#aminos')
  if (name === 'quick') return quick(root)
  const dialog = root.closest('dialog')
  const clock = document.createElement('span')
  clock.dir = 'ltr'
  clock.textContent = document.querySelector('time').textContent
  dialog.querySelector('.bar strong').append(clock)
  const apps = labels()
  root.innerHTML = `${wallpaper}<div class="osIcons">${Object.entries(apps)
    .map(([id, app]) => appButton(id, app))
    .join('')}</div>
 <div class="osWindow" hidden><div class="osTitle"><button data-back aria-label="${ui('Back', 'Retour', 'رجوع')}">${ico(ArrowLeft)}</button><strong></strong><button data-max aria-label="${ui('Resize', 'Redimensionner', 'تغيير الحجم')}">${ico(Maximize2)}</button><button data-home aria-label="${ui('Close app', 'Fermer l’application', 'إغلاق التطبيق')}">${ico(X)}</button></div><div class="osBody" tabindex="-1"></div></div>
 <div class="osDock"><button data-home aria-label="${ui('Desktop', 'Bureau', 'المكتب')}">${ico(House)}</button>${['files', 'lab', 'terminal', 'video'].map((k) => `<button data-app="${k}" aria-label="${apps[k][1]}" title="${apps[k][1]}">${ico(apps[k][0])}</button>`).join('')}</div>`
  const win = root.querySelector('.osWindow'),
    bar = win.firstElementChild,
    pane = win.lastElementChild,
    icons = root.querySelector('.osIcons')
  let history = []
  function home() {
    const last = history[0]?.[0]
    pane.querySelector('video')?.pause()
    pane.replaceChildren()
    history = []
    win.hidden = true
    icons.inert = false
    icons
      .querySelector('[data-app="' + last + '"]')
      ?.focus({ preventScroll: true })
  }
  function show(app, i, back = false) {
    if (!back) {
      if (i === undefined) history = []
      history.push([app, i])
    }
    pane.querySelector('video')?.pause()
    win.hidden = false
    icons.inert = true
    bar.querySelector('strong').textContent =
      i === undefined ? apps[app][1] : projects[i][0]
    pane.dataset.app = app
    pane.replaceChildren()
    if (i !== undefined) {
      report(i)
      if (app === 'lab') simulation(pane, i)
      else preview(pane, i)
    } else if (app === 'files' || app === 'lab') {
      const lab = app === 'lab'
      pane.innerHTML = `<div class="osRow">${lab ? `<p>${ui('Interactive simulations with sample data.', 'Simulations interactives avec des exemples fictifs.', 'محاكاة تفاعلية ببيانات افتراضية.')}</p>` : fullArchive()}</div>
       <div class="osFiles">${(lab ? demos : projects.map((_, j) => j)).map((j) => `<button data-${lab ? 'demo' : 'file'}="${j}">${ico(lab ? Gamepad2 : FolderOpen)}<span>${projects[j][0]}</span></button>`).join('')}</div>`
    } else if (app === 'terminal') terminal(pane)
    else if (app === 'gallery') gallery(pane)
    else if (app === 'video') video(pane)
    else if (app === 'contact')
      pane.innerHTML = `<h3>${apps.contact[1]}</h3><p><a href="mailto:${mail}">${mail}</a></p><div class="osRow"><button data-page="contact">LinkedIn · GitHub ${ico(ArrowUpRight)}</button></div>`
    else if (app === 'experience')
      pane.innerHTML = `<h3>Digital Identity</h3><p>2023 – ${ui('Present', 'Aujourd’hui', 'الآن')} · Tunis</p><b>Full Stack JS Engineer</b><p>React · TypeScript · Node.js · Express · React Native · Drizzle ORM</p>${pathButtons()}`
    else pane.innerHTML = about() + pathButtons()
    pane.scrollTop = 0
    pane.focus({ preventScroll: true })
  }
  root.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const d = b.dataset
    if (d.home !== undefined) home()
    else if (d.back !== undefined) {
      history.pop()
      if (history.length) show(...history.at(-1), true)
      else home()
    } else if (d.max !== undefined) {
      win.style.transform = ''
      win.classList.toggle('osFull')
    } else if (d.app) show(d.app)
    else if (d.file !== undefined) show('files', +d.file)
    else if (d.demo !== undefined) show('lab', +d.demo)
  }
  root.onkeydown = (e) => e.stopPropagation()
  const cancel = (e) => {
    if (!win.hidden) {
      e.preventDefault()
      home()
    }
  }
  dialog.addEventListener('cancel', cancel)
  let drag
  bar.onpointerdown = (e) => {
    if (
      e.target.closest('button') ||
      win.classList.contains('osFull') ||
      e.button !== 0 ||
      matchMedia('(max-width:700px),(max-height:560px)').matches
    )
      return
    const r = win.getBoundingClientRect()
    drag = { x: e.clientX - r.left, y: e.clientY - r.top }
    bar.setPointerCapture(e.pointerId)
  }
  bar.onpointermove = (e) => {
    if (!drag) return
    const r = root.getBoundingClientRect()
    const x = Math.max(
      0,
      Math.min(root.clientWidth - win.offsetWidth, e.clientX - r.left - drag.x),
    )
    const y = Math.max(
      0,
      Math.min(
        root.clientHeight - win.offsetHeight,
        e.clientY - r.top - drag.y,
      ),
    )
    win.style.transform = `translate(${x - win.offsetLeft}px,${y - win.offsetTop}px)`
  }
  bar.onlostpointercapture = () => (drag = null)
  const resize = () => {
    win.style.transform = ''
  }
  window.addEventListener('resize', resize)
  const watchClock = new MutationObserver(
    () => (clock.textContent = document.querySelector('time').textContent),
  )
  watchClock.observe(document.querySelector('time'), { childList: true })
  const cleanup = new MutationObserver(() => {
    if (root.isConnected) return
    window.removeEventListener('resize', resize)
    dialog.removeEventListener('cancel', cancel)
    watchClock.disconnect()
    cleanup.disconnect()
  })
  cleanup.observe(root.parentNode, { childList: true })
}

function preview(pane, i) {
  const [title, copy, stack, file, status] = projects[i]
  const link = destinations[file]
  pane.innerHTML = `<small>${status || stack}</small><h3>${title}</h3><div class="osRow">${demos.includes(i) ? playground(i) : ''}${link ? `<a href="${link[1]}" target="_blank" rel="noopener noreferrer">${link[0]} ↗</a>` : ''}</div>
 ${file ? `<img src="${workMedia(file)}" alt="${title}">` : ''}
 ${copy
   .split('\n\n')
   .map((p) => `<p>${p}</p>`)
   .join('')}<b>${stack}</b><div class="osRow">${fullArchive()}</div>`
}
function video(pane) {
  pane.innerHTML = `<div class="osRow"><button>Talentoo</button><button>Mythos</button></div><video playsinline controls preload="metadata"></video>`
  const film = pane.querySelector('video')
  const select = (i) => {
    const file = projects[i][3]
    film.pause()
    film.poster = workMedia(file)
    film.src = workMedia(tours[file][0][2])
    film.ariaLabel = projects[i][0]
    pane
      .querySelectorAll('button')
      .forEach((b, j) => b.setAttribute('aria-pressed', i === j))
  }
  pane
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => select(i)))
  select(0)
}
function gallery(pane) {
  const slides = projects.flatMap(([title, , , file], i) =>
    !file
      ? []
      : (tours[file] || [[title, title, file]])
          .filter(([, , src]) => !src.endsWith('.mp4'))
          .map(([, description, src]) => [i, description, src]),
  )
  let page = 0
  pane.innerHTML =
    '<div class="osRow"><button>←</button><b></b><button>→</button></div><img><p></p><button></button>'
  const [prev, next, open] = pane.querySelectorAll('button')
  function display(delta) {
    page = (page + delta + slides.length) % slides.length
    const [i, desc, file] = slides[page]
    pane.querySelector('b').textContent = `${page + 1} / ${slides.length}`
    const img = pane.querySelector('img')
    img.src = workMedia(file)
    img.alt = desc
    pane.querySelector('p').textContent = desc
    open.dataset.file = i
    open.textContent = projects[i][0] + ' ↗'
  }
  prev.onclick = () => display(-1)
  next.onclick = () => display(1)
  display(0)
}
function terminal(pane) {
  const help = 'whoami · skills · projects · experience · contact · cv · clear'
  pane.innerHTML = `<div dir="ltr"><pre aria-live="polite"></pre><form><b>amin@kelibia ~ $</b><input aria-label="${ui('Command', 'Commande', 'الأمر')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">↵</button></form></div><div class="osRow"></div>`
  const log = pane.querySelector('pre'),
    input = pane.querySelector('input'),
    actions = pane.querySelector('.osRow')
  log.textContent = 'AminOS 6.0\n' + help
  const replies = {
    whoami: 'Amin Ben Cheikh · Senior Full Stack Engineer · Tunis',
    skills:
      'React · React Native · Node.js · TypeScript · Express · PostgreSQL · Docker',
    projects: projects.map(([title]) => title).join(' / '),
    experience: 'Digital Identity · Full Stack JS Engineer · 2023–',
    contact: mail,
    cv: 'Amin-Ben-Cheikh-CV.pdf',
    help,
  }
  const targets = {
    projects: 'files',
    cv: 'cv',
    experience: 'experience',
    contact: 'contact',
  }
  pane.querySelector('form').onsubmit = (e) => {
    e.preventDefault()
    const command = input.value.trim().toLowerCase()
    if (!command) return
    const reply = Object.hasOwn(replies, command) ? replies[command] : help
    log.textContent =
      command === 'clear'
        ? ''
        : (log.textContent + '\n$ ' + command + '\n' + reply).slice(-4000)
    input.value = ''
    actions.innerHTML =
      command === 'cv'
        ? cv()
        : Object.hasOwn(targets, command)
          ? `<button data-app="${targets[command]}">${labels()[targets[command]][1]} ↗</button>`
          : ''
    input.focus()
    pane.scrollTop = pane.scrollHeight
  }
}
function simulation(pane, i) {
  const reset = ui('Start over', 'Recommencer', 'من البداية')
  pane.innerHTML = `<div class="osRow"><small>${ui('Simulation · Sample data', 'Simulation · Données fictives', 'محاكاة · بيانات افتراضية')}</small><button aria-label="${reset}" title="${reset}">${ico(RotateCcw)}</button></div><div class="osSim"></div><button data-file="${i}">${ico(FolderOpen)} ${projects[i][0]}</button>`
  const box = pane.querySelector('.osSim')
  const restart = () =>
    [scout, mythos, properties, booking, restaurant, globe][demos.indexOf(i)](
      box,
    )
  pane.querySelector('button').onclick = restart
  restart()
}
function choices(box, title, options, select) {
  box.innerHTML = `<h3>${title}</h3><div class="osRow">${options.map((v) => `<button>${v}</button>`).join('')}</div>`
  box
    .querySelectorAll('button')
    .forEach((b, i) => (b.onclick = () => select(i)))
}
function scout(box) {
  const roles = [
    ui('Forward', 'Attaquant', 'مهاجم'),
    ui('Goalkeeper', 'Gardien', 'حارس مرمى'),
  ]
  const kit = (i) =>
    `<div class="osPitch"><span>${i === 0 ? '09' : i === 1 ? '01' : '?'}</span><div>Yassine · U23<br>${i === 0 ? ui('12 goals', '12 buts', '12 هدفًا') : i === 1 ? ui('29 saves', '29 arrêts', '29 تصدياً') : ui('Choose a position', 'Choisissez un poste', 'اختر مركزك')}</div></div>`
  choices(
    box,
    ui('Create a player profile', 'Créer un profil de joueur', 'أنشئ ملف لاعب'),
    roles,
    (i) => {
      const clubs = i
        ? ['Carthage FC', 'Sahel United']
        : ['Kélibia FC', 'Tunis SC']
      choices(
        box,
        ui('Open trials', 'Détections ouvertes', 'اختبارات مفتوحة') +
          ' · ' +
          roles[i],
        clubs,
        (j) => {
          choices(
            box,
            clubs[j] + ' · U23',
            [ui('Share my profile', 'Partager mon profil', 'مشاركة ملفي')],
            () => {
              box.innerHTML = `<h3>✓ ${clubs[j]}</h3><p>${ui('The scout can now review your player profile.', 'Le recruteur peut maintenant consulter votre profil.', 'يمكن للكشّاف الآن مراجعة ملفك.')}</p>`
            },
          )
          box.insertAdjacentHTML('afterbegin', kit(i))
        },
      )
      box.insertAdjacentHTML('afterbegin', kit(i))
    },
  )
  box.insertAdjacentHTML('afterbegin', kit())
}
function mythos(box) {
  choices(
    box,
    ui('Choose a duel', 'Choisir un duel', 'اختر مبارزة'),
    ['V1 · Card Arena', 'V2 · Tactical Battles'],
    (mode) => {
      const victory = () =>
        (box.innerHTML = '<h3>✦ ' + ui('Victory', 'Victoire', 'فوز') + '</h3>')
      if (!mode) {
        choices(
          box,
          ui(
            'Earn 2 mana. Which one is a language?',
            'Gagnez 2 points de mana. Quel est le langage ?',
            'اربح نقطتي مانا. أيّها لغة برمجة؟',
          ),
          ['React', 'TypeScript', 'Vite'],
          (i) => {
            if (i !== 1) {
              box.querySelectorAll('button')[i].disabled = true
              return
            }
            choices(box, '2 / 2 · Mana', ['Searing Comet −2'], victory)
          },
        )
        return
      }
      let mage = 6
      function draw() {
        box.innerHTML = `<p>${ui('Move one tile at a time. Tap the target when adjacent.', 'Avancez case par case puis touchez la cible voisine.', 'تقدّم خانة واحدة ثم اضغط على الهدف المجاور.')}</p><div class="osBoard" dir="ltr"></div>`
        for (let n = 0; n < 9; n++) {
          const b = document.createElement('button')
          b.textContent = n === mage ? '♟' : n === 4 ? '▓' : n === 2 ? '◎' : '·'
          b.ariaLabel = String(n + 1)
          b.disabled =
            n === 4 ||
            Math.abs((n % 3) - (mage % 3)) +
              Math.abs(Math.floor(n / 3) - Math.floor(mage / 3)) !==
              1
          b.onclick = () => {
            if (n === 2) return victory()
            mage = n
            draw()
          }
          box.lastElementChild.append(b)
        }
      }
      draw()
    },
  )
}
function properties(box) {
  const homes = ['Mansoura · 85 m²', 'Kélibia · 120 m²', 'Petit Paris · 146 m²']
  const saved = new Set()
  function draw(n) {
    box.innerHTML = `<div class="osMap">${homes.map((v, i) => `<button aria-label="${v}" aria-pressed="${n === i}">${i + 1}</button>`).join('')}</div>
   <h3>${homes[n]}</h3><div class="osRow"><b>${[210, 285, 360][n]} 000 TND</b><button>${saved.has(n) ? '♥' : '♡'} ${ui('Shortlist', 'Favoris', 'المفضلة')} · ${saved.size}</button></div>`
    box
      .querySelectorAll('.osMap button')
      .forEach((b, i) => (b.onclick = () => draw(i)))
    box.querySelector('.osRow button').onclick = () => {
      if (saved.has(n)) saved.delete(n)
      else saved.add(n)
      draw(n)
    }
  }
  draw(0)
}
function booking(box) {
  const types = [
    ui('General practice', 'Médecine générale', 'طب عام'),
    ui('Dentistry', 'Dentiste', 'طب أسنان'),
  ]
  choices(
    box,
    ui('Select a specialty', 'Choisissez une spécialité', 'اختر الاختصاص'),
    types,
    (i) => {
      const slots = i ? ['09:30', '11:00'] : ['14:30', '16:00']
      choices(
        box,
        ui('Monday', 'Lundi', 'الاثنين') + ' · Tunis',
        slots,
        (j) => {
          choices(
            box,
            types[i] + ' · ' + slots[j],
            [ui('Confirm time', 'Confirmer', 'تأكيد الموعد')],
            () => {
              box.innerHTML = `<h3>✓ ${slots[j]} · ${types[i]}</h3><p>${ui('Demo complete. No appointment was made.', 'Simulation terminée. Aucun rendez-vous réel.', 'انتهت المحاكاة دون حجز موعد فعلي.')}</p>`
            },
          )
          box.insertAdjacentHTML(
            'afterbegin',
            `<div class="osWeek">${Array.from({ length: 7 }, (_, n) => `<span>${new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'short' }).format(new Date(2026, 5, n + 1))}</span>`).join('')}</div>`,
          )
        },
      )
    },
  )
}
function restaurant(box) {
  const floors = [
    ui('Terrace', 'Terrasse', 'الشرفة'),
    ui('Dining room', 'Salle', 'القاعة'),
  ]
  choices(
    box,
    ui('Choose a floor', 'Choisissez un étage', 'اختر الطابق'),
    floors,
    (i) => {
      const table = i ? 4 : 8
      let qty = 1
      box.innerHTML = `<small>${floors[i]} · ${ui('Table', 'Table', 'طاولة')} ${table}</small><h3>Cappuccino</h3><div class="osRow"><button>−</button><b></b><button>+</button><button class="osPrimary">${ui('Order', 'Commander', 'اطلب')}</button></div>`
      const [minus, plus, send] = box.querySelectorAll('button')
      function draw() {
        minus.disabled = qty <= 1
        plus.disabled = qty >= 10
        box.querySelector('b').textContent = qty + ' × 5 = ' + qty * 5 + ' TND'
      }
      minus.onclick = () => {
        qty--
        draw()
      }
      plus.onclick = () => {
        qty++
        draw()
      }
      send.onclick = () =>
        (box.innerHTML = `<h3>${ui('Bar ticket', 'Bon du bar', 'طلب المقهى')} #${table}</h3><p>${qty} × Cappuccino · ${qty * 5} TND</p>`)
      draw()
    },
  )
  box.querySelector('.osRow').classList.add('osFloors')
}
function globe(box) {
  box.innerHTML = `<p>${ui('Spin the globe and claim three islands.', 'Faites tourner le globe et revendiquez trois îles.', 'دوّر الكرة واستحوذ على ثلاث جزر.')}</p><div class="osGlobe" dir="ltr"><div></div><input aria-label="${ui('Spin', 'Rotation', 'تدوير')}" type="range" min="-180" max="180" value="0"><b aria-live="polite"></b></div>`
  const world = box.querySelector('.osGlobe div'),
    slider = box.querySelector('input')
  const claimed = new Set()
  const islands = [
    [-30, 23],
    [98, -12],
    [-153, 8],
  ]
  const buttons = islands.map((_, i) => {
    const b = document.createElement('button')
    b.textContent = i + 1
    b.onclick = () => {
      claimed.add(i)
      b.setAttribute('aria-pressed', 'true')
      draw()
    }
    world.append(b)
    return b
  })
  function draw() {
    islands.forEach(([lon, lat], i) => {
      const a = ((lon - Number(slider.value)) * Math.PI) / 180
      buttons[i].hidden = Math.cos(a) < 0.24
      buttons[i].style.left = 50 + 34 * Math.sin(a) + '%'
      buttons[i].style.top = 50 - lat + '%'
    })
    world.style.backgroundPositionX = slider.value / 3 + 'px'
    box.querySelector('b').textContent =
      claimed.size + ' / 3' + (claimed.size === 3 ? ' ✓' : '')
  }
  slider.oninput = draw
  draw()
}
