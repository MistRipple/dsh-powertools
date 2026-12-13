import { z } from 'zod'

import { RequestError, requireValue } from './errors.js'
import { addTokenUsage, emptyTokenBreakdown, usageForTokenEvent } from './token-breakdown.js'

const countSchema = z.int().nonnegative()
const memberUsageView = z.strictObject({ turns: countSchema, tokens: countSchema.nullable() })

// Each Session drives this fold incrementally, including restored forks. A missing settlement
// total invalidates the member's cumulative total, while an explicit zero remains visible.
export const memberUsageProjection = {
  key: 'dshPowerToolsMemberUsage', stateVersion: 1,
  stateSchema: z.strictObject({ inherited: countSchema, incomplete: z.boolean(), view: memberUsageView }),
  init: (_header, inherited) => ({ inherited, incomplete: false, view: { turns: 0, tokens: null } }),
  apply(state, event) {
    if (event.seq < state.inherited) return state
    if (event.type === 'turn/start') return { ...state, view: { ...state.view, turns: state.view.turns + 1 } }
    if (state.incomplete || (event.type !== 'assistant/message' && event.type !== 'assistant/attempt')) return state
    const usage = usageForTokenEvent(event)
    const { totalTokens } = addTokenUsage(emptyTokenBreakdown(), usage)
    if (usage === null || totalTokens === null) return { ...state, incomplete: true, view: { ...state.view, tokens: null } }
    const tokens = (state.view.tokens ?? 0) + totalTokens
    if (!Number.isSafeInteger(tokens)) return { ...state, incomplete: true, view: { ...state.view, tokens: null } }
    return { ...state, view: { ...state.view, tokens } }
  },
  wire: { viewSchema: memberUsageView, view: state => state.view, summary: false },
}

const activityLimit = 200
const summaryLimit = 180
const detailLimit = 16_384
const activityRouteSchema = z.strictObject({
  kind: z.enum(['message', 'report', 'delegation']),
  fromId: z.string(), toId: z.string(),
  childCreatedAt: countSchema.nullable(), teamId: z.string().nullable(), durableId: z.string().nullable(),
})
const activityRowSchema = activityRouteSchema.extend({ seq: countSchema, time: countSchema, summary: z.string().max(summaryLimit) })
const activityCountSchema = activityRouteSchema.extend({ count: countSchema })
const activityViewSchema = z.strictObject({
  model: z.string().nullable(), steps: countSchema,
  rows: z.array(activityRowSchema).max(activityLimit),
  counts: z.record(z.string(), activityCountSchema),
})

function validId(value) {
  return typeof value === 'string' && value.length > 0
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0 && !Object.is(value, -0)
}

function boundedSummary(value) {
  if (typeof value !== 'string') return ''
  const text = value.slice(0, summaryLimit + 1).replace(/\s+/gu, ' ').trim()
  return text.length <= summaryLimit ? text : `${text.slice(0, summaryLimit - 1)}…`
}

function collaborationEvent(sourceId, event) {
  if (!event || !validCount(event.seq) || !validCount(event.time)) return null
  const { data, seq, time } = event
  const common = { seq, time, childCreatedAt: null, teamId: null, durableId: null }
  if (event.type === 'subagent/catalog' && validId(data?.childId) && validCount(data.childCreatedAt)
    && [0, 1, 2, 3].includes(data.version)) {
    return {
      ...common, kind: 'delegation', childCreatedAt: data.childCreatedAt,
      fromId: sourceId, toId: data.childId, summary: boundedSummary(data.label),
    }
  }
  // Earlier Teams used a Lead-owned mailbox. Count its enqueue once, even if a delivery
  // acknowledgement and a recipient's later transcript entry also exist.
  if (event.type === 'team/message/queued' && data?.version === 2 && data.teamId === sourceId) {
    const { message } = data
    if (!validId(message?.id) || !validId(message.senderId) || !validId(message.targetId)) return null
    return { ...common, kind: 'message', teamId: data.teamId, durableId: `message:${message.id}`, fromId: message.senderId, toId: message.targetId, summary: '' }
  }
  // DSH writes one message per send/inject. The later user/message is the claimed copy.
  if (event.type !== 'agent/inbox/spliced' || data?.inserted?.length !== 1) return null
  const message = data.inserted[0]
  const source = message?.source
  if (!validId(message?.id) || !validId(source?.senderSessionId)) return null
  if (source.kind === 'agent-message' && source.form === 'relay') {
    return { ...common, kind: 'message', durableId: `message:${message.id}`, fromId: source.senderSessionId, toId: sourceId, summary: '' }
  }
  if (source.kind === 'subagent-settled' && source.form === 'notice') {
    return { ...common, kind: 'report', durableId: `message:${message.id}`, fromId: source.senderSessionId, toId: sourceId, summary: boundedSummary(source.summary) }
  }
  return null
}

