import test from 'node:test'
import assert from 'node:assert/strict'
import { sessionAnalyticsOperations, summarizeObservation } from '../lib/session-analytics.js'

test('summarizeObservation excludes inherited fork events and aggregates usage and tools', () => {
  const result = summarizeObservation({
    header: { id: 'child', cwd: '/work', createdAt: 1000, parentSession: 'parent' },
    inheritedEventCount: 2,
    events: [
      { seq: 0, time: 1000, type: 'turn/start', data: { turn: 1 } },
      { seq: 1, time: 1100, type: 'assistant/message', data: { usage: { inputTokens: 99, outputTokens: 99 } } },
      { seq: 2, time: 2000, type: 'turn/start', data: { turn: 2 } },
      { seq: 3, time: 2200, type: 'step/start', data: { turn: 2, step: 1 } },
      { seq: 4, time: 2300, type: 'assistant/message', data: { usage: { inputTokens: 5, outputTokens: 7, reasoningTokens: 2 }, message: { source: { kind: 'model', provider: 'p', model: 'm' } } } },
      { seq: 5, time: 2400, type: 'tool/call', data: { callId: 'c1', name: 'search', arguments: '{"secret":"omit"}' } },
      { seq: 6, time: 2500, type: 'tool/result', data: { message: { toolCallId: 'c1' } } },
      { seq: 7, time: 2600, type: 'turn/end', data: { turn: 2 } },
    ],
  }, new Map([['/work', { workspaceId: 'ws', title: 'Work' }]]))

  assert.equal(result.eventCount, 6)
  assert.equal(result.turns, 1)
  assert.equal(result.steps, 1)
  assert.deepEqual(result.usage, { inputTokens: 5, outputTokens: 7, reasoningTokens: 2 })
  assert.equal(result.toolCalls, 1)
  assert.equal(result.toolSuccesses, 1)
  assert.equal(result.toolErrors, 0)
  assert.equal(result.provider, 'p')
  assert.equal(result.model, 'm')
  assert.equal(result.workspace, 'Work')
  assert.equal(result.toolRanking[0].name, 'search')
})

test('summarizeObservation handles missing historical fields as unknown', () => {
  const result = summarizeObservation({ header: { id: 'old' }, events: [] })
  assert.equal(result.provider, 'unknown')
  assert.equal(result.model, 'unknown')
  assert.equal(result.workspace, null)
  assert.equal(result.elapsedMs, null)
})


test('statistics bucket by local dates and attribute usage to each recorded model', async () => {
  const time = Date.parse('2026-11-30T20:00:00Z')
  const header = { id: 's', cwd: '/work', createdAt: time }
  const events = [
    { seq: 0, time, type: 'request/header', data: { header: { config: { provider: 'p', model: 'a' } } } },
    { seq: 1, time, type: 'assistant/message', data: { usage: { inputTokens: 5, outputTokens: 2, totalTokens: 7 } } },
    { seq: 2, time, type: 'request/context', data: { provider: 'p', model: 'b' } },
    { seq: 3, time, type: 'assistant/message', data: { usage: { inputTokens: 8, outputTokens: 3, cacheReadTokens: 1, totalTokens: 12 } } },
  ]
  const operations = sessionAnalyticsOperations({
    sessionQuery: { listSessions: async () => [{ header }], observeSession: async () => ({ header, events }) },
    workspaceRegistry: { list: () => [{ id: 'work', path: '/work' }] },
  })
  const request = { action: 'summary', timeZone: 'Asia/Singapore', workspaceId: 'work', dateFrom: '2026-12-01' }
  const result = await operations(request)
  assert.deepEqual(result.byModel.map(row => [row.key, row.totalTokens]), [['a', 7], ['b', 12]])
  assert.equal(result.byDate[0].key, '2026-12-01')
  assert.equal(result.totals.totalTokens, 19)
  assert.equal(result.byProvider[0].sessions, 1)
  const filtered = await operations({ ...request, provider: 'p', model: 'b' })
  assert.equal(filtered.totals.inputTokens, 8)
  assert.equal(filtered.trend.points[0].totalTokens, filtered.byDate[0].totalTokens)
  assert.equal(filtered.trend.points[0].totalTokens, 12)
  assert.equal((await operations({ ...request, dateFrom: '2026-12-02' })).sessionCount, 0)
})

