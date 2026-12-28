import { t } from './locale.js'
import { tours, destinations } from './tours.js'
import './sections.css'
import { projects } from './projects.js'
import { collect } from './passport.js'

function tags(stack) {
  return `<ul class="folio-tags">${stack
    .split(' · ')
    .map((t) => `<li>${t}</li>`)
    .join('')}</ul>`
}

const demos = {
  'sellia.gif': 'Sellia mobile demo · From cart to order confirmation',
  'aphrodite.gif': 'Aphrodite demo · Incoming order notification',
  'aphrodite.png': 'Aphrodite back office · Order calendar',
  'promo.png': 'Promotional Mobile App · Campaign map and offers',
}
export const workMedia = (file) =>
  window.portfolioMedia?.['/work/' + file] || '/work/' + file

function visit(file) {
  const dest = destinations[file]
  return dest
    ? `<a class="visit" href="${dest[1]}" target="_blank" rel="noopener noreferrer">${dest[0]} ↗</a>`
    : ''
}

function media(index, step = 0) {
  const [name, , , file, , extra] = projects[index]
  if (!file) return ''
  const slides =
    tours[file] ||
    [file, extra]
      .filter(Boolean)
      .map((src, i) => [i ? 'Demo' : 'Overview', demos[src] || name, src])
  const [, caption, src] = slides[step]
  return `<figure>
      ${
        src.endsWith('.mp4')
          ? `<video controls playsinline preload="none" poster="${workMedia(file)}" src="${workMedia(src)}" aria-label="${name} walkthrough"></video>`
          : `<button class="enlarge" aria-label="Enlarge image"><img src="${workMedia(src)}" alt="${caption}"><span aria-hidden="true">⤢</span></button>`
      }
      ${slides.length > 1 ? `<div class="steps" role="group" aria-label="Walkthrough">${slides.map(([label], i) => `<button data-step="${i}" aria-pressed="${i === step}">${i + 1} · ${label}</button>`).join('')}</div>` : ''}
      <figcaption aria-live="polite">${caption}</figcaption>
    </figure>`
}

function filePreview(index) {
  const [name, copy, stack, file, status, , note] = projects[index]
  return `<div class="file-label">PROJECT ${pad(index + 1)} ${status ? `<b>${status}</b>` : ''}${visit(file)}</div>
    <h3>${name}</h3>
    <div class="gallery">${media(index)}</div>
    ${copy
      .split('\n\n')
      .map((text) => `<p>${text}</p>`)
      .join('')}
    ${tags(stack)}
    ${note ? `<small>${note}</small>` : ''}`
}

const pad = (n) => String(n).padStart(2, '0')
const files = `
  <div class="file-toolbar">
    <button id="prevFile" aria-label="Previous project">←</button>
    <button id="nextFile" aria-label="Next project">→</button>
    <div class="file-path">Amin <span>›</span> Projects <span>›</span> <b>${projects[0][0]}</b></div>
    <input id="filterProjects" type="search" aria-label="Search projects or technologies" placeholder="Search projects or tech">
    <select id="projectPicker" aria-label="Choose a project">
      ${projects.map(([title], i) => `<option value="${i}">${pad(i + 1)}  ${title}</option>`).join('')}
    </select>
  </div>
  <div class="file-window">
    <div class="file-tree" role="group" aria-label="Project folders">
      ${projects.map(([title], i) => `<button data-project="${i}" aria-pressed="${i === 0}"><i aria-hidden="true"></i>${title}</button>`).join('')}
    </div>
    <div class="file-preview" tabindex="0" role="region" aria-label="Selected project">${filePreview(0)}</div>
  </div>
  <div class="file-footer">${projects.length} folders <span aria-live="polite">01 / ${projects.length}</span></div>`