function newestFirst(a, b) {
  return b.time - a.time || b.seq - a.seq
}

export const teamActivityProjection = {
  key: 'dshPowerToolsTeamActivity', stateVersion: 2,
  stateSchema: z.strictObject({
    inherited: countSchema, sourceId: z.string(), parentId: z.string().nullable(),
    initialInput: z.boolean(), messageIds: z.record(z.string(), z.literal(true)), view: activityViewSchema,
  }),
  init: (header, inherited) => ({
    inherited, sourceId: header.id, parentId: header.origin === 'subagent' ? header.parentSession ?? null : null,
    initialInput: header.origin === 'subagent', messageIds: {}, view: { model: null, steps: 0, rows: [], counts: {} },
  }),
  apply(state, event) {
    if (event.seq < state.inherited) return state
    const view = state.view
    if (event.type === 'step/end') return { ...state, view: { ...view, steps: view.steps + 1 } }
    const model = event.type === 'request/header' ? event.data?.header?.config?.model : null
    if (validId(model) && model !== view.model) return { ...state, view: { ...view, model } }
    const firstInbox = event.type === 'agent/inbox/spliced' && event.data?.inserted?.length > 0
    const initialInput = state.initialInput && !firstInbox
    const next = initialInput === state.initialInput ? state : { ...state, initialInput }
    const row = collaborationEvent(state.sourceId, event)
    if (!row) return next
    // The newer manager attributes the child's first queued task to its creator. The
    // parent's verified catalog entry already accounts for this delegation. Older managers
    // stamp the first task as user input, so later parent messages still count normally.
    if (state.initialInput && firstInbox && event.data.target === 'next-turn' && event.data.start === 0
      && row.kind === 'message' && row.fromId === state.parentId) return next
    const { kind, fromId, toId, childCreatedAt, teamId, durableId } = row
    if (durableId !== null && state.messageIds[durableId]) return next
    const messageIds = durableId === null ? state.messageIds : { ...state.messageIds, [durableId]: true }
    const key = JSON.stringify([kind, fromId, toId, childCreatedAt, teamId])
    const count = (view.counts[key]?.count ?? 0) + 1
    const counts = { ...view.counts, [key]: { kind, fromId, toId, childCreatedAt, teamId, durableId: null, count } }
    const rows = [...view.rows, row].sort(newestFirst).slice(0, activityLimit)
    return { ...next, messageIds, view: { ...view, rows, counts } }
  },
  wire: { viewSchema: activityViewSchema, view: state => state.view, summary: false },
}

const projectionKeys = new Set([
  'subagentCatalog', 'subagent', 'agentTeam', 'title', memberUsageProjection.key, teamActivityProjection.key,
])

function boardView(board) {
  if (!board || !Array.isArray(board.tasks)) return null
  return {
    enabled: board.enabled === true,
    partial: Boolean(board.failure),
    tasks: board.tasks.filter(task => task.status !== 'deleted').map(task => ({
      id: task.id, subject: task.subject, status: task.status, ownerId: task.ownerId ?? null, ready: task.ready,
    })),
  }
}

function sessionFacts(header, inherited, values = {}) {
  const usage = values[memberUsageProjection.key]
  const title = values.title
  const descriptor = values.subagent
  return {
    header,
    catalog: Array.isArray(values.subagentCatalog) ? values.subagentCatalog : null,
    board: header.origin === 'subagent' ? null : boardView(values.agentTeam),
    description: descriptor?.seq >= inherited ? descriptor.label ?? null : null,
    title: title?.eventSeq >= inherited && ['user', 'provider'].includes(title?.source?.kind) ? title.title : null,
    turns: usage?.turns ?? null, tokens: usage?.tokens ?? null,
    activity: values[teamActivityProjection.key] ?? null,
  }
}

function matchesChild(parent, entry, child) {
  return entry?.mode !== 'external' && entry?.id === child.id && entry.createdAt === child.createdAt
    && child.origin === 'subagent' && child.parentSession === parent.id
}

function readFailure(error) {
  return error?.code === 'SESSION_QUERY_CORRUPT_SESSION' || error?.code === 'SESSION_QUERY_SOURCE_CONFLICT'
    ? 'corrupt' : 'unavailable'
}

