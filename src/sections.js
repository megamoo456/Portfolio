import './sections.css'
import { projects } from './projects.js'

const next = (page, label) =>
  `<button class="folio-link" data-page="${page}">${label}<span aria-hidden="true">→</span></button>`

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

function preview(file, name) {
  const label = demos[file] || name + ' preview'
  return `<figure><img loading="lazy" src="/work/${file}" alt="${label}">${demos[file] ? `<figcaption>${label}</figcaption>` : ''}</figure>`
}

function entry([name, copy, stack, file, status, extra, note], i) {
  return `<details class="folio-entry" ${i === 0 ? 'open' : ''}>
    <summary><span class="folio-index">${String(i + 1).padStart(2, '0')}</span>
      <span>${name}</span>${status ? `<span class="folio-status" data-status="${status}">${status}</span>` : ''}
    </summary>
    ${file ? preview(file, name) : ''}
    <p>${copy}</p>
    ${tags(stack)}
    ${extra ? preview(extra, name) : ''}
    ${note ? `<small>${note}</small>` : ''}
    ${i === 0 ? next('talentoo', 'Watch the Talentoo tour') : ''}
  </details>`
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
const coast = `<svg class="folio-print" viewBox="0 0 600 130" aria-hidden="true">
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

export const sections = {
  work: [
    'Project archive',
    'Selected work',
    `
    ${projects.map(entry).join('')}
    ${next('tools', 'Explore my toolkit')}`,
  ],
  about: [
    'About me',
    'Hi, I’m Amin.',
    `
    ${coast}
    <p class="folio-lead">I'm a <strong>Senior Full Stack Engineer</strong> with a deep passion for building systems that scale. Currently at <strong>Digital Identity</strong> in Tunis, I architect and deliver enterprise-grade web and mobile solutions used by thousands daily.</p>
    <div class="folio-numbers">
      <span><b>3+</b>Years of experience</span>
      <span><b>8+</b>Projects shipped</span>
      <span><b>15+</b>Technologies</span>
    </div>
    <p>From real-time CRM platforms to EV charging networks, I bridge the gap between <strong>elegant UI/UX</strong> and <strong>robust backend architecture</strong> — making sure every layer of the stack is optimized, maintainable, and delightful to use.</p>
    <p>My toolkit spans the entire modern JavaScript ecosystem — React, Next.js, Node.js, TypeScript — backed by solid database expertise and DevOps know-how.</p>
    <p>I graduated from ESPRIT in 2022. Away from the keyboard, you’ll find me swimming or windsurfing.</p>
    ${next('career', 'Career journey')}${next('tools', 'Tools of the trade')}${next('contact', 'Get in touch')}`,
  ],
  tools: [
    'Tech stack',
    'Tools of the trade',
    `
    ${tools
      .map(
        ([title, subtitle, stack]) => `<section class="folio-stack">
      <h3>${title}</h3><span>${subtitle}</span>${tags(stack)}
    </section>`,
      )
      .join('')}
    ${next('work', 'See the projects')}${next('career', 'Career journey')}`,
  ],
  career: [
    'Career journey',
    'Professional experience',
    `
    <ol class="folio-roles">${roles
      .map(
        ([dates, company, title, description, stack]) => `
      <li><span>${dates}</span><h3>${company}</h3><strong>${title} · Tunis</strong>
      <p>${description}</p>${tags(stack)}</li>`,
      )
      .join('')}</ol>
    ${next('work', 'View my work')}${next('contact', 'Get in touch')}`,
  ],
  contact: [
    'Contact',
    'Let’s talk.',
    `
    ${coast}
    <p class="folio-lead">Whether it's a new project, a collaboration, or just a tech chat — I'm always open. Drop me a line and I'll get back to you quickly.</p>
    <div class="folio-mail"><a href="mailto:amin.bencheikh97@gmail.com">amin.bencheikh97@gmail.com</a>
      <button id="copy" class="cta">Copy email</button></div>
    <a class="folio-link" href="https://www.linkedin.com/in/amin-ben-cheikh-04585a179" target="_blank" rel="noopener noreferrer">LinkedIn · Amin Ben Cheikh <span aria-hidden="true">↗</span></a>
    <a class="folio-link" href="https://github.com/megamoo456" target="_blank" rel="noopener noreferrer">GitHub · @megamoo456 <span aria-hidden="true">↗</span></a>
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
    </figure>`,
  ],
  talentoo: [
    'Featured project',
    'Talentoo',
    `
    <div id="tour"></div>
    <p class="folio-lead">A young player steps onto the pitch. As you scroll, the web introduction follows their journey into the world of scouting.</p>
    ${tags(projects[0][2])}
    <p>Players build profiles and share performance videos. Scouts at clubs and academies can search, filter prospects and watch their play.</p>
    <p>Parents control junior accounts. Direct messaging to minors is disabled.</p>
    ${next('work', 'All projects')}`,
  ],
}
