import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const demo = process.env.DEMO_URL || pathToFileURL('dist/index.html').href

for (const [lang, width] of [['en', 1280], ['zh', 375]]) {
  test('standalone demo works without hardware, permissions or a server in ' + lang, async ({ page }) => {
    const errors = []
    const connections = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text()) })
    page.on('request', req => { if (['fetch', 'xhr'].includes(req.resourceType())) connections.push(req.url()) })
    page.on('websocket', socket => connections.push(socket.url()))
    await page.setViewportSize({ width, height: 840 })
    await page.goto(demo + '#lang=' + lang)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('form, input')).toHaveCount(0)
    await expect(page.locator('#frame')).toHaveAttribute('alt', /101$/)
    await expect(page.locator('#latency')).toHaveText('101')
    await expect(page.locator('#status')).toHaveText(lang === 'zh' ? '演示就绪' : 'Demo ready')
    await page.locator('#capture').click()
    await expect(page.locator('#latency')).toHaveText('202')
    await expect(page.locator('#frame')).toHaveAttribute('alt', /202$/)
    await page.locator('#rotateBtn').click()
    const file = page.waitForEvent('download')
    await page.locator('#download').click()
    const bytes = await readFile(await (await file).path())
    const photo = await sharp(bytes).metadata()
    expect([photo.format, photo.width, photo.height]).toEqual(['jpeg', 1600, 1200])
    await page.locator('#capture').click()
    await expect(page.locator('#latency')).toHaveText('101')
    await expect(page.getByRole('link')).toHaveAttribute('href', /github.com\/PansaLegrand\/OpenPhoneRig/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    expect(connections).toEqual([])
    expect(errors).toEqual([])
  })
}
