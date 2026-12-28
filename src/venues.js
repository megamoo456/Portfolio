import {
  createElement,
  Shell,
  Fish,
  Sailboat,
  Sun,
  TreePalm,
  Anchor,
  Castle,
  WandSparkles,
  Shield,
  Zap,
  Blocks,
  RotateCcw,
  Clapperboard,
} from 'lucide'
import { workMedia } from './sections.js'
import './venues.css'

const films = {
  talentoo: [
    'Talentoo',
    'Follow a footballer from the pitch to a scout’s shortlist.',
  ],
  mythos: [
    'Mythos',
    'A quiz powers the first duel. Movement and cover decide the second.',
  ],
}

export const venues = {
  cinema: [
    'Mansoura • Open air cinema',
    'Under the stars',
    `<div id="theater">
       <div class="shoreScreen">
         <video controls playsinline preload="none"></video>
       </div>
       <div class="filmStrips" role="group" aria-label="Choose a film">
         ${Object.entries(films)
           .map(
             ([id, [title]], i) =>
               `<button data-reel="${id}"><span>0${i + 1}</span>${title}</button>`,
           )
           .join('')}
       </div>
       <p aria-live="polite"></p>
       <button id="beachScreen">Watch on the beach</button>
    </div>`,
  ],
  arcade: [
    'Kélibia • Free play',
    'Seaside Arcade',
    `<div id="cabinet">
       <div class="cartridges" role="group" aria-label="Choose a game">
         <button data-game="mythos">Mythos mini</button>
         <button data-game="memory">Beach pairs</button>
       </div>
       <div class="cabinetScreen">
         <div class="scoreStrip"><b></b><button id="restartRound">Restart</button></div>
         <p id="arcadeCue" role="status"></p>
         <div id="arcadeGrid"></div>
       </div>
    </div>`,
  ],
}

function icon(shape) {
  return createElement(shape, { 'aria-hidden': 'true' })
}

function theater(root) {
  const video = root.querySelector('video')
  const reels = root.querySelectorAll('[data-reel]')
  function select(id) {
    const [title, description] = films[id]
    reels.forEach((b) => b.setAttribute('aria-pressed', b.dataset.reel === id))
    video.pause()
    video.poster = workMedia(id + '.jpg')
    video.setAttribute('aria-label', title + ' walkthrough')
    video.src = workMedia(id + '-tour.mp4')
    root.querySelector('p').textContent = description
  }
  reels.forEach((b) => {
    b.prepend(icon(Clapperboard))
    b.onclick = () => {
      if (b.getAttribute('aria-pressed') !== 'true') select(b.dataset.reel)
      video.play().catch(() => {
        /* Native controls remain available. */
      })
    }
  })
  root.querySelector('.shoreScreen').append(icon(TreePalm), icon(TreePalm))
  root.querySelector('#beachScreen').onclick = () => {
    video.pause()
    const title =
      films[root.querySelector('[aria-pressed=true]').dataset.reel][0]
    document.dispatchEvent(
      new CustomEvent('beach-screen', { detail: { src: video.src, title } }),
    )
  }
  select('talentoo')
  return () => {
    video.pause()
    video.removeAttribute('src')
    video.load()
  }
}

const questions = [
  ['Which sea borders Kélibia?', 'Mediterranean', 'Red Sea', 'Baltic'],
  ['Which format carries a 3D scene?', 'GLB', 'MP3', 'CSV'],
  ['Which language runs directly in the browser?', 'JavaScript', 'SQL', 'C#'],
  ['Which technology streams live game events?', 'WebSockets', 'JPEG', 'CSS'],
]

