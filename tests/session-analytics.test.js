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
  assert.equal((await operations({ ...request, model: 'b' })).totals.inputTokens, 8)
  assert.equal((await operations({ ...request, dateFrom: '2026-12-02' })).sessionCount, 0)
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