function browseFiles(article) {
  const buttons = [...article.querySelectorAll('[data-project]')]
  const picker = article.querySelector('#projectPicker')
  const pane = article.querySelector('.file-preview')
  const filter = article.querySelector('#filterProjects')
  const count = article.querySelector('.file-footer')
  filter.oninput = () => {
    const q = filter.value.toLowerCase().trim()
    let n = 0
    buttons.forEach((button, i) => {
      button.hidden = !projects[i]
        .slice(0, 3)
        .map((text) => text + ' ' + t(text))
        .join(' ')
        .toLowerCase()
        .includes(q)
      if (!button.hidden) n++
    })
    count.firstChild.textContent = n
      ? n + (n === 1 ? ' folder ' : ' folders ')
      : 'No matches '
    if (!n) {
      pane.querySelector('video')?.pause()
      pane.innerHTML =
        '<h3>No matching projects</h3><p>Try a project name or technology, such as React.</p><button class="visit" id="clearFilter">Show all projects</button>'
      pane.querySelector('#clearFilter').onclick = () => {
        filter.value = ''
        filter.oninput()
        filter.focus()
      }
    } else if (
      pane.querySelector('#clearFilter') &&
      !buttons[picker.selectedIndex].hidden
    )
      choose(picker.selectedIndex)
    if (n && buttons[picker.selectedIndex].hidden)
      choose(buttons.findIndex((b) => !b.hidden))
  }
  pane.onclick = (e) => {
    const step = e.target.closest('[data-step]')
    if (step) {
      pane.querySelector('video')?.pause()
      pane.querySelector('.gallery').innerHTML = media(
        picker.selectedIndex,
        Number(step.dataset.step),
      )
      pane.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
    }
    if (e.target.closest('.enlarge')) {
      const zoom = document.createElement('dialog')
      zoom.className = 'zoom-image'
      zoom.setAttribute('aria-label', 'Full size preview')
      zoom.innerHTML = '<button aria-label="Close image">×</button>'
      zoom.append(pane.querySelector('img').cloneNode())
      zoom.onclick = () => zoom.close()
      zoom.onclose = () => zoom.remove()
      document.body.append(zoom)
      zoom.showModal()
    }
  }
  function choose(index) {
    pane.querySelector('video')?.pause()
    index = (index + projects.length) % projects.length
    const selected = buttons[index]
    collect('project:' + projects[index][0])
    if (selected.hidden) {
      filter.value = ''
      filter.oninput()
    }
    article
      .querySelector('[data-project][aria-pressed=true]')
      .setAttribute('aria-pressed', 'false')
    picker.selectedIndex = index
    selected.setAttribute('aria-pressed', 'true')
    const list = selected.parentElement
    const offset =
      selected.getBoundingClientRect().top - list.getBoundingClientRect().top
    if (offset < 0 || offset + selected.offsetHeight > list.clientHeight)
      list.scrollTop += offset - list.clientHeight / 2
    pane.innerHTML = filePreview(index)
    pane.scrollTop = 0
    article.querySelector('.file-path b').textContent = projects[index][0]
    article.querySelector('.file-footer span').textContent =
      pad(index + 1) + ' / ' + projects.length
  }
  buttons.forEach((button, index) => (button.onclick = () => choose(index)))
  picker.onchange = () => choose(picker.selectedIndex)
  function advance(direction) {
    for (let i = 1; i <= buttons.length; i++) {
      const index =
        (picker.selectedIndex + direction * i + buttons.length) % buttons.length
      if (!buttons[index].hidden) return choose(index)
    }
  }
  article.querySelector('#prevFile').onclick = () => advance(-1)
  article.querySelector('#nextFile').onclick = () => advance(1)
}

const tools = [
  [
    'Frontend',
    'UI & interfaces',
    'React.js · Next.js · TypeScript · React Native · Redux · TailwindCSS · Material-UI · ViteJS',
  ],
  [
    'Backend',
    'APIs & services',
    'Node.js · Express.js · NestJS · Socket.io · Django · Spring Boot · REST API · GraphQL',
  ],
  [
    'Databases',
    'Storage & ORMs',
    'MSSQL · PostgreSQL · MySQL · MongoDB · Sequelize · Drizzle ORM · Prisma',
  ],
  [
    'DevOps & Cloud',
    'CI/CD & infrastructure',
    'Docker · Jenkins · Git · SonarQube · Heroku · CI/CD · Nginx · Linux',
  ],
]

