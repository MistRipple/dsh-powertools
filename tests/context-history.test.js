import assert from 'node:assert/strict'
import test from 'node:test'
import { contextHistoryProjection as history, contextHistoryStats } from '../lib/context-history.js'

const message = (turn, usage) => ({ type: 'assistant/message', data: { turn, step: 1, usage } })
const chunk = usage => ({ type: 'chunk', chunk: { type: 'usage', usage } })

test('history keeps one prompt pressure per settled attempt, including retries and missing reports', () => {
  const attempt = { type: 'assistant/attempt', data: { turn: 1, step: 1, stream: [
    chunk({ inputTokens: 12 }), chunk({ inputTokens: 4, cacheReadTokens: 20, cacheWriteTokens: 3, outputTokens: 500 }),
  ] } }
  const retry = { type: 'llm/retry-started', data: { turn: 1, step: 1 } }
  const final = message(1, { inputTokens: 30, outputTokens: 600, totalTokens: 630 })
  final.data.stream = [chunk({ inputTokens: 19 })]
  const events = [attempt, retry, final, message(2), message(undefined, { inputTokens: 0 })]
  const state = events.reduce(history.apply, history.init())
  assert.deepEqual(history.wire.viewSchema.parse(history.wire.view(state)), { totalRequests: 4, samples: [
    { turn: 1, pressureTokens: 27 }, { turn: 1, pressureTokens: 30 },
    { turn: 2, pressureTokens: null }, { turn: null, pressureTokens: 0 },
  ], requestStats: {
    sampleCount: 4, reportedCount: 3, latest: 0, latestRequest: 4,
    minimum: 0, minimumRequest: 4, maximum: 30, maximumRequest: 2,
    average: 19, variation: 30, coverage: 0.75, largestChange: { fromRequest: 1, toRequest: 2, from: 27, to: 30, delta: 3 },
  }, insights: {
    turns: 0, completedTurns: 0, steps: 0, assistantReplies: 3, toolCalls: 0, topTools: [],
    eventCounts: { compaction: 0, prune: 0, injection: 0, modelSwitch: 0 }, recentEvents: [],
  } })
  assert.equal(history.apply(state, retry), state)
  assert.equal(history.apply(state, { type: 'request/context', data: { contextWindow: 1000 } }), state)
  assert.equal(history.wire.summary, false)
})

test('request stats use only reported samples and link extrema and changes to requests', () => {
  assert.deepEqual(contextHistoryStats([
    { turn: 1, pressureTokens: 10 }, { turn: 1, pressureTokens: null },
    { turn: 2, pressureTokens: 40 }, { turn: 2, pressureTokens: 15 },
  ], 8), {
    sampleCount: 4, reportedCount: 3, latest: 15, latestRequest: 8,
    minimum: 10, minimumRequest: 5, maximum: 40, maximumRequest: 7,
    average: 65 / 3, variation: 30, coverage: 0.75,
    largestChange: { fromRequest: 7, toRequest: 8, from: 40, to: 15, delta: 25 },
  })
  assert.equal(contextHistoryStats([], 0).coverage, null)
})

test('output-only, malformed and unsafe samples leave gaps', () => {
  const usages = [{ outputTokens: 12, totalTokens: 50 }, { inputTokens: -1 },
    { inputTokens: 6, cacheReadTokens: 2.2 }, { inputTokens: Number.MAX_SAFE_INTEGER, cacheWriteTokens: 1 }]
  const state = usages.map(usage => message(1, usage)).reduce(history.apply, history.init())
  assert.deepEqual(history.wire.view(state).samples.map(sample => sample.pressureTokens), [null, null, null, null])
})

test('a restored checkpoint and fresh replay retain the same latest 16 requests in order', () => {
  const events = Array.from({ length: 25 }, (_, index) => message(index + 1, { inputTokens: index }))
  const checkpoint = events.slice(0, 18).reduce(history.apply, history.init())
  const restored = history.stateSchema.parse(JSON.parse(JSON.stringify(checkpoint)))
  const replayed = events.slice(18).reduce(history.apply, restored)
  assert.deepEqual(replayed, events.reduce(history.apply, history.init()))
  assert.equal(history.wire.view(checkpoint).totalRequests, 18)
  assert.equal(history.wire.view(replayed).totalRequests, 25)
  assert.deepEqual(history.wire.view(replayed).samples, Array.from({ length: 16 }, (_, i) => ({ turn: i + 10, pressureTokens: i + 9 })))
})

