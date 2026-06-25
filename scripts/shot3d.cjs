const { chromium } = require('playwright-core')

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const URL = 'http://localhost:5199/'
const OUT = process.argv[2] || 'C:/Users/Minh/Downloads/gis (1)/gis/scripts/shot3d.png'

;(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true })
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 })
  page.on('pageerror', (e) => console.log('PAGEERR:', e.message))
  await page.goto(URL, { waitUntil: 'networkidle' })
  await page.waitForTimeout(3500) // map + tiles

  // Enter Bắc Ninh if still on overview
  const xem3d = page.getByText('Xem 3D', { exact: true })
  if ((await xem3d.count()) === 0) {
    const bn = page.getByText(/Bắc Ninh/).first()
    await bn.click({ timeout: 5000 }).catch(() => console.log('marker click failed'))
    await page.waitForTimeout(2500)
  }
  await page.getByText('Xem 3D', { exact: true }).first().click({ timeout: 8000 })
  await page.waitForSelector('canvas', { timeout: 8000 })
  await page.waitForTimeout(4500) // HDR env + textures + AO settle

  await page.screenshot({ path: OUT })
  console.log('OK ->', OUT)
  await browser.close()
})().catch((e) => {
  console.error('FAIL:', e.message)
  process.exit(1)
})
