import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply } from '../index.js'

function userEvent(text) {
  return {
    type: 'user/message', seq: 0, time: 1, surfaceOp: 'append',
    data: { id: 'message-1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] },
  }
}

function route({ liveAgent, sessionQuery } = {}) {
  const calls = []
  let fetch
  const ctx = {
    agents: { get: id => id === liveAgent?.session.header.id ? liveAgent : undefined },
    agentDefaultModel: { currentSelection: () => ({ provider: 'default', model: 'default-model' }) },
    llm: { async *stream(input) {
      calls.push(input)
      yield { type: 'text-delta', index: 0, text: '增强后的草稿' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    } },
    connection: { fetch: { register: entry => { fetch = entry.fetch } } },
    get: key => key === 'sessionQuery' ? sessionQuery : ctx[key],
    inject: (services, register) => { if (services.every(key => ctx.get(key))) register(ctx) },
    effect: start => start(),
  }
  apply(ctx)
  return {
    calls,
    request: (sessionId, signal) => fetch(new Request('http://localhost/api/dsh-powertools', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ feature: 'enhance', sessionId, draft: '继续上次的修改' }), signal,
    })),
  }
}

test('enhancement uses the exact live session and falls back to the requested persisted session', async () => {
  const queried = []
  let released = 0
  const { calls, request } = route({
    liveAgent: {
      session: { header: { id: 'live-A' }, snapshotEvents: () => [userEvent('只属于 A 的修改')] },
      model: { current: () => ({ provider: 'live', model: 'live-model' }) },
    },
    sessionQuery: { async observeSession(id, options) {
      queried.push(id)
      assert.equal(options.projectionMode, 'none')
      assert.ok(options.signal instanceof AbortSignal)
      return { header: { id }, events: [userEvent('只属于 B 的修改')], [Symbol.dispose]() { released++ } }
    } },
  })
  const live = await request('live-A')
  assert.equal(live.status, 200)
  assert.equal((await live.json()).contextTurns, 1)
  assert.deepEqual(queried, [])
  assert.equal(calls[0].model, 'live-model')
  assert.match(JSON.stringify(calls[0]), /只属于 A 的修改/)

  const persisted = await request('persisted-B')
  assert.equal(persisted.status, 200)
  assert.equal((await persisted.json()).contextTurns, 1)
  assert.deepEqual(queried, ['persisted-B'])
  assert.equal(released, 1)
  assert.equal(calls[1].model, 'default-model')
  assert.match(JSON.stringify(calls[1]), /只属于 B 的修改/)
  assert.doesNotMatch(JSON.stringify(calls[1]), /只属于 A 的修改/)
})

test('an observed empty session enhances a fresh draft while inaccessible history blocks the model call', async () => {
  let released = 0
  const { calls, request } = route({ sessionQuery: { async observeSession(id) {
    if (id === 'deleted') throw Object.assign(new Error('missing'), { code: 'SESSION_QUERY_SESSION_NOT_FOUND' })
    if (id === 'unreadable') throw new Error('unreadable')
    return {
      header: { id: id === 'wrong' ? 'another-session' : id },
      events: id === 'damaged' ? undefined : [], [Symbol.dispose]() { released++ },
    }
  } } })
  const empty = await request('empty')
  assert.equal(empty.status, 200)
  assert.equal((await empty.json()).contextTurns, 0)
  for (const [id, status] of [['deleted', 404], ['unreadable', 502], ['wrong', 502], ['damaged', 502]]) {
    const response = await request(id)
    assert.equal(response.status, status)
    assert.match((await response.json()).error, /会话/)
  }
  assert.equal(calls.length, 1)
  assert.equal(released, 3)
  const withoutHistory = route()
  assert.equal((await withoutHistory.request('unloaded')).status, 503)
  assert.equal(withoutHistory.calls.length, 0)
})

test('cancellation during a persisted read releases the observation without dispatching to the model', async () => {
  const controller = new AbortController()
  let released = false
  const { calls, request } = route({ sessionQuery: { async observeSession(id) {
    controller.abort()
    return { header: { id }, events: [], [Symbol.dispose]() { released = true } }
  } } })
  const response = await request('cancelled', controller.signal)
  assert.equal(response.status, 409)
  assert.match((await response.json()).error, /取消/)
  assert.equal(released, true)
  assert.deepEqual(calls, [])
})
