// Run against an isolated local copy of the standalone development server.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const url = new URL(process.env.FARM_LOCAL_URL || 'http://localhost:5173/')
assert.ok(
  ['localhost', '127.0.0.1'].includes(url.hostname),
  'Bu test yalnız yerel geliştirme sunucusunda çalışır.',
)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true })
try {
  for (const [width, height] of [
    [1363, 936],
    [390, 844],
    [844, 390],
    [320, 480],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 900 })
    const page = await context.newPage(),
      errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    const command = (s) => page.locator('[data-do="' + s + '"]').first()
    await page.goto(url.href)
    await page.locator('#splash').waitFor({ state: 'hidden' })
    await command('skip').click()
    assert.equal(await page.locator('#dock >button').count(), 8)
    assert.ok(await page.locator('#dock').evaluate((b) => b.scrollWidth <= b.clientWidth + 2))
    await command('plus').click()
    await command('minus').click()
    await command('center').click()
    await command('shop:seed').click()
    assert.equal(await page.locator('.card').count(), 30)
    await page.locator('#query').fill('Çilek')
    assert.ok((await page.locator('.card').count()) > 0)
    await command('close').click()
    await command('tool:plow').click()
    const z =
      width < 560
        ? Math.min(0.52, Math.max(0.32, width / 1050))
        : Math.min(1.18, Math.max(0.38, Math.min(width / 1420, height / 870)))
    const x = width / 2 + (64 - (width < 560 ? 33 : 0)) * z,
      y = height / 2 + (128 - 315) * z
    // Grid cell (2,1) touches the white fence edge but has no occupant.
    await page.mouse.click(x, y)
    await command('commit').click()
    await page.waitForFunction(() => document.querySelector('.money')?.textContent === '999')
    await page.reload()
    await page.waitForFunction(() => document.querySelector('.money')?.textContent === '999')
    assert.deepEqual(errors, [])
    console.log(width, height, 'OK')
    await context.close()
  }
} finally {
  await browser.close()
}
