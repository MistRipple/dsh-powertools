import assert from 'node:assert/strict'
import { test } from 'node:test'
import { agentTeamOperations, memberUsageProjection } from '../lib/agent-team.js'

const child = (id, name, rest = {}) => ({ id, name, mode: 'continuable', label: `Work ${id}`, createdAt: 10, ...rest })
const task = { id: 'task-1', subject: 'Review', status: 'in_progress', ownerId: 'a', ready: false, description: 'private task description' }
function session(id, parentId, values = {}, inheritedEventCount = 0) {
  return { header: { id, createdAt: 10, ...parentId && { origin: 'subagent', parentSession: parentId } }, inheritedEventCount,
    values: { subagentCatalog: [], dshPowerToolsMemberUsage: { turns: 0, tokens: null }, ...values }, revision: `rev-${id}` }
}
function fixture(list, liveIds = [], { delay = 0 } = {}) {
  const sessions = new Map(list.map(row => [row.header.id, row])), live = new Set(liveIds)
  const reads = [], disposed = [], stats = [], persistence = { identity: Symbol(), async stat(id) { stats.push(id); return sessions.get(id) } }
  let inFlight = 0, peak = 0
  const ctx = {
    get: key => key === 'sessionPersistence' ? persistence : undefined,
    sessions: { get: id => live.has(id) ? sessions.get(id) : undefined },
    agents: { get: id => id === 'a' ? { status: 'running' } : undefined },
    sessionProjections: { snapshot(s) { reads.push(s.header.id); return { values: s.values } } },
    sessionQuery: { async observeSession(id) {
      reads.push(id)
      inFlight++; peak = Math.max(peak, inFlight)
      try {
        if (delay) await new Promise(resolve => setTimeout(resolve, delay))
        const s = sessions.get(id); if (!s || s.failure) throw Object.assign(new Error('read failed'), { code: s?.failure ?? 'SESSION_QUERY_SESSION_NOT_FOUND' })
        return { source: 'prepared', header: s.header, inheritedEventCount: s.inheritedEventCount, revision: s.revision, projections: { values: s.values }, events: s.events ?? [], [Symbol.dispose]() { disposed.push(id) } }
      } finally { inFlight-- }
    } },
  }
  return { get: agentTeamOperations(ctx), reads, disposed, stats, sessions, peak: () => peak }
}

test('nested selection finds verified root board and excludes prompts or unrelated trees', async () => {
  const f = fixture([
    session('root', null, { agentTeam: { enabled: true, tasks: [task, { ...task, id: 'task-2', status: 'deleted' }] }, subagentCatalog: [child('a', 'reviewer'), child('b', 'tester')] }),
    session('a', 'root', { subagentCatalog: [child('nested', 'checker')] }),
    session('nested', 'a', { dshPowerToolsMemberUsage: { turns: 1, tokens: 9 }, title: { title: 'Pinned title', source: { kind: 'user' }, eventSeq: 8 } }, 6),
    session('b', 'root'), session('unrelated'),
  ], ['root', 'a'])
  const view = await f.get({ sessionId: 'nested' })
  assert.equal(view.rootId, 'root')
  assert.deepEqual(view.members.map(m => [m.name, m.parentId, m.depth, m.status]), [['lead', null, 0, 'inactive'], ['reviewer', 'root', 1, 'running'], ['tester', 'root', 1, 'inactive'], ['reviewer/checker', 'a', 2, 'inactive']])
  const checker = view.members.find(m => m.name === 'reviewer/checker')
  assert.equal(checker.tokens, 9)
  assert.equal(checker.title, 'Pinned title')
  assert.deepEqual(view.board, { enabled: true, partial: false, tasks: [{ id: 'task-1', subject: 'Review', status: 'in_progress', ownerId: 'a', ready: false }] })
  assert.doesNotMatch(JSON.stringify(view), /private/)
})

test('ordinary forks are independent roots and orphan or cycles stay partial', async () => {
  const fork = session('fork', null, { subagentCatalog: [child('sub', 'worker')] }, 5); fork.header.parentSession = 'original'
  const f = fixture([session('original'), fork, session('sub', 'fork')])
  const view = await f.get({ sessionId: 'sub' }); assert.equal(view.rootId, 'fork'); assert.deepEqual(view.members.map(m => m.id), ['fork', 'sub']); assert.ok(!f.reads.includes('original'))
  const orphan = fixture([session('s', 'missing', { subagentCatalog: [child('below', 'reviewer')] }), session('below', 's')])
  const orphanView = await orphan.get({ sessionId: 'below' }); assert.equal(orphanView.rootId, 's'); assert.equal(orphanView.partial, true); assert.equal(orphanView.board, null)
})