test('pinned DSH lifecycle shapes count committed changes once and expose only metadata', () => {
  const secret = 'private prompt, path or command'
  const userMessage = kind => ({ role: 'user', source: { kind, summary: secret }, content: [{ type: 'text', text: secret }] })
  const events = [
    ['turn/start', { turn: 4 }], ['step/start', { turn: 4, step: 1 }],
    ['agent/inbox/spliced', { target: 'next-step', inserted: [userMessage('runtime-context')] }],
    ['user/message', userMessage('human')], ['user/message', userMessage('runtime-context')],
    ['model/selection', { provider: 'p', model: 'm' }], ['user/message', userMessage('model-selection')],
    ['compaction/start', { compactionId: 'c1', turn: 4 }],
    ['compaction/summary', { compactionId: 'c1', summary: [{ type: 'text', text: secret }] }],
    ['user/message', userMessage('compaction')], ['compaction/end', { compactionId: 'c1', turn: 4 }],
    ['compaction/prune', { shadowedSeqs: [3, 4], shadowedTokenCount: 30 }],
    ['tool/call', { turn: 4, step: 1, name: 'read', callId: '1', arguments: secret }],
    ['tool/result', { turn: 4, step: 1, message: { content: secret } }],
    ['assistant/message', { turn: 4, step: 1, message: { content: secret } }],
    ['turn/end', { turn: 4, reason: { kind: 'completed' } }],
    ['compaction/end', { compactionId: 'c2', turn: null, error: '' }],
    ['compaction/end', { compactionId: 'c3', turn: null }],
  ].map(([type, data], seq) => ({ type, data, seq, time: 1000 + seq }))
  const state = events.reduce(history.apply, history.init())
  const view = history.wire.viewSchema.parse(history.wire.view(state))
  assert.deepEqual(view.insights, {
    turns: 1, completedTurns: 1, steps: 1, assistantReplies: 1, toolCalls: 1, topTools: [{ name: 'read', count: 1 }],
    eventCounts: { compaction: 2, prune: 1, injection: 1, modelSwitch: 1 },
    recentEvents: [
      { kind: 'compaction', seq: 17, turn: null, time: 1017 },
      { kind: 'prune', seq: 11, turn: 4, time: 1011 },
      { kind: 'compaction', seq: 10, turn: 4, time: 1010 },
      { kind: 'modelSwitch', seq: 6, turn: 4, time: 1006 },
      { kind: 'injection', seq: 4, turn: 4, time: 1004 },
    ],
  })
  assert.equal(JSON.stringify(state).includes(secret), false)
  assert.equal(history.stateVersion, 2)
  assert.equal(history.stateSchema.safeParse({ totalRequests: 0, samples: [] }).success, false)
})

test('exact counts survive eviction from the top eight and checkpoint replay', () => {
  const tools = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'z', '__proto__', 'constructor', 'x'.repeat(300)]
  const call = name => ({ type: 'tool/call', data: { name } })
  const events = tools.map(call)
  const state = events.reduce(history.apply, history.init())
  const checkpoint = history.stateSchema.parse(JSON.parse(JSON.stringify(state)))
  const more = ['z', 'z', '__proto__', 'constructor', 'x'.repeat(300), null].map(call)
  const restored = more.reduce(history.apply, checkpoint)
  assert.deepEqual(restored, [...events, ...more].reduce(history.apply, history.init()))
  const { insights } = history.wire.viewSchema.parse(history.wire.view(restored))
  assert.equal(insights.toolCalls, 18)
  assert.deepEqual(insights.topTools, [
    { name: 'z', count: 3 }, { name: '__proto__', count: 2 }, { name: 'constructor', count: 2 },
    { name: `${'x'.repeat(159)}…`, count: 2 }, ...['a', 'b', 'c', 'd'].map(name => ({ name, count: 1 })),
  ])
  assert.equal(history.wire.view(restored).toolCounts, undefined)
})

test('recent events stay bounded while lifetime totals continue and invisible events keep the wire reference', () => {
  const start = history.apply(history.init(), { type: 'turn/start', data: { turn: 1 } })
  const events = Array.from({ length: 20 }, (_, seq) => ({ type: 'compaction/prune', data: {}, seq, time: 1000 + seq }))
  const state = events.reduce(history.apply, start)
  const view = history.wire.view(state)
  assert.equal(view.insights.eventCounts.prune, 20)
  assert.deepEqual(view.insights.recentEvents.map(({ seq }) => seq), Array.from({ length: 12 }, (_, i) => 19 - i))
  assert.equal(history.apply(state, { type: 'compaction/summary', data: {} }), state)
  assert.equal(history.apply(state, { type: 'compaction/end', data: { error: 'failed' } }), state)
  assert.equal(history.wire.view(history.apply(state, { type: 'step/end', data: { turn: 1, step: 1 } })), view)
  const ended = history.wire.view(history.apply(state, { type: 'turn/end', data: { turn: 1 } }))
  assert.equal(ended.insights.completedTurns, view.insights.completedTurns + 1)
  assert.equal(ended.totalRequests, view.totalRequests)
})