function inTeam(route, sourceId, rootId, verified) {
  const from = verified.get(route.fromId)
  const to = verified.get(route.toId)
  if (!from || !to || route.fromId === route.toId) return false
  if (route.kind === 'delegation') return sourceId === route.fromId && to.parentId === route.fromId
    && to.createdAt === route.childCreatedAt
  if (route.kind === 'report') return sourceId === route.toId && from.parentId === route.toId
  if (route.teamId !== null) return route.teamId === rootId && sourceId === rootId
  return sourceId === route.toId && !from.external && !to.external
}

function activityView(rootId, verified, partial) {
  const counts = { message: 0, report: 0, delegation: 0 }
  const participation = new Map()
  const events = []
  const seenDurableIds = new Set()
  let available = false
  for (const [sourceId, { facts }] of verified) {
    const activity = facts?.activity
    if (!activity) { partial = true; continue }
    available = true
    for (const route of Object.values(activity.counts)) {
      if (!inTeam(route, sourceId, rootId, verified)) continue
      counts[route.kind] += route.count
      for (const id of [route.fromId, route.toId]) participation.set(id, (participation.get(id) ?? 0) + route.count)
    }
    for (const row of activity.rows) {
      if (!inTeam(row, sourceId, rootId, verified)) continue
      if (row.durableId !== null) {
        if (seenDurableIds.has(row.durableId)) continue
        seenDurableIds.add(row.durableId)
      }
      const { seq, time, kind, fromId, toId, summary } = row
      const senderActivity = verified.get(fromId)?.facts?.activity
      events.push({
        id: `${sourceId}:${seq}`, sourceId, seq, time, kind, fromId, toId, summary,
        model: senderActivity?.model ?? null, steps: senderActivity?.steps ?? null,
      })
    }
  }
  if (!available) return { activity: null, participation }
  const total = counts.message + counts.report + counts.delegation
  events.sort((a, b) => newestFirst(a, b) || (a.sourceId < b.sourceId ? -1 : a.sourceId > b.sourceId ? 1 : 0))
  events.splice(activityLimit)
  return { activity: { counts, total, events, truncated: events.length < total, partial }, participation }
}

function eventDetail(event) {
  if (event.type === 'subagent/catalog') return { text: event.data.label ?? '', truncated: false }
  const content = event.type === 'team/message/queued' ? event.data.message.content : event.data.inserted[0].content
  let text = ''
  for (const block of Array.isArray(content) ? content : []) {
    if (block?.type !== 'text' || typeof block.text !== 'string' || !block.text) continue
    const separator = text ? '\n' : ''
    const remaining = detailLimit - text.length - separator.length
    if (block.text.length > remaining) {
      return { text: (text + separator + block.text.slice(0, Math.max(0, remaining))).slice(0, detailLimit).toWellFormed(), truncated: true }
    }
    text += separator + block.text
  }
  return { text, truncated: false }
}

// Cold sessions are restored by replaying their log, so a wide team must not read them one at a time.
const readConcurrency = 6
const factsTtlMs = 5 * 60_000

async function mapLimit(items, limit, run) {
  const results = new Array(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await run(items[index], index)
    }
  })
  await Promise.all(workers)
  return results
}