function summaryFor(observations) {
  const byId = new Map(observations.map(observation => [observation.header.id, observation]))
  const operations = sessionAnalyticsOperations({ sessionQuery: {
    listSessions: async () => observations.map(({ header }) => ({ header })),
    observeSession: async id => byId.get(id),
  } })
  return filters => operations({ action: 'summary', ...filters })
}

test('trend fills the inclusive local range and distinguishes unreported values from zero', async () => {
  const before = Date.parse('2026-03-07T07:59:59Z')
  const first = Date.parse('2026-03-07T08:00:00Z')
  const last = Date.parse('2026-03-11T06:59:59Z')
  const summary = summaryFor([
    { header: { id: 'before', createdAt: before } },
    { header: { id: 'child', createdAt: before, parentSession: 'before' }, inheritedEventCount: 1, events: [
      { time: before, type: 'assistant/message', data: { usage: { totalTokens: 99 } } },
      { time: first, type: 'turn/start', data: { turn: 1 } },
      { time: first, type: 'turn/end', data: { turn: 1 } },
      { time: last, type: 'assistant/message', data: { usage: { totalTokens: 0 } } },
      { time: last, type: 'tool/result', data: { error: true } },
    ] },
    { header: { id: 'last', createdAt: last } },
    { header: { id: 'after', createdAt: last + 1000 } },
    { header: { id: 'undated' } },
  ])
  const filters = { timeZone: 'America/Los_Angeles', dateFrom: '2026-03-07', dateTo: '2026-03-10' }
  const result = await summary(filters)
  assert.deepEqual(result.sessions.map(({ sessionId }) => sessionId).sort(), ['child', 'last'])
  assert.deepEqual(result.byDate.map(({ key }) => key), ['2026-03-07', '2026-03-10'])
  assert.deepEqual(result.options.dates.map(({ key }) => key), ['2026-03-07', '2026-03-10'])
  assert.equal(result.trend.undated, null)
  assert.equal(result.trend.granularity, 'day')
  assert.equal(result.trend.from, '2026-03-07')
  assert.equal(result.trend.to, '2026-03-10')
  assert.deepEqual(result.trend.points.map(point => [
    point.key, point.from, point.to, point.sessions, point.totalTokens,
    point.averageTurnMs, point.timedTurns, point.turnDurationMs, point.toolErrors,
  ]), [
    ['2026-03-07', '2026-03-07', '2026-03-07', 1, 0, 0, 1, 0, 1],
    ['2026-03-08', '2026-03-08', '2026-03-08', 0, 0, null, 0, 0, 0],
    ['2026-03-09', '2026-03-09', '2026-03-09', 0, 0, null, 0, 0, 0],
    ['2026-03-10', '2026-03-10', '2026-03-10', 1, null, null, 0, null, 0],
  ])
  const exact = await summary({ ...filters, date: '2026-03-09' })
  assert.equal(exact.sessionCount, 0)
  assert.deepEqual(exact.trend.points, [result.trend.points[2]])
  const outside = await summary({ ...filters, date: '2026-03-11' })
  assert.equal(outside.sessionCount, 0)
  assert.deepEqual(outside.trend.points, [])

  const trailing = await summary({ ...filters, dateTo: '2026-03-12' })
  assert.equal(trailing.trend.points.at(-1).key, '2026-03-12')
  assert.equal(trailing.trend.points.at(-1).sessions, 0)
})

