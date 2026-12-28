import './locale.css'
import { phrases } from './phrases.js'

const root = document.documentElement
const languages = ['en', 'fr', 'ar']
const names = ['English', 'Français', 'العربية']
const labels = ['EN', 'FR', 'ع']
const dictionaries = languages.map(
  (_, i) => new Map(phrases.map((row) => [row[0], row[i]])),
)
let current = 0
const originals = new WeakMap()
const attrs = ['title', 'aria-label', 'alt', 'placeholder']

export function t(value) {
  if (!current) return value
  const dict = dictionaries[current]
  const key = value.trim().replace(/\s+/g, ' ')
  if (dict.has(key)) return dict.get(key)
  if (
    /^(V1 • Round|V2 • |Victory • |All six pairs|\d+ \/ 6 pairs|\d+ \/ 17 stamps|\d+ collisions|(?:Mage|Shield|Wall|Move|Card) \d)/.test(
      key,
    )
  ) {
    return key.replace(
      /All six pairs found in|Explore the stops, finish a swim and score three goals\.|Dodge the sails and crates to keep your speed\.|Clear water all the way!|\b(?:Round|Victory|mana|pairs|turns|stamps|collisions|Mage|Shield|Wall|Move|Card)\b/g,
      (word) => dict.get(word) || word,
    )
  }
  if (key.endsWith(' Try again.'))
    return t(key.slice(0, -11)) + ' ' + dict.get('Try again.')
  if (key.includes(' + '))
    return key
      .split(' + ')
      .map((word) => dict.get(word) || word)
      .join(' + ')
  const step = key.match(/^(\d+ · |\d+ |E · )(.+?)( ↗)?$/)
  if (step && dict.has(step[2]))
    return step[1] + dict.get(step[2]) + (step[3] || '')
  if (key.endsWith(' →')) return t(key.slice(0, -2)) + ' →'
  if (key.endsWith(' ↗')) return t(key.slice(0, -2)) + ' ↗'
  if (key.endsWith(' walkthrough'))
    return dict.get('Walkthrough') + ' · ' + key.slice(0, -12)
  if (key.startsWith('PROJECT '))
    return dict.get('PROJECT') + ' ' + key.slice(8)
  if (/^\d+ folders?$/.test(key))
    return key.replace(/folders?$/, dict.get('folders'))
  if (/^FIG\. /.test(key)) return dict.get('FIG.') + ' ' + key.slice(5)
  if (key.startsWith('Keeper challenge · '))
    return key
      .replace('Keeper challenge', dict.get('Keeper challenge'))
      .replace('goals', dict.get('goals'))
  if (key.startsWith('Shot '))
    return key
      .replace('Shot', dict.get('Shot'))
      .replace('Pick a corner', dict.get('Pick a corner'))
  if (key.startsWith('Finished in '))
    return key.replace('Finished in', dict.get('Finished in'))
  if (key.startsWith('Swim '))
    return key.replace('Swim ', dict.get('Swim') + ' ')
  const segments = key.split(' · ')
  if (segments.length > 1)
    return segments.map((part) => dict.get(part) || part).join(' · ')
  return value
}

// Reuse the source string even after a switch. Text nodes remain in place,
// preserving the dialog controls, Three scene, media and focus.
function translate(node, attribute = '') {
  const value = attribute ? node.getAttribute(attribute) : node.data
  if (!value || !value.trim()) return
  let records = originals.get(node)
  const previous = records?.get(attribute)
  const source = previous?.output === value ? previous.source : value
  const replacement = t(source)
  const output =
    replacement === source
      ? source
      : source.replace(source.trim(), () => replacement)
  if (output === value) return
  if (!records) originals.set(node, (records = new Map()))
  records.set(attribute, { source, output })
  if (attribute) node.setAttribute(attribute, output)
  else node.data = output
}
function scan(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement?.id !== 'typewriter') translate(node)
    return
  }
  if (
    node.nodeType !== Node.ELEMENT_NODE ||
    node.matches(
      'script,style,svg,pre,code,.locale-select,#cosmos,#typewriter,#transit',
    )
  )
    return
  for (const attr of attrs) if (node.hasAttribute(attr)) translate(node, attr)
  for (let child = node.firstChild; child; child = child.nextSibling)
    scan(child)
}
const observer = new MutationObserver((records) => {
  if (!current) return
  observer.disconnect()
  for (const record of records) {
    if (
      !record.target.isConnected ||
      record.target.closest?.(
        '#typewriter, #clock b, .stats b, #transit, .locale-select, time',
      )
    )
      continue
    if (record.attributeName) translate(record.target, record.attributeName)
    else if (record.type === 'characterData') scan(record.target)
    else for (const node of record.addedNodes) if (node.isConnected) scan(node)
  }
  watch()
})
function watch() {
  if (current)
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: attrs,
    })
}
function switchTo(language) {
  observer.disconnect()
  current = Math.max(0, languages.indexOf(language))
  root.lang = languages[current]
  root.dir = current === 2 ? 'rtl' : 'ltr'
  for (const control of document.querySelectorAll('.locale-select')) {
    control.querySelector('span').textContent = labels[current]
    const select = control.querySelector('select')
    select.value = root.lang
    select.ariaLabel = ['Language', 'Langue', 'اللغة'][current]
  }
  scan(document.body)
  document.querySelector('#typewriter').textContent = t('scalable platforms')
  watch()
}
function control(parent) {
  if (!parent || parent.querySelector('.locale-select')) return
  const label = document.createElement('label')
  label.className = 'locale-select'
  label.dir = 'ltr'
  label.innerHTML =
    '<span aria-hidden="true"></span><select>' +
    languages
      .map(
        (lang, i) =>
          '<option lang="' +
          lang +
          '" value="' +
          lang +
          '">' +
          names[i] +
          '</option>',
      )
      .join('') +
    '</select>'
  const select = label.querySelector('select')
  select.onkeydown = (e) => e.stopPropagation()
  select.onchange = () => {
    switchTo(select.value)
    try {
      localStorage.setItem('portfolio-lang', root.lang)
    } catch {}
    select.blur()
  }
  parent.append(label)
}
control(document.querySelector('.settings'))
let saved
try {
  saved = localStorage.getItem('portfolio-lang')
} catch {}
switchTo(saved || 'en')
const townObserver = new MutationObserver(() => {
  const bar = document.querySelector('#explorer .gamebar')
  if (bar) {
    townObserver.disconnect()
    control(bar)
    switchTo(root.lang)
  }
})
townObserver.observe(document.body, { childList: true })
