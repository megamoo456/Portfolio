import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const pdf = '/Amin-Ben-Cheikh-CV.pdf'
const server = createServer(async (req, res) => {
  if (req.url !== pdf) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/pdf' })
  res.end(await readFile('dist' + pdf))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route(origin + '/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === pdf) return route.continue()
    return route.fulfill({
      path: 'dist' + (path === '/' ? '/index.html' : path),
    })
  })
  await page.goto(origin + '/')
  await page.waitForSelector('canvas')
  await page.locator('.spot[data-page="work"]').click()
  await page.waitForSelector('dialog[open]')
  assert.equal(await page.locator('[data-project]').count(), 19)
  for (const entry of await page.locator('[data-project]').all()) {
    await entry.click()
    for (const step of await page.locator('.steps button').all()) {
      await step.click()
      const image = page.locator('.file-preview img')
      if (await image.count()) await image.evaluate((img) => img.decode())
    }
    for (const image of await page.locator('.file-preview img').all()) {
      await image.scrollIntoViewIfNeeded()
      await image.evaluate((img) => img.decode())
    }
  }
  await page.fill('#filterProjects', 'Mythos')
  assert.equal(await page.locator('[data-project]:visible').count(), 1)
  assert.equal(
    await page.locator('.visit').getAttribute('href'),
    'https://mythos-arena.onrender.com/',
  )
  await page.click('[data-step="1"]')
  await page.click('.enlarge')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.zoom-image', { state: 'detached' })
  await page.fill('#filterProjects', 'xyz123')
  await page.click('#clearFilter')
  assert.equal(await page.locator('[data-project]:visible').count(), 19)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1100)
  const region = { clip: { x: 1030, y: 611, width: 90, height: 96 } }
  await page.mouse.move(1072, 658)
  const before = await page.screenshot(region)
  await page.mouse.click(1072, 658)
  await page.waitForTimeout(200)
  assert(
    !before.equals(await page.screenshot(region)),
    'Basketball did not move',
  )
  await page.mouse.click(989, 342)
  assert(await page.locator('body.night').count(), 'Lamp did not turn on')
  await page.locator('#light').click()
  const spot = page.locator('.spot[data-page="about"]')
  const x = (await spot.boundingBox()).x
  await page.mouse.move(808, 609)
  await page.mouse.down()
  await page.mouse.move(982, 609, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(450)
  assert(Math.abs((await spot.boundingBox()).x - x) > 10, 'Drag did not rotate')
  await page.setViewportSize({ width: 390, height: 844 })
  await spot.click()
  assert.match(await page.locator('article h2').innerText(), /Amin/)
  await page.keyboard.press('Escape')
  await page.locator('.talk').click()
  await page.waitForSelector('article a')
  assert.equal(await page.locator('article a').count(), 4)
  const [cv] = await Promise.all([
    page.waitForEvent('download'),
    page.click('.cv-download'),
  ])
  assert.equal(cv.suggestedFilename(), 'Amin-Ben-Cheikh-CV.pdf')
  assert.equal(await cv.failure(), null)
  assert.deepEqual(
    await readFile(await cv.path()),
    await readFile('public/Amin-Ben-Cheikh-CV.pdf'),
  )
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.wheel(0, 190)
  await page.waitForSelector('#explorer.visible')
  assert.equal(await page.locator('.dot').count(), 15)
  // The old café spawn was 0.02 units inside the table collider.
  for (const action of ['stepAway', 'readMenu', 'drink']) {
    await page.keyboard.press('m')
    await page.click('.place[data-stop="about"]')
    await page.waitForSelector('#near:not([hidden])')
    await page.keyboard.press('e')
    await page.click('#' + action)
    if (action !== 'stepAway') {
      await page.waitForSelector('#sipCoffee')
      await page.keyboard.press('Escape')
    }
    const start = await page
      .locator('#you')
      .evaluate((el) => parseFloat(el.style.top))
    assert(
      Math.abs(start - 76.578125) < 0.1,
      'Café exit did not reach safe ground',
    )
    await page.keyboard.down('s')
    await page.waitForFunction(
      (y) => parseFloat(document.querySelector('#you').style.top) > y + 0.45,
      start,
      { timeout: 5000 },
    )
    await page.keyboard.up('s')
  }
  await page.click('#sunset')
  assert.equal(await page.getAttribute('#sunset', 'aria-pressed'), 'true')
  for (const id of ['train', 'scooter', 'museum', 'arcade', 'cinema']) {
    await page.click('#mapToggle')
    await page.click('.place[data-stop="' + id + '"]')
    await page.click('#near:not([hidden])')
    if (id === 'train' || id === 'scooter') {
      if (id === 'train') await page.click('#rideNext')
      await page.click('#rideStop')
    } else if (id === 'cinema') {
      await page.click('#beachScreen')
      await page.waitForSelector('.showing-film')
      await page.click('#leaveFilm')
    } else {
      await page.click(
        id === 'museum' ? '#advanceStep' : '[data-game="memory"]',
      )
      await page.keyboard.press('Escape')
    }
  }
  await page.selectOption('#explorer select', 'ar')
  assert.equal(await page.getAttribute('html', 'dir'), 'rtl')
  await page.selectOption('#explorer select', 'fr')
  assert.equal(await page.getAttribute('html', 'lang'), 'fr')
  await page.selectOption('#explorer select', 'en')
  await page.click('#sunset')
  for (const [stop, title] of [
    ['career', 'Professional experience'],
    ['tools', 'Tools of the trade'],
    ['fortress', 'Through the telescope'],
    ['marina', 'Rig a windsurfer'],
    ['talentoo', 'Talentoo'],
    ['race', 'Mansoura → Petit Paris'],
  ]) {
    await page.keyboard.press('m')
    await page.locator(`.place[data-stop="${stop}"]`).click()
    await page.waitForSelector('#near:not([hidden])')
    await page.keyboard.press('e')
    await page.waitForSelector('article h2')
    assert.equal(await page.locator('article h2').textContent(), title)
    if (stop === 'career') {
      await page.click('#nextRole')
      assert.match(
        await page.locator('.role-stop:visible').innerText(),
        /Innovation/,
      )
    }
    if (stop === 'marina') {
      for (const button of await page.locator('[data-rig]').all())
        await button.click()
      assert(await page.locator('#rig.sailing').count())
    }
    if (stop === 'talentoo') {
      await page.locator('video').evaluate((video) => video.play())
    }
    if (stop !== 'race') await page.keyboard.press('Escape')
  }
  await page.locator('#startRace').click()
  await page.keyboard.down('z')
  await page.waitForSelector('#clock progress[value]:not([value="0"])')
  await page.keyboard.up('z')
  await page.locator('#quitSwim').click()
  await page.locator('#goHome').click()
  await page.route('**/office.glb', (route) => route.abort())
  await page.reload()
  await page.waitForSelector('#drag', { state: 'hidden' })
  await page.locator('.fallback').evaluate((img) => img.decode())
  await page.locator('.cta').click()
  assert(await page.locator('dialog').isVisible())
  assert.deepEqual(errors, [])
  console.log(
    'Archive, media, office physics, mobile panels, teleport, swim, tour and fallback passed.',
  )
} finally {
  server.close()
  await browser.close()
}