function shuffled(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function cabinet(root) {
  const tabs = root.querySelectorAll('[data-game]')
  const score = root.querySelector('.scoreStrip b')
  const restart = root.querySelector('#restartRound')
  const cue = root.querySelector('#arcadeCue')
  const grid = root.querySelector('#arcadeGrid')
  let timer, current

  function tile(label, graphic, action) {
    const b = document.createElement('button')
    b.ariaLabel = label
    if (graphic) b.append(icon(graphic))
    else b.textContent = label
    b.onclick = () => action(b)
    grid.append(b)
    return b
  }

  function finish(text) {
    cue.textContent = text
    grid.querySelectorAll('button').forEach((b) => (b.disabled = true))
    restart.focus({ preventScroll: true })
  }

  // Earn a move in the quiz, then solve a line-of-sight puzzle.
  function duel() {
    let mage = 10,
      round = 0
    const questionsInPlay = shuffled(questions)
    const target = 4,
      cover = [1, 6, 8]
    const adjacent = (a, b) =>
      Math.abs((a % 5) - (b % 5)) +
        Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) ===
      1
    const clear = () => mage % 5 === target % 5 || (mage < 5 && mage > 1)
    function quiz() {
      const [question, answer, ...others] = questionsInPlay[round]
      grid.replaceChildren()
      grid.className = 'quizChoices'
      score.textContent = 'V1 • Round ' + (round + 1) + ' / 4'
      cue.textContent = question
      for (const label of shuffled([answer, ...others])) {
        tile(label, null, (b) => {
          if (label !== answer) {
            b.disabled = true
            cue.textContent = question + ' Try again.'
            return
          }
          tactics()
        })
      }
      if (round) grid.firstChild.focus({ preventScroll: true })
    }
    function tactics() {
      grid.replaceChildren()
      grid.className = 'tacticalTiles'
      score.textContent = 'V2 • 2 mana'
      cue.textContent =
        'Move the wand one or two glowing tiles. Line up with the shield to cast.'
      let mana = 2
      const cells = Array.from({ length: 15 }, (_, i) =>
        tile('', null, () => {
          if (i === target) {
            score.textContent = 'Victory • Round ' + (round + 1)
            cells[target].replaceChildren(icon(Zap))
            finish('Bolt lands! You won the duel.')
            return
          }
          mage = i
          mana--
          score.textContent = 'V2 • ' + mana + ' mana'
          render()
          if (!mana && !clear()) {
            if (++round === questionsInPlay.length)
              return finish(
                'Out of moves. Try the path along the bottom, then up.',
              )
            after(quiz, 650)
          }
        }),
      )
      function render() {
        const ready = clear()
        if (ready) cue.textContent = 'Clear shot! Tap the shield to cast Bolt.'
        else if (!mana) cue.textContent = 'Answer another question to recharge.'
        cells.forEach((b, i) => {
          const [label, graphic, enabled] =
            i === mage
              ? ['Mage', WandSparkles, false]
              : i === target
                ? ['Shield', Shield, ready]
                : cover.includes(i)
                  ? ['Wall', Blocks, false]
                  : ['Move', null, mana > 0 && adjacent(i, mage)]
          b.disabled = !enabled
          b.dataset.piece = label
          b.ariaLabel =
            label + ' ' + (Math.floor(i / 5) + 1) + ', ' + ((i % 5) + 1)
          b.replaceChildren(graphic ? icon(graphic) : enabled ? '●' : '')
        })
        grid.querySelector('button:enabled')?.focus({ preventScroll: true })
      }
      render()
    }
    quiz()
  }
  function after(callback, ms) {
    timer = setTimeout(callback, ms)
  }
  function memory() {
    grid.className = 'memoryTiles'
    const beach = [
      ['Shell', Shell],
      ['Fish', Fish],
      ['Boat', Sailboat],
      ['Sun', Sun],
      ['Anchor', Anchor],
      ['Fort', Castle],
    ]
    let last,
      locked = false,
      pairs = 0,
      turns = 0
    cue.textContent = 'Turn over two cards at a time. Find all six pairs.'
    const update = () =>
      (score.textContent = pairs + ' / 6 pairs • ' + turns + ' turns')
    update()
    shuffled([...beach, ...beach]).forEach(([label, graphic], i) => {
      function cover(b) {
        b.textContent = '?'
        b.ariaLabel = 'Card ' + (i + 1)
        b.removeAttribute('data-face')
      }
      cover(
        tile('', null, (b) => {
          if (locked || last?.b === b) return
          b.replaceChildren(icon(graphic))
          b.ariaLabel = label
          b.dataset.face = label
          if (!last) {
            last = { b, cover, label }
            cue.textContent = label
            return
          }
          turns++
          if (last.label === label) {
            last.b.disabled = b.disabled = true
            pairs++
            last = null
            cue.textContent = 'A match!'
            if (pairs === 6)
              finish('All six pairs found in ' + turns + ' turns!')
            else
              grid
                .querySelector('button:enabled')
                ?.focus({ preventScroll: true })
          } else {
            locked = true
            cue.textContent = last.label + ' + ' + label
            after(() => {
              last.cover(last.b)
              cover(b)
              locked = false
              last = null
              cue.textContent = 'Try another pair.'
            }, 950)
          }
          update()
        }),
      )
    })
  }
  function start(id) {
    clearTimeout(timer)
    current = id
    tabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.game === id))
    grid.replaceChildren()
    if (id === 'mythos') duel()
    else memory()
  }
  restart.prepend(icon(RotateCcw))
  restart.onclick = () => start(current)
  tabs.forEach((b) => (b.onclick = () => start(b.dataset.game)))
  start('mythos')
  return () => clearTimeout(timer)
}

let dispose
export function activateVenue(name) {
  dispose?.()
  const root = document.querySelector(
    name === 'cinema' ? '#theater' : '#cabinet',
  )
  if (!root || (name !== 'arcade' && name !== 'cinema')) return
  const close = name === 'cinema' ? theater(root) : cabinet(root)
  const dialog = root.closest('dialog')
  dispose = () => {
    dialog.removeEventListener('close', dispose)
    dispose = null
    close()
  }
  dialog.addEventListener('close', dispose)
}