test('trend month bins retain the weighted duration and reconcile with undated totals', async () => {
  const first = Date.parse('2024-01-15T00:00:00Z')
  const second = Date.parse('2024-01-16T00:00:00Z')
  const last = Date.parse('2024-05-02T00:00:00Z')
  const summary = summaryFor([
    { header: { id: 'first', createdAt: first }, events: [
      { time: first, type: 'turn/start', data: { turn: 1 } },
      { time: first + 100, type: 'turn/end', data: { turn: 1 } },
      { time: first + 100, type: 'assistant/message', data: { usage: { totalTokens: 7 } } },
    ] },
    { header: { id: 'second', createdAt: second }, events: [
      ...[0, 1, 2].flatMap(turn => [
        { time: second + turn * 1000, type: 'turn/start', data: { turn } },
        { time: second + turn * 1000 + 300, type: 'turn/end', data: { turn } },
      ]),
      { time: second + 2000, type: 'assistant/message', data: { usage: { inputTokens: 5 } } },
    ] },
    { header: { id: 'last', createdAt: last } },
    { header: { id: 'unknown' }, events: [
      { type: 'assistant/message', data: { usage: { totalTokens: 13 } } },
      { type: 'tool/result', data: { error: true } },
    ] },
  ])
  const result = await summary()
  const { granularity, points, undated } = result.trend
  assert.equal(granularity, 'month')
  assert.deepEqual(points.map(({ key, from, to }) => [key, from, to]), [
    ['2024-01', '2024-01-15', '2024-01-31'], ['2024-02', '2024-02-01', '2024-02-29'],
    ['2024-03', '2024-03-01', '2024-03-31'], ['2024-04', '2024-04-01', '2024-04-30'],
    ['2024-05', '2024-05-01', '2024-05-02'],
  ])
  assert.deepEqual(points[0], {
    key: '2024-01', from: '2024-01-15', to: '2024-01-31', sessions: 2,
    totalTokens: 7, averageTurnMs: 250, timedTurns: 4, turnDurationMs: 1000, toolErrors: 0,
  })
  assert.deepEqual(undated, result.byDate.find(group => group.key === 'unknown'))
  for (const field of ['sessions', 'totalTokens', 'toolErrors', 'turnDurationMs', 'timedTurns']) {
    assert.equal(points.reduce((sum, point) => sum + (point[field] ?? 0), undated[field] ?? 0), result.totals[field], field)
  }
})

test('trend uses calendar years for long histories and keeps extreme spans sparse', async () => {
  const summary = summaryFor(['0000-12-31', '2017-07-10', '2025-03-15', '9999-12-31'].map(date => ({
    header: { id: date, createdAt: Date.parse(`${date}T12:00:00Z`) },
  })))
  const regular = await summary({ dateFrom: '2017-07-01', dateTo: '2025-03-31' })
  assert.equal(regular.trend.granularity, 'year')
  assert.equal(regular.trend.sparse, false)
  assert.equal(regular.trend.points.length, 9)
  assert.equal(regular.trend.points[0].from, '2017-07-01')
  assert.equal(regular.trend.points[1].sessions, 0)
  assert.equal(regular.trend.points.at(-1).to, '2025-03-31')

  const result = await summary({ dateFrom: '2017-02-30' })
  assert.equal(result.trend.sparse, true)
  assert.equal(result.trend.from, '0000-12-31')
  assert.equal(result.trend.to, '9999-12-31')
  assert.deepEqual(result.trend.points.map(({ key, sessions }) => [key, sessions]), [
    ['0000', 1], ['2017', 1], ['2025', 1], ['9999', 1],
  ])
  assert.equal(result.sessionCount, 4)
})

test('timeline only returns message text on an explicit event read', async () => {
  const header = { id: 's' }
  const target = { seq: 0, time: 1000, type: 'user/message', data: { role: 'user', content: [{ type: 'text', text: 'fixture' }] } }
  const operations = sessionAnalyticsOperations({ sessionQuery: {
    observeSession: async () => ({ header, events: [target] }),
    readEvent: async () => ({ session: header, target, events: [target] }),
  } })
  const list = await operations({ action: 'timeline', sessionId: 's' })
  assert.equal(Object.hasOwn(list.events[0], 'message'), false)
  const detail = await operations({ action: 'event', sessionId: 's', seq: 0 })
  assert.equal(detail.target.message.blocks[0].text, 'fixture')
  assert.equal(Object.hasOwn(detail.context[0], 'message'), false)
})
