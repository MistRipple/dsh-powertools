import assert from 'node:assert/strict'
import { access, mkdtemp, mkdir, readdir, readFile, writeFile, realpath, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import { setTimeout } from 'node:timers/promises'
import { constants as zlibConstants, zstdCompressSync, zstdDecompressSync } from 'node:zlib'

const cli = process.argv[2]
const expectedVersion = process.argv[3]
const desktop = process.env.DSH_DESKTOP_APP
const enhanceOnly = process.env.DSH_SMOKE_ENHANCE_ONLY === '1'
const sessionsOnly = process.env.DSH_SMOKE_SESSIONS_ONLY === '1'
const dashboardsOnly = process.env.DSH_SMOKE_DASHBOARDS_ONLY === '1'
const contextOnly = process.env.DSH_SMOKE_CONTEXT_ONLY === '1'
const teamOnly = process.env.DSH_SMOKE_TEAM_ONLY === '1'
const skillDiffOnly = process.env.DSH_SMOKE_SKILL_DIFF_ONLY === '1'
const projectsOnly = process.env.DSH_SMOKE_PROJECTS_ONLY === '1'
const screenDirectory = process.env.DSH_SMOKE_SCREENSHOTS
const playwright = process.env.DSH_PLAYWRIGHT_MODULE ?? 'playwright-core'
assert(cli && expectedVersion, 'Usage: node tests/smoke.mjs <DSH cli .mjs> <version>')
const { chromium } = await import(playwright)
const repo = fileURLToPath(new URL('../', import.meta.url))
const manifest = JSON.parse(await readFile(path.join(repo, 'package.json'), 'utf8'))
const root = await realpath(await mkdtemp(path.join(tmpdir(), 'dsh-powertools-smoke-')))
const home = path.join(root, 'dsh')
const cwd = path.join(root, 'isolated workspace')
const documents = path.join(root, 'Documents')
const sessionWorkspace = path.join(documents, 'deepseek-harness', 'default-workspace')
const imported = path.join(root, 'skill with spaces')
const modelRequests = path.join(root, 'model-requests.jsonl')
const releaseReview = [
  { prompt: '整理支付服务的发布清单，按负责人和风险等级分组。', reply: '发布清单分为接口兼容、数据迁移、灰度监控和回滚演练四组。', inputTokens: 10_496 },
  { prompt: '核对接口兼容性记录，找出会阻断旧版本客户端的变更。', reply: '先复核响应字段和重复提交行为，再由客户端负责人签字。', inputTokens: 14_848,
    tool: { id: 'inspect_inventory', name: 'glob', input: { pattern: '*.txt' }, inputTokens: 13_312 } },
  { prompt: '合并数据迁移的验收记录，标出需要二次核对的账单。', reply: '迁移验收应逐批核对账单数量、金额和重跑结果。', inputTokens: 25_088,
    tool: { id: 'inspect_document', name: 'read', input: { file_path: 'untouched.txt' }, inputTokens: 23_040 } },
  { prompt: '根据灰度监控清单制定告警阈值，标记需要暂停放量的条件。', reply: '按错误率、尾延迟和支付成功率设置暂停条件。', inputTokens: 29_184 },
  { prompt: '汇总回滚演练结果和剩余风险，生成发布评审结论。', reply: '发布前仍需复核旧客户端兼容性，并确认回滚后的账单一致性。', inputTokens: 47_616 },
]
const migrationReview = { prompt: '整理文档迁移计划，列出需要保留的路径和跳转规则。', reply: '逐项登记原路径、目标路径与跳转验证结果。', inputTokens: 11_520 }
const liveReview = { prompt: '运行中打开轨迹，核对实时进度。', reply: '轨迹实时收到回复。', inputTokens: 2048, streamPauseMs: 1500 }
const wideImagePath = `${Array(5).fill('long-directory-'.repeat(10)).join('/')}/wide.png`
const widthReview = {
  prompt: '核对长路径图片的轨迹显示。', reply: '图片读取完成。', inputTokens: 2048,
  tool: { id: 'inspect_width', name: 'read_image', input: { file_path: wideImagePath }, inputTokens: 1024 },
}
// A 320 × 96 PNG exercises the host's 240px-wide preview.
const wideImage = 'iVBORw0KGgoAAAANSUhEUgAAAUAAAABgAQAAAABEMJaFAAAAKElEQVR4nO3KMQ0AAAwDoPqXUpVVsGQC4CZ9iiiKoiiKoiiKoiiKlwGsOfaIM39zpQAAAABJRU5ErkJggg=='
const processes = []
let browser

function start(script, args, env = {}, executable = false) {
  const child = spawn(executable ? script : process.execPath, executable ? args : [script, ...args], { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  processes.push(child)
  let output = ''
  child.stdout.on('data', chunk => { output += chunk })
  child.stderr.on('data', chunk => { output += chunk })
  return { child, output: () => output }
}
async function until(fn, description, timeout = 15000) {
  const end = Date.now() + timeout
  do {
    const value = await fn()
    if (value) return value
    await setTimeout(100)
  } while (Date.now() < end)
  throw new Error(`Timed out: ${description}`)
}
async function command(args, env) {
  const process = start(cli, args, env, Boolean(desktop))
  const [code] = await once(process.child, 'exit')
  assert.equal(code, 0, process.output())
  return process.output()
}
async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return
  child.kill()
  await Promise.race([once(child, 'exit'), setTimeout(3000)])
  if (child.exitCode === null && child.signalCode === null) {
    child.kill('SIGKILL')
    await once(child, 'exit')
  }
}

smoke: try {
  await mkdir(cwd)
  await mkdir(imported)
  await mkdir(sessionWorkspace, { recursive: true })
  await mkdir(path.join(root, 'agents'))
  await writeFile(path.join(sessionWorkspace, 'untouched.txt'), 'keep this workspace file\n')
  await writeFile(path.join(imported, 'SKILL.md'), [
    '---', 'name: powertools-smoke-skill', 'description: Initial fixture', 'custom-fields:', '  preserve: true', '---', '', 'Fixture body', '',
  ].join('\n'))
  await writeFile(path.join(imported, 'resource.txt'), 'keep this resource\n')
  if (contextOnly && !desktop) {
    const fixtureImage = path.join(sessionWorkspace, wideImagePath)
    await mkdir(path.dirname(fixtureImage), { recursive: true })
    await writeFile(fixtureImage, Buffer.from(wideImage, 'base64'))
  }
  const fixtureEnv = contextOnly ? { DSH_FIXTURE_CONTEXT_TURNS: JSON.stringify([...releaseReview, migrationReview, liveReview, widthReview]) } : {}
  const services = start(path.join(repo, 'tests/fixtures/services.mjs'), ['0', modelRequests], fixtureEnv)
  const servicePort = await until(() => services.output().match(/^\d+/)?.[0], 'fixture port')
  const env = { DSH_HOME: home, DSH_AGENTS_HOME: path.join(root, 'agents'), DEEPSEEK_API_KEY: 'powertools-fixture-only', POWERTOOLS_ISOLATED_TEST_KEY: 'powertools-fixture-only', DSH_TELEMETRY_DISABLED: '1' }
  const patch = path.join(root, 'model.yml')
  const fixtureCatalog = contextOnly ? [
    '    models:',
    '      - id: deepseek-flash',
    '        name: DeepSeek-V4.1-Flash',
    '        contextWindow: 131072',
    '        maxTokens: 4096',
    '        inputModalities: [text, image]',
    '',
  ].join('\n') : ''
  const overrides = `- id: llm-deepseek\n  config:\n    baseURL: http://127.0.0.1:${servicePort}\n    apiKeyEnv: POWERTOOLS_ISOLATED_TEST_KEY\n    thinking: disabled\n${fixtureCatalog}- id: session-titles\n  disabled: true\n- id: workspace-controller\n  config:\n    documentsDirectory: ${JSON.stringify(documents)}\n`
  await writeFile(patch, overrides)
  assert.match(await command(['--version'], env), new RegExp(expectedVersion.replaceAll('.', '\\.')))
  const profile = desktop ? 'desktop' : 'web'
  const sourceDependency = `link:${repo}`
  let page
  if (desktop) {
    const executable = path.join(desktop, 'Contents/MacOS/DeepSeek Harness')
    const flags = [`--user-data-dir=${path.join(root, 'electron')}`, '--remote-debugging-port=0', '--lang=zh-CN']
    const warmup = start(executable, flags, env, true)
    await until(() => warmup.output().includes('dsh web:'), 'Desktop isolated profile boot', 30_000)
    await stop(warmup.child)
    const profilePatch = path.join(home, 'profiles', profile, 'cordis.patch.yml')
    const firstUsePatch = (await readFile(profilePatch, 'utf8')).replace(/^\[\][ \t]*$/m, '')
    await writeFile(profilePatch, `${firstUsePatch}\n${overrides}`)
    await command(['plugin', '--profile', profile, 'add', sourceDependency], env)
    const host = start(executable, flags, env, true)
    const debuggerURL = await until(() => host.output().match(/DevTools listening on ws:\/\/(127\.0\.0\.1:\d+)\//)?.[1], 'Desktop test debugger port', 30_000)
    browser = await chromium.connectOverCDP(`http://${debuggerURL}`)
    page = await until(() => browser.contexts()[0]?.pages().find(candidate => candidate.url().startsWith('dsh-app://app/')), 'Desktop main renderer', 30_000)
  } else {
    await command(['plugin', '--profile', profile, 'add', sourceDependency], env)
    const host = start(cli, ['web', '--patch', patch, '--no-open', '--port', '0'], env)
    const url = await until(() => host.output().match(/dsh web: (http[^\s]+)/)?.[1], 'DSH web port', 30_000)
    browser = await chromium.launch({ channel: process.env.DSH_CHROME_CHANNEL ?? 'chrome', headless: true })
    page = await browser.newPage({ locale: 'zh-CN', viewport: { width: 1280, height: 850 } })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
  }
  const pageErrors = []
  assert.equal(await realpath(path.join(home, 'profiles', profile, 'node_modules', manifest.name)), await realpath(repo))
  page.on('pageerror', error => pageErrors.push(error.message))
  const button = (name, parent = page) => parent.getByRole('button', { name, exact: true })
  const seg = (prefix, parent = page) => parent.locator('.dpt-seg-btn:visible').filter({ hasText: new RegExp(`^${prefix}`) })
  const dialog = page.getByRole('dialog')
  const toast = page.locator('.dpt-toast')
  const composer = page.locator('[contenteditable="true"][role="textbox"]').first()
  const next = page.getByRole('button', { name: /^(继续|Continue)$/ })
  if (await next.isVisible({ timeout: 2000 })) await next.click()
  else await next.waitFor({ state: 'visible', timeout: 3000 }).then(() => next.click(), () => {})
  await button('工具箱').waitFor()
  const enhance = button('增强')
  const cancelEnhancement = button('取消增强')
  const send = page.locator('[data-composer-card]').getByRole('button', { name: /^(发送消息|Send message)$/i })
  await enhance.waitFor()
  assert.equal(await enhance.isDisabled(), true)
  await checkEnhanceButton(enhance)
  const mainPanel = page.locator('.dpt-page')
  const activePanel = mainPanel.locator('.dpt-tab-panel:visible')
  async function screenshot(label) {
    if (!screenDirectory) return
    await mkdir(screenDirectory, { recursive: true })
    await page.screenshot({ animations: 'disabled', path: path.join(screenDirectory, `${profile}-${expectedVersion}-${label}.png`) })
  }
  async function checkPair(left, right, stacked = false) {
    const [a, b] = await Promise.all([left.boundingBox(), right.boundingBox()])
    assert.ok(a && b, 'both paired cards are visible')
    assert.ok(Math.abs(a.width - b.width) < 1, 'paired cards have equal widths')
    if (stacked) {
      assert.ok(Math.abs(a.x - b.x) < 1 && b.y >= a.y + a.height, 'paired cards stack at narrow widths')
    } else {
      assert.ok(Math.abs(a.y - b.y) < 1 && Math.abs(a.height - b.height) < 1 && b.x >= a.x + a.width, 'paired cards share the same desktop row')
    }
  }
  async function distinctChartColors(marks, expected, pseudo = null) {
    // Rasterize each value so oklch(), color-mix() and rgb() compare as one sRGB color.
    const colors = await marks.evaluateAll((nodes, pseudo) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })
      return nodes.map(node => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = getComputedStyle(node, pseudo).backgroundColor
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data].join(',')
      })
    }, pseudo)
    assert.equal(colors.length, expected)
    assert.ok(colors.every(color => color !== '0,0,0,0'), 'every chart mark is painted')
    assert.equal(new Set(colors).size, expected, `chart categories have distinct colors: ${colors.join(' | ')}`)
    return colors
  }
  async function checkRingColors(chart, expected) {
    const colors = await distinctChartColors(chart.locator('.dpt-share-dot'), expected)
    const { marks, surface } = await chart.locator('.dpt-workspace-ring').evaluate(node => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const context = canvas.getContext('2d', { willReadFrequently: true })
      const paint = value => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = value
        context.fillRect(0, 0, 1, 1)
        return [...context.getImageData(0, 0, 1, 1).data].join(',')
      }
      const gradient = getComputedStyle(node, '::before').backgroundImage
      // A two-position stop serializes as two consecutive entries of the same color.
      const marks = (gradient.match(/(?:rgba?|oklch|oklab|hsla?|color)\([^)]*\)/g) ?? []).map(paint)
        .filter((color, index, all) => color !== all[index - 1])
      let surface = null
      for (let parent = node; parent && !surface; parent = parent.parentElement) {
        const value = getComputedStyle(parent).backgroundColor
        const painted = paint(value)
        if (!painted.endsWith(',0')) surface = painted
      }
      return { marks, surface }
    })
    assert.ok(marks.length, 'ring paints its segments')
    assert.deepEqual(marks, colors, 'ring and legend use the same colors in order')
    assert.ok(surface, 'chart has an opaque background')
    const luminance = rgba => rgba.split(',').slice(0, 3).map(value => Number(value) / 255)
      .map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
      .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
    const background = luminance(surface)
    for (const color of colors) {
      const mark = luminance(color)
      const contrast = (Math.max(mark, background) + .05) / (Math.min(mark, background) + .05)
      // DSH's own chart tokens are pastel; each segment also carries its name, amount and share as text.
      assert.ok(contrast >= 2, `${color} against ${surface} has ${contrast.toFixed(2)}:1 contrast`)
    }
  }
  function viewPosition(panel) {
    return panel.evaluate(node => {
      const scroll = []
      for (let parent = node.parentElement; parent; parent = parent.parentElement) {
        if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowY)) scroll.push(parent.scrollTop)
      }
      return { document: performance.timeOrigin, url: location.href, scroll, windowScroll: scrollY, top: node.getBoundingClientRect().top }
    })
  }
  async function checkLocalUpdate(panel, control, act, ...retained) {
    await control.evaluate(node => {
      node.scrollIntoView({ block: 'center', behavior: 'instant' })
      node.focus({ preventScroll: true })
    })
    const before = await viewPosition(panel)
    const nodes = await Promise.all(retained.map(locator => locator.elementHandle()))
    const positions = await Promise.all(nodes.map(node => node.boundingBox()))
    try {
      await act()
      assert.deepEqual(await viewPosition(panel), before, 'local update preserves the conversation viewport and document')
      for (const [index, locator] of retained.entries()) {
        assert.ok(await locator.evaluate((node, original) => node === original, nodes[index], { timeout: 2000 }), 'local update keeps the original DOM node')
        assert.deepEqual(await nodes[index].boundingBox(), positions[index], 'local update preserves the layout of retained regions')
      }
    } finally {
      await Promise.all(nodes.map(node => node.dispose()))
    }
  }
  if (contextOnly) {
    const tabs = page.locator('[data-conversation-tabs]')
    const tab = tabs.getByRole('tab', { name: '上下文', exact: true })
    const panel = page.getByRole('region', { name: '上下文', exact: true })
    const occupancy = panel.getByRole('region', { name: '窗口占用', exact: true })
    const composition = panel.getByRole('region', { name: '内容构成', exact: true })
    const messageTokens = composition.locator('dt').filter({ hasText: /^对话消息$/ }).locator('+ dd')
    const trend = panel.getByRole('region', { name: '请求占用趋势', exact: true })
    const comparison = panel.getByRole('region', { name: '请求对比', exact: true })
    const points = trend.getByRole('button', { name: /^请求\s*\d/ })
    async function sendTurn({ prompt, reply }, records = '') {
      await composer.fill(records ? `${prompt}\n${records}` : prompt)
      await composer.press('Enter')
      await page.getByText(reply, { exact: true }).last().waitFor({ timeout: 20_000 })
    }
    const overview = panel.getByRole('region', { name: '会话概况', exact: true })
    const toolRanking = panel.getByRole('region', { name: '常用工具', exact: true })
    const contextEvents = panel.getByRole('region', { name: '上下文事件', exact: true })
    async function openUsage(expectedSummary) {
      await tab.click()
      await panel.getByRole('heading', { level: 2, name: '会话概况', exact: true }).waitFor()
      assert.equal(await tab.getAttribute('aria-selected'), 'true')
      const headings = await panel.getByRole('heading', { level: 2 }).allTextContents()
      for (const heading of ['窗口占用', '内容构成', '请求占用趋势', '请求对比', '会话概况', '常用工具', '上下文事件']) {
        assert.ok(headings.includes(heading), `context panel heading ${heading}`)
      }
      await messageTokens.waitFor()
      assert.match(await messageTokens.innerText(), /\d/)
      assert.deepEqual((await composition.locator('dt').allTextContents()).sort(), ['系统提示词', '工具定义', '对话消息'].sort())
      assert.deepEqual(await overview.locator('dt').allTextContents(), Object.keys(expectedSummary))
      assert.deepEqual(await overview.locator('dd').allInnerTexts(), Object.values(expectedSummary).map(String))
      await toolRanking.waitFor()
      await contextEvents.waitFor()
      await comparison.waitFor()
    }
    const costs = panel.getByRole('region', { name: '当前会话累计', exact: true })
    const tokens = costs.getByRole('region', { name: '累计 Token', exact: true })
    const timing = costs.getByRole('region', { name: '累计耗时', exact: true })
    async function checkContextColors() {
      await distinctChartColors(composition.locator('.dpt-context-rank-track > span'), 3)
      await distinctChartColors(contextEvents.locator('.dpt-context-event-counts .dpt-context-event-dot'), 4)
      const [seriesColor] = await distinctChartColors(toolRanking.locator('.dpt-context-rank-track > span'), 2)
      const seriesMarks = await panel.locator('.dpt-context-gauge circle[pathLength], .dpt-context-plot polyline, .dpt-context-dot').evaluateAll(nodes => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 1
        const context = canvas.getContext('2d', { willReadFrequently: true })
        return nodes.map(node => {
          context.clearRect(0, 0, 1, 1)
          context.fillStyle = node instanceof SVGElement ? getComputedStyle(node).stroke : getComputedStyle(node).backgroundColor
          context.fillRect(0, 0, 1, 1)
          return [...context.getImageData(0, 0, 1, 1).data].join(',')
        })
      })
      assert.ok(seriesMarks.length >= 3 && seriesMarks.every(color => color === seriesColor), 'gauge, trend line and points use the chart palette')
      await checkRingColors(tokens, 3)
      const timingMarks = timing.locator('.dpt-share-dot')
      const timingCount = await timingMarks.count()
      assert.ok(timingCount > 1)
      await checkRingColors(timing, timingCount)
    }
    async function checkCosts(requests, turns) {
      await tokens.locator('.dpt-share-total').waitFor()
      await tokens.locator('.dpt-context-cost-rate').getByText('50%', { exact: true }).waitFor()
      const amounts = await tokens.locator('.dpt-share-amount[title$=" Token"]').evaluateAll(nodes => nodes.map(node => Number.parseInt(node.title.replaceAll(',', ''), 10)))
      const input = requests.reduce((sum, record) => sum + record.inputTokens, 0)
      assert.deepEqual(amounts.sort((a, b) => a - b), [requests.length * 256, input / 2, input / 2])
      await timing.locator('.dpt-share-total').waitFor()
      await timing.locator('.dpt-share-amount[title$=" ms"]').first().waitFor()
      await costs.getByText(`已计时 ${turns}/${turns} 轮。`, { exact: true }).waitFor()
    }
    async function checkHistory(turns) {
      await until(async () => await points.count() === turns.length, `${turns.length} provider-reported request samples`)
      const labels = await points.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))
      for (const [index, { inputTokens }] of turns.entries()) {
        const formatted = inputTokens.toLocaleString('zh-CN')
        assert.match(labels[index], new RegExp(`^请求\\s*${index + 1}\\b.*${formatted} Token$`))
      }
    }
    const reportedRequests = releaseReview.flatMap(turn => turn.tool ? [turn.tool, turn] : [turn])
    await sendTurn(releaseReview[0])
    const sessionRows = page.locator('[data-row-key^="session:"]')
    const firstKey = await sessionRows.first().getAttribute('data-row-key')
    assert.ok(firstKey)
    await openUsage({ '轮次': 1, '步骤': 1, '模型回复': 1, '工具调用': 0 })
    await checkHistory(releaseReview.slice(0, 1))
    await tabs.getByRole('tab', { name: '对话', exact: true }).click()
    const batches = [['接口兼容', 90], ['数据迁移', 200], ['灰度监控', 75], ['回滚演练', 320]]
    for (const [index, [topic, count]] of batches.entries()) {
      const records = Array.from({ length: count }, (_, row) =>
        `${topic}记录 ${row + 1}：核对第 ${row + 1} 批交易的请求、响应与账单明细。验收结果：${row % 7 ? '通过' : '等待复核'}。`)
      await sendTurn(releaseReview[index + 1], records.join('\n'))
    }
    await openUsage({ '轮次': 5, '步骤': 7, '模型回复': 7, '工具调用': 2 })
    await checkHistory(reportedRequests)
    await comparison.getByText('47,616 Token', { exact: true }).waitFor()
    await comparison.getByText('18,432 Token', { exact: true }).waitFor()
    await comparison.getByText('29,184 Token → 47,616 Token', { exact: true }).waitFor()
    const largestRequest = comparison.getByRole('button').filter({ hasText: '最大请求' })
    const largestChange = comparison.getByRole('button').filter({ hasText: '变化最大' })
    const secondLastPoint = points.nth((await points.count()) - 2)
    const plot = trend.locator('.dpt-context-plot')
    const costGrid = costs.locator('.dpt-context-cost-grid')
    await checkCosts(reportedRequests, releaseReview.length)
    const contextReads = []
    const recordContextRead = request => {
      if (request.method() === 'POST' && request.url().endsWith('/api/dsh-powertools')) {
        const body = request.postDataJSON()
        if (body?.feature === 'session-analysis' && body.action === 'costs') contextReads.push(body.action)
      }
    }
    page.on('request', recordContextRead)
    await checkLocalUpdate(panel, secondLastPoint, () => secondLastPoint.press('Enter'), panel, plot, costGrid)
    assert.equal(await secondLastPoint.getAttribute('aria-pressed'), 'true')
    assert.equal(await points.last().getAttribute('aria-pressed'), 'false')
    await checkLocalUpdate(panel, largestRequest, () => largestRequest.press('Enter'), panel, plot, costGrid)
    assert.equal(await largestRequest.getAttribute('aria-pressed'), 'true')
    assert.equal(await points.last().getAttribute('aria-pressed'), 'true')
    await secondLastPoint.press('Enter')
    await checkLocalUpdate(panel, largestChange, () => largestChange.press('Enter'), panel, plot, costGrid)
    assert.equal(await largestChange.getAttribute('aria-pressed'), 'true')
    assert.equal(await points.last().getAttribute('aria-pressed'), 'true')
    assert.deepEqual(contextReads, [], 'choosing a request does not reload cumulative session costs')
    const comparisonTiles = comparison.locator('.dpt-context-comparison-metrics > div')
    async function checkComparisonGrid(columns) {
      const tiles = await comparisonTiles.evaluateAll(nodes => nodes.map(node => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return { x, y, width, height }
      }))
      assert.equal(tiles.length, 6)
      for (const [index, tile] of tiles.entries()) {
        const start = tiles[index - index % columns]
        assert.ok(Math.abs(tile.y - start.y) < 1 && Math.abs(tile.height - start.height) < 1)
        assert.ok(Math.abs(tile.x - tiles[index % columns].x) < 1 && Math.abs(tile.width - tiles[0].width) < 1)
        if (index >= columns) assert.ok(tile.y >= tiles[index - columns].y + tiles[index - columns].height)
      }
    }
    if (!desktop) {
      await checkPair(trend, comparison)
      await checkComparisonGrid(3)
    }
    assert.deepEqual(await toolRanking.locator('.dpt-context-tool-name').allInnerTexts(), ['glob', 'read'])
    assert.deepEqual(await toolRanking.locator('li strong').allInnerTexts(), ['1 次调用', '1 次调用'])
    const eventCounts = contextEvents.locator('.dpt-context-event-counts > span')
    for (const [label, value] of [['压缩', '0'], ['剪枝', '0'], ['运行时上下文更新', '1'], ['模型切换', '0']]) {
      assert.equal(await eventCounts.filter({ hasText: label }).locator('strong').innerText(), value)
    }
    const event = contextEvents.getByRole('listitem').filter({ hasText: '运行时上下文更新' })
    assert.ok(Number.isFinite(Date.parse(await event.locator('time').getAttribute('datetime'))))
    await checkCosts(reportedRequests, releaseReview.length)
    await checkContextColors()
    if (!desktop) {
      await checkPair(occupancy, composition)
      await checkPair(toolRanking, contextEvents)
    }
    const firstTokens = await messageTokens.innerText()
    await occupancy.getByText('已用比例', { exact: true }).waitFor()
    assert.equal(await occupancy.locator('dt').filter({ hasText: /^窗口容量$/ }).locator('+ dd').getAttribute('title'), '131,072 Token')
    for (const index of [2, reportedRequests.length - 1]) {
      await points.nth(index).focus()
      await trend.getByText(`${reportedRequests[index].inputTokens.toLocaleString('zh-CN')} Token`, { exact: true }).waitFor()
      assert.equal(await points.nth(index).getAttribute('aria-pressed'), String(index === reportedRequests.length - 1))
    }
    await points.last().press('Shift+Tab')
    assert.ok(await points.nth(reportedRequests.length - 2).evaluate(node => document.activeElement === node))
    await points.nth(reportedRequests.length - 2).press('Enter')
    await trend.getByText('29,184 Token', { exact: true }).waitFor()
    await page.keyboard.press('Tab')
    await points.last().press('Enter')
    await trend.getByText('47,616 Token', { exact: true }).waitFor()
    await points.last().blur()
    const scrollToTitle = () => panel.evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await scrollToTitle()
    await screenshot('context-usage')
    if (!desktop) {
      const viewport = page.viewportSize()
      if (screenDirectory) {
        await page.setViewportSize({ width: 1440, height: 1900 })
        await scrollToTitle()
        await panel.screenshot({ animations: 'disabled', path: path.join(screenDirectory, `${profile}-${expectedVersion}-context-usage-full.png`) })
        await page.setViewportSize(viewport)
        await scrollToTitle()
      }
      await page.emulateMedia({ colorScheme: 'dark' })
      await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'dark context charts')
      await checkContextColors()
      await screenshot('context-usage-dark')
      const topGrid = costs.locator('.dpt-context-cost-grid')
      await topGrid.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await screenshot('context-usage-dark-costs')
      await scrollToTitle()
      await page.emulateMedia({ colorScheme: 'light' })
      await until(() => page.locator('body').evaluate(node => !node.hasAttribute('data-ds-dark-theme')), 'light context charts')
      await page.setViewportSize({ width: 560, height: 800 })
      const frame = page.locator('[data-sidebar-drawer]')
      await frame.waitFor()
      if (await frame.getAttribute('data-sidebar-collapsed') === null) {
        await frame.locator('[data-sidebar-mask]').click({ position: { x: 500, y: 100 } })
      }
      await page.locator('[data-sidebar-drawer][data-sidebar-collapsed]').waitFor()
      for (const width of [560, 375]) {
        await page.setViewportSize({ width, height: 800 })
        const fits = await panel.evaluate(node => {
          const bounds = node.getBoundingClientRect()
          return bounds.width > 0 && bounds.left >= 0 && bounds.right <= innerWidth && node.scrollWidth <= node.clientWidth
        })
        assert.ok(fits, `context usage panel fits ${width}px viewport`)
        await checkPair(occupancy, composition, true)
        await checkPair(trend, comparison, true)
        await checkComparisonGrid(width === 375 ? 2 : 3)
        await checkPair(toolRanking, contextEvents, true)
        if (width === 560) await screenshot('context-usage-narrow')
      }
      await trend.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await until(() => points.last().evaluate(node => {
        const dot = node.querySelector('.dpt-context-dot').getBoundingClientRect()
        return node.contains(document.elementFromPoint(dot.x + dot.width / 2, dot.y + dot.height / 2))
      }), 'mobile request point is reachable above the composer')
      const previousRequest = button('上一个请求', trend)
      const nextRequest = button('下一个请求', trend)
      await checkLocalUpdate(panel, previousRequest, () => previousRequest.press('Enter'), panel, plot, costGrid)
      await trend.getByText('29,184 Token', { exact: true }).waitFor()
      await checkLocalUpdate(panel, nextRequest, () => nextRequest.press('Enter'), panel, plot, costGrid)
      await trend.getByText('47,616 Token', { exact: true }).waitFor()
      assert.deepEqual(contextReads, [], 'the narrow chart stepper keeps cumulative session costs intact')
      await page.mouse.move(0, 0)
      await screenshot('context-usage-mobile-trend')
      await comparison.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await screenshot('context-usage-mobile-comparison')
      await event.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await until(() => event.evaluate(node => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      }), 'mobile context event is reachable above the composer')
      await screenshot('context-usage-mobile-events')
      await scrollToTitle()
      await screenshot('context-usage-mobile')
      await page.setViewportSize(viewport)
      await frame.waitFor({ state: 'detached' })
    }
    const refreshCosts = button('刷新会话统计', costs)
    const heldCosts = await page.evaluateHandle(() => {
      const original = window.fetch
      const gate = Promise.withResolvers()
      window.fetch = async function (input, init) {
        if (input === 'api/dsh-powertools' && init?.method === 'POST' && JSON.parse(init.body).action === 'costs') await gate.promise
        return original.call(this, input, init)
      }
      return { release() { window.fetch = original; gate.resolve() } }
    })
    try {
      await checkLocalUpdate(panel, refreshCosts, async () => {
        await refreshCosts.press('Enter')
        await until(async () => await costs.getAttribute('aria-busy') === 'true', 'local costs refresh is in progress')
        assert.ok(await refreshCosts.evaluate(node => document.activeElement === node), 'refresh retains control focus while waiting')
      }, panel, plot, costGrid, contextEvents)
    } finally {
      await heldCosts.evaluate(state => state.release())
      await heldCosts.dispose()
    }
    await until(async () => await costs.getAttribute('aria-busy') === null, 'local costs refresh completed')
    assert.deepEqual(contextReads, ['costs'])
    page.off('request', recordContextRead)
    const allBuckets = await page.evaluateHandle(() => {
      const original = window.fetch
      window.fetch = function (input, init) {
        if (input === 'api/dsh-powertools' && init?.method === 'POST' && JSON.parse(init.body).action === 'costs') {
          const amounts = [2400, 2000, 1600, 1400, 1000, 800, 600, 400]
          const keys = ['uncachedInput', 'cacheRead', 'cacheWrite', 'unspecifiedInput', 'reasoningOutput', 'otherOutput', 'unspecifiedOutput', 'unattributed']
          return Promise.resolve(Response.json({
            tokenBreakdown: { totalTokens: amounts.reduce((sum, value) => sum + value, 0), buckets: Object.fromEntries(keys.map((key, index) => [key, amounts[index]])) },
            timingBreakdown: { totalMs: 1000, toolMs: 175, modelMs: 675, otherMs: 150,
              modelPhases: { otherMs: 225, reasoningMs: 180, textMs: 145, toolArgsMs: 125 } },
          }))
        }
        return original.call(this, input, init)
      }
      return { restore: () => { window.fetch = original } }
    })
    try {
      await refreshCosts.press('Enter')
      await until(async () => await tokens.locator('.dpt-share-dot').count() === 8, 'all token categories rendered')
      await checkRingColors(tokens, 8)
      await checkRingColors(timing, 6)
      if (!desktop) {
        await costs.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await screenshot('chart-categories-light')
        await page.emulateMedia({ colorScheme: 'dark' })
        await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'dark chart palette')
        await checkRingColors(tokens, 8)
        await checkRingColors(timing, 6)
        await screenshot('chart-categories-dark')
        await page.emulateMedia({ colorScheme: 'light' })
      }
    } finally {
      await allBuckets.evaluate(state => state.restore())
      await allBuckets.dispose()
    }
    await page.getByText(/^(新会话|New [Ss]ession)$/).first().click()
    await panel.waitFor({ state: 'hidden' })
    await sendTurn(migrationReview)
    await openUsage({ 轮次: 1, 步骤: 1, 模型回复: 1, 工具调用: 0 })
    await checkHistory([migrationReview])
    await checkCosts([migrationReview], 1)
    assert.notEqual(await messageTokens.innerText(), firstTokens)
    await page.locator(`[data-row-key="${firstKey}"]`).click()
    await until(async () => await panel.isVisible() && await messageTokens.innerText() === firstTokens, 'restored context estimate for first session')
    await checkHistory(reportedRequests)
    await checkCosts(reportedRequests, releaseReview.length)
    const trajectoryTab = tabs.getByRole('tab', { name: '轨迹', exact: true })
    assert.equal(await trajectoryTab.count(), 1, 'Trajectory keeps its single native tab')
    await trajectoryTab.click()
    const modes = page.getByRole('group', { name: '轨迹视图', exact: true })
    const readable = page.getByRole('region', { name: '易读视图', exact: true })
    const rawToolbar = page.getByRole('toolbar', { name: '轨迹工具栏', exact: true })
    const timeOrigin = await page.evaluate(() => performance.timeOrigin)
    const turns = readable.locator('.dpt-trajectory-turn')
    await until(async () => await turns.count() === releaseReview.length, 'readable cards from DSH trajectory data')
    for (const record of releaseReview) {
      const turn = turns.filter({ hasText: record.prompt })
      await turn.getByText(record.reply, { exact: true }).waitFor()
      await turn.getByText('已完成', { exact: true }).first().waitFor()
    }
    const inspector = page.getByRole('complementary', { name: '事件详情', exact: true })
    const closeInspector = inspector.getByRole('button', { name: '关闭详情', exact: true })
    const inspectTab = name => inspector.getByRole('tab', { name, exact: true })
    const latest = turns.filter({ hasText: releaseReview.at(-1).prompt })
    await latest.getByRole('button', { name: /助手步骤详情/ }).press('Enter')
    await inspectTab('概述').waitFor()
    await inspector.getByText('请求计时', { exact: true }).waitFor()
    await inspectTab('预览').click()
    await inspector.getByText(releaseReview.at(-1).reply, { exact: true }).waitFor()
    await inspectTab('原始内容').waitFor()
    await screenshot('trajectory-assistant-inspector')
    await closeInspector.click()
    await inspector.waitFor({ state: 'detached' })

    const requestDetail = latest.getByRole('button', { name: '模型请求详情', exact: true })
    await requestDetail.press('Enter')
    await inspectTab('选项').click()
    await inspector.getByText(/deepseek-flash/).first().waitFor()
    await inspectTab('用量').click()
    await inspector.getByText(/^47,?616 tok$/).waitFor()
    await inspectTab('计时').waitFor()
    await closeInspector.press('Escape')
    await inspector.waitFor({ state: 'detached' })
    await until(() => requestDetail.evaluate(node => node === document.activeElement), 'closing restores focus to the readable row')

    const firstTurn = turns.filter({ hasText: releaseReview[0].prompt })
    await firstTurn.getByRole('button', { name: '提示词与工具', exact: true }).press('Enter')
    await inspectTab('系统提示词').waitFor()
    await inspectTab('工具').click()
    await inspector.getByText('read', { exact: true }).first().waitFor()
    await closeInspector.click()
    await inspector.waitFor({ state: 'detached' })

    const list = page.locator('.dpt-trajectory-list')
    const listFrame = () => list.evaluate(node => {
      const style = getComputedStyle(node)
      const bounds = node.getBoundingClientRect()
      return { top: bounds.top, bottom: bounds.bottom, left: bounds.left, width: bounds.width,
        background: style.backgroundColor, border: style.border, radius: style.borderRadius }
    })
    const closedList = await listFrame()
    assert.ok(Number.parseFloat(closedList.border) > 0, 'the readable list is framed before opening details')
    const readCall = readable.locator('.dpt-trajectory-tool').filter({ has: page.getByText('读取文件', { exact: true }) })
    await readCall.click()
    await inspectTab('概述').waitFor()
    const inspectorOverview = inspector.getByRole('tabpanel', { name: '概述', exact: true })
    assert.ok(await inspectorOverview.evaluate(node => {
      const sections = [...node.querySelectorAll('section:has(> [data-summary-scroll-region])')]
      return getComputedStyle(node).overflowY === 'clip' && sections.length >= 3 && sections.every((section, index) => {
        const style = getComputedStyle(section)
        const preview = section.querySelector(':scope > [data-summary-scroll-region]')
        const heading = preview.previousElementSibling.getBoundingClientRect()
        return Number.parseFloat(style.borderTopWidth) > 0 && heading.bottom <= preview.getBoundingClientRect().top + 1
          && getComputedStyle(preview).overflowY === 'auto' && getComputedStyle(preview).maskImage === 'none'
          && (!index || section.getBoundingClientRect().top >= sections[index - 1].getBoundingClientRect().bottom + 4)
      })
    }), 'overview cards keep their spacing and fit their content without clipping or fading')
    const { width: narrowWidth, ...openListFrame } = await listFrame()
    const { width: wideWidth, ...closedListFrame } = closedList
    assert.ok(narrowWidth < wideWidth, 'the list yields space to the inspector')
    assert.deepEqual(openListFrame, closedListFrame, 'the list retains its frame and vertical bounds')
    const fullWidthSelection = await readCall.evaluate(node => {
      const pane = node.closest('.dpt-trajectory-list')
      const { top, bottom } = node.getBoundingClientRect()
      const bounds = pane.getBoundingClientRect()
      const style = getComputedStyle(node)
      return top >= bounds.top && bottom <= bounds.bottom && style.borderInlineStartColor !== style.borderInlineEndColor
    })
    assert.ok(fullWidthSelection, 'the active row stays visible and has a distinct selection edge')
    await screenshot('trajectory-tool-overview')
    async function checkStableInspector(action, { sameAside = true } = {}) {
      const monitor = await list.evaluateHandle((node, checkAside) => {
        const body = node.parentElement
        const activeAside = () => body.querySelector('.dpt-trajectory-native-inspector:not([data-staged]) aside')
        const bounds = element => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return [x, y, width, height].join(',')
        }
        const aside = activeAside()
        const listBounds = bounds(node)
        const asideBounds = bounds(aside)
        const scrollTop = node.scrollTop
        const issues = new Set()
        const sample = () => {
          const current = activeAside()
          if (!node.isConnected || !body.hasAttribute('data-inspecting')) issues.add('split closed')
          if (!current) issues.add('detail disappeared')
          else if (bounds(current) !== asideBounds || checkAside && current !== aside) issues.add('detail moved, resized or remounted')
          if (bounds(node) !== listBounds || checkAside && node.scrollTop !== scrollTop) issues.add('list moved')
        }
        let frame
        const tick = () => { sample(); frame = requestAnimationFrame(tick) }
        tick()
        const observer = new MutationObserver(sample)
        observer.observe(body, { attributes: true, attributeFilter: ['data-inspecting'], childList: true })
        return { stop() { cancelAnimationFrame(frame); observer.disconnect(); sample(); return [...issues] } }
      }, sameAside)
      try {
        await action()
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        assert.deepEqual(await monitor.evaluate(state => state.stop()), [], 'the existing split stays visible and in place through inspection')
      } finally {
        await monitor.evaluate(state => state.stop())
        await monitor.dispose()
      }
    }
    await checkStableInspector(async () => {
      await inspectorOverview.getByRole('button', { name: '参数', exact: true }).click()
      assert.equal(await inspectTab('参数').getAttribute('aria-selected'), 'true')
    })
    await inspector.getByText(/file_path/).first().waitFor()
    await inspector.getByText(/untouched\.txt/).first().waitFor()
    const parametersBounds = await inspector.boundingBox()
    assert.ok(Math.abs(parametersBounds.y - openListFrame.top) <= 1
      && Math.abs(parametersBounds.y + parametersBounds.height - openListFrame.bottom) <= 1,
      'the short parameters tab still aligns with both edges of the list')
    await screenshot('trajectory-tool-details')
    await checkStableInspector(async () => {
      await inspectTab('概述').click()
      await inspectTab('参数').click()
      assert.equal(await inspectTab('参数').getAttribute('aria-selected'), 'true')
    })
    await inspectTab('结果').click()
    await inspector.getByRole('region', { name: '渲染结果', exact: true }).getByText(/keep this workspace file/).first().waitFor()
    await inspector.getByRole('region', { name: '原始结果', exact: true }).getByText(/keep this workspace file/).first().waitFor()
    await inspectTab('Schema').click()
    await inspector.getByText(/file_path/).first().waitFor()
    await inspectTab('计时').click()
    await closeInspector.waitFor()
    assert.equal(await readCall.getAttribute('aria-pressed'), 'true')
    assert.equal(await rawToolbar.count(), 0)
    const globCall = readable.locator('.dpt-trajectory-tool').filter({ has: page.getByText('查找文件', { exact: true }) })
    await checkStableInspector(async () => {
      await globCall.click()
      await inspector.getByText(/\*\.txt/).first().waitFor()
    }, { sameAside: false })
    await closeInspector.click()
    await inspector.waitFor({ state: 'detached' })
    assert.deepEqual(await listFrame(), closedList, 'closing restores the full-width frame')
    const original = button('DSH 原始视图', modes)
    await original.press('Enter')
    await rawToolbar.waitFor()
    assert.equal(await original.getAttribute('aria-pressed'), 'true')
    assert.equal(await trajectoryTab.getAttribute('aria-selected'), 'true')
    await screenshot('trajectory-original')
    await button('易读视图', modes).press('Enter')
    await readable.waitFor()
    assert.equal(await rawToolbar.count(), 0)
    assert.equal(await trajectoryTab.count(), 1)
    assert.equal(await page.evaluate(() => performance.timeOrigin), timeOrigin, 'mode changes stay inside the same document')
    await screenshot('trajectory-readable')
    await tabs.getByRole('tab', { name: '对话', exact: true }).click()
    const toolProcess = page.locator('[data-turn-process="3"]')
    await toolProcess.waitFor()
    if (await toolProcess.getAttribute('aria-expanded') === 'false') await toolProcess.click()
    const chatRead = page.locator('[data-tool="read"]')
    await chatRead.waitFor({ state: 'attached' })
    const stepProcess = page.locator('[data-step-process]').filter({ has: chatRead })
      .locator('button[data-process-activity][aria-expanded="false"]:visible')
    if (await stepProcess.count()) await stepProcess.click()
    await chatRead.locator('[data-disclosure-row]').click()
    await chatRead.getByRole('button', { name: '查看', exact: true }).press('Enter')
    await closeInspector.waitFor()
    await until(() => closeInspector.evaluate(node => document.activeElement === node), 'native tool inspection focuses the right-side panel')
    assert.equal(await readCall.getAttribute('aria-pressed'), 'true')
    await closeInspector.click()
    assert.equal(await trajectoryTab.getAttribute('aria-selected'), 'true')
    const stableTurn = await turns.first().elementHandle()
    try {
      await composer.fill(liveReview.prompt)
      await composer.press('Enter')
      const liveTurn = turns.filter({ hasText: liveReview.prompt })
      await liveTurn.getByText(liveReview.reply, { exact: true }).waitFor()
      const turnHead = liveTurn.locator('.dpt-trajectory-turn-head')
      await turnHead.getByText('进行中', { exact: true }).waitFor({ timeout: 3000 })
      await turnHead.getByText('已完成', { exact: true }).waitFor()
      assert.ok(await stableTurn.evaluate(node => node.isConnected), 'streaming updates preserve existing cards')
    } finally {
      await stableTurn.dispose()
    }
    if (!desktop) {
      await page.setViewportSize({ width: 760, height: 770 })
      await page.emulateMedia({ colorScheme: 'dark' })
      await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'dark trajectory palette')
      assert.ok(await modes.isVisible(), 'the selector stays visible in a narrow window')
      await turns.first().getByRole('button', { name: /助手步骤详情/ }).press('Enter')
      await inspector.getByText('请求计时', { exact: true }).waitFor()
      await screenshot('trajectory-assistant-inspector-dark')
      await closeInspector.click()
      await composer.fill(`${widthReview.prompt}\n${'UNBROKEN'.repeat(120)}`)
      await composer.press('Enter')
      const widthTurn = turns.filter({ hasText: widthReview.prompt })
      const imageCall = widthTurn.locator('.dpt-trajectory-tool')
      await imageCall.press('Enter')
      await inspectTab('结果').click()
      const image = inspector.getByRole('region', { name: '渲染结果', exact: true }).getByRole('img')
      await until(() => image.evaluate(node => node.complete && node.naturalWidth >= 240), 'native result preview loads the attachment')
      const trajectoryFrame = page.locator('.dpt-trajectory-frame')
      async function checkTrajectoryWidth(label) {
        const fits = await inspector.evaluate(aside => {
          const pane = aside.closest('.dpt-trajectory-body').getBoundingClientRect()
          const bounds = aside.getBoundingClientRect()
          const list = aside.closest('.dpt-trajectory-body').querySelector('.dpt-trajectory-list')
          const listStyle = getComputedStyle(list)
          const listBounds = list.getBoundingClientRect()
          const split = listStyle.visibility === 'visible'
          const gap = bounds.left - listBounds.right
          const img = aside.querySelector('img')?.getBoundingClientRect()
          const composerHeight = Number.parseFloat(getComputedStyle(aside).getPropertyValue('--dsh-composer-height'))
          return bounds.width > 0 && bounds.left >= pane.left - 1 && bounds.right <= pane.right + 1
            && (!Number.isFinite(composerHeight) || bounds.bottom <= pane.bottom - composerHeight + 1)
            && (!img || img.left >= bounds.left - 1 && img.right <= bounds.right + 1)
            && Math.abs(listBounds.top - bounds.top) <= 1 && Math.abs(listBounds.bottom - bounds.bottom) <= 1
            && (!split || gap >= 8 && gap <= 14
              && list.scrollWidth <= list.clientWidth + 1 && listStyle.borderRadius === getComputedStyle(aside).borderRadius)
        })
        assert.ok(fits, `the original inspector and result fit ${label}`)
        assert.equal(await inspectTab('结果').getAttribute('aria-selected'), 'true', 'resize preserves the selected tab')
      }
      await page.setViewportSize({ width: 1280, height: 770 })
      await checkTrajectoryWidth('on desktop')
      const openRightbar = page.locator('button[data-sidebar-right-expand]')
      const closeRightbar = page.locator('[data-sidebar-right-open] button[data-sidebar-right-toggle]')
      const wide = await trajectoryFrame.evaluate(node => node.clientWidth)
      await openRightbar.click()
      await until(() => trajectoryFrame.evaluate((node, width) => node.clientWidth < width - 100, wide), 'right sidebar narrows the trajectory pane')
      await checkTrajectoryWidth('with the right sidebar open')
      await inspectTab('概述').click()
      const longPreview = inspectorOverview.locator('section').filter({ has: page.getByRole('button', { name: '结果', exact: true }) })
        .locator(':scope > [data-summary-scroll-region]')
      async function checkOverviewCardScroll() {
        const metrics = await longPreview.evaluate(card => {
          const body = card.closest('[role="tabpanel"]')
          const sections = [...body.querySelectorAll(':scope > div > section')]
          const lastCard = sections.at(-1)
          const lastCardBounds = lastCard.getBoundingClientRect()
          const resultHeading = card.previousElementSibling
          const headingTop = resultHeading.getBoundingClientRect().top
          const contentBottom = body.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(body).paddingBottom)
          card.scrollTop = card.scrollHeight
          return { cardScrollTop: card.scrollTop, cardScrollHeight: card.scrollHeight, cardClientHeight: card.clientHeight,
            lastBottom: lastCard.getBoundingClientRect().bottom, contentBottom,
            lastTopStable: lastCard.getBoundingClientRect().top === lastCardBounds.top,
            headingStable: resultHeading.getBoundingClientRect().top === headingTop,
            cardsHaveRoom: sections.every(section => {
              const preview = section.querySelector('[data-summary-scroll-region]')
              const style = getComputedStyle(preview)
              return preview.clientHeight > Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
            }),
            bodyScrollTop: body.scrollTop, bodyScrollHeight: body.scrollHeight, bodyClientHeight: body.clientHeight }
        })
        assert.ok(metrics.cardScrollTop > 0 && metrics.cardScrollHeight - metrics.cardClientHeight - metrics.cardScrollTop <= 1,
          'the overflowing result card owns its vertical scroll')
        assert.ok(metrics.lastBottom >= metrics.contentBottom - 1 && metrics.lastTopStable && metrics.headingStable && metrics.cardsHaveRoom,
          `overview cards fill the panel without moving their headings ${JSON.stringify(metrics)}`)
        assert.ok(metrics.bodyScrollTop === 0 && metrics.bodyScrollHeight <= metrics.bodyClientHeight + 1,
          'the overview tabpanel itself has no vertical scroll')
      }
      await screenshot('trajectory-tool-overview-dark-sidebar')
      await checkOverviewCardScroll()
      await inspectTab('结果').click()
      await closeRightbar.click()
      await openRightbar.waitFor()
      for (const width of [760, 560, 375, 320]) {
        await page.setViewportSize({ width, height: 770 })
        await checkTrajectoryWidth(`at ${width}px`)
        if (width === 375) await screenshot('trajectory-tool-inspector-mobile')
      }
      await page.setViewportSize({ width: 320, height: 580 })
      await checkTrajectoryWidth('at 320px with reduced height')
      const resultPanel = inspector.getByRole('tabpanel', { name: '结果', exact: true })
      assert.ok(await resultPanel.evaluate(node => {
        const tabs = node.previousElementSibling
        const tabsTop = tabs.getBoundingClientRect().top
        node.scrollTop = node.scrollHeight
        return node.scrollTop > 0 && node.scrollHeight - node.clientHeight - node.scrollTop <= 1
          && tabs.getBoundingClientRect().top === tabsTop
      }), 'long results scroll to the end while the tabs stay in place')
      await inspectTab('概述').click()
      await checkOverviewCardScroll()
      await checkStableInspector(async () => {
        await inspectTab('参数').click()
        await inspector.getByText(/long-directory/).first().waitFor()
        const expandValue = inspector.getByRole('button', { name: '展开', exact: true }).first()
        await expandValue.click()
        await inspector.getByRole('button', { name: '收起', exact: true }).first().waitFor()
      })
      assert.ok(await inspector.evaluate(node => node.offsetHeight === node.closest('.dpt-trajectory-native-inspector').clientHeight),
        'parameter expansion keeps the full narrow panel height')
      await closeInspector.click()
      await readable.waitFor()
      await page.setViewportSize({ width: 760, height: 770 })
      await original.click()
      await rawToolbar.waitFor()
      assert.ok(await rawToolbar.evaluate(node => node.getBoundingClientRect().height > 0), 'native controls remain usable in a narrow window')
      await page.reload({ waitUntil: 'domcontentloaded' })
      await original.waitFor()
      assert.equal(await original.getAttribute('aria-pressed'), 'true', 'mode preference survives reopening the page')
      await rawToolbar.waitFor()
    }
    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${expectedVersion} native context charts, readable trajectory details, responsive layout, live updates and session switching`)
    break smoke
  }
  if (teamOnly) {
    // The panel warms its read in the background, so capture the session's team response whenever it lands.
    const teamResponses = []
    const captureTeamResponse = response => {
      if (!response.url().endsWith('/api/dsh-powertools') || response.request().method() !== 'POST') return
      if (response.request().postDataJSON()?.feature === 'agent-team') teamResponses.push(response)
    }
    page.on('response', captureTeamResponse)
    await composer.fill('编队隔离测试基础会话')
    await composer.press('Enter')
    await page.getByText('隔离测试会话回复。', { exact: true }).last().waitFor({ timeout: 20_000 })
    const tabs = page.locator('[data-conversation-tabs]')
    const teamTab = tabs.getByRole('tab', { name: '编队', exact: true })
    const contextTab = tabs.getByRole('tab', { name: '上下文', exact: true })
    const contextPanel = page.getByRole('region', { name: '上下文', exact: true })
    const teamRead = until(() => teamResponses[0], 'warm team read for the new session')
    await teamTab.click()
    const response = await teamRead
    assert.equal(response.status(), 200)
    const emptyTeam = await response.json()
    const { sessionId } = response.request().postDataJSON()
    assert.ok(sessionId)
    assert.equal(emptyTeam.rootId, sessionId)
    assert.deepEqual(emptyTeam.members.map(member => member.name), ['lead'])

    const panel = page.getByRole('region', { name: '编队', exact: true })
    const tree = panel.getByRole('region', { name: '成员关系', exact: true })
    const detail = panel.getByRole('region', { name: '成员详情', exact: true })
    const boardRegion = panel.getByRole('region', { name: '共享任务', exact: true })
    const activityRegion = panel.getByRole('region', { name: '协作动态', exact: true })
    const memberRows = tree.getByRole('list').getByRole('button')
    const memberButton = name => memberRows.filter({ has: page.getByText(name, { exact: true }) })
    const lead = memberButton('lead')
    await lead.waitFor()
    assert.equal(await memberRows.count(), 1)
    assert.equal(await lead.getAttribute('aria-pressed'), 'true')
    assert.equal(await boardRegion.count(), 0)
    assert.equal(await activityRegion.count(), 0)
    if (!desktop) await checkPair(tree, detail)
    await screenshot('team-empty')

    const memberIds = { analyst: 'smoke-team-analyst', writer: 'smoke-team-writer', checker: 'smoke-team-checker' }
    const members = [
      { ...emptyTeam.members[0], description: '编队协调', turns: 4, tokens: 1200, events: 4, model: 'deepseek-v4' },
      { id: memberIds.analyst, parentId: sessionId, depth: 1, role: 'subagent', name: 'researcher', description: '风险审查', title: null, status: 'running', canOpen: true, turns: 3, tokens: 860, events: 2, model: 'deepseek-v4' },
      { id: memberIds.writer, parentId: sessionId, depth: 1, role: 'subagent', name: 'writer', description: '发布文档', title: null, status: 'inactive', canOpen: true, turns: 2, tokens: 640, events: 2, model: 'deepseek-chat' },
      { id: memberIds.checker, parentId: memberIds.analyst, depth: 2, role: 'subagent', name: 'researcher/checker', description: '接口核对', title: null, status: 'running', canOpen: true, turns: 2, tokens: 520, events: 2, model: 'deepseek-v4' },
    ]
    const activity = {
      counts: { message: 2, report: 2, delegation: 1 }, total: 5, truncated: false, partial: false,
      events: [
        { id: 'event-5', sourceId: memberIds.analyst, seq: 5, kind: 'report', time: '2026-01-01T10:05:00.000Z', fromId: memberIds.analyst, toId: sessionId, summary: '风险审查已完成', model: 'deepseek-v4', steps: 3 },
        { id: 'event-4', sourceId: sessionId, seq: 4, kind: 'delegation', time: '2026-01-01T10:04:00.000Z', fromId: sessionId, toId: memberIds.checker, summary: '委派接口核对', model: 'deepseek-v4', steps: 1 },
        { id: 'event-3', sourceId: memberIds.writer, seq: 3, kind: 'message', time: '2026-01-01T10:03:00.000Z', fromId: memberIds.writer, toId: sessionId, summary: '发布文档已更新', model: 'deepseek-chat', steps: 2 },
        { id: 'event-2', sourceId: memberIds.checker, seq: 2, kind: 'report', time: '2026-01-01T10:02:00.000Z', fromId: memberIds.checker, toId: memberIds.analyst, summary: '接口核对发现一项风险', model: 'deepseek-v4', steps: 2 },
        { id: 'event-1', sourceId: sessionId, seq: 1, kind: 'message', time: '2026-01-01T10:01:00.000Z', fromId: sessionId, toId: memberIds.writer, summary: '请补充发布说明', model: 'deepseek-v4', steps: 1 },
      ],
    }
    const board = { enabled: true, partial: false, tasks: [
      { id: 'task-review', subject: 'Review API compatibility', status: 'in_progress', ownerId: memberIds.analyst, ready: true },
      { id: 'task-docs', subject: 'Update release notes', status: 'pending', ownerId: memberIds.writer, ready: false },
      { id: 'task-archive', subject: 'Archive evidence', status: 'completed', ownerId: memberIds.checker, ready: true },
    ] }
    const teamFixture = { rootId: sessionId, partial: false, members, board, activity }
    const details = Object.fromEntries(activity.events.map(event => [`${event.sourceId}:${event.seq}`, {
      text: `${event.summary}。已记录来源会话和参与成员。`, truncated: false,
    }]))
    // The real host has already served the empty team. Substitute only this session's team reads.
    const intercepted = await page.evaluateHandle(({ team, details }) => {
      const original = window.fetch
      const reads = { get: 0, event: 0 }
      let pending, signal, failure
      const now = Date.now
      window.fetch = async function (input, init) {
        if (input === 'api/dsh-powertools' && init?.method === 'POST') {
          const { feature, action, sessionId, sourceId, seq } = JSON.parse(init.body)
          if (feature === 'agent-team' && sessionId === team.rootId) {
            const value = action === 'get' ? team : action === 'event' ? details[`${sourceId}:${seq}`] : undefined
            if (value) {
              reads[action]++
              if (action === 'get') {
                signal = init.signal
                if (pending) await pending.promise
                if (failure) return Response.json({ error: failure }, { status: 502 })
              }
              return Response.json(value)
            }
          }
        }
        return original.call(this, input, init)
      }
      const release = () => { pending?.resolve(); pending = undefined }
      return {
        reads, hold: () => { pending = Promise.withResolvers() }, release,
        aborted: () => signal?.aborted, fail: message => { failure = message },
        renameTask: subject => { team.board.tasks[0].subject = subject },
        ageSnapshot: () => { Date.now = () => now() + 30_000 },
        restore: () => { release(); window.fetch = original; Date.now = now },
      }
    }, { team: teamFixture, details })
    try {
      await button('刷新编队', panel).click()
      await until(async () => await memberRows.count() === members.length, 'populated agent team members')
      const firstTeamReads = await intercepted.evaluate(state => state.reads)
      await contextTab.click()
      await contextPanel.waitFor()
      await teamTab.click()
      assert.equal(await memberRows.count(), members.length)
      assert.deepEqual(await intercepted.evaluate(state => state.reads), firstTeamReads, 'returning to team reuses its session snapshot')
      assert.equal(await lead.getAttribute('aria-pressed'), 'true')
      const researcher = memberButton('researcher')
      const checker = memberButton('researcher/checker')
      const runningOnly = tree.getByRole('button', { name: /^仅运行中/ })
      const memberList = tree.getByRole('list')
      const initialReads = await intercepted.evaluate(state => state.reads)
      await checkLocalUpdate(panel, runningOnly, () => runningOnly.press('Enter'), panel, memberList, detail, activityRegion, boardRegion)
      assert.equal(await runningOnly.getAttribute('aria-pressed'), 'true')
      assert.equal(await memberRows.count(), 2)
      await detail.getByText('lead', { exact: true }).waitFor()
      await researcher.getByText('运行中', { exact: true }).waitFor()
      await checker.getByText('运行中', { exact: true }).waitFor()
      await runningOnly.press('Enter')

      const search = tree.getByRole('searchbox', { name: '查找成员' })
      await checkLocalUpdate(panel, search, () => search.fill('接口核对'), panel, memberList, detail, activityRegion, boardRegion)
      await checker.waitFor()
      assert.equal(await memberRows.count(), 1)
      await checkLocalUpdate(panel, search, () => search.fill('no-match-agent'), panel, memberList, detail, activityRegion, boardRegion)
      assert.equal(await memberRows.count(), 0)
      assert.ok(await search.evaluate(node => document.activeElement === node))
      await search.clear()
      assert.deepEqual(await intercepted.evaluate(state => state.reads), initialReads, 'member filtering does not fetch team data or event detail')
      await checker.click()
      assert.equal(await checker.getAttribute('aria-pressed'), 'true')
      const fact = label => detail.getByText(label, { exact: true }).locator('+ dd')
      assert.equal(await fact('上级 Agent').innerText(), 'researcher')
      assert.equal(await fact('负责的任务').innerText(), 'Archive evidence')
      assert.equal(await fact('参与协作').innerText(), '2')
      assert.equal(await fact('最近使用模型').innerText(), 'deepseek-v4')

      await boardRegion.waitFor()
      for (const task of board.tasks) await boardRegion.getByRole('listitem').filter({ hasText: task.subject }).waitFor()
      const blocked = boardRegion.getByRole('listitem').filter({ hasText: 'Update release notes' })
      await blocked.getByText(/发布文档.*依赖未就绪/).waitFor()

      const eventDetail = panel.getByRole('region', { name: '事件详情', exact: true })
      const usage = panel.getByRole('region', { name: '成员 Token 分布', exact: true })
      async function checkTeamColors() {
        const colors = await distinctChartColors(usage.locator('.dpt-team-meter > span'), members.length)
        assert.deepEqual(await distinctChartColors(usage.locator('dt'), members.length, '::before'), colors)
        const names = await usage.locator('dt').allTextContents()
        for (const [index, name] of names.entries()) {
          const [barColor] = await distinctChartColors(memberButton(name).locator('.dpt-context-rank-track > span'), 1)
          assert.equal(barColor, colors[index], 'member bar and distribution use the same color')
        }
        const overview = panel.getByRole('region', { name: '编队概况', exact: true })
        const statusColors = await distinctChartColors(overview.locator('.dpt-team-meter > span'), 2)
        assert.deepEqual(await distinctChartColors(overview.locator('.dpt-team-status'), 2, '::before'), statusColors)
        const eventColors = await activityRegion.locator('.dpt-team-event-route .dpt-team-status').evaluateAll(nodes =>
          nodes.map(node => getComputedStyle(node, '::before').backgroundColor))
        assert.equal(new Set(eventColors).size, 3)
        assert.equal(eventColors[0], eventColors[3])
        assert.equal(eventColors[2], eventColors[4])
      }
      const eventRows = activityRegion.getByRole('list').getByRole('button')
      const eventButton = event => eventRows.filter({ hasText: event.summary })
      const category = label => activityRegion.getByRole('button', { name: new RegExp(`^${label}\\s*\\d+$`) })
      const [latest, delegation, update, risk, requestNotes] = activity.events
      async function checkEvents(expected) {
        assert.deepEqual(await eventRows.locator('time').evaluateAll(nodes => nodes.map(node => node.dateTime)), expected.map(event => event.time))
      }
      await activityRegion.waitFor()
      for (const [label, count] of [['全部', 5], ['消息', 2], ['回报', 2], ['委派', 1]]) {
        assert.match(await category(label).innerText(), new RegExp(`^${label}\\s*${count}$`))
      }
      await checkEvents(activity.events)
      await checkTeamColors()
      assert.equal(await eventDetail.count(), 0)
      await eventButton(latest).press('Enter')
      assert.equal(await eventButton(latest).getAttribute('aria-pressed'), 'true')
      await eventDetail.getByText('发送方', { exact: true }).waitFor()
      await eventDetail.getByText('接收方', { exact: true }).waitFor()
      await eventDetail.getByText(details[`${latest.sourceId}:${latest.seq}`].text, { exact: true }).waitFor()
      const eventList = activityRegion.getByRole('list')
      const filterMember = button('只看此成员 · 风险审查', eventDetail)
      const clearMember = button('清除成员筛选', activityRegion)
      const retained = [panel, eventList, eventDetail, detail, usage, boardRegion]
      const openEventReads = await intercepted.evaluate(state => state.reads)
      await checkLocalUpdate(panel, filterMember, () => filterMember.press('Enter'), ...retained)
      await clearMember.waitFor()
      await checkEvents([latest, risk])
      await checkLocalUpdate(panel, category('消息'), () => category('消息').press('Enter'), ...retained)
      await checkEvents([])
      await checkLocalUpdate(panel, clearMember, () => clearMember.press('Enter'), ...retained)
      assert.equal(await category('消息').getAttribute('aria-pressed'), 'true')
      assert.ok(await category('消息').evaluate(node => document.activeElement === node))
      await checkEvents([update, requestNotes])
      await checkLocalUpdate(panel, category('委派'), () => category('委派').press('Enter'), ...retained)
      await checkEvents([delegation])
      await checkLocalUpdate(panel, category('全部'), () => category('全部').press('Enter'), ...retained)
      await checkEvents(activity.events)
      assert.deepEqual(await intercepted.evaluate(state => state.reads), openEventReads, 'activity filtering keeps details without refetching')
      await button('关闭', eventDetail).press('Enter')
      assert.equal(await eventDetail.count(), 0)

      if (!desktop) {
        async function checkTeamRows(rightCard) {
          await checkPair(tree, activityRegion)
          const [a, b, c, d, e] = await Promise.all([tree, activityRegion, detail, rightCard, boardRegion].map(region => region.boundingBox()))
          assert.ok(Math.abs(c.x - a.x) < 1 && Math.abs(d.x - b.x) < 1 && Math.abs(c.width - d.width) < 1)
          assert.ok(Math.abs(c.y - d.y) < 1 && c.y >= a.y + a.height, 'both lower cards start on the second grid row')
          assert.ok(Math.abs(e.x - a.x) < 1 && Math.abs(e.x + e.width - (b.x + b.width)) < 1 && e.y >= Math.max(c.y + c.height, d.y + d.height),
            'shared tasks span the grid below both columns')
        }
        await checkTeamRows(usage)
        const [treeTools, activityTools] = await Promise.all([runningOnly.boundingBox(), category('全部').boundingBox()])
        assert.ok(Math.abs(treeTools.y - activityTools.y) < 1 && Math.abs(treeTools.height - activityTools.height) < 1,
          'member and event filters share a control baseline')
        const viewport = page.viewportSize()
        await panel.evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
        await screenshot('team-populated')
        if (screenDirectory) {
          await page.setViewportSize({ width: 1280, height: 1600 })
          await panel.screenshot({ animations: 'disabled', path: path.join(screenDirectory, `${profile}-${expectedVersion}-team-grid.png`) })
          await page.setViewportSize(viewport)
        }
        await boardRegion.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await screenshot('team-populated-board')
        await eventButton(latest).click()
        await eventDetail.getByText(details[`${latest.sourceId}:${latest.seq}`].text, { exact: true }).waitFor()
        await checkTeamRows(eventDetail)
        assert.ok(await eventDetail.evaluate(node => document.activeElement === node))
        await page.emulateMedia({ colorScheme: 'dark' })
        await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'dark populated team')
        await checkTeamColors()
        await eventDetail.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await screenshot('team-populated-dark')

        await page.setViewportSize({ width: 560, height: 800 })
        const frame = page.locator('[data-sidebar-drawer]')
        await frame.waitFor()
        if (await frame.getAttribute('data-sidebar-collapsed') === null) {
          await frame.locator('[data-sidebar-mask]').click({ position: { x: 500, y: 100 } })
        }
        await page.locator('[data-sidebar-drawer][data-sidebar-collapsed]').waitFor()
        for (const width of [560, 375]) {
          await page.setViewportSize({ width, height: 800 })
          const regions = [tree, detail, activityRegion, eventDetail, usage, boardRegion]
          for (const [index, region] of regions.entries()) {
            assert.ok(await region.evaluate(node => node.scrollWidth <= node.clientWidth + 1), `horizontal overflow at ${width}px in ${region}`)
            if (index > 0) await checkPair(regions[index - 1], region, true)
          }
        }
        await checker.click()
        assert.ok(await detail.evaluate(node => document.activeElement === node))
        const [detailTitleBox, composerBox] = await Promise.all([detail.getByRole('heading').boundingBox(), page.locator('[data-composer-card]').boundingBox()])
        assert.ok(detailTitleBox.y + detailTitleBox.height <= composerBox.y, 'focused member detail is above the composer')
        const mobileReads = await intercepted.evaluate(state => state.reads.event)
        await checkLocalUpdate(panel, filterMember, () => filterMember.press('Enter'), ...retained)
        await checkEvents([latest, risk])
        await activityRegion.evaluate(node => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
        await screenshot('team-populated-mobile-375')
        await checkLocalUpdate(panel, clearMember, () => clearMember.press('Enter'), ...retained)
        await checkEvents(activity.events)
        assert.equal(await intercepted.evaluate(state => state.reads.event), mobileReads, 'narrow activity filtering preserves the loaded event')
        await page.setViewportSize(viewport)
      }
      const refreshTeam = button('刷新编队', panel)
      await eventButton(latest).press('Enter')
      const latestText = eventDetail.getByText(details[`${latest.sourceId}:${latest.seq}`].text, { exact: true })
      await latestText.waitFor()
      await checker.press('Enter')
      await runningOnly.press('Enter')
      await search.fill('接口核对')
      await filterMember.press('Enter')
      await category('回报').press('Enter')
      await composer.fill('切换标签时保留的草稿')
      await boardRegion.evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const beforeSwitch = await viewPosition(panel)
      const composerNode = await composer.elementHandle()
      const readsBeforeSwitch = await intercepted.evaluate(state => state.reads)
      await contextTab.click()
      await contextPanel.waitFor()
      await panel.waitFor({ state: 'detached' })
      await intercepted.evaluate(state => { state.hold(); state.ageSnapshot() })
      await teamTab.click()
      await until(() => refreshTeam.getAttribute('aria-busy'), 'stale team refresh is pending')
      assert.equal(await panel.getByText('正在读取编队…', { exact: true }).count(), 0)
      assert.deepEqual(await viewPosition(panel), beforeSwitch, 'team reentry restores its conversation scroll position')
      assert.ok(await composer.evaluate((node, original) => node === original, composerNode))
      await composerNode.dispose()
      assert.equal(await composer.innerText(), '切换标签时保留的草稿')
      assert.ok(await teamTab.evaluate(node => document.activeElement === node), 'restoring details does not steal tab focus')
      async function checkRestoredTeam() {
        assert.equal(await search.inputValue(), '接口核对')
        assert.equal(await runningOnly.getAttribute('aria-pressed'), 'true')
        assert.equal(await checker.getAttribute('aria-pressed'), 'true')
        assert.equal(await category('回报').getAttribute('aria-pressed'), 'true')
        assert.equal(await clearMember.count(), 1)
        await checkEvents([latest, risk])
        assert.equal(await latestText.count(), 1)
        assert.ok(await boardRegion.isVisible())
      }
      await checkRestoredTeam()
      assert.deepEqual(await intercepted.evaluate(state => state.reads), { ...readsBeforeSwitch, get: readsBeforeSwitch.get + 1 })
      await intercepted.evaluate(state => { state.renameTask('Review latest API compatibility'); state.release() })
      await boardRegion.getByRole('listitem').filter({ hasText: 'Review latest API compatibility' }).waitFor()
      await checkRestoredTeam()

      await intercepted.evaluate(state => { state.fail('模拟编队刷新失败'); state.hold() })
      await checkLocalUpdate(panel, refreshTeam, async () => {
        await refreshTeam.press('Enter')
        await until(() => refreshTeam.getAttribute('aria-busy'), 'team refresh is pending')
        assert.ok(await refreshTeam.evaluate(node => document.activeElement === node))
        await intercepted.evaluate(state => state.release())
        await panel.getByRole('alert').filter({ hasText: '模拟编队刷新失败' }).waitFor()
      }, ...retained)
      await checkRestoredTeam()
      await intercepted.evaluate(state => state.fail(undefined))
      await refreshTeam.press('Enter')
      await panel.getByText('模拟编队刷新失败', { exact: true }).waitFor({ state: 'detached' })

      await composer.fill('')
      await intercepted.evaluate(state => state.hold())
      await refreshTeam.press('Enter')
      await until(() => refreshTeam.getAttribute('aria-busy'), 'team refresh pending before leaving the session')
      await page.getByText(/^(新会话|New [Ss]ession)$/).first().click()
      await panel.waitFor({ state: 'detached' })
      assert.ok(await intercepted.evaluate(state => state.aborted()), 'leaving the team aborts its in-flight request')
      await intercepted.evaluate(state => state.release())
      await composer.fill('另一独立编队会话')
      await composer.press('Enter')
      await page.getByText('隔离测试会话回复。', { exact: true }).last().waitFor({ timeout: 20_000 })
      await teamTab.click()
      await lead.waitFor()
      assert.equal(await memberRows.count(), 1)
      assert.equal(await search.count(), 0)
      assert.equal(await activityRegion.count(), 0)
      assert.equal(await eventDetail.count(), 0)
      assert.equal(await boardRegion.count(), 0)
      assert.deepEqual(pageErrors, [])
      console.log(`PASS ${expectedVersion} native team layouts, local filters, restored tab state, in-place refresh and session isolation`)
    } finally {
      page.off('response', captureTeamResponse)
      await intercepted.evaluate(state => state.restore())
      await intercepted.dispose()
    }
    break smoke
  }
  if (!enhanceOnly && !projectsOnly) {
    let updateChecks = 0
    function countUpdateChecks(request) {
      if (request.method() !== 'POST' || !request.url().endsWith('/api/dsh-powertools')) return
      if (request.postDataJSON()?.feature === 'update-check') updateChecks++
    }
    page.on('request', countUpdateChecks)
    await page.getByRole('button', { name: /^(插件|Plugins)$/ }).click()
    const bundleCard = page.locator('[data-plugin-package="dsh-powertools"]')
    await bundleCard.getByText(/^(DSH 工具箱|DSH PowerTools)$/).click()
    const embedded = page.locator('[data-plugin-detail="dsh-powertools"] [data-plugin-config] .dpt-inline')
    await button('概览', embedded).waitFor()
    assert.equal(await button('概览', embedded).getAttribute('aria-pressed'), 'true')
    await embedded.getByRole('region', { name: '日期趋势' }).waitFor()
    const emptyDistribution = embedded.getByRole('region', { name: '工作区 Token 分布', exact: true })
    await emptyDistribution.getByText('没有可绘制的 Token 用量。', { exact: true }).waitFor()
    assert.equal(await emptyDistribution.locator('.dpt-workspace-ring').count(), 0)
    assert.equal(await embedded.locator('.dpt-version').count(), 0)
    await button('会话', embedded).click()
    await seg('未归档', embedded).waitFor()
    assert.equal(await embedded.locator('h1').count(), 0)
    assert.equal(await embedded.getByText('服务已注册').count(), 0)
    assert.equal(await embedded.getByText('使用与诊断').count(), 0)
    assert.deepEqual(await embedded.evaluate(node => {
      const css = getComputedStyle(node)
      return [css.maxWidth, css.padding, css.overflowY, css.containerType]
    }), ['none', '0px', 'visible', 'inline-size'])
    await button('MCP', embedded).click()
    await button('新增服务器', embedded).waitFor()
    await button('工具箱').click()
    const titleStyle = await mainPanel.getByRole('heading', { name: '工具箱', exact: true }).evaluate(node => {
      const css = getComputedStyle(node)
      return [css.fontSize, css.lineHeight, css.fontWeight]
    })
    assert.deepEqual(titleStyle, ['20px', '28px', '500'])
    await mainPanel.locator('.dpt-page-head svg[data-icon="layout-grid"]').waitFor()
    await button('工具箱').locator('svg[data-icon="layout-grid"]').waitFor()
    assert.equal(await mainPanel.locator('.dpt-page-inner').evaluate(node => getComputedStyle(node).maxWidth), '960px')
    if (desktop) {
      assert.equal(await page.locator('html').getAttribute('data-platform'), 'darwin')
      assert.equal(await mainPanel.locator('.dpt-page-head').evaluate(node => {
        const css = getComputedStyle(node)
        return parseFloat(css.paddingTop) === 28 + (parseFloat(css.getPropertyValue('--dsh-frame-top-clearance')) || 0)
      }), true)
    }
    assert.equal(await mainPanel.locator('.dpt-version').count(), 0)
    await page.getByText(/^(新会话|New [Ss]ession)$/).first().click()
    page.off('request', countUpdateChecks)
    assert.equal(updateChecks, 0, 'opening either toolbox entry must not request an update check')
    console.log('PASS Sidebar and bundle configuration entry, clean header without diagnostic noise, and container sizing')
  }
  const api = (feature, payload = {}) => page.evaluate(async ({ feature, payload }) => {
    const response = await fetch('api/dsh-powertools', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ feature, ...payload }) })
    return { status: response.status, value: await response.json() }
  }, { feature, payload })
  const capabilities = (await api('capabilities')).value
  assert.ok(['native', 'browse'].includes(capabilities.projectDirectoryPicker))
  assert.deepEqual(capabilities, {
    version: manifest.version, profilePath: path.join(home, 'profiles', profile, 'cordis.patch.yml'),
    sessionDelete: true, projects: true, projectDirectoryPicker: capabilities.projectDirectoryPicker, sessionSearch: true, sessionAnalysis: true, environment: true, mcp: true, credentials: true, skills: true, instructions: true, jobs: true, schedule: true, enhance: true, agentTeam: true,
  })
  if (projectsOnly) {
    // The sidebar plus must open PowerTools' project dialog (not the host's single-folder chooser), with the multi-folder picker available.
    const addWorkspace = page.getByRole('button', { name: '添加工作区', exact: true }).first()
    await addWorkspace.waitFor()
    await addWorkspace.click()
    const createDialog = page.getByRole('dialog', { name: '创建项目', exact: true })
    await createDialog.waitFor()
    await button('添加文件夹', createDialog).click()
    const createPicker = page.getByRole('dialog', { name: '选择工程目录', exact: true })
    await createPicker.waitFor()
    await button('返回项目', createPicker).click()
    await button('取消', createDialog).click()
    await createDialog.waitFor({ state: 'hidden' })
    console.log('PASS sidebar add workspace opens the multi-folder project dialog')
    // An existing source starts the real folder browser inside this test's temporary workspace.
    const existing = path.join(cwd, 'Original source')
    const folderName = 'LongFolderName'.repeat(6)
    const child = path.join(cwd, folderName)
    const destination = path.join(cwd, 'Browse only')
    await mkdir(existing)
    await mkdir(child)
    await mkdir(path.join(destination, 'Nested folder'), { recursive: true })
    const rule = path.join(child, 'AGENTS.md')
    await writeFile(rule, '# Isolated project instructions\n')
    const project = await api('projects', { action: 'create', name: 'Picker smoke', paths: [existing], writable: false })
    assert.equal(project.status, 200, JSON.stringify(project.value))
    const { workspaceId } = project.value
    const workspaceRow = page.locator(`[data-row-key="workspace:${workspaceId}"]`)
    await workspaceRow.click({ button: 'right' })
    await page.getByRole('menuitem', { name: '管理工程目录', exact: true }).click()
    const manager = page.getByRole('dialog', { name: '管理工程目录', exact: true })
    await button('添加文件夹', manager).click()
    const picker = page.getByRole('dialog', { name: '选择工程目录', exact: true })
    const current = picker.getByRole('checkbox', { name: '勾选当前目录', exact: true })
    const checkChild = picker.getByRole('checkbox', { name: `勾选 ${folderName}`, exact: true })
    const filter = picker.getByRole('searchbox')
    const entry = picker.getByRole('textbox', { name: '文件夹路径', exact: true })
    const add = count => button(`添加已选（${count}）`, picker)
    await checkChild.waitFor()
    const viewport = page.viewportSize()
    if (!desktop) await page.setViewportSize({ width: 390, height: 740 })
    async function checkDialogFits(control) {
      const bounds = await control.evaluate(node => {
        const { left, right } = node.getBoundingClientRect()
        return { left, right, viewport: innerWidth, scroll: node.scrollWidth, client: node.clientWidth }
      })
      assert.ok(bounds.left >= 0 && bounds.right <= bounds.viewport && bounds.scroll <= bounds.client + 1,
        `the dialog and its contents fit the viewport horizontally: ${JSON.stringify(bounds)}`)
    }
    await checkDialogFits(picker)
    assert.ok(await add(0).isDisabled())
    await current.check()
    assert.ok(await add(1).isEnabled())
    await current.uncheck()
    assert.ok(await add(0).isDisabled())
    await current.check()
    await checkChild.check()
    assert.ok(await add(2).isEnabled())
    await checkDialogFits(picker)
    await filter.fill(folderName)
    assert.equal(await button('Browse only', picker).count(), 0)
    await button('输入路径', picker).click()
    const missing = path.join(cwd, 'Missing folder')
    await entry.fill(missing)
    await entry.press('Enter')
    await picker.getByRole('alert').waitFor()
    assert.equal(await entry.inputValue(), missing)
    assert.equal(await filter.inputValue(), folderName)
    assert.ok(await checkChild.isChecked())
    assert.ok(await current.isDisabled())
    await entry.fill(`  ${destination}  `)
    await button('前往', picker).click()
    await button('Nested folder', picker).waitFor()
    await entry.waitFor({ state: 'hidden' })
    assert.equal(await filter.inputValue(), '')
    assert.equal(await current.isChecked(), false)
    assert.deepEqual((await api('projects', { action: 'read', workspaceId })).value.paths, [existing])
    await add(2).click()
    await manager.waitFor()
    const selectedPaths = manager.getByRole('region', { name: '工程目录' }).getByRole('listitem').locator('[dir="ltr"]')
    assert.deepEqual(await selectedPaths.allTextContents(), [existing, cwd, child])
    await button('保存', manager).click()
    await manager.waitFor({ state: 'hidden' })
    assert.deepEqual((await api('projects', { action: 'read', workspaceId })).value.paths, [existing, cwd, child])

    if (!desktop) await page.setViewportSize(viewport)
    await button('工具箱').click()
    await button('Skill', mainPanel).click()
    await mainPanel.getByRole('combobox', { name: 'Skill 工作区' }).selectOption(workspaceId)
    await button('指令文件', mainPanel).click()
    const instruction = activePanel.locator('li[data-instruction-id]').filter({ has: button(`${folderName}/AGENTS.md`) })
    await button(`${folderName}/AGENTS.md`, instruction).click()
    await button('移除', instruction).click()
    const removal = page.getByRole('dialog', { name: `移除 AGENTS.md（工程 · ${folderName}）`, exact: true })
    const physicalPath = removal.getByText(rule, { exact: true })
    if (!desktop) await page.setViewportSize({ width: 390, height: 740 })
    await removal.waitFor()
    await checkDialogFits(removal)
    await physicalPath.waitFor()
    if (!desktop) assert.ok(await physicalPath.evaluate(node => {
      const text = document.createRange()
      text.selectNodeContents(node)
      return new Set([...text.getClientRects()].map(rect => rect.top)).size > 1
    }), 'the full physical path wraps across lines on a narrow screen')
    await button('取消', removal).click()
    await removal.waitFor({ state: 'hidden' })
    assert.equal(await readFile(rule, 'utf8'), '# Isolated project instructions\n')
    if (desktop) {
      const dropSingle = path.join(cwd, 'Dropped single')
      const dropMultiA = path.join(cwd, 'Dropped multi A')
      const dropMultiB = path.join(cwd, 'Dropped multi B')
      const dialogDropA = path.join(cwd, 'Dialog drop A')
      const dialogDropB = path.join(cwd, 'Dialog drop B')
      const dialogFile = path.join(cwd, 'Dialog drop.txt')
      await Promise.all([dropSingle, dropMultiA, dropMultiB, dialogDropA, dialogDropB].map(directory => mkdir(directory)))
      await writeFile(dialogFile, 'not a folder\n')
      const dropPoint = await page.evaluate(() => {
        const toggle = document.querySelector('[data-sidebar-toggle]')
        let column = null
        for (let node = toggle; node?.parentElement && node.parentElement !== document.body; node = node.parentElement) {
          if (node.parentElement.style?.gridTemplateColumns) { column = node; break }
        }
        const rect = (column ?? toggle)?.getBoundingClientRect()
        if (!rect) return null
        return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2), width: rect.width }
      })
      assert.ok(dropPoint?.width > 100, `sidebar column available for drop: ${JSON.stringify(dropPoint)}`)
      const dragClient = await page.context().newCDPSession(page)
      async function dragStart(files, point = dropPoint) {
        const data = { items: [], files, dragOperationsMask: 1 }
        await dragClient.send('Input.dispatchDragEvent', { type: 'dragEnter', x: point.x, y: point.y, data })
        await dragClient.send('Input.dispatchDragEvent', { type: 'dragOver', x: point.x, y: point.y, data })
        return data
      }
      async function dragDrop(data, point = dropPoint) {
        await dragClient.send('Input.dispatchDragEvent', { type: 'drop', x: point.x, y: point.y, data })
      }
      const cancelData = await dragStart([dropSingle])
      await page.locator('.dpt-sidebar-drop').waitFor()
      await dragClient.send('Input.dispatchDragEvent', { type: 'dragCancel', x: dropPoint.x, y: dropPoint.y, data: cancelData })
      await page.locator('.dpt-sidebar-drop').waitFor({ state: 'hidden', timeout: 5000 })
      assert.equal(await page.locator('[data-row-key^="workspace:"]').filter({ hasText: 'Dropped single' }).count(), 0)

      const singleData = await dragStart([dropSingle])
      await page.locator('.dpt-sidebar-drop').waitFor()
      await dragDrop(singleData)
      await page.locator('.dpt-sidebar-drop').waitFor({ state: 'hidden' })
      assert.equal(await page.getByRole('dialog', { name: '创建项目', exact: true }).count(), 0)
      const droppedSingleRow = page.locator('[data-row-key^="workspace:"]').filter({ hasText: 'Dropped single' }).first()
      await droppedSingleRow.waitFor()
      const singleWorkspaceId = (await droppedSingleRow.getAttribute('data-row-key')).replace(/^workspace:/, '')
      assert.deepEqual((await api('projects', { action: 'read', workspaceId: singleWorkspaceId })).value.paths, [dropSingle])

      const multiData = await dragStart([dropMultiA, dropMultiB])
      await page.locator('.dpt-sidebar-drop').waitFor()
      await dragDrop(multiData)
      await page.locator('.dpt-sidebar-drop').waitFor({ state: 'hidden' })
      const dropDialog = page.getByRole('dialog', { name: '创建项目', exact: true })
      await dropDialog.waitFor()
      const droppedRows = dropDialog.getByRole('region', { name: '工程目录' }).getByRole('listitem').locator('[dir="ltr"]')
      assert.deepEqual(await droppedRows.allTextContents(), [dropMultiA, dropMultiB])
      const createDropped = button('创建项目', dropDialog)
      assert.ok(await createDropped.isDisabled())
      await dropDialog.getByRole('textbox', { name: '项目名称', exact: true }).fill('Dropped multi project')
      assert.ok(await createDropped.isEnabled())
      await createDropped.click()
      await dropDialog.waitFor({ state: 'hidden' })
      const droppedMultiRow = page.locator('[data-row-key^="workspace:"]').filter({ hasText: 'Dropped multi project' }).first()
      await droppedMultiRow.waitFor()
      const multiWorkspaceId = (await droppedMultiRow.getAttribute('data-row-key')).replace(/^workspace:/, '')
      assert.deepEqual((await api('projects', { action: 'read', workspaceId: multiWorkspaceId })).value.paths, [dropMultiA, dropMultiB])

      await addWorkspace.click()
      const dragDialog = page.getByRole('dialog', { name: '创建项目', exact: true })
      await dragDialog.waitFor()
      const dialogPoint = await dragDialog.evaluate(node => {
        const rect = node.getBoundingClientRect()
        return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) }
      })
      const dialogDropzone = dragDialog.locator('.dpt-project-dropzone')
      const dragDialogRows = dragDialog.getByRole('region', { name: '工程目录' }).getByRole('listitem').locator('[dir="ltr"]')
      const dialogCancelData = await dragStart([dialogDropA], dialogPoint)
      await dialogDropzone.waitFor()
      assert.match(await dialogDropzone.textContent(), /松开以添加文件夹/)
      await dragClient.send('Input.dispatchDragEvent', { type: 'dragCancel', x: dialogPoint.x, y: dialogPoint.y, data: dialogCancelData })
      await dialogDropzone.waitFor({ state: 'hidden', timeout: 5000 })
      assert.equal(await dragDialogRows.count(), 0)

      const fileData = await dragStart([dialogFile], dialogPoint)
      await dragDialog.locator('.dpt-project-dropzone').waitFor()
      await dragDrop(fileData, dialogPoint)
      await dialogDropzone.waitFor({ state: 'hidden' })
      await dragDialog.getByRole('alert').filter({ hasText: '仅支持将文件夹拖入工程目录列表。' }).waitFor()
      assert.equal(await dragDialogRows.count(), 0)

      const dialogData = await dragStart([dialogDropA, dialogDropB], dialogPoint)
      await dragDialog.locator('.dpt-project-dropzone').waitFor()
      await dragDrop(dialogData, dialogPoint)
      await dialogDropzone.waitFor({ state: 'hidden' })
      assert.deepEqual(await dragDialogRows.allTextContents(), [dialogDropA, dialogDropB])

      const duplicateData = await dragStart([dialogDropA], dialogPoint)
      await dragDialog.locator('.dpt-project-dropzone').waitFor()
      await dragDrop(duplicateData, dialogPoint)
      await dialogDropzone.waitFor({ state: 'hidden' })
      await dragDialog.getByRole('alert').filter({ hasText: '此文件夹已经添加。' }).waitFor()
      assert.deepEqual(await dragDialogRows.allTextContents(), [dialogDropA, dialogDropB])
      assert.equal(await dragDialog.getByRole('textbox', { name: '项目名称', exact: true }).inputValue(), '')

      await dragDialog.getByRole('textbox', { name: '项目名称', exact: true }).fill('Dialog dropped project')
      await button('创建项目', dragDialog).click()
      await dragDialog.waitFor({ state: 'hidden' })
      const dialogWorkspaceRow = page.locator('[data-row-key^="workspace:"]').filter({ hasText: 'Dialog dropped project' }).first()
      await dialogWorkspaceRow.waitFor()
      const dialogWorkspaceId = (await dialogWorkspaceRow.getAttribute('data-row-key')).replace(/^workspace:/, '')
      assert.deepEqual((await api('projects', { action: 'read', workspaceId: dialogWorkspaceId })).value.paths, [dialogDropA, dialogDropB])
      await dragClient.detach()
      console.log('PASS sidebar folder drop creates one workspace directly or prefills the multi-folder project dialog')
      console.log('PASS project dialog folder drop appends folders, rejects files/duplicates and clears cancelled drags')
    }
    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${expectedVersion} project picker selection, typed paths, saved sources and narrow instruction removal`)
    break smoke
  }
  if (skillDiffOnly) {
    const catalog = path.join(home, 'profiles', profile, 'powertools-skill-repositories')
    const skillName = 'dpt-upstream-test'
    const skillId = 'test-skill'
    const repositoryId = 'test-repository'
    const repoName = 'fixture/skills'
    const writeSnapshot = async (revision, body) => {
      const snapshot = `checkout-${revision.repeat(6)}`
      const source = path.join(catalog, snapshot, 'source', skillName)
      await mkdir(source, { recursive: true })
      await writeFile(path.join(source, 'SKILL.md'), `---\nname: ${skillName}\ndescription: Skill comparison fixture\n---\n${body}\n`)
      await writeFile(path.join(source, 'reference.txt'), revision)
      await writeFile(path.join(catalog, 'repositories.json'), JSON.stringify([{
        id: repositoryId, name: repoName, url: `https://github.com/${repoName}`, checkedAt: Date.now(),
        snapshot, commit: revision.repeat(40), skills: [{ id: skillId, relative: skillName, name: skillName, description: 'Skill comparison fixture' }],
      }]))
    }
    await writeSnapshot('a', 'Original markdown')
    await button('工具箱').click()
    await button('Skill', mainPanel).click()
    await button('仓库管理', mainPanel).click()
    const repoRow = activePanel.locator('.dpt-row').filter({ has: button(repoName) })
    await button(repoName, repoRow).click()
    await activePanel.getByLabel('仓库 Skill 安装位置').selectOption('personal')
    await button(`安装 ${skillName}`, repoRow).click()
    const installedRow = activePanel.locator('.dpt-row').filter({ has: button(skillName) })
    await installedRow.waitFor()
    const localPath = path.join(home, 'skills', skillName, 'SKILL.md')
    const initialText = await readFile(localPath, 'utf8')
    const editedText = initialText.replace('Original markdown', 'Edited local markdown')
    await writeFile(localPath, editedText)
    await writeSnapshot('b', 'Updated upstream markdown')
    await button('刷新 Skill', mainPanel).click()
    await installedRow.getByText('有上游更新').waitFor()
    await button(skillName, installedRow).click()
    await button('查看更新差异', installedRow).click()
    const diff = page.getByRole('dialog', { name: `Skill 差异 · ${skillName}` })
    await diff.locator('[data-diff="-"]').getByText(/Edited local markdown/).waitFor()
    await diff.locator('[data-diff="+"]').getByText(/Updated upstream markdown/).waitFor()
    await diff.getByText('reference.txt', { exact: true }).first().waitFor()
    await diff.getByText('安装后的本地改动 (1)', { exact: true }).waitFor()
    await screenshot('skill-update-diff')
    assert.equal(await readFile(localPath, 'utf8'), editedText)
    await button('关闭', diff).click()
    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${expectedVersion} Skill update detection and read-only diff UI`)
    break smoke
  }
  const checkDraft = expected => until(async () => (await composer.innerText()).trim() === expected, `draft ${expected}`)
  await composer.fill('整理季度销售数据，保留原始文件。\n输出按地区汇总。')
  async function checkEnhanceButton(control) {
    assert.equal(await control.innerText(), '')
    const native = await send.elementHandle()
    try {
      const actual = await control.evaluate((node, primary) => {
        const a = node.getBoundingClientRect(), b = primary.getBoundingClientRect()
        const css = getComputedStyle(node), nativeCSS = getComputedStyle(primary)
        return {
          shape: [a.width === a.height && a.width === b.width && a.height === b.height,
            Math.abs(a.top - b.top) < .5,
            a.right < b.left && node.closest('[data-composer-card]') === primary.closest('[data-composer-card]'),
            css.borderRadius === nativeCSS.borderRadius, css.getPropertyValue('corner-shape') === nativeCSS.getPropertyValue('corner-shape')],
          fill: css.backgroundColor, image: css.backgroundImage, opacity: css.opacity,
        }
      }, native)
      assert.deepEqual(actual.shape, [true, true, true, true, true])
      assert.match(actual.fill, /^rgb\(/)
      assert.equal(actual.image, 'none')
      assert.equal(actual.opacity, '1')
    } finally { await native.dispose() }
  }
  await enhance.locator('svg').waitFor()
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme })
    await until(() => page.locator('body').evaluate((node, dark) => node.hasAttribute('data-ds-dark-theme') === dark,
      colorScheme === 'dark'), 'composer ' + colorScheme + ' theme')
    await checkEnhanceButton(enhance)
    await enhance.hover()
    await until(() => enhance.evaluate(node => !node.getAnimations().length), 'enhance hover transition')
    await checkEnhanceButton(enhance)
    await page.mouse.move(0, 0)
    await screenshot('composer-' + colorScheme)
  }
  await enhance.click()
  await checkDraft('目标：整理季度销售数据，保留原始文件。\n输出按地区汇总。\n交付物：待确认。')
  assert.equal(await dialog.count(), 0)
  assert.equal(await composer.evaluate(node => document.activeElement === node), true)
  const undoEnhancement = button('撤销增强')
  await undoEnhancement.locator('svg').waitFor()
  await checkEnhanceButton(enhance)
  await undoEnhancement.click()
  await checkDraft('整理季度销售数据，保留原始文件。\n输出按地区汇总。')
  const readModelRequests = async () => (await readFile(modelRequests, 'utf8')).trim().split('\n').map(line => JSON.parse(line))
  const lines = await readModelRequests()
  assert.equal(lines.length, 1)
  assert.equal(lines[0].messages.length, 1)
  assert.equal(lines[0].messages[0].role, 'user')
  assert.equal(lines[0].text, '整理季度销售数据，保留原始文件。\n输出按地区汇总。')
  assert.ok(!lines[0].tools?.length)
  await composer.fill('模拟失败')
  await button('增强').click()
  await page.locator('.dpt-composer [role=alert]').waitFor()
  await button('关闭反馈', page.locator('.dpt-composer')).click()
  await page.locator('.dpt-composer [role=alert]').waitFor({ state: 'hidden' })
  await checkDraft('模拟失败')
  await composer.fill('模拟慢速并取消')
  await enhance.click()
  await checkEnhanceButton(cancelEnhancement)
  assert.equal(await cancelEnhancement.getAttribute('aria-busy'), 'true')
  const spinner = cancelEnhancement.locator('svg')
  assert.notEqual(await spinner.evaluate(node => getComputedStyle(node).animationName), 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.notEqual(await spinner.evaluate(node => getComputedStyle(node).animationName), 'none')
  await page.emulateMedia({ reducedMotion: null })
  await cancelEnhancement.click()
  await enhance.waitFor()
  await checkDraft('模拟慢速并取消')
  await composer.fill('模拟慢速并继续编辑')
  await button('增强').click()
  await composer.fill('保留用户新编辑')
  await enhance.waitFor()
  await setTimeout(2300)
  assert.equal(await dialog.count(), 0)
  await checkDraft('保留用户新编辑')
  await composer.fill('工具箱会话验证 A')
  await composer.press('Enter')
  await page.getByText('隔离测试会话回复。', { exact: true }).last().waitFor({ timeout: 20_000 })
  await composer.fill('顺手补充上面回复的细节')
  await enhance.click()
  await checkDraft('目标：补充「隔离测试会话回复。」的细节\n交付物：待确认。')
  assert.match(await undoEnhancement.getAttribute('title') ?? '', /参考最近 2 条上下文/)
  const contextualLog = (await readModelRequests()).at(-1)
  assert.equal(contextualLog.enhancement, true)
  assert.equal(contextualLog.text, '顺手补充上面回复的细节')
  const conversation = log => log.messages.flatMap(({ role, content }) =>
    (Array.isArray(content) ? content : [content]).map(block => [role, typeof block === 'string' ? block : block.text]))
  assert.deepEqual(conversation(contextualLog), [
    ['user', '工具箱会话验证 A'], ['assistant', '隔离测试会话回复。'], ['user', '顺手补充上面回复的细节'],
  ])
  assert.deepEqual(contextualLog.system, lines[0].system)
  await undoEnhancement.click()
  await checkDraft('顺手补充上面回复的细节')
  await composer.fill('模拟慢速并切换会话')
  await button('增强').click()
  await page.getByText(/^(新会话|New [Ss]ession)$/).first().click()
  await checkDraft('')
  await setTimeout(2300)
  assert.equal(await dialog.count(), 0)
  await screenshot('composer-enhance')
  await composer.fill('顺手补充上面回复的细节')
  await enhance.click()
  await checkDraft('目标：顺手补充上面回复的细节\n交付物：待确认。')
  const isolatedLog = (await readModelRequests()).at(-1)
  assert.equal(isolatedLog.enhancement, true)
  assert.deepEqual(conversation(isolatedLog), [['user', '顺手补充上面回复的细节']])
  assert.deepEqual(isolatedLog.system, lines[0].system)
  assert.doesNotMatch(await undoEnhancement.getAttribute('title') ?? '', /参考最近/)
  await composer.fill('')
  console.log('PASS Enhance matches Send circle, size and alignment with opaque light/dark fill, animation, direct replace, undo, cancel and draft protection')
  if (enhanceOnly) {
    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${process.platform} ${process.arch} @deepseek-ai/dsh ${expectedVersion} ${profile} enhancement integration`)
    break smoke
  }

  if (dashboardsOnly) {
    const reads = new Map()
    const contentSearchRequests = []
    page.on('request', request => {
      if (request.method() !== 'POST' || !request.url().endsWith('/api/dsh-powertools')) return
      const payload = request.postDataJSON()
      const { feature, action } = payload
      if (action === 'summary' || action === 'list') reads.set(feature, (reads.get(feature) ?? 0) + 1)
      if (feature === 'sessions' && action === 'search') contentSearchRequests.push(payload.query)
    })
    const requestCount = feature => reads.get(feature) ?? 0
    await button('工具箱').click()
    await activePanel.getByRole('heading', { name: '会话统计' }).waitFor()
    assert.deepEqual([...reads], [['session-analysis', 1]])
    assert.equal(await mainPanel.locator('.dpt-tab-panel').count(), 1)
    const timeZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
    const sample = await api('session-analysis', { action: 'summary', timeZone })
    assert.equal(sample.status, 200, JSON.stringify(sample.value))
    const session = sample.value.sessions.find(item => item.turns > 0 && item.cwd === sessionWorkspace)
    assert.ok(session?.workspaceId)
    const targetSession = activePanel.locator(`li[data-session-id="${session.sessionId}"]`)
    const restoredWorkspaceId = session.workspaceId
    const toolboxTabs = mainPanel.getByRole('navigation', { name: '工具箱功能' })
    assert.equal(await toolboxTabs.getByRole('button').first().innerText(), '概览')
    assert.equal(await button('概览', toolboxTabs).getAttribute('aria-pressed'), 'true')
    assert.equal(await button('会话', toolboxTabs).getAttribute('aria-pressed'), 'false')
    await mainPanel.getByRole('heading', { name: '会话统计' }).waitFor()
    const analytics = await api('session-analysis', { action: 'summary', sessionIds: [session.sessionId], timeZone })
    assert.equal(analytics.status, 200, JSON.stringify(analytics.value))
    const stats = activePanel.getByRole('region', { name: '会话统计', exact: true })
    const statsToggle = button('统计明细', stats)
    await statsToggle.waitFor()
    if (!desktop) {
      await page.emulateMedia({ colorScheme: 'light' })
      await until(() => page.locator('body').evaluate(node => !node.hasAttribute('data-ds-dark-theme')), 'analysis light theme')
    }
    assert.equal(await statsToggle.getAttribute('aria-expanded'), 'false')
    const trend = activePanel.getByRole('region', { name: '日期趋势' })
    const trendMetric = trend.getByRole('combobox', { name: '趋势指标' })
    const points = trend.locator('.dpt-trend-point')
    const reading = trend.locator('.dpt-trend-reading')
    const timeRange = activePanel.getByRole('combobox', { name: '时间范围' })
    assert.equal(await timeRange.inputValue(), '30')
    await until(async () => await points.count() === 30, '30-day overview chart')
    const breakdown = activePanel.locator('.dpt-overview-breakdown')
    const detailTools = breakdown.locator('.dpt-overview-detail-tools')
    const groups = breakdown.getByRole('region', { name: '分组明细', exact: true })
    const groupRows = groups.locator('.dpt-compare-row')
    const groupButtons = groupRows.locator('button[aria-expanded]')
    for (const name of ['分组明细', '会话排行', '工具排行']) await button(name, detailTools).waitFor()
    assert.equal(await groups.locator('h3').count(), 0)
    const charts = activePanel.locator('.dpt-overview-charts')
    const distribution = charts.getByRole('region', { name: '工作区 Token 分布', exact: true })
    const ring = distribution.locator('.dpt-workspace-ring')
    await ring.waitFor()
    const [statsBox, chartsBox, toolsBox] = await Promise.all([
      stats.boundingBox(), charts.boundingBox(), detailTools.boundingBox(),
    ])
    assert.ok(statsBox.y + statsBox.height <= chartsBox.y + 1)
    assert.ok(chartsBox.y + chartsBox.height <= toolsBox.y + 1)
    assert.equal(await charts.getByRole('region', { name: '日期趋势' }).count(), 1)
    await screenshot('overview-light')
    const activePoint = trend.locator('.dpt-trend-point[aria-pressed="true"]')
    await activePoint.press('Home')
    assert.equal(await points.first().getAttribute('aria-pressed'), 'true')
    await activePoint.press('End')
    assert.equal(await points.last().getAttribute('aria-pressed'), 'true')
    await button('上一个时间点', trend).click()
    assert.equal(await points.nth(28).getAttribute('aria-pressed'), 'true')
    await button('下一个时间点', trend).click()
    assert.equal(await points.last().getAttribute('aria-pressed'), 'true')
    const matchingDay = sample.value.byDate.find(group => group.key === session.date)
    const formattedNumber = value => page.evaluate(value => new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }).format(value), value)
    const workspaceSelect = activePanel.getByRole('combobox', { name: '全部工作区' })
    await workspaceSelect.selectOption(restoredWorkspaceId)
    const filtered = await api('session-analysis', { action: 'summary', timeZone, workspaceId: restoredWorkspaceId, dateFrom: session.date, dateTo: session.date })
    assert.equal(filtered.status, 200)
    await stats.locator('.dpt-data-overview dd').first().getByText(await formattedNumber(filtered.value.sessionCount), { exact: true }).waitFor()
    await workspaceSelect.selectOption('')
    const countingDay = trend.getByRole('button', { name: `${session.date}，${await formattedNumber(matchingDay.sessions)} 个`, exact: true })
    await countingDay.click()
    await reading.getByText(`${await formattedNumber(matchingDay.sessions)} 个`, { exact: true }).waitFor()
    await trendMetric.selectOption('totalTokens')
    assert.equal(matchingDay.totalTokens, 1_251_500)
    const compactTotal = `${await formattedNumber(1.25)}m`
    await stats.locator('.dpt-data-overview dd').nth(1).getByText(compactTotal, { exact: true }).waitFor()
    await reading.getByText(`${compactTotal} Token`, { exact: true }).waitFor()
    const legendItems = distribution.getByRole('listitem')
    assert.equal(await legendItems.count(), 1)
    const workspaceLegend = await legendItems.first().innerText()
    assert.ok(workspaceLegend.includes(compactTotal) && workspaceLegend.includes('100%'), workspaceLegend)
    await trend.locator('.dpt-trend-axis').getByText('1m', { exact: true }).waitFor()
    await trendMetric.selectOption('averageTurnMs')
    await reading.getByText(`${matchingDay.timedTurns} 个计时轮次`, { exact: true }).waitFor()
    const dayRow = groupRows.filter({ has: button(session.date) })
    const dayButton = button(session.date, dayRow)
    assert.equal(await dayButton.getAttribute('aria-expanded'), 'false')
    await dayButton.press('Enter')
    assert.equal(await dayButton.getAttribute('aria-expanded'), 'true')
    const totalFact = dayRow.locator('dl > div').filter({ has: page.getByText('记录的总量', { exact: true }) })
    await totalFact.locator('dd').getByText(compactTotal, { exact: true }).waitFor()
    await dayRow.locator('dd').getByText(`${await formattedNumber(1.5)}k`, { exact: true }).waitFor()
    await dayButton.press('Space')
    assert.equal(await dayButton.getAttribute('aria-expanded'), 'false')
    await totalFact.waitFor({ state: 'hidden' })
    await trendMetric.selectOption('toolErrors')
    await reading.getByText(`${matchingDay.toolErrors} 次`, { exact: true }).waitFor()
    const filters = mainPanel.getByRole('button', { name: /^筛选(?: \(\d+\))?$/ })
    assert.equal(await activePanel.getByRole('combobox', { name: '全部模型' }).count(), 0)
    await filters.click()
    const modelFilter = activePanel.getByRole('combobox', { name: '全部模型' })
    await modelFilter.waitFor()
    await activePanel.getByRole('combobox', { name: '全部 Provider' }).waitFor()
    const model = sample.value.options.models.find(item => item.key !== 'unknown')
    assert.ok(model)
    // Keep the previous report mounted while two filter requests are in flight.
    const delayedOverview = await page.evaluateHandle(() => {
      const original = window.fetch
      const pending = []
      const calls = []
      let failNext = false
      window.fetch = function (input, init) {
        if (input === 'api/dsh-powertools' && init?.method === 'POST') {
          const payload = JSON.parse(init.body)
          if (payload.feature === 'session-analysis' && payload.action === 'summary') {
            calls.push(payload)
            if (failNext) {
              failNext = false
              return Promise.resolve(new Response(JSON.stringify({ error: '模拟筛选读取失败' }), {
                status: 502, headers: { 'content-type': 'application/json' },
              }))
            }
            // Deliver even cancelled requests so the test exercises the stale-response guard.
            return new Promise((resolve, reject) => pending.push(async () => {
              try {
                const response = await original.call(this, input, { ...init, signal: undefined })
                resolve(Response.json(await response.json(), { status: response.status }))
              } catch (error) { reject(error) }
            }))
          }
        }
        return original.call(this, input, init)
      }
      return {
        pending, calls,
        setFailNext() { failNext = true },
        release(index) { return pending[index]() },
        restore() { window.fetch = original },
      }
    })
    const analysisPanel = activePanel.locator('.dpt-panel').first()
    if (await statsToggle.getAttribute('aria-expanded') !== 'true') await statsToggle.click()
    const retainedPointCount = await points.count()
    const retainedFactCount = await stats.locator('.dpt-data-overview dd').count()
    assert.ok(retainedFactCount >= 4)
    await modelFilter.selectOption(model.key)
    await until(async () => await delayedOverview.evaluate(state => state.calls.length) === 1, 'first delayed overview filter request')
    await until(async () => await analysisPanel.getAttribute('aria-busy') === 'true', 'overview shows filter loading')
    await activePanel.getByText('正在更新筛选结果…', { exact: false }).waitFor()
    assert.equal(await stats.getAttribute('aria-label'), '会话统计')
    assert.equal(await statsToggle.getAttribute('aria-expanded'), 'true')
    assert.equal(await points.count(), retainedPointCount)
    assert.equal(await stats.locator('.dpt-data-overview dd').count(), retainedFactCount)
    assert.equal(await modelFilter.inputValue(), model.key)
    await modelFilter.selectOption('')
    await until(async () => await delayedOverview.evaluate(state => state.calls.length) === 2, 'second delayed overview filter request')
    assert.equal(await analysisPanel.getAttribute('aria-busy'), 'true')
    assert.equal(await statsToggle.getAttribute('aria-expanded'), 'true')
    assert.equal(await points.count(), retainedPointCount)
    assert.equal(await stats.locator('.dpt-data-overview dd').count(), retainedFactCount)
    assert.equal(await modelFilter.inputValue(), '')
    // Resolve the newest request first. The stale, aborted request must not win afterward.
    await delayedOverview.evaluate(state => state.release(1))
    await until(async () => await analysisPanel.getAttribute('aria-busy') === 'false', 'latest overview filter result')
    assert.equal(await modelFilter.inputValue(), '')
    assert.equal(await points.count(), retainedPointCount)
    await delayedOverview.evaluate(state => state.release(0))
    await setTimeout(100)
    assert.equal(await modelFilter.inputValue(), '')
    await delayedOverview.evaluate(state => state.setFailNext())
    await modelFilter.selectOption(model.key)
    await until(async () => await delayedOverview.evaluate(state => state.calls.length) === 3, 'failed overview filter request')
    await activePanel.getByText(/更新失败，仍显示上次结果。模拟筛选读取失败/).waitFor()
    assert.equal(await analysisPanel.getAttribute('aria-busy'), 'false')
    assert.equal(await points.count(), retainedPointCount)
    assert.equal(await statsToggle.getAttribute('aria-expanded'), 'true')
    await button('刷新概览', activePanel).click()
    await until(async () => await delayedOverview.evaluate(state => state.calls.length) === 4, 'overview retry request')
    await activePanel.getByText('正在更新筛选结果…', { exact: false }).waitFor()
    await delayedOverview.evaluate(state => state.release(2))
    await until(async () => await analysisPanel.getAttribute('aria-busy') === 'false', 'overview retry result')
    assert.equal(await activePanel.getByText(/更新失败，仍显示上次结果。模拟筛选读取失败/).count(), 0)
    assert.equal(await modelFilter.inputValue(), model.key)
    await delayedOverview.evaluate(state => state.restore())
    await delayedOverview.dispose()
    assert.equal(await statsToggle.getAttribute('aria-expanded'), 'true')
    await statsToggle.click()
    await stats.getByText('Token 统计符合筛选的模型请求，其余指标按匹配会话统计。', { exact: true }).waitFor()
    await trend.getByText('按匹配会话的完整记录统计。', { exact: true }).waitFor()
    await trendMetric.selectOption('totalTokens')
    await trend.getByText('仅计入符合筛选的模型请求用量。', { exact: true }).waitFor()
    await seg('工具排行', mainPanel).click()
    await activePanel.getByRole('region', { name: '工具调用排行' }).getByText('包含匹配会话中的全部工具调用。', { exact: true }).waitFor()
    await seg('分组明细', mainPanel).click()
    await modelFilter.selectOption('')
    const exactDate = activePanel.getByRole('combobox', { name: '全部日期' })
    await exactDate.selectOption(session.date)
    await until(async () => await points.count() === 1, 'exact-date overview chart')
    await filters.click()
    await timeRange.selectOption('7')
    await until(async () => await points.count() === 7, '7-day overview chart')
    await trendMetric.selectOption('sessions')
    const restoredReport = page.waitForResponse(response => response.url().endsWith('/api/dsh-powertools')
      && response.request().postDataJSON()?.feature === 'session-analysis'
      && response.request().postDataJSON()?.action === 'summary')
    await timeRange.selectOption('30')
    const report = await (await restoredReport).json()
    await until(async () => await points.count() === 30, 'restored 30-day chart')
    assert.equal(report.totals.totalTokens, 1_251_500)
    const workspaceGroups = [
      ['归档', 0], ['设计', 15], ['运维', 3], ['研发', 40], ['产品', 10], ['文档', null], ['测试', 25], ['支持', 7],
    ].map(([label, percent]) => ({ key: label, label, totalTokens: percent === null ? null : report.totals.totalTokens * percent / 100 }))
    // Synthetic date groups use the isolated report's actual 30-day window.
    const dateShares = [15, 3, 0, 40, 10, 25, 7, null]
    const dateGroups = report.trend.points.slice(-dateShares.length).map(({ key }, index) => ({
      key, label: key, sessions: index + 1, turns: (index + 1) * 3,
      totalTokens: dateShares[index] === null ? null : report.totals.totalTokens * dateShares[index] / 100,
    }))
    const rankingSessions = Array.from({ length: 14 }, (_, calls) => ({
      ...session, sessionId: `rank-${calls}`, toolCalls: calls, toolSuccesses: Math.max(0, calls - 1), toolErrors: 0,
      toolRanking: calls ? [{ name: 'read', calls, successes: calls - 1, errors: 0 }] : [],
    }))
    rankingSessions[13].tokenBreakdown = { totalTokens: 100_000, records: 8, withTotal: 8, missingTotal: 0,
      buckets: { uncachedInput: 18_000, cacheRead: 60_000, reasoningOutput: 8000, otherOutput: 14_000 } }
    rankingSessions[13].usage = { inputTokens: 18_000, cacheReadTokens: 60_000, outputTokens: 22_000, reasoningTokens: 8000, totalTokens: 100_000 }
    rankingSessions[13].timingBreakdown = { totalMs: 200_000, toolMs: 50_000, modelMs: 140_000, otherMs: 10_000,
      modelPhases: { reasoningMs: 30_000, textMs: 20_000, toolArgsMs: 10_000, otherMs: 80_000 } }
    rankingSessions[13].elapsedMs = 215_000
    rankingSessions[13].toolErrors = 1
    rankingSessions[13].toolSuccesses = 11
    rankingSessions[13].toolRanking = [
      { name: 'search', calls: 10, successes: 8, errors: 1 },
      { name: 'read', calls: 3, successes: 3, errors: 0 },
    ]
    const distributionMock = await mockDashboardReads({ 'session-analysis/summary': {
      ...report, byWorkspace: workspaceGroups, byDate: dateGroups, sessions: rankingSessions, sessionCount: rankingSessions.length,
    } })
    await button('刷新概览', activePanel).click()
    await legendItems.filter({ hasText: '研发' }).waitFor()
    const legend = await legendItems.allInnerTexts()
    await checkRingColors(distribution, 5)
    const expectedLegend = [['研发', 500.6, 40], ['测试', 312.88, 25], ['设计', 187.73, 15], ['产品', 125.15, 10], ['其他', 125.15, 10]]
    assert.equal(legend.length, expectedLegend.length)
    for (const [index, [label, thousands, percent]] of expectedLegend.entries()) {
      const item = legend[index]
      assert.ok(item.includes(label), item)
      assert.ok(item.includes(`${await formattedNumber(thousands)}k Token`), item)
      assert.ok(item.includes(`${percent}%`), item)
    }
    const groupNames = () => groupButtons.evaluateAll(buttons => buttons.map(node => node.getAttribute('aria-label')))
    const byTokens = [3, 5, 0, 4, 6, 1, 2, 7].map(index => dateGroups[index].key)
    const byNewestDate = dateGroups.map(group => group.key).reverse()
    const groupSort = breakdown.getByRole('combobox', { name: '分组排序', exact: true })
    const showAll = button('查看全部 8 组', groups)
    await showAll.waitFor()
    assert.equal(await groupSort.inputValue(), 'tokens')
    assert.deepEqual(await groupNames(), byTokens.slice(0, 6))
    await showAll.click()
    assert.deepEqual(await groupNames(), byTokens)
    for (const { key, totalTokens } of dateGroups) {
      const row = groupRows.filter({ has: button(key) })
      const track = row.locator('.dpt-compare-track')
      if (totalTokens === null) {
        assert.equal(await track.count(), 0)
        await row.getByText('—', { exact: true }).waitFor()
      } else {
        await track.waitFor()
        const fillRatio = await track.evaluate(node => node.firstElementChild.getBoundingClientRect().width / node.getBoundingClientRect().width)
        assert.ok(Math.abs(fillRatio - totalTokens / dateGroups[3].totalTokens) < 0.01, `bar for ${key}`)
        if (totalTokens === 0) await row.getByText('0 Token', { exact: true }).waitFor()
      }
    }
    await button('收起分组', groups).click()
    assert.deepEqual(await groupNames(), byTokens.slice(0, 6))
    await groupSort.selectOption('date')
    assert.deepEqual(await groupNames(), byNewestDate.slice(0, 6))
    await groupSort.selectOption('tokens')
    assert.deepEqual(await groupNames(), byTokens.slice(0, 6))
    await mainPanel.evaluate(element => { element.scrollTop = 0 })
    await screenshot('overview-distribution')
    if (!desktop) {
      const viewport = page.viewportSize()
      await page.setViewportSize({ width: 600, height: viewport.height })
      await page.emulateMedia({ colorScheme: 'dark' })
      await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'overview dark theme')
      for (const section of [mainPanel, stats, charts, trend, distribution, breakdown, detailTools, groups, groupRows.first()]) {
        assert.ok(await section.evaluate(node => node.scrollWidth <= node.clientWidth + 1), `horizontal overflow at 600px in ${section}`)
      }
      await screenshot('overview-narrow-dark')
      await page.setViewportSize(viewport)
    }
    if (screenDirectory) {
      await page.emulateMedia({ colorScheme: 'dark' })
      await until(() => page.locator('body').evaluate(node => node.hasAttribute('data-ds-dark-theme')), 'dark breakdown screenshot')
      await page.mouse.move(0, 0)
      await breakdown.screenshot({ animations: 'disabled', path: path.join(screenDirectory, 'overview-breakdown.png') })
    }
    await button('会话排行', detailTools).click()
    const ranking = breakdown.getByRole('region', { name: '会话排行', exact: true })
    const rankingMetric = breakdown.getByRole('combobox', { name: '排行指标' })
    await rankingMetric.selectOption({ label: '工具调用次数' })
    assert.equal(await rankingMetric.inputValue(), 'toolCalls')
    const rankedRows = ranking.locator('.dpt-row')
    const rankedNames = () => rankedRows.locator('.dpt-disclosure').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label')))
    const byCalls = rankingSessions.map(item => item.sessionId).reverse()
    assert.deepEqual(await rankedNames(), byCalls.slice(0, 12))
    await button('rank-13', ranking).click()
    const tableIn = row => row.getByRole('table', { name: '本会话工具调用', exact: true })
    const firstTable = tableIn(rankedRows.first())
    assert.deepEqual(await firstTable.getByRole('columnheader').allTextContents(), ['工具', '调用', '成功', '错误'])
    const toolRows = table => table.locator('tbody tr').evaluateAll(rows => rows.map(row => Array.from(row.cells, cell => cell.textContent)))
    assert.deepEqual(await toolRows(firstTable), [['search', '10', '8', '1'], ['read', '3', '3', '0']])
    const sessionCharts = rankedRows.first().locator('.dpt-session-charts')
    const cacheLegend = sessionCharts.getByRole('listitem').filter({ hasText: '缓存读取' })
    await cacheLegend.getByText('60%', { exact: true }).waitFor()
    await cacheLegend.getByText('60k Token', { exact: true }).waitFor()
    await sessionCharts.getByRole('listitem').filter({ hasText: '工具调用至返回' }).getByText('25%', { exact: true }).waitFor()
    await sessionCharts.getByRole('listitem').filter({ hasText: '推理内容接收' }).getByText('15%', { exact: true }).waitFor()
    if (screenDirectory) {
      await sessionCharts.screenshot({ animations: 'disabled', path: path.join(screenDirectory, 'session-charts.png') })
      await rankedRows.first().screenshot({ animations: 'disabled', path: path.join(screenDirectory, 'session-tool-counts.png') })
    }
    if (!desktop) {
      const viewport = page.viewportSize()
      await page.setViewportSize({ width: 600, height: viewport.height })
      const cards = await sessionCharts.locator('section').all()
      const [left, right] = await Promise.all(cards.map(card => card.boundingBox()))
      assert.ok(left.y + left.height <= right.y + 1)
      assert.ok(await sessionCharts.evaluate(node => node.scrollWidth <= node.clientWidth + 1))
      await page.setViewportSize(viewport)
    }
    await button('查看全部 14 个会话', ranking).click()
    assert.deepEqual(await rankedNames(), byCalls)
    await button('rank-1', ranking).click()
    assert.deepEqual(await toolRows(tableIn(rankedRows.nth(12))), [['read', '1', '0', '0']])
    await button('rank-0', ranking).click()
    await rankedRows.last().getByText('本会话没有工具调用记录。', { exact: true }).waitFor()
    await button('分组明细', detailTools).click()
    await distributionMock.evaluate(state => state.restore())
    await distributionMock.dispose()
    await button('刷新概览', activePanel).click()
    await legendItems.filter({ hasText: '100%' }).waitFor()
    await screenshot('overview-dark')
    await statsToggle.click()
    await stats.getByText('输入 Token', { exact: true }).waitFor()
    await stats.getByRole('region', { name: 'Token 统计', exact: true }).getByRole('img', { name: `已知总量 ${compactTotal}` }).waitFor()
    await stats.getByRole('region', { name: '耗时统计', exact: true }).getByRole('img').waitFor()
    await statsToggle.click()
    await breakdown.getByRole('combobox', { name: '统计分组' }).selectOption('Workspace')
    await groupButtons.first().waitFor()
    await button('会话排行', detailTools).click()
    assert.equal(await groups.count(), 0)
    await rankingMetric.selectOption('duration')
    assert.equal(await ranking.locator('h3').count(), 0)
    await rankedRows.first().locator('.dpt-disclosure').waitFor()
    assert.equal(await rankedRows.filter({ has: page.locator('.dpt-rank-track:visible') }).count(), await rankedRows.count())
    await screenshot('overview-ranking')
    const rankedItem = ranking.locator('.dpt-row').first()
    assert.equal(await rankedItem.locator('.dpt-disclosure').getAttribute('aria-expanded'), 'false')
    await button('执行时间线', rankedItem).click()
    await button('关闭', page.getByRole('dialog', { name: '执行时间线' })).click()
    await button('工具排行', detailTools).click()
    assert.equal(await ranking.count(), 0)
    const toolRanking = breakdown.getByRole('region', { name: '工具调用排行', exact: true })
    await toolRanking.waitFor()
    assert.equal(await toolRanking.locator('h3').count(), 0)
    assert.equal(analytics.value.sessionCount, 1)
    assert.ok(analytics.value.totals.turns > 0)
    const overviewRequestCount = requestCount('session-analysis')
    await button('环境', mainPanel).click()
    const presets = activePanel.getByRole('list', { name: 'Agent 预设', exact: true })
    await presets.locator('.dpt-row').first().waitFor()
    assert.equal(requestCount('environment'), 1)
    assert.equal(await mainPanel.locator('.dpt-tab-panel').count(), 2)
    assert.equal(await mainPanel.locator('.dpt-tab-panel[hidden]').count(), 1)
    await screenshot('environment-presets')
    await seg('工作区健康', mainPanel).click()
    assert.equal(await presets.count(), 0)
    const registered = activePanel.locator(`[data-environment-workspace="${restoredWorkspaceId}"]`)
    await registered.locator('.dpt-disclosure').click()
    await registered.getByText(sessionWorkspace, { exact: true }).waitFor()
    await screenshot('environment-workspaces')
    await button('查看会话', registered).click()
    const sessionWorkspaceFilter = activePanel.getByRole('combobox', { name: '工作区', exact: true })
    assert.equal(await sessionWorkspaceFilter.inputValue(), restoredWorkspaceId)
    await sessionWorkspaceFilter.selectOption('all')
    const sessionQuery = activePanel.getByRole('searchbox', { name: '搜索会话标题' })
    await sessionQuery.fill('smoke-retained-search')
    await button('概览', mainPanel).click()
    assert.equal(await seg('工具排行', activePanel).getAttribute('aria-pressed'), 'true')
    assert.equal(requestCount('session-analysis'), overviewRequestCount)
    // A short viewport keeps both the filtered Sessions page and the Overview page scrollable.
    await mainPanel.evaluate(node => { node.style.maxHeight = '180px'; node.scrollTop = 24 })
    assert.equal(await mainPanel.evaluate(node => node.scrollTop), 24)
    await button('会话', mainPanel).click()
    await mainPanel.evaluate(node => { node.scrollTop = 8 })
    assert.equal(await mainPanel.evaluate(node => node.scrollTop), 8)
    await button('概览', mainPanel).click()
    assert.equal(await mainPanel.evaluate(node => node.scrollTop), 24)
    await button('会话', mainPanel).click()
    assert.equal(await mainPanel.evaluate(node => node.scrollTop), 8)
    await sessionQuery.fill('smoke-retained-search')
    await button('概览', mainPanel).click()
    await button('会话', mainPanel).click()
    await mainPanel.evaluate(node => node.style.removeProperty('max-height'))
    assert.equal(await sessionQuery.inputValue(), 'smoke-retained-search')
    assert.equal(await sessionWorkspaceFilter.inputValue(), 'all')
    const contentScope = activePanel.getByRole('combobox', { name: '搜索范围' })
    await contentScope.selectOption('content')
    const contentQuery = activePanel.getByRole('searchbox', { name: '搜索会话正文' })
    const canceledQuery = 'smoke-debounced-cancel'
    const canceledBefore = contentSearchRequests.filter(query => query === canceledQuery).length
    await contentQuery.fill(canceledQuery)
    await button('概览', mainPanel).click()
    await setTimeout(350)
    assert.equal(contentSearchRequests.filter(query => query === canceledQuery).length, canceledBefore)
    await button('会话', mainPanel).click()
    assert.equal(await contentQuery.inputValue(), canceledQuery)
    const successfulQuery = '隔离测试会话回复'
    await contentQuery.fill(successfulQuery)
    await targetSession.waitFor({ timeout: 10_000 })
    await targetSession.getByText(/命中：.*隔离测试会话回复/).waitFor()
    const successfulSearchCount = contentSearchRequests.filter(query => query === successfulQuery).length
    await button('概览', mainPanel).click()
    await button('会话', mainPanel).click()
    await targetSession.getByText(/命中：.*隔离测试会话回复/).waitFor()
    await setTimeout(350)
    assert.equal(contentSearchRequests.filter(query => query === successfulQuery).length, successfulSearchCount)
    await button('环境', mainPanel).click()
    await registered.getByText(sessionWorkspace, { exact: true }).waitFor()
    await button('查看会话', registered).click()
    assert.equal(await sessionWorkspaceFilter.inputValue(), restoredWorkspaceId)
    assert.equal(await contentQuery.inputValue(), '')
    assert.equal(requestCount('environment'), 1)
    // Intercept only these reads in the isolated renderer. Desktop uses the dsh-app protocol.
    async function mockDashboardReads(responses, errors = {}) {
      return page.evaluateHandle(({ responses, errors }) => {
        const fetch = window.fetch
        const calls = {}
        window.fetch = function (input, init) {
          if (input === 'api/dsh-powertools' && init?.method === 'POST') {
            const { feature, action } = JSON.parse(init.body)
            const key = action ? `${feature}/${action}` : feature
            calls[key] = (calls[key] ?? 0) + 1
            if (errors[key]) return Promise.resolve(new Response(JSON.stringify({ error: errors[key] }), { status: 502, headers: { 'content-type': 'application/json' } }))
            if (responses[key]) return Promise.resolve(new Response(JSON.stringify(responses[key]), { headers: { 'content-type': 'application/json' } }))
          }
          return fetch.call(this, input, init)
        }
        return { responses, errors, calls, restore() { window.fetch = fetch } }
      }, { responses, errors })
    }
    const scheduleFixture = { id: 'smoke-schedule', title: 'Smoke schedule', kind: 'rrule', status: 'paused',
      rrule: 'DTSTART;TZID=Pacific/Kiritimati:20260701T080000\nRRULE:FREQ=DAILY;COUNT=2', timeZone: 'Pacific/Kiritimati' }
    const jobFixture = { id: 'smoke-job', label: 'Smoke job', kind: 'shell', status: 'completed' }
    const mockReads = await mockDashboardReads({
      'jobs/list': { jobs: [jobFixture] }, 'schedule/list': { schedules: [scheduleFixture] },
    }, {
      'session-analysis/timeline': '模拟时间线读取失败', 'session-analysis/event': '模拟事件详情读取失败',
      'jobs/list': '模拟后台任务读取失败',
    })
    const timelineDisclosure = targetSession.locator('.dpt-disclosure')
    if (await timelineDisclosure.getAttribute('aria-expanded') !== 'true') await timelineDisclosure.click()
    await button('执行时间线', targetSession).click()
    const timeline = page.getByRole('dialog', { name: /^执行时间线/ })
    await timeline.getByText('模拟时间线读取失败', { exact: true }).waitFor()
    await mockReads.evaluate(state => delete state.errors['session-analysis/timeline'])
    await button('重试读取', timeline).click()
    const eventRow = timeline.locator('li[data-event-type="user/message"]').first()
    const firstMessage = button('用户消息', eventRow)
    await firstMessage.waitFor()
    assert.equal(await firstMessage.getAttribute('aria-expanded'), 'false')
    await firstMessage.click()
    await eventRow.getByText('模拟事件详情读取失败', { exact: true }).waitFor()
    assert.equal(await eventRow.getByText('正在读取事件详情…').count(), 0)
    await mockReads.evaluate(state => delete state.errors['session-analysis/event'])
    await button('重试读取', eventRow).click()
    await eventRow.getByText('工具箱会话验证 A', { exact: true }).first().waitFor()
    await eventRow.locator('dt').getByText('本地时间', { exact: true }).waitFor()
    assert.ok((await eventRow.locator('dd').allTextContents()).some(value => value.endsWith(` · ${timeZone}`)))
    await screenshot('execution-timeline')
    await button('会话统计', timeline).click()
    await timeline.getByRole('region', { name: 'Token 统计' }).getByText('已知总量').waitFor()
    await timeline.getByRole('region', { name: '耗时统计' }).waitFor()
    await seg('事件', timeline).click()
    await timeline.getByRole('combobox', { name: '事件类型' }).selectOption('tools')
    if (session.toolRanking.length) {
      const counts = await toolRows(tableIn(timeline))
      assert.deepEqual(counts, session.toolRanking.map(tool => [tool.name === 'unknown' ? '未知工具' : tool.name, ...[tool.calls, tool.successes, tool.errors].map(String)]))
    } else await timeline.getByText('本会话没有工具调用记录。', { exact: true }).waitFor()
    await button('关闭', timeline).click()
    await button('任务与调度', mainPanel).click()
    const jobsError = activePanel.getByRole('alert').filter({ hasText: '后台任务读取失败：模拟后台任务读取失败' })
    const scheduleError = activePanel.getByRole('alert').filter({ hasText: '定时调度读取失败：模拟定时调度读取失败' })
    const scheduleRow = activePanel.locator('[data-schedule-id="smoke-schedule"]')
    const jobRow = activePanel.locator('[data-job-id="smoke-job"]')
    await jobsError.waitFor()
    await button(scheduleFixture.title, scheduleRow).waitFor()
    await seg('后台任务', activePanel).click()
    assert.equal(await activePanel.getByText(/正在读取后台任务|当前没有后台任务/).count(), 0)
    await mockReads.evaluate(state => delete state.errors['jobs/list'])
    await button('重试读取后台任务', activePanel).click()
    await button(jobFixture.label, jobRow).waitFor()
    await jobsError.waitFor({ state: 'hidden' })
    await seg('全部', activePanel).click()
    await mockReads.evaluate(state => { state.errors['schedule/list'] = '模拟定时调度读取失败' })
    await button('刷新任务与调度', activePanel).click()
    await scheduleError.waitFor()
    assert.equal(await jobRow.isVisible(), true)
    assert.equal(await scheduleRow.isVisible(), true)
    await mockReads.evaluate(state => delete state.errors['schedule/list'])
    await button('重试读取定时调度', activePanel).click()
    await scheduleError.waitFor({ state: 'hidden' })
    const { value: calendarFixture, status: calendarStatus } = await api('schedule', { action: 'dashboard', mode: 'month', timeZone })
    assert.equal(calendarStatus, 200)
    const middle = calendarFixture.days.find(day => day.inRange && day.day === 15)
    const zonedCalendarAt = `${middle.key}T11:30:00Z`
    const localDate = new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(zonedCalendarAt))
    // At 11:30 UTC these rule zones are on different dates for every day of the year.
    const ruleZone = ['Pacific/Kiritimati', 'Etc/GMT+12'].find(zone =>
      new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date(zonedCalendarAt)) !== localDate)
    calendarFixture.occurrences.push({ id: 'smoke-zoned-event', scheduleId: scheduleFixture.id, title: 'zoned date fixture',
      at: zonedCalendarAt, kind: 'delivery', observed: true, delaySeconds: 0, timeZone: ruleZone })
    await mockReads.evaluate((state, value) => { state.responses['schedule/dashboard'] = value }, calendarFixture)
    await button('调度日历', mainPanel).click()
    const calendar = activePanel.getByRole('region', { name: '调度日历' })
    assert.equal(await activePanel.getByRole('searchbox', { name: '搜索任务或提示词' }).count(), 0)
    await calendar.locator('.dpt-calendar-day').first().waitFor()
    assert.ok(await calendar.locator('.dpt-calendar-day').count() >= 35)
    assert.doesNotMatch(await calendar.innerText(), /undefined/)
    const calendarZone = await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
    const localDay = calendarFixture.days.find(day => day.key === localDate)
    assert.ok(localDay, `expected the fixture date ${localDate} in the grid`)
    const zonedCalendarDay = calendar.getByRole('button', { name: new RegExp(`^${localDay.year} 年 ${localDay.month} 月 ${localDay.day} 日[，].*1 条记录$`) })
    await zonedCalendarDay.getByText(/zoned date fixture/).waitFor()
    await zonedCalendarDay.click()
    const zonedRow = calendar.locator('li.dpt-row').filter({ hasText: 'zoned date fixture' })
    const expectedZonedDate = await page.evaluate(({ iso, timeZone }) => new Intl.DateTimeFormat(undefined, {
      dateStyle: 'short', timeStyle: 'short', timeZone,
    }).format(new Date(iso)), { iso: zonedCalendarAt, timeZone: calendarZone })
    await zonedRow.getByText(expectedZonedDate, { exact: false }).waitFor()
    await calendar.locator('.dpt-calendar-day[aria-pressed="false"]').first().press('Enter')
    assert.equal(await calendar.locator('.dpt-calendar-day[aria-pressed="true"]').count(), 1)
    await seg('投递回执', calendar).click()
    await screenshot('schedule-calendar')
    await mockReads.evaluate(state => delete state.responses['schedule/dashboard'])
    const month = await calendar.locator('.dpt-calendar-nav strong').innerText()
    await button('下一个', calendar).click()
    assert.notEqual(await calendar.locator('.dpt-calendar-nav strong').innerText(), month)
    await button('周', calendar).click()
    await until(async () => await calendar.locator('.dpt-calendar-day').count() === 7, 'calendar week grid')
    if (!desktop) {
      const viewport = page.viewportSize()
      await page.setViewportSize({ width: 600, height: viewport.height })
      for (const scheme of ['light', 'dark']) {
        await page.emulateMedia({ colorScheme: scheme })
        await until(() => page.locator('body').evaluate((node, dark) => node.hasAttribute('data-ds-dark-theme') === dark, scheme === 'dark'), `calendar ${scheme}`)
        assert.ok(await calendar.evaluate(node => node.scrollWidth <= node.clientWidth + 1))
        assert.equal(await calendar.locator('.dpt-calendar-day').count(), 7)
      }
      await page.setViewportSize(viewport)
    }
    await button('关闭日历', mainPanel).click()
    await mainPanel.getByRole('searchbox', { name: '搜索任务或提示词' }).waitFor()
    await mockReads.evaluate(state => state.restore())
    await mockReads.dispose()
    await button('MCP', mainPanel).click()
    const mcp = await api('mcp', { action: 'list' })
    assert.equal(mcp.status, 200)
    assert.ok(Array.isArray(mcp.value.servers))
    const name = 'dpt-diagnostics'
    const created = await api('mcp', { action: 'create', name, revision: mcp.value.revision, transport: 'stdio',
      command: process.execPath, args: [path.join(repo, 'tests/fixtures/stdio.mjs'), 'isolated diagnostic fixture'], cwd })
    assert.equal(created.status, 200, JSON.stringify(created.value))
    await button('刷新 MCP', mainPanel).click()
    const diagnosticRow = activePanel.locator('li.dpt-row').filter({ has: button(name) })
    await button(name, diagnosticRow).click()
    const diagnosticHistory = diagnosticRow.locator('summary').filter({ hasText: '诊断历史' })
    assert.equal(await diagnosticRow.locator('.dpt-mcp-history').getAttribute('open'), null)
    await diagnosticHistory.click()
    const diagnosticTimeline = diagnosticRow.getByRole('list', { name: 'MCP 诊断时间线' })
    await diagnosticTimeline.getByText('已停用', { exact: true }).waitFor()
    await button('测试连接', diagnosticRow).click()
    await diagnosticTimeline.getByText(/通过 · 工具列表阶段/).waitFor()
    await screenshot('mcp-diagnostics')
    await button(name, diagnosticRow).click()
    await diagnosticTimeline.waitFor({ state: 'hidden' })
    await button(name, diagnosticRow).click()
    await diagnosticHistory.click()
    await diagnosticTimeline.getByText('已停用', { exact: true }).waitFor()
    assert.equal(await diagnosticTimeline.getByText(/通过 · 工具列表阶段/).count(), 0)
    assert.equal(requestCount('skills'), 0)
    await button('Skill', mainPanel).click()
    await until(() => requestCount('skills') > 0, 'first Skill list request')
    const skillSearch = activePanel.getByRole('searchbox', { name: '搜索 Skill' })
    await skillSearch.fill('retained-skill-filter')
    assert.equal(await mainPanel.locator('.dpt-tab-panel').count(), 6)
    assert.equal(await mainPanel.locator('.dpt-tab-panel[hidden]').count(), 5)
    await button('概览', mainPanel).click()
    assert.equal(requestCount('session-analysis'), overviewRequestCount)
    await button('Skill', mainPanel).click()
    assert.equal(await skillSearch.inputValue(), 'retained-skill-filter')
    assert.equal(requestCount('skills'), 1)

    // Leaving the toolbox unmounts it; reopening must paint the cached overview before the refresh lands.
    const heldSummary = await page.evaluateHandle(() => {
      const original = window.fetch
      const gate = Promise.withResolvers()
      window.fetch = async function (input, init) {
        if (input === 'api/dsh-powertools' && init?.method === 'POST' && JSON.parse(init.body).action === 'summary') await gate.promise
        return original.call(this, input, init)
      }
      return { release() { window.fetch = original; gate.resolve() } }
    })
    try {
      const sessionRow = page.locator('[data-row-key^="session:"]').first()
      await sessionRow.click()
      await mainPanel.waitFor({ state: 'detached' })
      await button('工具箱').click()
      await mainPanel.locator('.dpt-data-overview').waitFor()
      assert.equal(await mainPanel.locator('.dpt-skeleton').count(), 0, 'reopening paints the cached overview')
      assert.equal(await mainPanel.getByText('会话统计', { exact: true }).count(), 1)
    } finally {
      await heldSummary.evaluate(state => state.release())
      await heldSummary.dispose()
    }
    await mainPanel.locator('.dpt-data-overview dd').first().waitFor()
    console.log('PASS six toolbox pages mount on demand, retain filters and data across visits, and support repeated workspace drill-through')
    console.log('PASS default overview, filtered trend reconciliation, timeline, environment drill-through, schedule calendar, and MCP diagnostics')
    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${process.platform} ${process.arch} @deepseek-ai/dsh ${expectedVersion} ${profile} dashboards`)
    break smoke
  }

  await button('工具箱').click()
  await page.getByRole('heading', { name: '工具箱', exact: true }).waitFor()
  await button('会话', mainPanel).click()
  const sessionRows = page.locator('.dpt-page li[data-session-id]')
  await sessionRows.first().waitFor()
  // Verify Overview card & diagnostic noise & primary refresh button & "已刷新" banner are completely gone
  assert.equal(await mainPanel.getByText('服务已注册').count(), 0)
  assert.equal(await activePanel.locator('.dpt-primary').count(), 0)
  await button('刷新会话', mainPanel).click()
  assert.equal(await mainPanel.getByText('会话列表已刷新').count(), 0)
  assert.equal(await toast.count(), 0)

  const first = sessionRows.filter({ hasNotText: '运行中' }).last()
  const title = await first.locator('strong').innerText()
  const toggle = first.locator('.dpt-disclosure')
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')
  assert.doesNotMatch(await toggle.innerText(), /dsh-powertools-smoke-/)
  await toggle.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await toggle.evaluate(node => getComputedStyle(node).outlineStyle), 'solid')
  await toggle.press('Enter')
  assert.match(await first.locator('.dpt-drawer').innerText(), /dsh-powertools-smoke-/)
  if (!desktop) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    const copy = button('复制路径', first)
    const width = await copy.evaluate(node => node.getBoundingClientRect().width)
    await copy.click()
    const copied = button('已复制路径', first)
    assert.equal(await copied.evaluate(node => node.getBoundingClientRect().width), width)
    await copy.waitFor({ timeout: 4000 })
  }
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false')

  const sessionId = await first.getAttribute('data-session-id')
  assert.ok(sessionId)
  const targetSession = sessionRows.and(page.locator(`[data-session-id="${sessionId}"]`))
  await page.getByRole('searchbox', { name: '搜索会话标题' }).fill('no-matching-powertools-fixture')
  await page.getByText('没有符合条件的会话。', { exact: true }).waitFor()
  assert.equal(await button('重置筛选', mainPanel).count(), 1)
  await button('重置筛选', mainPanel).click()
  await page.getByRole('searchbox', { name: '搜索会话标题' }).fill(title)
  await page.getByRole('combobox', { name: '工作区', exact: true }).selectOption({ label: '默认工作区' })
  // Resident live session must refuse deletion (409)
  assert.equal(await button(`删除 ${title}`, first).isDisabled(), true)
  assert.equal((await api('sessions', { action: 'delete', sessionId, confirm: sessionId })).status, 409)
  const sidebarSession = id => page.locator(`[data-row-key="session:${id}"]`)
  const deleteFromMenu = page.getByRole('menuitem', { name: '删除会话', exact: true })
  const confirmSessionDelete = button('确认删除会话', dialog)
  const panelBadge = targetSession.locator('[data-workspace-badge]').getByText('默认工作区', { exact: true })
  await panelBadge.waitFor()
  const originalWorkspaceId = await panelBadge.getAttribute('data-workspace-badge')
  assert.ok(originalWorkspaceId)
  assert.equal(await panelBadge.evaluate(node => getComputedStyle(node).borderRadius), '999px')
  const badgeAccent = locator => locator.evaluate(node => node.style.getPropertyValue('--dpt-workspace-color'))
  const originalWorkspaceAccent = await badgeAccent(panelBadge)
  const errorAccent = 'var(--dsw-alias-state-error-primary)'
  assert.notEqual(originalWorkspaceAccent, errorAccent)
  await sidebarSession(sessionId).hover()
  assert.equal(await sidebarSession(sessionId).locator('[data-workspace-badge]').count(), 0)
  await sidebarSession(sessionId).getByRole('button', { name: /的操作|Session actions for/ }).click()
  await deleteFromMenu.click()
  await dialog.getByRole('alert').getByText(/当前 DSH 进程打开持有/).waitFor()
  assert.equal(await confirmSessionDelete.isDisabled(), true)
  await button('取消', dialog).click()

  // 1-click inline Archive & Restore directly from the collapsed row without expanding!
  const listTopBefore = await activePanel.locator('ul.dpt-card').first().evaluate(node => node.getBoundingClientRect().top)
  await first.hover()
  await button(`归档 ${title}`, first).click()
  await toast.getByText('会话已归档', { exact: true }).waitFor()
  await seg('已归档', mainPanel).click()
  await targetSession.waitFor()
  assert.equal(await activePanel.locator('ul.dpt-card').first().evaluate(node => node.getBoundingClientRect().top), listTopBefore)
  await targetSession.hover()
  await button(`恢复 ${title}`, targetSession).click()
  await toast.getByText('会话已恢复', { exact: true }).waitFor()
  await seg('未归档', mainPanel).click()
  await page.getByRole('searchbox', { name: '搜索会话标题' }).clear()
  await page.getByRole('combobox', { name: '工作区', exact: true }).selectOption('all')

  // 1-click Pin / Unpin + full-text content search via DSH native sessionQuery + Markdown export route
  await targetSession.hover()
  await button(`置顶 ${title}`, targetSession).click()
  await toast.getByText('会话已置顶', { exact: true }).waitFor()
  await targetSession.getByText('已置顶', { exact: true }).waitFor()
  await targetSession.hover()
  await button(`取消置顶 ${title}`, targetSession).click()
  await toast.getByText('已取消置顶', { exact: true }).waitFor()
  await page.getByRole('combobox', { name: '搜索范围' }).selectOption('content')
  await page.getByRole('searchbox', { name: '搜索会话正文' }).fill('隔离测试会话回复')
  await targetSession.waitFor({ timeout: 10_000 })
  await targetSession.getByText(/命中：.*隔离测试会话回复/).waitFor()
  await page.getByRole('searchbox', { name: '搜索会话正文' }).clear()
  await page.getByRole('combobox', { name: '搜索范围' }).selectOption('title')
  const exportedMd = await page.evaluate(async id => {
    const res = await fetch(`api/session.markdown?sessionId=${encodeURIComponent(id)}`)
    return { status: res.status, text: await res.text() }
  }, sessionId)
  assert.equal(exportedMd.status, 200)
  assert.match(exportedMd.text, /工具箱会话验证 A/)

  // Seed persisted parent + 2-level subagents + independent fork + 58 bulk sessions + 8 subagents
  async function findRealSessionArtifact(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        const found = await findRealSessionArtifact(full)
        if (found) return found
      } else if (/^session\.v\d+\.jsonl(?:\.zstd?)?$/.test(entry.name)) {
        return full
      }
    }
    return null
  }
  const templateArtifact = await findRealSessionArtifact(path.join(home, 'sessions'))
  assert.ok(templateArtifact, 'expected materialized session artifact under isolated DSH_HOME/sessions')
  const projectSessionsDir = path.dirname(path.dirname(templateArtifact))
  const artifactFileName = path.basename(templateArtifact)
  const rawTemplate = await readFile(templateArtifact)
  const isZstd = artifactFileName.endsWith('.zstd') || artifactFileName.endsWith('.zst')
  const decodedTemplate = (isZstd ? zstdDecompressSync(rawTemplate) : rawTemplate).toString('utf8')
  const templateHeader = JSON.parse(decodedTemplate.split('\n')[0])
  async function seedPersistedSession(id, overrides) {
    const header = { ...templateHeader, id, ...overrides }
    // DSH validates the stored working directory against the project directory key.
    const projectKey = header.cwd === undefined ? '_no-cwd' : `--${(header.cwd
      .replace(/[/\\:]+/g, '-')
      .replace(/[^A-Za-z0-9._-]/g, char => `~${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`)
      .replace(/^-+/, '') || 'root').slice(0, 251)}--`
    const dir = path.join(path.dirname(projectSessionsDir), projectKey, id)
    await mkdir(dir, { recursive: true })
    const line = `${JSON.stringify(header)}\n`
    const payload = isZstd
      ? zstdCompressSync(Buffer.from(line), { params: { [zlibConstants.ZSTD_c_checksumFlag]: 1 } })
      : Buffer.from(line)
    await writeFile(path.join(dir, artifactFileName), payload)
    return dir
  }
  const cascadeParentDir = await seedPersistedSession('dpt-cascade-parent', {
    createdAt: Date.now() - 5000, cwd: sessionWorkspace, isSeeded: false, delegationDepth: 0,
  })
  const cascadeSub1Dir = await seedPersistedSession('dpt-cascade-sub1', {
    createdAt: Date.now() - 4000, cwd: sessionWorkspace, parentSession: 'dpt-cascade-parent',
    origin: 'subagent', delegationDepth: 1, agentPreset: 'research', isSeeded: false,
  })
  const cascadeSub2Dir = await seedPersistedSession('dpt-cascade-sub2', {
    createdAt: Date.now() - 3000, cwd: sessionWorkspace, parentSession: 'dpt-cascade-sub1',
    origin: 'subagent', delegationDepth: 2, isSeeded: false,
  })
  const independentForkDir = await seedPersistedSession('dpt-independent-fork', {
    createdAt: Date.now() - 2000, cwd: sessionWorkspace, parentSession: 'dpt-cascade-parent',
    isSeeded: false, delegationDepth: 0,
  })

  await button('刷新会话', mainPanel).click()
  const parentRow = sessionRows.and(page.locator('[data-session-id="dpt-cascade-parent"]'))
  await parentRow.waitFor()
  assert.equal(await badgeAccent(parentRow.locator('[data-workspace-badge]')), originalWorkspaceAccent)
  await parentRow.getByText('2 子会话', { exact: true }).waitFor()
  await parentRow.locator('.dpt-disclosure').click()
  await parentRow.locator('[data-subagent-id="dpt-cascade-sub1"]').waitFor()
  await parentRow.locator('[data-subagent-id="dpt-cascade-sub2"]').waitFor()
  await seg('子 Agent', mainPanel).click()
  await sessionRows.and(page.locator('[data-session-id="dpt-cascade-sub1"]')).waitFor()
  await sessionRows.and(page.locator('[data-session-id="dpt-cascade-sub2"]')).waitFor()
  await seg('未归档', mainPanel).click()

  await button('关联删除（3）', parentRow).click()
  await dialog.getByRole('heading', { name: '将移除' }).waitFor()
  await dialog.getByText(/dpt-cascade-sub1/).waitFor()
  await dialog.getByText(/dpt-cascade-sub2/).waitFor()
  await button('取消', dialog).click()

  // Synthetic sessions enter the session catalog but have no live workspace registration.
  await page.getByRole('button', { name: /^(视图选项|View options)$/ }).click()
  await page.getByText(/^(单列表|In one list)$/).click()
  const sidebarParent = sidebarSession('dpt-cascade-parent')
  await sidebarParent.click({ button: 'right' })
  await deleteFromMenu.click()
  await dialog.getByText(/关联的子 Agent 会话：2 条/).waitFor()
  assert.equal(await dialog.locator('code').innerText(), 'dpt-cascade-parent')
  assert.equal(await button('取消', dialog).evaluate(node => document.activeElement === node), true)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await access(cascadeParentDir)
  await sidebarParent.press('Shift+F10')
  await deleteFromMenu.click()
  await confirmSessionDelete.click()
  await button('复制恢复目录').waitFor({ timeout: 5000 })
  await sidebarParent.waitFor({ state: 'hidden' })
  await parentRow.waitFor({ state: 'hidden' })
  const recoveryRoot = path.join(home, 'profiles', profile, 'powertools-session-recovery')
  const [recoveryDir] = await readdir(recoveryRoot)
  const recoveryManifest = JSON.parse(await readFile(path.join(recoveryRoot, recoveryDir, 'manifest.json'), 'utf8'))
  assert.deepEqual(recoveryManifest.items.map(item => item.id).sort(), ['dpt-cascade-parent', 'dpt-cascade-sub1', 'dpt-cascade-sub2'])
  for (const removedDir of [cascadeParentDir, cascadeSub1Dir, cascadeSub2Dir]) {
    await assert.rejects(access(removedDir))
  }
  await access(independentForkDir)
  await sessionRows.and(page.locator('[data-session-id="dpt-independent-fork"]')).waitFor()

  // High-volume seamless infinite scroll (58 extra sessions -> >60 active, initial 50, zero load-more button)
  const bulkDirs = []
  for (let i = 1; i <= 58; i++) {
    const id = `dpt-bulk-${String(i).padStart(2, '0')}`
    bulkDirs.push(await seedPersistedSession(id, {
      createdAt: Date.now() - (60_000 + i * 1000), cwd: sessionWorkspace, isSeeded: false, delegationDepth: 0,
    }))
  }
  for (let s = 1; s <= 8; s++) {
    bulkDirs.push(await seedPersistedSession(`dpt-bulk-01-sub-${s}`, {
      createdAt: Date.now() - (59_000 + s * 100), cwd: sessionWorkspace,
      parentSession: 'dpt-bulk-01', origin: 'subagent', delegationDepth: 1, agentPreset: 'research', isSeeded: false,
    }))
  }
  await button('刷新会话', mainPanel).click()
  await until(async () => await sessionRows.count() === 50, 'infinite scroll initial batch capped at 50')
  assert.equal(await page.getByRole('button', { name: /显示更多/ }).count(), 0)
  // Scroll container down -> IntersectionObserver seamlessly loads remaining rows
  await mainPanel.evaluate(node => { node.scrollTop = node.scrollHeight })
  await until(async () => await sessionRows.count() >= 60, 'infinite scroll automatically loads next batch')
  await mainPanel.evaluate(node => { node.scrollTop = 0 })

  await page.getByRole('combobox', { name: '排序方式' }).selectOption('subagents')
  assert.equal(await sessionRows.first().getAttribute('data-session-id'), 'dpt-bulk-01')
  const bulkLeader = sessionRows.and(page.locator('[data-session-id="dpt-bulk-01"]'))
  await bulkLeader.locator('.dpt-disclosure').click()
  assert.equal(await bulkLeader.locator('li[data-subagent-id]').count(), 6)
  await button('展开全部 8 条', bulkLeader).click()
  assert.equal(await bulkLeader.locator('li[data-subagent-id]').count(), 8)
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    await until(() => page.locator('body').evaluate((node, dark) => node.hasAttribute('data-ds-dark-theme') === dark, scheme === 'dark'), `sessions ${scheme}`)
    await screenshot(`sessions-${scheme}`)
  }
  await page.getByRole('combobox', { name: '排序方式' }).selectOption('recent')

  // Zero-mode hover checkbox -> floating bottom batch dock (does not shift list top!)
  const topBeforeSelect = await activePanel.locator('ul.dpt-card').first().evaluate(node => node.getBoundingClientRect().top)
  await sessionRows.first().hover()
  await sessionRows.first().locator('input[type="checkbox"]').check()
  const batchDock = activePanel.locator('.dpt-floating-batch')
  await batchDock.waitFor()
  assert.equal(await activePanel.locator('ul.dpt-card').first().evaluate(node => node.getBoundingClientRect().top), topBeforeSelect)
  await batchDock.getByRole('button', { name: /^全选/ }).click()
  await screenshot('sessions-floating-batch')
  await batchDock.getByRole('button', { name: /^删除/ }).click()
  await dialog.getByText(/已自动跳过的 \d+ 条运行中或当前进程打开的会话/).waitFor()
  await dialog.getByRole('button', { name: /^确认批量删除/ }).click()
  const batchNotice = toast.getByText(/已批量清理 (66|67) 条会话（含 8 条子 Agent）/)
  await batchNotice.waitFor()
  for (const dir of bulkDirs) await assert.rejects(access(dir))
  await button('关闭提示', toast).click()

  // 1-click Open directly on the collapsed session row!
  await targetSession.hover()
  await button(`打开 ${title}`, targetSession).click()
  await page.getByText('工具箱会话验证 A', { exact: true }).waitFor()
  await checkDraft('模拟慢速并切换会话')
  assert.equal(await readFile(path.join(sessionWorkspace, 'untouched.txt'), 'utf8'), 'keep this workspace file\n')
  console.log('PASS Workspace badges, native session menu deletion and cancel, cascade recovery, inline session actions, and infinite scroll')
  if (sessionsOnly) {
    await button('工具箱').click()
    await button('会话', mainPanel).click()
    await panelBadge.waitFor()
    const workspaceFilter = activePanel.getByRole('combobox', { name: '工作区', exact: true })
    const sort = activePanel.getByRole('combobox', { name: '排序方式', exact: true })
    assert.deepEqual(await sort.getByRole('option').allTextContents(), ['最近活跃', '按工作区', '最早创建', '占用最大', '子会话最多'])
    await seedPersistedSession('dpt-recent-orphan', {
      createdAt: Date.now() + 1000, cwd, isSeeded: false, delegationDepth: 0,
    })
    await button('刷新会话', mainPanel).click()
    const recentOrphan = sessionRows.and(page.locator('[data-session-id="dpt-recent-orphan"]'))
    await recentOrphan.getByText('工作区未登记', { exact: true }).waitFor()
    assert.equal(await sessionRows.first().getAttribute('data-session-id'), 'dpt-recent-orphan')
    await sort.selectOption('workspace')
    assert.equal(await sessionRows.last().getAttribute('data-session-id'), 'dpt-recent-orphan')
    await sort.selectOption('recent')
    assert.equal(await sessionRows.first().getAttribute('data-session-id'), 'dpt-recent-orphan')

    const viewport = page.viewportSize()
    const toolbar = activePanel.locator('.dpt-session-toolbar')
    const layout = () => toolbar.evaluate(node => {
      const bounds = node.getBoundingClientRect()
      return {
        height: bounds.height,
        tops: Array.from(node.querySelectorAll('input, select'), control => control.getBoundingClientRect().top - bounds.top),
        overflows: node.scrollWidth > node.clientWidth,
      }
    })
    for (const width of viewport ? [viewport.width, 1050] : [null]) {
      if (width) await page.setViewportSize({ width, height: viewport.height })
      const before = await layout()
      assert.equal(before.overflows, false)
      assert.equal(new Set(before.tops).size, 1)
      await workspaceFilter.selectOption(originalWorkspaceId)
      assert.deepEqual(await layout(), before)
      await sort.selectOption('workspace')
      assert.deepEqual(await layout(), before)
      await toolbar.getByRole('combobox', { name: '搜索范围' }).selectOption('content')
      assert.deepEqual(await layout(), before)
      await toolbar.getByRole('searchbox').fill('no-matching-powertools-fixture')
      await mainPanel.getByText('没有符合条件的会话。', { exact: true }).waitFor()
      assert.deepEqual(await layout(), before)
      await button('重置筛选', mainPanel).click()
      await toolbar.getByRole('searchbox').clear()
      await toolbar.getByRole('combobox', { name: '搜索范围' }).selectOption('title')
      await workspaceFilter.selectOption('all')
      await sort.selectOption('recent')
      assert.deepEqual(await layout(), before)
    }
    if (viewport) await page.setViewportSize(viewport)
    await workspaceFilter.selectOption(originalWorkspaceId)
    await page.getByRole('button', { name: /^(视图选项|View options)$/ }).click()
    await page.getByRole('menuitem', { name: /^(按工作区|WorkSpace)$/ }).click()
    const originalWorkspace = page.locator(`[data-row-key="workspace:${originalWorkspaceId}"]`)
    await originalWorkspace.click({ button: 'right' })
    await page.getByRole('menuitem', { name: /^(删除工作区|Delete workspace)$/ }).click()
    await dialog.getByRole('button', { name: /^(删除工作区|Delete workspace)$/ }).click()
    const orphanBadge = targetSession.locator('[data-workspace-badge]').getByText('工作区未登记', { exact: true })
    await orphanBadge.waitFor()
    assert.equal(await orphanBadge.evaluate(node => node.style.getPropertyValue('--dpt-workspace-color')), 'var(--dsw-alias-state-warn-primary)')
    assert.ok((await orphanBadge.getAttribute('title')).endsWith(sessionWorkspace))
    await targetSession.locator('.dpt-disclosure').click()
    await targetSession.getByText('工作目录没有对应的已登记工作区。', { exact: true }).waitFor()
    assert.equal(await workspaceFilter.inputValue(), 'all')
    await workspaceFilter.selectOption({ label: '工作区未登记' })
    await orphanBadge.waitFor()
    await workspaceFilter.selectOption({ label: '未分组' })
    await targetSession.waitFor({ state: 'hidden' })
    await workspaceFilter.selectOption('all')
    await targetSession.waitFor()
    if (await targetSession.locator('.dpt-disclosure').getAttribute('aria-expanded') !== 'true') {
      await targetSession.locator('.dpt-disclosure').click()
    }
    await button('重新添加原工作区', targetSession).click()
    await orphanBadge.waitFor({ state: 'hidden' })
    await panelBadge.waitFor()
    assert.notEqual(await panelBadge.getAttribute('data-workspace-badge'), originalWorkspaceId)
    assert.equal(await button('重新添加原工作区', targetSession).count(), 0)
    assert.equal((await api('sessions', { action: 'list' })).value.sessions.some(row => row.id === sessionId), true)
    assert.equal(await readFile(path.join(sessionWorkspace, 'untouched.txt'), 'utf8'), 'keep this workspace file\n')

    await button('会话回收站', mainPanel).click()
    const recycle = page.getByRole('dialog', { name: '会话回收站' })
    const cascadeBatch = recycle.locator('.dpt-recovery-batch').filter({ hasText: 'dpt-cascade-parent' })
    await cascadeBatch.getByText('包含 2 条关联子 Agent 会话。').waitFor()
    await screenshot('session-recycle-bin')
    await cascadeBatch.getByRole('button', { name: /^恢复 / }).click()
    await recycle.getByRole('status').getByText('已恢复 3 条会话记录。').waitFor()
    await cascadeBatch.waitFor({ state: 'detached' })
    for (const dir of [cascadeParentDir, cascadeSub1Dir, cascadeSub2Dir]) await access(path.join(dir, artifactFileName))
    await button('恢复整批', recycle).click()
    await recycle.getByText('回收站里没有会话。').waitFor()
    for (const dir of bulkDirs) await access(path.join(dir, artifactFileName))
    await button('关闭', recycle).click()
    await parentRow.waitFor()

    assert.deepEqual(pageErrors, [])
    console.log(`PASS ${process.platform} ${process.arch} @deepseek-ai/dsh ${expectedVersion} ${profile} session recovery and workspace re-add`)
    break smoke
  }

  await button('工具箱').click()
  await button('MCP').click()
  await seg('全部', mainPanel).waitFor()
  async function checkFixedEditor(textarea) {
    const original = await textarea.inputValue()
    await textarea.fill(Array.from({ length: 40 }, (_, i) => `测试滚动 ${i + 1}`).join('\n'))
    assert.deepEqual(await textarea.evaluate(node => {
      const css = getComputedStyle(node)
      return [node.getBoundingClientRect().height, css.resize, css.overflowY, node.scrollHeight > node.clientHeight]
    }), [180, 'none', 'auto', true])
    await textarea.fill(original)
  }
  const mcpRow = name => activePanel.locator('.dpt-row').filter({ has: button(name) })
  async function addMcp(name, transport, fields) {
    await button('新增服务器').click()
    const editor = activePanel.locator('.dpt-edit')
    if (transport === 'stdio') {
      await editor.getByLabel('服务器名称').fill(name)
      await editor.getByLabel('可执行文件', { exact: true }).fill(fields.command)
      await editor.getByLabel('启动目录（绝对路径，可选）').fill(fields.cwd)
      for (const arg of fields.args) {
        await button('添加参数', editor).click()
        await editor.getByRole('textbox', { name: /^参数 \d+$/ }).last().fill(arg)
      }
      await button('JSON 录入', editor).click()
      assert.deepEqual(JSON.parse(await editor.getByLabel('MCP JSON').inputValue()).mcpServers[name].args, fields.args)
      await button('表单录入', editor).click()
      assert.deepEqual(await editor.getByRole('textbox', { name: /^参数 \d+$/ }).evaluateAll(nodes => nodes.map(node => node.value)), fields.args)
    } else {
      await button('JSON 录入', editor).click()
      await checkFixedEditor(editor.getByLabel('MCP JSON'))
      await editor.getByLabel('MCP JSON').fill('{')
      await button('表单录入', editor).click()
      await editor.getByText(/JSON 格式无效/).waitFor()
      await editor.getByLabel('MCP JSON').fill(JSON.stringify({ mcpServers: { [name]: { type: 'http', ...fields } } }))
    }
    await button('保存', editor).click()
    await mcpRow(name).waitFor()
    assert.equal(await button(name, mcpRow(name)).getAttribute('aria-expanded'), 'false')
    // 1-click inline Switch enables & disables directly on the row without expanding!
    await mcpRow(name).getByRole('switch', { name: `启用 ${name}` }).click()
    await mcpRow(name).locator('.dpt-row-toggle-tail').getByText('已连接', { exact: true }).waitFor()
    await button(name, mcpRow(name)).click()
    await button('测试连接', mcpRow(name)).click()
    await mcpRow(name).locator('summary').filter({ hasText: '诊断历史' }).click()
    await mcpRow(name).getByRole('list', { name: 'MCP 诊断时间线' }).getByText(/通过 · 工具列表阶段/).waitFor()
    await toast.getByText(new RegExp(`${name} 测试通过`)).waitFor()
    await button('重连', mcpRow(name)).click()
    await toast.getByText(`${name} 已请求重连`).waitFor()
    await mcpRow(name).locator('.dpt-row-toggle-tail').getByText('已连接', { exact: true }).waitFor()
    await mcpRow(name).getByRole('switch', { name: `停用 ${name}` }).click()
    await mcpRow(name).locator('.dpt-row-toggle-tail').getByText('已停用', { exact: true }).waitFor()
  }
  await addMcp('dpt-stdio', 'stdio', { command: process.execPath, cwd,
    args: [path.join(repo, 'tests/fixtures/stdio.mjs'), 'isolated argument with spaces'] })
  await addMcp('dpt-http', 'streamable-http', { url: `http://127.0.0.1:${servicePort}/mcp` })
  const arrows = await activePanel.locator('.dpt-chevron').evaluateAll(nodes => nodes.map(node => {
    const arrow = node.getBoundingClientRect()
    const rowBox = node.closest('.dpt-row-main').getBoundingClientRect()
    return [Math.round(rowBox.right - arrow.right), Math.round(arrow.right), Math.round(arrow.width)]
  }))
  assert.equal(arrows.length, 2)
  assert.deepEqual(arrows, Array(2).fill([16, arrows[0][1], 20]))
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme })
    await until(() => page.locator('body').evaluate((node, dark) => node.hasAttribute('data-ds-dark-theme') === dark, scheme === 'dark'),
      `native DSH ${scheme} theme`)
    const colors = await activePanel.locator('.dpt-drawer').first().evaluate(node => {
      const style = getComputedStyle(node)
      return [style.backgroundColor, getComputedStyle(node.closest('.dpt-page')).backgroundColor, style.getPropertyValue('--dpt-module').trim()]
    })
    assert.notEqual(colors[0], colors[1])
    assert.ok(colors[2])
    await screenshot(`mcp-${scheme}`)
  }
  if (!desktop) {
    await page.setViewportSize({ width: 560, height: 800 })
    const frame = page.locator('[data-sidebar-drawer]')
    await frame.waitFor()
    if (await frame.getAttribute('data-sidebar-collapsed') === null) {
      await frame.locator('[data-sidebar-mask]').click({ position: { x: 500, y: 100 } })
    }
    await page.locator('[data-sidebar-drawer][data-sidebar-collapsed]').waitFor()
    await frame.locator('[inert] button[data-sidebar-toggle]').waitFor({ state: 'hidden' })
    await mainPanel.getByRole('heading', { name: '工具箱' }).waitFor()
    assert.equal(await mainPanel.locator('.dpt-page-inner').evaluate(node => getComputedStyle(node).paddingLeft), '20px')
    assert.equal(await mainPanel.evaluate(node => node.scrollWidth <= node.clientWidth), true)
    assert.equal(await mcpRow('dpt-stdio').locator('.dpt-row-summary').evaluate(node => getComputedStyle(node).whiteSpace), 'normal')
    assert.deepEqual(await mcpRow('dpt-stdio').locator('.dpt-drawer').evaluate(node => {
      const style = getComputedStyle(node)
      const actions = node.querySelector('.dpt-actions')
      const last = actions.lastElementChild
      return [style.marginInlineStart, style.paddingInlineStart, Math.round(actions.getBoundingClientRect().right - last.getBoundingClientRect().right)]
    }), ['0px', '12px', 0])
    await screenshot('mcp-narrow')
    await page.setViewportSize({ width: 1280, height: 850 })
    await frame.waitFor({ state: 'detached' })
  }
  console.log('PASS Light and dark layers, aligned disclosure arrows and responsive layout')
  await button('编辑', mcpRow('dpt-http')).click()
  await button('添加请求头', mcpRow('dpt-http')).click()
  await mcpRow('dpt-http').getByLabel('请求头 1 名称').fill('Authorization')
  await mcpRow('dpt-http').getByLabel('请求头 1 值').fill('Bearer ${credential:DEEPSEEK_API_KEY}')
  await button('保存', mcpRow('dpt-http')).click()
  await toast.getByText('服务器配置已更新', { exact: true }).waitFor()
  assert.doesNotMatch(JSON.stringify(await api('mcp', { action: 'list' })), /DEEPSEEK_API_KEY|powertools-fixture-only|127\.0\.0\.1|stdio\.mjs/)
  await button('测试连接', mcpRow('dpt-http')).click()
  await toast.getByText(/dpt-http 测试通过/).waitFor()
  for (const name of ['dpt-http', 'dpt-stdio']) {
    await button('移除', mcpRow(name)).click()
    await dialog.getByRole('heading', { name: '将移除' }).waitFor()
    await dialog.getByRole('heading', { name: '将保留' }).waitFor()
    assert.ok(await dialog.evaluate(node => node.getBoundingClientRect().width <= 480))
    await button('移除服务器', dialog).click()
    await mcpRow(name).waitFor({ state: 'hidden' })
  }
  const issueName = 'dpt-missing-credential'
  const mcpRevision = async () => (await api('mcp', { action: 'list' })).value.revision
  async function changeIssue(action, extra) {
    assert.equal((await api('mcp', { action, name: issueName, revision: await mcpRevision(), ...extra })).status, 200)
    await button('刷新 MCP', mainPanel).click()
  }
  await changeIssue('create', { transport: 'streamable-http', url: `http://127.0.0.1:${servicePort}/mcp`,
    headers: { Authorization: 'Bearer ${credential:DPT_SMOKE_MISSING_CREDENTIAL}' } })
  await mcpRow(issueName).waitFor()
  assert.equal(await button(issueName, mcpRow(issueName)).getAttribute('aria-expanded'), 'false')
  await changeIssue('enable')
  await mcpRow(issueName).locator('.dpt-row-toggle-tail').getByText('等待凭据', { exact: true }).waitFor()
  assert.equal(await button(issueName, mcpRow(issueName)).getAttribute('aria-expanded'), 'true')
  await mcpRow(issueName).getByText('请在 DSH 中检查此服务器引用的凭据。', { exact: true }).waitFor()
  assert.doesNotMatch(await mcpRow(issueName).locator('.dpt-disclosure').innerText(), /DPT_SMOKE_MISSING_CREDENTIAL/)
  await seg('异常', mainPanel).click()
  await mcpRow(issueName).waitFor()
  await seg('全部', mainPanel).click()
  await changeIssue('remove')
  await mcpRow(issueName).waitFor({ state: 'hidden' })
  // High-volume MCP tool probe & inline tool filter
  const manyName = 'dpt-many-tools'
  assert.equal((await api('mcp', { action: 'create', name: manyName, revision: await mcpRevision(), transport: 'streamable-http', url: `http://127.0.0.1:${servicePort}/mcp-many` })).status, 200)
  await button('刷新 MCP', mainPanel).click()
  await mcpRow(manyName).waitFor()
  await button(manyName, mcpRow(manyName)).click()
  await button('测试连接', mcpRow(manyName)).click()
  await toast.getByText(new RegExp(`${manyName} 测试通过 · 30 个工具`)).waitFor()
  assert.equal(await mcpRow(manyName).locator('.dpt-tool-chip').count(), 24)
  await screenshot('mcp-many-tools')
  await button('展开全部 30 个', mcpRow(manyName)).click()
  assert.equal(await mcpRow(manyName).locator('.dpt-tool-chip').count(), 30)
  await mcpRow(manyName).getByRole('searchbox', { name: `筛选 ${manyName} 工具` }).fill('bulk_tool_29')
  assert.equal(await mcpRow(manyName).locator('.dpt-tool-chip').count(), 1)
  await page.getByRole('searchbox', { name: '搜索 MCP 服务器' }).fill('bulk_tool_15')
  await mcpRow(manyName).waitFor()
  await button('重置筛选', mainPanel).click()
  assert.equal((await api('mcp', { action: 'remove', name: manyName, revision: await mcpRevision() })).status, 200)
  await button('刷新 MCP', mainPanel).click()
  await mcpRow(manyName).waitFor({ state: 'hidden' })
  console.log('PASS MCP segmented status pills, 1-click inline switch, form/JSON round trip, 30-tool cap & inline filter, credential redaction and remove')

  await button('Skill').click()
  await button('导入 Skill').click()
  const importEditor = activePanel.locator('.dpt-edit')
  await importEditor.getByLabel('来源目录（包含 SKILL.md）').fill(imported)
  await importEditor.getByRole('combobox').selectOption('personal')
  await button('导入', importEditor).click()
  const skill = activePanel.locator('.dpt-row').filter({ has: button('powertools-smoke-skill') })
  await skill.waitFor()
  // Editable skills surface at the very top of the Skill list before bundled/plugin skills
  assert.match(await activePanel.locator('ul.dpt-card').first().locator('.dpt-row').first().innerText(), /powertools-smoke-skill/)
  await button('powertools-smoke-skill', skill).click()
  await screenshot('skills-list')
  await button('预览 powertools-smoke-skill').click()
  await skill.locator('pre').filter({ hasText: 'custom-fields' }).waitFor()
  await button('编辑内容与权限', skill).click()
  await checkFixedEditor(skill.getByLabel('正文'))
  await skill.getByLabel('描述').fill('Edited fixture')
  await skill.getByLabel('允许模型调用').uncheck()
  await skill.getByLabel('允许用户手动调用').uncheck()
  await button('保存 Skill', skill).click()
  await skill.getByText('模型停用', { exact: true }).waitFor()
  await skill.getByText('手动停用', { exact: true }).waitFor()
  const localSkill = path.join(home, 'skills', 'powertools-smoke-skill')
  const edited = await readFile(path.join(localSkill, 'SKILL.md'), 'utf8')
  assert.match(edited, /custom-fields:\n  preserve: true/)
  assert.match(edited, /disable-model-invocation: true/)
  assert.match(edited, /user-invocable: false/)
  assert.equal(await readFile(path.join(localSkill, 'resource.txt'), 'utf8'), 'keep this resource\n')
  // Segmented source pills + 1-click inline permission toggle inside drawer without opening form!
  await seg('可编辑', mainPanel).click()
  await page.getByRole('combobox', { name: '调用权限' }).selectOption('restricted')
  await skill.waitFor()
  await button('重置筛选', mainPanel).click()
  await skill.getByLabel('手动调用').check()
  await toast.getByText('powertools-smoke-skill 调用权限已更新', { exact: true }).waitFor()
  assert.equal(await skill.getByText('手动停用', { exact: true }).count(), 0)
  await button('移除', skill).click()
  await dialog.getByRole('heading', { name: '将保留' }).waitFor()
  await button('移除 Skill', dialog).click()
  await skill.waitFor({ state: 'hidden' })
  const recoveredPath = await toast.locator('code[dir=ltr]').innerText()
  assert.equal(await readFile(path.join(recoveredPath, 'powertools-smoke-skill/resource.txt'), 'utf8'), 'keep this resource\n')
  assert.equal(await readFile(path.join(imported, 'resource.txt'), 'utf8'), 'keep this resource\n')
  await button('关闭提示', toast).click()
  console.log('PASS Skill priority ordering, segmented source pills, 1-click inline permission switches, preview/edit, metadata/resource preservation, recoverable remove')
  await button('指令文件', mainPanel).click()
  const userAgentsRow = activePanel.locator('li[data-instruction-id]').filter({ hasText: '~/.dsh/AGENTS.md' })
  await userAgentsRow.waitFor()
  await userAgentsRow.locator('.dpt-disclosure').click()
  await button('创建', userAgentsRow).click()
  await userAgentsRow.getByLabel('~/.dsh/AGENTS.md 内容').fill('# Smoke global rule\n')
  await button('创建文件', userAgentsRow).click()
  await toast.getByText('~/.dsh/AGENTS.md 已保存', { exact: true }).waitFor()
  assert.equal(await readFile(path.join(home, 'AGENTS.md'), 'utf8'), '# Smoke global rule\n')
  await button('移除', userAgentsRow).click()
  await button('确认移除', dialog).click()
  await toast.getByText('已移除 ~/.dsh/AGENTS.md 至恢复目录', { exact: true }).waitFor()
  await button('关闭提示', toast).click()
  await button('指令文件', mainPanel).click()
  console.log('PASS Instruction files discovery, create/save, and recoverable remove')
  await button('MCP', mainPanel).click()
  await button('凭据管理', mainPanel).click()
  await activePanel.getByLabel('凭据名称（环境变量标识符）').fill('DPT_SMOKE_CRED')
  await activePanel.getByLabel('凭据值（不回显原文）').fill('smoke-secret-value-1234')
  await button('保存凭据', mainPanel).click()
  await toast.getByText('凭据 DPT_SMOKE_CRED 已保存', { exact: true }).waitFor()
  const credRow = activePanel.locator('li[data-credential-name="DPT_SMOKE_CRED"]')
  await credRow.waitFor()
  assert.doesNotMatch(await credRow.innerText(), /smoke-secret-value-1234/)
  await credRow.locator('.dpt-disclosure').click()
  await button('移除', credRow).click()
  await button('确认移除凭据', dialog).click()
  await toast.getByText('已移除凭据 DPT_SMOKE_CRED', { exact: true }).waitFor()
  await button('关闭提示', toast).click()
  console.log('PASS Credentials write-only save, masked display without secret leak, and unset')
  await button('任务与调度', mainPanel).click()
  await seg('后台任务', mainPanel).waitFor()
  await seg('定时调度', mainPanel).waitFor()
  console.log('PASS Tasks and schedule unified panel')
  await button('Skill', mainPanel).click()
  await button('仓库管理').click()
  await mainPanel.getByText('尚未添加 Skill 仓库。', { exact: true }).waitFor()
  const publicRepository = process.env.DSH_TEST_SKILL_REPOSITORY
  if (publicRepository) {
    const repositoryName = new URL(publicRepository).pathname.slice(1).replace(/\.git$/, '')
    const candidateName = process.env.DSH_TEST_REPOSITORY_SKILL ?? 'skill-creator'
    await activePanel.getByLabel('GitHub 仓库地址').fill(publicRepository)
    await button('添加仓库').click()
    const repoRow = activePanel.locator('.dpt-row').filter({ has: button(repositoryName) })
    await repoRow.getByText('已同步', { exact: true }).waitFor({ timeout: 50_000 })
    await activePanel.getByLabel('仓库 Skill 安装位置').selectOption('personal')
    await mainPanel.getByRole('searchbox', { name: '搜索仓库 Skill' }).fill(candidateName)
    await button(`预览 Skill ${candidateName}`, repoRow).click()
    await repoRow.locator('pre').waitFor()
    await button(`安装 ${candidateName}`, repoRow).click()
    await toast.getByText(`已从仓库安装 ${candidateName}`, { exact: true }).waitFor()
    await button('刷新仓库', repoRow).click()
    await toast.getByText('仓库已同步更新', { exact: true }).waitFor({ timeout: 50_000 })
    await button('移除仓库', repoRow).click()
    await button('确认移除仓库', dialog).click()
    await repoRow.waitFor({ state: 'detached' })
    const installed = await readFile(path.join(home, 'skills', candidateName, 'SKILL.md'), 'utf8')
    assert.match(installed, new RegExp(candidateName))
    console.log('PASS Public repository add, filter, preview, direct install, refresh, and removal preserving the installed skill')
  }
  assert.deepEqual(pageErrors, [])
  console.log(`PASS ${process.platform} ${process.arch} @deepseek-ai/dsh ${expectedVersion} ${profile} profile install and client/Host integration`)
} finally {
  await browser?.close()
  for (const child of processes.reverse()) await stop(child)
  if (process.env.DSH_KEEP_FIXTURES) console.error(`Isolated fixture directory: ${root}`)
  else await rm(root, { recursive: true, force: true })
}