export function agentTeamOperations(ctx) {
  // The host retains only a few prepared logs. Cache compact facts by durable revision so larger cold
  // teams need only exact metadata stats on refresh. Refresh optional projection availability periodically.
  const cold = new Map()
  async function load(id, signal) {
    signal?.throwIfAborted()
    const live = ctx.sessions.get(id)
    if (live) {
      const projectionSnapshot = typeof ctx.sessionProjections.getProjections === 'function'
        ? ctx.sessionProjections.getProjections(live, projectionKeys)
        : ctx.sessionProjections.snapshot(live, projectionKeys)
      return sessionFacts(live.header, live.inheritedEventCount, projectionSnapshot.values)
    }
    const persistence = ctx.get('sessionPersistence')
    const cached = cold.get(id)
    if (cached && Date.now() < cached.expires && cached.store === persistence?.identity) {
      const stat = await persistence.stat(id, { signal })
      signal?.throwIfAborted()
      if (stat?.revision === cached.revision && !ctx.sessions.get(id)) return cached.facts
    }
    const observation = await ctx.sessionQuery.observeSession(id, { signal })
    try {
      const facts = sessionFacts(observation.header, observation.inheritedEventCount, observation.projections?.values)
      if (observation.source === 'prepared' && observation.revision && persistence?.identity) {
        cold.delete(id)
        cold.set(id, { revision: observation.revision, facts, store: persistence.identity, expires: Date.now() + factsTtlMs })
        if (cold.size > 256) cold.delete(cold.keys().next().value)
      }
      return facts
    } finally {
      observation[Symbol.dispose]()
    }
  }

  return async (body, signal) => {
    const detail = body.action === 'event'
    requireValue(detail || body.action === undefined || body.action === 'get', '不支持的团队操作。')
    const selected = typeof body.sessionId === 'string' ? body.sessionId.trim() : ''
    requireValue(selected, '请指定有效的会话 ID。')
    if (detail) requireValue(validId(body.sourceId) && validCount(body.seq), '请指定有效的协作记录。')
    const observations = new Map()
    function read(id) {
      signal?.throwIfAborted()
      let pending = observations.get(id)
      if (pending === undefined) {
        pending = load(id, signal).catch(error => {
          signal?.throwIfAborted()
          return { failure: readFailure(error), missing: error?.code === 'SESSION_QUERY_SESSION_NOT_FOUND' }
        })
        observations.set(id, pending)
      }
      return pending
    }

    let root = await read(selected)
    if (root.failure) throw new RequestError('无法读取当前会话。', root.missing ? 404 : 502)
    const ancestors = new Set([selected])
    while (root.header.origin === 'subagent') {
      const parentId = root.header.parentSession
      if (!parentId || ancestors.has(parentId)) break
      const parent = await read(parentId)
      if (!parent.catalog?.some(entry => matchesChild(parent.header, entry, root.header))) break
      ancestors.add(parentId)
      root = parent
    }

    const isLead = root.header.origin !== 'subagent'
    const rootId = root.header.id
    let partial = !isLead
    const members = []
    const verified = new Map()
    const seen = new Set()
    let wave = [{ id: rootId, parentId: null, depth: 0, path: isLead ? '' : null, entry: null }]
    while (wave.length) {
      signal?.throwIfAborted()
      // Read one tree level at once so cold logs replay concurrently instead of queueing.
      const factsList = await mapLimit(wave, readConcurrency, node => node.entry?.mode === 'external' ? null : read(node.id))
      const next = []
      for (const [index, node] of wave.entries()) {
        const { id, parentId, depth, path, entry } = node
        const external = entry?.mode === 'external'
        const facts = factsList[index]
        if (seen.has(id)) { partial = true; continue }
        if (entry && facts?.header && !matchesChild({ id: parentId }, entry, facts.header)) {
          // A stale reference to another session cannot grant a path into that session or its children.
          partial = true
          continue
        }
        seen.add(id)
        let status = external ? 'unknown' : facts.failure
        if (!status) status = entry?.mode === 'unknown' ? 'unsupported' : ctx.agents.get(id)?.status === 'running' ? 'running' : 'inactive'
        const lead = depth === 0 && isLead
        if (facts?.header || external) verified.set(id, { parentId, external, facts, createdAt: facts?.header.createdAt ?? entry.createdAt })
        members.push({
          id, parentId, depth, role: lead ? 'lead' : 'subagent', name: lead ? 'lead' : path ?? id,
          description: entry?.label ?? facts?.description ?? null, title: facts?.title ?? null,
          status, canOpen: Boolean(facts?.header), turns: facts?.turns ?? null, tokens: facts?.tokens ?? null,
          model: facts?.activity?.model ?? null, steps: facts?.activity?.steps ?? null,
        })
        if (external) continue
        if (!facts.catalog || status === 'unsupported') partial = true
        for (const child of facts.catalog ?? []) {
          const childPath = child.name && path !== null ? (path ? `${path}/${child.name}` : child.name) : null
          next.push({ id: child.id, parentId: id, depth: depth + 1, path: childPath, entry: child })
        }
      }
      wave = next
    }
    if (detail) {
      const { sourceId, seq } = body
      const facts = verified.get(sourceId)?.facts
      const unavailable = () => new RequestError('找不到此编队的协作记录。', 404)
      if (!facts?.header) throw unavailable()
      // The list is deliberately capped. Read the selected sequence directly so an older
      // event remains drillable when the caller has retained its durable (sourceId, seq) id.
      const { target, session, inheritedEventCount } = await ctx.sessionQuery.readEvent({ sessionId: sourceId, seq, before: 0, after: 0 }, signal)
      signal?.throwIfAborted()
      const row = collaborationEvent(sourceId, target)
      if (!row || !inTeam(row, sourceId, rootId, verified) || row.seq !== seq || !validCount(inheritedEventCount) || seq < inheritedEventCount
        || session.id !== sourceId || session.createdAt !== facts.header.createdAt || session.origin !== facts.header.origin
        || session.parentSession !== facts.header.parentSession) throw unavailable()
      return eventDetail(target)
    }
    const { activity, participation } = activityView(rootId, verified, partial)
    for (const member of members) {
      member.events = participation.get(member.id) ?? (verified.get(member.id)?.facts?.activity ? 0 : null)
    }
    return { rootId, members, partial, board: isLead ? root.board : null, activity }
  }
}