test('external, unknown and corrupt entries remain visible with honest statuses', async () => {
  const f = fixture([session('root', null, { subagentCatalog: [child('away', 'remote', { mode: 'external' }), child('bad', 'damaged'), child('legacy', 'legacy', { mode: 'unknown' })] }), { ...session('bad', 'root'), failure: 'SESSION_QUERY_CORRUPT_SESSION' }, session('legacy', 'root')])
  const view = await f.get({ sessionId: 'root' })
  assert.deepEqual(view.members.map(m => [m.id, m.status, m.canOpen]), [['root', 'inactive', true], ['away', 'unknown', false], ['bad', 'corrupt', false], ['legacy', 'unsupported', true]])
  assert.equal(view.partial, true)
})

test('a wide team reads cold members concurrently, once each, and caches the facts', async () => {
  const children = Array.from({ length: 12 }, (_, index) => child(`c${index}`, `worker${index}`))
  const f = fixture([session('root', null, { subagentCatalog: children }), ...children.map(item => session(item.id, 'root'))], [], { delay: 25 })
  const started = Date.now()
  const view = await f.get({ sessionId: 'root' })
  const elapsed = Date.now() - started
  assert.equal(view.members.length, 13)
  assert.equal(f.reads.filter(id => id === 'c0').length, 1)
  assert.ok(f.peak() > 1 && f.peak() <= 6, `bounded concurrency, saw ${f.peak()} in flight`)
  assert.ok(elapsed < 12 * 25, `level reads finish below the sequential cost (${elapsed}ms)`)
  const before = f.reads.length
  await f.get({ sessionId: 'root' })
  assert.deepEqual(f.stats.slice(-12), children.map(item => item.id), 'a cached refresh only stats the members')
  assert.equal(f.reads.length, before, 'a cached refresh replays no log')
})

test('live and cold projection folds agree and preserve explicit zero while missing reports become null', async () => {
  const fold = (events, inherited) => events.reduce((state, event) => memberUsageProjection.apply(state, event), memberUsageProjection.init({}, inherited))
  const events = [{ seq: 0, type: 'turn/start', data: { turn: 0 } }, { seq: 1, type: 'assistant/message', data: { usage: { totalTokens: 0 } } }, { seq: 2, type: 'turn/start', data: { turn: 1 } }, { seq: 3, type: 'assistant/message', data: { inputTokens: 3 } }]
  const values = { dshPowerToolsMemberUsage: fold(events, 0).view }
  const f = fixture([session('root'), session('live', 'root', values), session('cold', 'root', values)], ['live'])
  const live = await f.get({ sessionId: 'live' }), cold = await f.get({ sessionId: 'cold' })
  assert.deepEqual(live.members[0].tokens, cold.members[0].tokens); assert.deepEqual(live.members[0].turns, cold.members[0].turns); assert.equal(live.members[0].tokens, null); assert.equal(live.members[0].turns, 2)
  assert.deepEqual(fold([{ seq: 0, type: 'turn/start', data: { turn: 0 } }, { seq: 1, type: 'assistant/message', data: { usage: { totalTokens: 0 } } }], 0).view, { turns: 1, tokens: 0 })
})

test('live projection reads prefer sessionProjections.getProjections when available', async () => {
  const liveSession = session('live-v3', null, { dshPowerToolsMemberUsage: { turns: 2, tokens: 42 } })
  let usedGetProjections = false
  const get = agentTeamOperations({
    get: () => undefined,
    sessions: { get: id => id === 'live-v3' ? liveSession : undefined },
    agents: { get: () => undefined },
    sessionProjections: {
      getProjections(s) { usedGetProjections = true; return { values: s.values } },
    },
    sessionQuery: { observeSession() { throw new Error('should not observe live session') } },
  })
  const view = await get({ sessionId: 'live-v3' })
  assert.equal(usedGetProjections, true)
  assert.equal(view.members[0].tokens, 42)
  assert.equal(view.members[0].turns, 2)
})
