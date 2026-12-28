import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await b.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 350))
})
page.setDefaultTimeout(12000)
const tap = (s) => page.locator(s).tap()
const wait = (ms) => page.waitForTimeout(ms)
const shot = async (n) => {
  await wait(430)
  if (process.env.CAPTURE)
    await page.screenshot({
      path: '.local/six-' + n + '.jpg',
      scale: 'css',
      quality: 88,
    })
}
const choose = async (n) =>
  page.locator('#travelGuide .guideList button').nth(n).tap()
const guide = async (n) => {
  await tap('#guide6')
  await choose(n)
}
const toolbar = async (n) => page.locator('.tools6 button').nth(n).tap()
const leave = () => tap('.top6 button:first-child')
try {
  if (!process.env.LIVE)
    await page.route('https://summer.test/**', (r) =>
      r.fulfill({
        path:
          'dist' +
          (new URL(r.request().url()).pathname === '/'
            ? '/index.html'
            : new URL(r.request().url()).pathname),
      }),
    )
  await page.goto(process.env.LIVE || 'https://summer.test/')
  await page.waitForSelector('#room canvas')
  await wait(1150)
  await shot('home')
  await tap('#sound')
  await tap('.reach')
  await page.waitForSelector('#aminos')
  await shot('quick')
  await tap('#close')
  await tap('#scroll')
  await page.waitForSelector('#guide6')
  await wait(1900)
  await shot('town')
  await tap('#guide6')
  await shot('guide')
  await choose(0)
  for (let i = 0; i < 7; i++) {
    if (i) await guide(0)
    await choose(i)
    await page.waitForSelector('.tools6 button')
    await wait(890)
    await shot('room' + i)
    if (i === 1) {
      await toolbar(1)
      await page.waitForSelector('#aminos')
      await shot('os')
      await tap('#close')
    }
    if (i === 2) {
      await toolbar(1)
      await wait(1200)
    }
    if (i === 3) {
      await toolbar(1)
      await page.getByText('UI', { exact: true }).tap()
      await toolbar(1)
      await toolbar(2)
      await shot('stack')
    }
    if (i === 4) {
      await toolbar(1)
      await page.fill('#summerView textarea', 'A note')
      await tap('#summerView form button[type=submit]')
      await tap('#summerView form button[type=button]')
    }
    if (i === 5) {
      await toolbar(0)
      await wait(1300)
      await shot('film')
      await toolbar(1)
    }
    await leave()
    console.log('interior', i)
  }
  await guide(2)
  await wait(750)
  await shot('photo')
  const download = page.waitForEvent('download')
  await toolbar(6)
  assert.equal((await download).suggestedFilename(), 'kelibia.jpg')
  await leave()
  await guide(4)
  await choose(0)
  await tap('#chat6')
  await shot('local')
  await tap('#travelGuide .guideHead button:last-child')
  await guide(3)
  await shot('passport')
  assert((await page.locator('.inked').count()) >= 4)
  await tap('#travelGuide .guideHead button:last-child')
  await guide(6)
  await choose(3)
  await wait(680)
  await shot('rain')
  await guide(5)
  await choose(6)
  await wait(1350)
  await guide(6)
  await choose(4)
  await wait(840)
  await shot('fireworks')
  await guide(5)
  await choose(8)
  await guide(2)
  await toolbar(5)
  await shot('pose')
  await leave()
  await guide(1)
  await page.waitForSelector('#summerGames[open]')
  await shot('games')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.selectOption('#explorer select', 'ar')
  await guide(0)
  await choose(2)
  await wait(660)
  await shot('wide')
  await leave()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.selectOption('#explorer select', 'fr')
  await tap('#guide6')
  await shot('small')
  await tap('#travelGuide .guideHead button:last-child')
  await tap('#goHome')
  await wait(900)
  await shot('fr')
  await page.reload()
  assert(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('kelibia-summer')).includes('engineer'),
    ),
  )
  assert.deepEqual(errors, [])
  console.log('Summer integration passed')
} catch (e) {
  await shot('error')
  throw e
} finally {
  await b.close()
}
