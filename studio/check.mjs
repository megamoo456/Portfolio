import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: {width: 1440, height: 900} })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('http://portfolio.test/**', route => {
    const path = new URL(route.request().url()).pathname
    return route.fulfill({ path: 'dist' + (path === '/' ? '/index.html' : path) })
  })
  await page.goto('http://portfolio.test/')
  await page.waitForSelector('canvas')
  await page.locator('.spot[data-page="work"]').click()
  assert.equal(await page.locator('details').count(), 14)
  for (const entry of await page.locator('details').all()) {
    if (!await entry.evaluate(el => el.open)) await entry.locator('summary').click()
    const image = entry.locator('img')
    if (await image.count()) {
      await image.scrollIntoViewIfNeeded()
      await image.evaluate(img => img.decode())
    }
  }
  await page.keyboard.press('Escape')
  const region = {clip:{x:1030, y:611, width:90, height:96}}
  await page.mouse.move(1072,658)
  const before = await page.screenshot(region)
  await page.mouse.click(1072,658)
  await page.waitForTimeout(200)
  assert(!before.equals(await page.screenshot(region)), 'Basketball did not move')
  await page.mouse.click(989,342)
  assert(await page.locator('body.night').count(), 'Lamp did not turn on')
  await page.locator('#light').click()
  const spot = page.locator('.spot[data-page="about"]')
  const x = (await spot.boundingBox()).x
  await page.mouse.move(808,609)
  await page.mouse.down()
  await page.mouse.move(982,609,{steps:6})
  await page.mouse.up()
  await page.waitForTimeout(450)
  assert(Math.abs((await spot.boundingBox()).x-x)>10, 'Drag did not rotate')
  await page.setViewportSize({ width: 390, height: 844 })
  await spot.click()
  assert.match(await page.locator('article h2').innerText(), /Amin/)
  await page.keyboard.press('Escape')
  await page.locator('.talk').click()
  assert.equal(await page.locator('article a').count(), 1)
  await page.keyboard.press('Escape')
  await page.route('**/office.glb', route => route.abort())
  await page.reload()
  await page.waitForSelector('#drag', {state:'hidden'})
  await page.locator('.fallback').evaluate(img=>img.decode())
  await page.locator('.cta').click()
  assert(await page.locator('dialog').isVisible())
  assert.deepEqual(errors,[])
  console.log('Archive, media, ball, lamp, camera, mobile panels and fallback passed.')
} finally {
  await browser.close()
}
