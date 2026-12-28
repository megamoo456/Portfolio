export const L = (en, fr, ar) =>
  ({ en, fr, ar })[document.documentElement.lang] || en
let saved = []
try {
  saved = JSON.parse(localStorage.getItem('kelibia-summer') || '[]')
} catch {}
export const logbook = new Set(Array.isArray(saved) ? saved : [])
export function collect(key) {
  if (logbook.has(key)) return
  logbook.add(key)
  try {
    localStorage.setItem('kelibia-summer', JSON.stringify([...logbook]))
  } catch {}
}
document.addEventListener('os-project', (e) =>
  collect('project:' + e.detail.title),
)
window.addEventListener('summer-win', (e) => collect('game:' + e.detail.id))
export function badges() {
  const count = (prefix) =>
    [...logbook].filter((x) => x.startsWith(prefix)).length
  return [
    [
      '01',
      L('First day in Kélibia', 'Arrivée à Kélibia', 'أول يوم في قليبية'),
      'town',
    ],
    ['02', L('Sip a coffee', 'Boire un café', 'اشرب قهوة'), 'coffee'],
    [
      '03',
      L('Explore five projects', 'Voir cinq projets', 'اكتشف خمسة مشاريع'),
      count('project:') >= 5,
    ],
    ['04', L('Build a stack', 'Assembler la pile', 'ركّب التقنيات'), 'engineer'],
    ['05', L('Finish the swim', 'Finir la nage', 'أكمل السباحة'), 'swimmer'],
    ['06', L('Night owl', 'Oiseau de nuit', 'جولة ليلية'), 'night'],
    [
      '07',
      L('Meet all five locals', 'Rencontrer cinq habitants', 'قابل خمسة سكان'),
      count('friend:') >= 5,
    ],
    [
      '08',
      L(
        'Find three hidden shells',
        'Trouver trois coquillages',
        'اجمع ثلاث صدفات',
      ),
      count('secret:') >= 3,
    ],
    [
      '09',
      L('Win six games', 'Gagner six jeux', 'اربح ست ألعاب'),
      count('game:') >= 6,
    ],
    ['10', L('Take a postcard', 'Créer une carte', 'التقط بطاقة'), 'photo'],
  ].map(([code, title, key]) => ({
    code,
    title,
    done: key === true || logbook.has(key),
  }))
}
export const rooms = () => ({
  studio: L('Home office', 'Bureau', 'المكتب'),
  work: L('Project studio', 'Studio de projets', 'استوديو المشاريع'),
  about: L('Café', 'Café', 'المقهى'),
  tools: L('Workshop', 'Atelier', 'الورشة'),
  contact: L('Post office', 'Poste', 'البريد'),
  cinema: L('Cinema', 'Cinéma', 'السينما'),
  museum: L('Engineering museum', 'Musée technique', 'المتحف التقني'),
})
