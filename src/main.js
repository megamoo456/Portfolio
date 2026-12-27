import '@fontsource-variable/manrope'
import './style.css'
import {
  createElement,
  MapPin,
  Mouse,
  Plus,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveHorizontal,
  VolumeX,
  Volume2,
  Sun,
  Moon,
  CircleHelp,
  X,
} from 'lucide'
import { projects } from './projects.js'
const $ = (s) => document.querySelector(s)
const icons = {
  MapPin,
  Mouse,
  Plus,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveHorizontal,
  VolumeX,
  Sun,
  CircleHelp,
  X,
}
document
  .querySelectorAll('[data-i]')
  .forEach((i) => i.replaceWith(createElement(icons[i.dataset.i])))
const clock = () =>
  ($('time').textContent = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Tunis',
    hour: '2-digit',
    minute: '2-digit',
  }))
clock()
setInterval(clock, 10000)

const dialog = $('dialog')
const pages = {
  work: [
    'Project archive',
    'Selected work',
    projects
      .map(
        ([name, copy, stack, image], i) =>
          `<details ${i === 0 ? 'open' : ''}><summary>${name}</summary>${image ? `<img loading="lazy" src="/work/${image}.jpg" alt="${name} ${image === 'keligo' ? 'brand artwork' : 'preview'}">` : ''}<p>${copy}</p><small>${stack}</small></details>`,
      )
      .join(''),
  ],
  about: [
    'About me',
    'Hi, I’m Amin.',
    `<p>I’m a computer engineer based in Tunis. I work across React, React Native and Node.js, building software for teams out in the field and the people supporting them back at the office.</p>
  <p>At Digital Identity, I’ve worked on tools that connect mobile sales teams to Sage Accounting, track drivers in real time and manage stock from one vehicle to the next.</p>
  <p>I graduated from ESPRIT in 2022. Away from the keyboard, you’ll find me swimming or windsurfing.</p><button class="cta" data-page="contact">Get in touch ↗</button>`,
  ],
  contact: [
    'Contact',
    'Let’s talk.',
    `<p>Have a project in mind? Tell me what you’re building.</p><p><a href="mailto:amin.bencheikh97@gmail.com">amin.bencheikh97@gmail.com</a></p><button id="copy" class="cta">Copy email</button>`,
  ],
  help: [
    'Studio guide',
    'Explore the office',
    `<p>Drag sideways to rotate the room. Scroll down to open the project archive. Select a title to see its details.</p><p>The screens open my work, the framed sunset tells my story and the phone opens contact details.</p><p>Try the lamp, spin the chair or tap the basketball. The radio switches sound effects on and off.</p><p>Press Escape to return to the studio.</p>`,
  ],
}
let scene,
  sound = false,
  ctx
function play(freq = 390) {
  if (!sound) return
  const tone = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime
  tone.frequency.value = freq
  tone.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.1)
  gain.gain.setValueAtTime(0.053, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(now + 0.25)
}
function openPage(name) {
  play()
  if (name === 'studio') {
    scene?.reset()
    return
  }
  const [tag, title, body] = pages[name]
  $('.bar strong').textContent = tag
  $('article').innerHTML =
    `<h2 id="heading">${title}</h2>${body}` +
    (name === 'work'
      ? '<button class="cta" data-page="about">About me →</button>'
      : '')
  dialog.showModal()
  dialog.scrollTop = 0
  if ($('#copy'))
    $('#copy').onclick = async (e) => {
      try {
        await navigator.clipboard.writeText('amin.bencheikh97@gmail.com')
        e.target.textContent = 'Email copied'
      } catch {
        e.target.textContent = 'Select the address above to copy'
      }
    }
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-page]')
  if (link) openPage(link.dataset.page)
  if (e.target === dialog || e.target.closest('#close')) dialog.close()
})
let scroll = 0,
  timer
window.addEventListener(
  'wheel',
  (e) => {
    if (dialog.open || e.ctrlKey) return
    clearTimeout(timer)
    scroll += e.deltaY
    if (scroll > 50) {
      openPage('work')
      scroll = 0
    }
    timer = setTimeout(() => (scroll = 0), 260)
  },
  { passive: true },
)
$('#sound').onclick = () => {
  ctx ??= new AudioContext()
  ctx.resume()
  sound = !sound
  $('#sound').replaceChildren(createElement(sound ? Volume2 : VolumeX))
  $('#sound').ariaLabel = sound ? 'Turn sound off' : 'Turn sound on'
  play(520)
}
$('#light').onclick = () => {
  const night = document.body.classList.toggle('night')
  $('#light').replaceChildren(createElement(night ? Moon : Sun))
  $('#light').ariaLabel = night ? 'Switch to day' : 'Switch to night'
  scene?.light(night)
  play(260)
}
function pick(name) {
  if (['work', 'desk', 'keyboard', 'library'].includes(name)) openPage('work')
  else if (['shelf', 'about'].includes(name)) openPage('about')
  else if (name === 'contact') openPage('contact')
  else if (['lamp', 'window'].includes(name)) $('#light').click()
  else if (name === 'radio') $('#sound').click()
  else play(name === 'ball' ? 160 : 320)
}
import('./room.js')
  .then(async (mod) => {
    scene = await mod.mount($('#room'), pick)
    scene.light(document.body.classList.contains('night'))
  })
  .catch((err) => {
    console.warn('Using the Blender still', err)
    $('#drag').hidden = true
    $('#drag').style.display = 'none'
    $('#room').style.cursor = 'auto'
    const room = $('#room')
    new ResizeObserver(() => {
      const width = Math.min(room.clientWidth, room.clientHeight / 0.9)
      const anchors = [
        [0.607, 0.34],
        [0.823, 0.317],
        [0.7, 0.51],
      ]
      room.querySelectorAll('.spot').forEach((button, i) => {
        const [x, y] = anchors[i]
        button.style.left = room.clientWidth / 2 + (x - 0.5) * width + 'px'
        button.style.top =
          room.clientHeight / 2 + (y - 0.5) * width * 0.9 + 'px'
      })
    }).observe(room)
  })
