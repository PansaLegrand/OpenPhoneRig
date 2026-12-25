import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createRig } from '../src/server.js'
import { startSimulator } from '../src/simulator.js'

const deviceToken = 'x'.repeat(48)
const operatorToken = 'y'.repeat(48)

async function run(page, demo, verify) {
  const rig = createRig({ demo, deviceToken, operatorToken })
  const port = await rig.listen()
  const stop = startSimulator('ws://127.0.0.1:' + port + '/device', deviceToken)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  try {
    await page.goto('http://127.0.0.1:' + port)
    await verify()
    expect(errors).toEqual([])
  } finally {
    stop()
    await rig.close()
  }
}

test('demo captures fresh JPEG, rotates, enlarges and downloads unchanged bytes', async ({ page }) => {
  await run(page, true, async () => {
    await expect(page.locator('#number')).toHaveText('#0001')
    await expect(page.locator('#resolution')).toHaveText('1600 × 1200')
    const original = await page.locator('#frame').getAttribute('src')
    const response = page.waitForResponse(res => res.url().endsWith('/api/capture'))
    await page.getByRole('button', { name: /Capture frame/ }).click()
    const jpeg = await (await response).body()
    await expect(page.locator('#number')).toHaveText('#0002')
    await expect(page.locator('#frame')).not.toHaveAttribute('src', original)
    await page.getByText('Rotate', { exact: true }).click()
    await expect(page.locator('#frame')).toHaveCSS('transform', 'matrix(0, 1, -1, 0, 0, 0)')
    await page.getByRole('button', { name: 'Expand preview' }).click()
    await expect(page.locator('#viewport')).toHaveClass('zoom')
    await page.keyboard.press('Escape')
    await expect(page.locator('#viewport')).not.toHaveClass('zoom')
    const file = page.waitForEvent('download')
    await page.getByText('Download', { exact: true }).click()
    const downloaded = await file
    expect(downloaded.suggestedFilename()).toMatch(/^OpenPhoneRig-\d+\.jpg$/)
    expect((await readFile(await downloaded.path())).equals(jpeg)).toBe(true)
  })
})

test('mobile language persists, guide opens in Chinese and fits the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await run(page, true, async () => {
    await page.getByText('中文', { exact: true }).click()
    await page.reload()
    await expect(page.locator('h1')).toHaveText('相机控制台')
    await expect(page.locator('#number')).toHaveText('#0001')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    await page.keyboard.press('Space')
    await expect(page.locator('#number')).toHaveText('#0002')
    const newTab = page.waitForEvent('popup')
    await page.getByRole('link', { name: '快速指南' }).click()
    const guide = await newTab
    await guide.setViewportSize({ width: 375, height: 812 })
    await expect(guide.locator('h1:visible')).toContainText('手机')
    expect(await guide.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    await guide.close()
  })
})

test('real mode requires operator auth and waits for a manual capture', async ({ page }) => {
  let captures = 0
  page.on('request', req => { if (req.url().endsWith('/api/capture')) captures++ })
  await run(page, false, async () => {
    await expect(page.locator('#status')).toHaveText('Locked')
    await page.locator('#token').fill(deviceToken)
    await page.locator('#pair button').click()
    await expect(page.locator('#error')).toContainText('Check the operator token')
    await page.locator('#token').fill(operatorToken)
    await page.locator('#pair button').click()
    await expect(page.locator('#status')).toHaveText('Device online')
    expect(captures).toBe(0)
    await page.locator('#capture').click()
    await expect(page.locator('#number')).toHaveText('#0001')
    expect(captures).toBe(1)
    await page.reload()
    await expect(page.locator('#status')).toHaveText('Locked')
  })
})
