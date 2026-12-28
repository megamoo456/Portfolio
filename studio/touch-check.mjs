import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
})
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text().slice(0, 200))
})
page.on('pageerror', (e) => {
  console.error(e.message)
  errors.push(e.message)
})
page.setDefaultTimeout(14000)
const cdp = await page.context().newCDPSession(page)
async function touch(type, ...points) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touch' + type,
    touchPoints: points.map(([x, y], id) => ({ x, y, id })),
  })
}
const wait = (ms) => page.waitForTimeout(ms)
const tap = (s) => page.locator(s).tap()
const ready = (s) => page.waitForSelector(s)
const shot = async (name) => {
  if (process.env.CAPTURE)
    await page.screenshot({
      path: '.local/touch-' + name + '.jpg',
      quality: 90,
      scale: 'css',
    })
}
const position = () =>
  page
    .locator('#you')
    .evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)])
async function visit(name) {
  await tap('#mapToggle')
  await tap('.place[data-stop="' + name + '"]')
  await tap('#near:not([hidden])')
}
try {
  if (!process.env.LIVE)
    await page.route('https://touch.test/**', (r) => {
      const path = new URL(r.request().url()).pathname
      return r.fulfill({ path: 'dist' + (path === '/' ? '/index.html' : path) })
    })
  await page.goto(process.env.LIVE || 'https://touch.test/')
  await ready('#room canvas')
  if (process.env.DEBUG_TOUCH) {
    page.on('console', (m) => console.log(m.text().slice(0, 140)))
    await page.evaluate(() => {
      for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click'])
        document.addEventListener(
          type,
          (e) =>
            console.log(
              type,
              e.target.tagName,
              e.target.closest('button')?.outerHTML?.slice(0, 55),
              e.clientX,
              e.clientY,
            ),
          true,
        )
    })
  }
  await wait(1300)
  await shot('room')
  const room = page.locator('#room')
  await touch('Start', [234, 660])
  await touch('Move', [242, 663])
  await touch('End')
  await wait(1400)
  await shot('ball')
  assert.equal(await room.getAttribute('data-last-object'), 'ball')
  await tap('#help')
  await page.selectOption('#motion', 'reduce')
  await page.selectOption('#motion', 'full')
  await tap('#actions button:nth-child(2)')
  await wait(400)
  assert.equal(await room.getAttribute('data-last-object'), 'chair')
  await tap('#sound')
  assert.equal(
    await page.getAttribute('#sound', 'aria-label'),
    'Turn sound off',
  )
  await wait(1600)
  await shot('music')
  await tap('#sound')
  await tap('#light')
  await ready('body.night')
  await tap('#light')
  const anchor = page.locator('.spot[data-page=work]')
  const initial = (await anchor.boundingBox()).x
  await touch('Start', [95, 602])
  await touch('Move', [210, 605])
  await touch('End')
  await wait(600)
  assert(Math.abs((await anchor.boundingBox()).x - initial) > 8)
  await touch('Start', [210, 605])
  await touch('Move', [95, 602])
  await touch('End')
  await wait(550)
  for (const id of ['work', 'about', 'contact']) {
    await tap('.spot[data-page=' + id + ']')
    await ready('dialog[open][data-section=' + id + ']')
    await tap('#close')
    await wait(550)
  }
  await touch('Start', [108, 620])
  await touch('Move', [111, 520])
  await touch('End')
  await ready('#explorer.visible')
  await wait(1400)
  await shot('town')
  const start = await position()
  // Street above the raised train pin.
  assert(await page.evaluate(() => document.elementFromPoint(222, 333)?.tagName === 'CANVAS'))
  await page.touchscreen.tap(222, 333)
  await wait(1250)
  const after = await position()
  console.log('tap walk', start, after)
  assert(Math.hypot(after[0] - start[0], after[1] - start[1]) > 0.25)
  const pad = await page.locator('#stick').boundingBox()
  const x = pad.x + pad.width / 2,
    y = pad.y + pad.height / 2
  await touch('Start', [x, y])
  await touch('Move', [x + 12, y + 48])
  await wait(1100)
  await touch('End')
  const moved = await position()
  console.log('stick', moved)
  assert(moved[1] > after[1] + 0.3)
  await touch('Start', [135, 420], [255, 420])
  await touch('Move', [100, 420], [290, 420])
  await touch('End')
  await wait(440)
  await shot('zoom')
  await visit('about')
  await tap('#stepAway')
  await visit('about')
  await tap('#drink')
  await tap('#postcard')
  await ready('#stamps')
  await tap('#close')
  for (const [stop, control] of [
    ['career', '#nextRole'],
    ['tools', '#chapter-1'],
    ['contact', 'details summary'],
    ['fortress', '[data-year="1"]'],
    ['marina', '[data-rig="0"]'],
  ]) {
    await visit(stop)
    await tap(control)
    if (stop === 'marina') {
      for (const btn of (await page.locator('[data-rig]').all()).slice(1))
        await btn.tap()
      await ready('#rig.sailing')
    }
    await tap('#close')
  }
  await tap('#sunset')
  assert.equal(await page.getAttribute('#sunset', 'aria-pressed'), 'true')
  await visit('train')
  await ready('#rideNext')
  assert(!(await page.isVisible('#stick')))
  await tap('#rideNext')
  await tap('#rideBrake')
  await shot('train')
  await tap('#rideStop')
  await visit('scooter')
  await ready('#rideStop')
  const parked = await position()
  await touch('Start', [x, y])
  await touch('Move', [x, y + 48])
  await wait(1200)
  await touch('End')
  assert.notDeepEqual(await position(), parked)
  await shot('scooter')
  await tap('#rideBrake')
  await tap('#rideStop')
  await tap('#sunset')
  await visit('museum')
  await tap('[data-case="2"]')
  await tap('#advanceStep')
  await shot('museum')
  await tap('#close')
  await visit('arcade')
  const answer = () =>
    page
      .locator('#arcadeGrid.quizChoices button')
      .filter({ hasText: /GLB|JavaScript|Mediterranean|WebSockets/ })
      .tap()
  const tile = (i) => page.locator('#arcadeGrid.tacticalTiles button').nth(i).tap()
  await answer()
  await tile(11)
  await tile(12)
  await answer()
  await tile(13)
  await tile(14)
  await tile(4)
  await page.getByText(/You won the duel/).waitFor()
  await tap('#restartRound')
  await tap('[data-game="memory"]')
  await tap('.memoryTiles button:first-child')
  await ready('.memoryTiles [data-face]')
  await tap('.memoryTiles button:nth-child(2)')
  await shot('arcade')
  await tap('#close')
  await visit('cinema')
  await tap('[data-reel="mythos"]')
  await tap('#beachScreen')
  await ready('.showing-film')
  await tap('#replayFilm')
  await shot('beach')
  await tap('#leaveFilm')
  console.log('Golden hour, transit, museum, arcade and cinema passed')
  await visit('talentoo')
  await tap('#playFootball')
  await tap('[data-kick="-1"]')
  await page.waitForFunction(() =>
    document.querySelector('#penalty span').textContent.includes('Shot 2'),
  )
  await shot('keeper')
  await tap('#leavePitch')
  await visit('race')
  await tap('#startRace')
  await touch('Start', [x, y])
  await touch('Move', [x, y - 58])
  await page.waitForFunction(
    () => document.querySelector('#clock progress').value > 1,
  )
  await shot('swim')
  if (process.env.RACE) {
    await page.waitForSelector('#startRace', { timeout: 120000 })
    await touch('End')
    await shot('finish')
    await tap('#startRace')
  } else await touch('End')
  await tap('#quitSwim')
  await page.setViewportSize({ width: 844, height: 390 })
  await wait(650)
  await shot('wide')
  for (const lang of ['ar', 'fr', 'en']) {
    await page.selectOption('#explorer select', lang)
    await ready('html[lang="' + lang + '"]')
    await tap('#mapToggle')
    await shot('map-' + lang)
    await tap('#mapToggle')
  }
  await visit('work')
  await ready('.file-preview')
  await tap('#close')
  await tap('#goHome')
  assert.deepEqual(errors, [])
  console.log('Touch controls, café, football, swimming and landscape passed')
} catch (e) {
  await shot('error')
  throw e
} finally {
  await browser.close()
}