const roles = [
  [
    'Feb 2023 – Present',
    'Digital Identity',
    'Full Stack JS Engineer',
    'Building enterprise-grade applications with React/TS, Node.js, and Express. Architecting scalable solutions with modern tooling including ViteJS, Drizzle ORM, and React Native for cross-platform mobile.',
    'React · TypeScript · ViteJS · Node.js · Express · NestJS · MSSQL · MySQL · PostgreSQL · Socket.io Real-time · React Native Mobile · Drizzle ORM',
  ],
  [
    'Feb 2022 – Aug 2022',
    'Directorate-General for Innovation',
    'Web Developer Intern',
    'Designed and implemented a support portal using PHP with SCRUM agile methodology. Analyzed technical requirements and delivered functional solutions aligned with stakeholder expectations.',
    'PHP · MySQL · SCRUM Methodology · Technical Analysis',
  ],
  [
    'Nov 2021 – Dec 2021',
    'Medianet',
    'Full Stack JS Intern',
    'Built Django REST backend services and configured Heroku cloud deployment. Developed dynamic component libraries and implemented AI-powered mapping features.',
    'Django REST · Heroku Cloud · AI Mapping',
  ],
  [
    'Jul 2021 – Aug 2021',
    'xGB',
    'Web Developer Intern',
    'First professional exposure to the full stack — built and maintained ReactJS/Express applications integrated with Microsoft SQL and Sage Accounting databases.',
    'React.js · Express.js · MSSQL · Sage Accounting',
  ],
]

// A small linocut-style Tunisian coast for the personal pages.
const coast = `<svg class="folio-print" viewBox="0 0 600 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <path fill="#ffdda3" d="M0 0h600v130H0z"/>
  <circle fill="#fa5933" cx="440" cy="75" r="57"/>
  <path fill="#827e9d" d="M0 52Q65 31 119 65T280 83L0 98ZM600 46Q543 64 518 82L600 93Z"/>
  <path fill="#14798a" d="M0 81h600v49H0z"/>
  <path fill="#064756" d="M0 91q88-9 199 11t223 6 178 3v19H0Z"/>
  <g fill="none" stroke="#ffefc3" stroke-width="3" stroke-linecap="round">
    <path d="M410 85h60m-68 6h53m-32 6h45m-39 7h24m-15 7h17M90 99h55m-24 6h46m86-16h18m254 29h55"/>
    <path stroke="#183449" d="M307 33q8-2 13 5 1-7 11-9m12-8q7-2 11 4 1-5 7-7"/>
  </g>
  <path fill="#fff4df" d="M200 9l-11 88-38-2z"/>
  <path fill="#ff6329" d="M201 8l12 84-20 4zM170 62l22-4-1 8-25 4z"/>
  <path fill="#132d3c" d="M146 98h80l-9 6h-60z"/>
</svg>`

const illustrations = [
  '<rect x="25" y="18" width="148" height="91" rx="7"/><path d="M25 39H173M37 29h3m9 0h3m9 0h3M72 54 51 73l21 19m53-38 21 19-21 19m-35 4 18-44"/>',
  '<rect x="15" y="41" width="45" height="45" rx="6"/><rect x="135" y="9" width="50" height="45" rx="6"/><rect x="135" y="73" width="50" height="45" rx="6"/><path d="M60 63H98V30h36m-36 33v32h36m15-64h22m-22 64h22M28 63H46"/>',
  '<ellipse cx="100" cy="26" rx="61" ry="18"/><path d="M39 26v70a61 18 0 0 0 122 0V26M39 48a61 18 0 0 0 122 0M39 72a61 18 0 0 0 122 0M53 50h2m-2 24h2m-2 24h2"/>',
  '<path d="M63 91H44a25 25 0 1 1 7-49 37 37 0 0 1 72-3 20 20 0 0 1 34 17 18 18 0 0 1 0 35H136M100 115V55m-24 24 24-24 24 24"/>',
]

const manual = `<div class="manual-tabs" role="tablist" aria-label="Manual chapters">
  ${tools.map(([title], i) => `<button role="tab" id="chapter-${i}" aria-selected="${i === 0}" aria-controls="tool-${i}" tabindex="${i === 0 ? 0 : -1}">${title}</button>`).join('')}
</div>
${tools
  .map(
    ([, subtitle, stack], i) => `
  <section id="tool-${i}" role="tabpanel" tabindex="0" aria-labelledby="chapter-${i}" ${i ? 'hidden' : ''}>
    <div class="blueprint">
      <svg viewBox="0 0 200 130" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">${illustrations[i]}</svg>
      <div><span>FIG. ${pad(i + 1)} / 04</span><h3>${subtitle}</h3></div>
    </div>
    <ul class="parts">${stack
      .split(' · ')
      .map((tool, j) => `<li><span>${pad(j + 1)}</span> ${tool}</li>`)
      .join('')}</ul>
  </section>`,
  )
  .join('')}`

function openManual(article) {
  const tabs = [...article.querySelectorAll('[role=tab]')]
  tabs.forEach((tab, i) => {
    tab.onclick = () =>
      tabs.forEach((button, j) => {
        button.setAttribute('aria-selected', i === j)
        button.tabIndex = i === j ? 0 : -1
        article.querySelector('#tool-' + j).hidden = i !== j
      })
    tab.onkeydown = (e) => {
      const index = {
        ArrowRight: (i + 1) % tabs.length,
        ArrowLeft: (i + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[e.key]
      if (index === undefined) return
      e.preventDefault()
      tabs[index].focus()
      tabs[index].click()
    }
  })
}

const journey = `
  <div class="signpost">
    ${coast}
    <button id="prevRole" aria-label="Previous career stop">←</button>
    <strong>${roles[0][0]}</strong>
    <button id="nextRole" aria-label="Next career stop">→</button>
  </div>
  <div class="route" aria-label="Career stops" role="group">
    ${roles.map(([date, company], i) => `<button aria-label="${company}, ${date}" aria-pressed="${i === 0}">${pad(i + 1)}</button>`).join('')}
  </div>
  <div aria-live="polite">${roles
    .map(
      ([, company, title, description, stack], i) => `
    <section class="role-stop" ${i ? 'hidden' : ''}>
      <h3>${company}</h3><strong>${title} · Tunis</strong>
      <p>${description}</p>${tags(stack)}
    </section>`,
    )
    .join('')}</div>`

function followRoute(article) {
  let active = 0
  const markers = [...article.querySelectorAll('.route button')]
  const stops = article.querySelectorAll('.role-stop')
  const move = (index) => {
    active = (index + roles.length) % roles.length
    markers.forEach((marker, i) => {
      marker.setAttribute('aria-pressed', i === active)
      stops[i].hidden = i !== active
    })
    article.querySelector('.signpost strong').textContent = roles[active][0]
  }
  markers.forEach((marker, i) => (marker.onclick = () => move(i)))
  article.querySelector('#prevRole').onclick = () => move(active - 1)
  article.querySelector('#nextRole').onclick = () => move(active + 1)
  article.closest('dialog').onkeydown = (e) => {
    if (e.key === 'ArrowRight') move(active + 1)
    if (e.key === 'ArrowLeft') move(active - 1)
  }
}

export function enhanceSection(name) {
  const article = document.querySelector('dialog article')
  article.closest('dialog').onkeydown = null
  if (name === 'work') browseFiles(article)
  if (name === 'career') followRoute(article)
  if (name === 'tools') openManual(article)
  if (name === 'race')
    article.querySelector('h2').insertAdjacentHTML('afterend', coast)
}

export const sections = {
  work: ['Project archive', 'Selected work', files],
  tools: ['Workshop manual', 'Tools of the trade', manual],
  career: ['Career journey', 'Professional experience', journey],
  about: [
    'Café de Kélibia',
    'Hi, I’m Amin.',
    `
    <div class="coffee-order">
      <button id="sipCoffee"><span class="cup" aria-hidden="true"></span>Sip coffee</button>
      <button id="postcard"><span class="postmark" aria-hidden="true">✦</span>Stamps</button>
    </div>
    <h3 class="menu-title">House blend</h3>
    <p class="folio-lead">I'm a <strong>Senior Full Stack Engineer</strong> with a deep passion for building systems that scale. Currently at <strong>Digital Identity</strong> in Tunis, I architect and deliver enterprise-grade web and mobile solutions used by thousands daily.</p>
    <div class="folio-numbers">
      <span><b>3+</b>Years of experience</span>
      <span><b>8+</b>Projects shipped</span>
      <span><b>15+</b>Technologies</span>
    </div>
    <p>From real-time CRM platforms to EV charging networks, I bridge the gap between <strong>elegant UI/UX</strong> and <strong>robust backend architecture</strong> — making sure every layer of the stack is optimized, maintainable, and delightful to use.</p>
    <p>My toolkit spans the entire modern JavaScript ecosystem — React, Next.js, Node.js, TypeScript — backed by solid database expertise and DevOps know-how.</p>
    <p>I graduated from ESPRIT in 2022. Away from the keyboard, you’ll find me swimming or windsurfing.</p>

    <div class="menu-signature">✦ &nbsp; Tunis, Tunisia &nbsp; ✦</div>`,
  ],
  contact: [
    'Post office · Tunis',
    'Let’s talk.',
    `
    <div class="mail-pocket" aria-hidden="true"><span>AB</span></div>
    <div class="letter">
      <div class="postage">TUNIS<br>✦<br>TN</div>
      <b>Hello,</b>
    <p class="folio-lead">Whether it's a new project, a collaboration, or just a tech chat — I'm always open. Drop me a line and I'll get back to you quickly.</p>

      <div class="signature">Amin Ben Cheikh</div>
    <div class="folio-mail"><a href="mailto:amin.bencheikh97@gmail.com">amin.bencheikh97@gmail.com</a>
      <button id="copy" class="cta">Copy email</button></div>
    <a class="cv-download" href="${window.portfolioCV || '/Amin-Ben-Cheikh-CV.pdf'}" download="Amin-Ben-Cheikh-CV.pdf">↓ Download CV <small>English · PDF · 218 KB</small></a>
    <a class="folio-link" href="https://www.linkedin.com/in/amin-ben-cheikh-04585a179" target="_blank" rel="noopener noreferrer">LinkedIn · Amin Ben Cheikh <span aria-hidden="true">↗</span></a>
    <a class="folio-link" href="https://github.com/megamoo456" target="_blank" rel="noopener noreferrer">GitHub · @megamoo456 <span aria-hidden="true">↗</span></a>

      <details><summary>amin.json</summary>
    <figure class="folio-profile">
      <figcaption>amin.json — profile</figcaption>
      <pre>{
  "name": "Amin Ben Cheikh",
  "role": "Senior Full Stack Engineer",
  "location": "Tunis, Tunisia",
  "experience": 3,
  "openToWork": true,
  "stack": ["React", "Next.js", "Node.js", "TypeScript"],
  "passion": "Scalable &amp; Real-time Systems"
}</pre>
      <code>$ hire amin --asap</code>

        </figure>
      </details>
    </div>`,
  ],
  talentoo: [
    'Featured project · Football',
    'Talentoo',
    `
    <div class="pitch-label">Player scouting <span>●</span> Web & mobile</div>
    <div id="tour"></div>
    ${visit('talentoo.jpg')}
    <p class="folio-lead">A young player steps onto the pitch. As you scroll, the web introduction follows their journey into the world of scouting.</p>
    ${tags(projects[0][2])}
    <p>Players build profiles and share performance videos. Scouts at clubs and academies can search, filter prospects and watch their play.</p>
    <p>Parents control junior accounts. Direct messaging to minors is disabled.</p>

    <button id="playFootball">Play keeper challenge <span aria-hidden="true">→</span></button>`,
  ],
}
