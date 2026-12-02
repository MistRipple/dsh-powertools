import { RequestError } from './errors.js'
import { addTokenUsage, emptyTokenBreakdown, mergeTokenBreakdown, usageForTokenEvent } from './token-breakdown.js'

const DEFAULT_LIMIT = 200
const MAX_LIMIT = 500
const MAX_EVENTS = 5000
const usageFields = ['inputTokens', 'outputTokens', 'reasoningTokens', 'cacheReadTokens', 'cacheWriteTokens', 'totalTokens']
const MAX_CONTIGUOUS_PERIODS = 90
const DAY_MS = 86_400_000
const observeConcurrency = 6
const summaryTtlMs = 15_000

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

function service(ctx, name) {
  return typeof ctx?.get === 'function' ? ctx.get(name) : ctx?.[name]
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function int(value, fallback = 0) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function text(value, fallback = 'unknown') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function ownEvents(observation, limit = MAX_EVENTS) {
  const inherited = Math.max(0, int(observation?.inheritedEventCount))
  return Array.isArray(observation?.events) ? observation.events.slice(inherited, inherited + limit) : []
}

function eventTime(event) {
  return finite(event?.time)
}

const streamPhases = new Map([['reasoning', 'reasoningMs'], ['text', 'textMs'], ['tool-call', 'toolArgsMs']])
const packedPhases = new Map([['reasoning-chunks', 'reasoningMs'], ['text-chunks', 'textMs'], ['tool-call-chunks', 'toolArgsMs']])
const phaseKeys = [...streamPhases.values()]

// Each stream belongs to one attempt. Packed dt values are successive chunk gaps in ms.
function streamIntervals(stream, lower, upper, intervals) {
  if (!Array.isArray(stream)) return
  const blocks = new Map()
  const add = (kind, start, end) => {
    if (end > start && start >= lower && end <= upper) intervals.push({ kind, start, end })
  }
  for (const record of stream) {
    if (record?.type === 'chunk') {
      const { time, chunk } = record
      if (!Number.isSafeInteger(time) || !Number.isInteger(chunk?.index)) continue
      if (chunk.type === 'block-start') {
        blocks.set(chunk.index, { kind: streamPhases.get(chunk.blockType), start: time })
      } else if (chunk.type === 'block-end') {
        const block = blocks.get(chunk.index)
        if (block?.kind && block.kind === streamPhases.get(chunk.block?.type)) add(block.kind, block.start, time)
        blocks.delete(chunk.index)
      }
      continue
    }
    const kind = packedPhases.get(record?.type)
    if (!kind) continue
    const values = kind === 'toolArgsMs' ? record.args : record.texts
    if (!Number.isSafeInteger(record.time0) || !Array.isArray(values) || !Array.isArray(record.dt)
      || values.length !== record.dt.length + 1) continue
    let end = record.time0
    for (const gap of record.dt) {
      if (!Number.isSafeInteger(gap) || gap < 0) {
        end = NaN
        break
      }
      end += gap
    }
    if (Number.isSafeInteger(end)) add(kind, record.time0, end)
  }
}

// Sweep all clipped boundaries once. A wall-clock millisecond contributes to one slice,
// including when two tools run concurrently or multiple stream blocks overlap.
function partitionTime(points) {
  if (!points.length) return null
  points.sort((a, b) => a.time - b.time)
  const active = { turn: 0, tool: 0, model: 0, reasoningMs: 0, textMs: 0, toolArgsMs: 0 }
  const phases = { reasoningMs: 0, textMs: 0, toolArgsMs: 0, otherMs: 0 }
  let totalMs = 0, toolMs = 0, modelMs = 0
  let previous = points[0].time
  for (const { time, kind, change } of points) {
    const span = time - previous
    if (span > 0 && active.turn) {
      totalMs += span
      if (active.tool) toolMs += span
      else if (active.model) {
        modelMs += span
        const kinds = phaseKeys.filter(key => active[key] > 0)
        phases[kinds.length === 1 ? kinds[0] : 'otherMs'] += span
      }
    }
    active[kind] += change
    previous = time
  }
  const result = { totalMs, toolMs, otherMs: totalMs - toolMs - modelMs }
  if (modelMs > 0) result.modelMs = modelMs
  if (phases.otherMs < modelMs) result.modelPhases = phases
  return result
}

function measureTurns(events) {
  const open = new Map()
  const durations = []
  const points = []
  for (const event of events) {
    const data = event?.data ?? {}
    const number = data.turn
    const time = Number.isSafeInteger(event.time) && event.time >= 0 ? event.time : null
    if (event.type === 'turn/start') {
      if (Number.isSafeInteger(number)) open.set(number, {
        start: open.has(number) ? null : time, calls: new Map(), steps: new Map(), intervals: [],
      })
      continue
    }
    // Older tool records sometimes omit the turn; resolve them only inside one open turn.
    const isTool = event.type === 'tool/call' || event.type === 'tool/result'
    const turn = number == null && isTool && open.size === 1 ? open.values().next().value : open.get(number)
    if (!turn) continue
    if (event.type === 'turn/end') {
      open.delete(number)
      if (turn.start === null || time === null || time < turn.start) continue
      durations.push(time - turn.start)
      turn.intervals.push({ kind: 'turn', start: turn.start, end: time })
      for (const interval of turn.intervals) {
        const start = Math.max(turn.start, interval.start), end = Math.min(time, interval.end)
        if (end > start) points.push({ time: start, kind: interval.kind, change: 1 }, { time: end, kind: interval.kind, change: -1 })
      }
    } else if (isTool) {
      const id = event.type === 'tool/call' ? data.callId : resultCallId(data)
      if (typeof id !== 'string' || !id.length) continue
      const key = JSON.stringify([data.step ?? null, id])
      if (event.type === 'tool/call') turn.calls.set(key, turn.calls.has(key) ? null : time)
      else {
        const start = turn.calls.get(key)
        if (Number.isFinite(start) && time !== null && time > start) turn.intervals.push({ kind: 'tool', start, end: time })
        turn.calls.delete(key)
      }
    } else if (Number.isSafeInteger(data.step)) {
      const step = turn.steps.get(data.step)
      if (event.type === 'step/start') turn.steps.set(data.step, { start: step ? null : time, attempts: [] })
      else if (event.type === 'step/end') turn.steps.delete(data.step)
      else if (step && (event.type === 'assistant/message' || event.type === 'assistant/attempt')) {
        step.attempts.push({ stream: data.stream, end: time })
        if (event.type === 'assistant/message') {
          turn.steps.delete(data.step)
          if (step.start === null || time === null || time <= step.start) continue
          // DSH sessionStats measures model response from step/start to the assembled message.
          turn.intervals.push({ kind: 'model', start: step.start, end: time })
          for (const attempt of step.attempts) {
            if (attempt.end !== null) streamIntervals(attempt.stream, step.start, Math.min(time, attempt.end), turn.intervals)
          }
        }
      }
    }
  }
  return { durations, timingBreakdown: partitionTime(points) }
}

function sumTimingBreakdowns(sessions) {
  const result = { totalMs: 0, toolMs: 0, otherMs: 0 }
  const phases = { reasoningMs: 0, textMs: 0, toolArgsMs: 0, otherMs: 0 }
  let modelMs = 0
  for (const { timingBreakdown: item } of sessions) {
    if (!item) continue
    result.totalMs += item.totalMs
    result.toolMs += item.toolMs
    result.otherMs += item.otherMs
    modelMs += item.modelMs ?? 0
    for (const key of phaseKeys) phases[key] += item.modelPhases?.[key] ?? 0
  }
  if (!result.totalMs) return null
  if (modelMs > 0) result.modelMs = modelMs
  phases.otherMs = modelMs - phases.reasoningMs - phases.textMs - phases.toolArgsMs
  if (phases.otherMs < modelMs) result.modelPhases = phases
  return result
}

function resultCallId(data) {
  return data.message?.toolCallId ?? data.message?.source?.callId ?? data.toolCallId
}

function usageMetrics(usage) {
  if (!usage || typeof usage !== 'object') return null
  const result = {}
  for (const field of usageFields) {
    const value = finite(usage[field])
    if (value !== null) result[field] = value
  }
  return Object.keys(result).length ? result : null
}

function addUsage(target, usage) {
  if (!usage) return
  for (const field of usageFields) {
    if (usage[field] !== undefined) target[field] = (target[field] ?? 0) + usage[field]
  }
}

function modelFrom(event, state) {
  const context = event?.data?.context ?? event?.data
  const source = event?.data?.message?.source
  const provider = context?.header?.config?.provider ?? context?.provider ?? source?.provider
  const model = context?.header?.config?.model ?? context?.model ?? source?.model
  if (provider) state.provider = text(provider)
  if (model) state.model = text(model)
}

function dateKey(time, timeZone) {
  if (!Number.isFinite(time) || Math.abs(time) > 8.64e15) return 'unknown'
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', era: 'short',
    }).formatToParts(new Date(time)).map(part => [part.type, part.value]))
    const year = parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year)
    return year >= 0 && year <= 9999 ? `${String(year).padStart(4, '0')}-${parts.month}-${parts.day}` : 'unknown'
  } catch {
    const date = calendarKey(time)
    return /^\d{4}-/.test(date) ? date : 'unknown'
  }
}

function calendarKey(time) {
  return new Date(time).toISOString().slice(0, 10)
}

function calendarTime(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null
  const time = Date.parse(`${key}T00:00:00Z`)
  return Number.isFinite(time) && calendarKey(time) === key ? time : null
}

function periodIndex(time, granularity) {
  if (granularity === 'day') return time / DAY_MS
  const date = new Date(time)
  const year = date.getUTCFullYear()
  return granularity === 'month' ? year * 12 + date.getUTCMonth() : year
}

function periodStart(index, granularity) {
  if (granularity === 'day') return index * DAY_MS
  const date = new Date(0)
  if (granularity === 'month') return date.setUTCFullYear(Math.floor(index / 12), index % 12, 1)
  return date.setUTCFullYear(index, 0, 1)
}

function labelForHeader(header) {
  return {
    sessionId: text(header?.id, ''),
    cwd: typeof header?.cwd === 'string' ? header.cwd : null,
    parentSessionId: typeof header?.parentSession === 'string' ? header.parentSession : null,
    origin: header?.origin ?? null,
    delegationDepth: finite(header?.delegationDepth),
    agentPreset: typeof header?.agentPreset === 'string' ? header.agentPreset : null,
  }
}

function blankGroup(key, label = key) {
  return {
    key, label, sessions: 0, turns: 0, steps: 0,
    elapsedMs: null, elapsedCount: 0, averageElapsedMs: null, longestElapsedMs: null,
    turnDurationMs: 0, timedTurns: 0, averageTurnMs: null,
    inputTokens: null, outputTokens: null, reasoningTokens: null, cacheReadTokens: null, cacheWriteTokens: null, totalTokens: null,
    toolCalls: 0, toolSuccesses: 0, toolErrors: 0, retries: 0, turnErrors: 0, longestStepMs: null,
  }
}

function mergeGroup(group, metrics) {
  group.sessions += 1
  group.turns += metrics.turns
  group.steps += metrics.steps
  group.toolCalls += metrics.toolCalls
  group.toolSuccesses += metrics.toolSuccesses
  group.toolErrors += metrics.toolErrors
  group.retries += metrics.retries
  group.turnErrors += metrics.turnErrors
  group.turnDurationMs += metrics.turnDurationMs
  group.timedTurns += metrics.timedTurns
  if (group.timedTurns > 0) group.averageTurnMs = group.turnDurationMs / group.timedTurns
  if (metrics.longestStepMs !== null) group.longestStepMs = Math.max(group.longestStepMs ?? 0, metrics.longestStepMs)
  for (const field of usageFields) {
    if (metrics.usage[field] !== undefined) group[field] = (group[field] ?? 0) + metrics.usage[field]
  }
  if (metrics.elapsedMs !== null) {
    group.elapsedMs = (group.elapsedMs ?? 0) + metrics.elapsedMs
    group.elapsedCount++
    group.averageElapsedMs = group.elapsedMs / group.elapsedCount
    group.longestElapsedMs = Math.max(group.longestElapsedMs ?? 0, metrics.elapsedMs)
  }
}

function summarizeObservation(observation, workspaceByPath = new Map(), timeZone = 'UTC') {
  const header = observation?.header ?? observation?.session ?? {}
  const events = ownEvents(observation)
  const usage = {}
  const tokenBreakdown = emptyTokenBreakdown()
  const tools = new Map()
  const callNames = new Map()
  const routes = new Map()
  const stepStarts = new Map()
  let longestStepMs = null
  let turnErrors = 0
  const providerState = { provider: 'unknown', model: 'unknown' }
  let first = null
  let last = null
  let turns = 0
  let retries = 0
  for (const event of events) {
    const time = eventTime(event)
    if (time !== null) {
      first = first === null ? time : Math.min(first, time)
      last = last === null ? time : Math.max(last, time)
    }
    modelFrom(event, providerState)
    const settlement = event.type === 'assistant/message' || event.type === 'assistant/attempt'
    if (settlement || event.type === 'request/context' || event.type === 'request/header') {
      const routeKey = JSON.stringify([providerState.provider, providerState.model])
      const route = routes.get(routeKey) ?? { ...providerState, usage: {}, tokenBreakdown: emptyTokenBreakdown() }
      if (settlement) {
        const reported = usageForTokenEvent(event)
        const eventUsage = usageMetrics(reported)
        addUsage(usage, eventUsage)
        addUsage(route.usage, eventUsage)
        addTokenUsage(route.tokenBreakdown, reported)
      }
      routes.set(routeKey, route)
    }
    const data = event?.data ?? {}
    if (event.type === 'turn/start') turns++
    if (event.type === 'turn/end' && data.reason?.kind === 'error') turnErrors++
    const stepKey = `${data.turn ?? '?'}:${data.step ?? event.seq}`
    if (event.type === 'step/start') stepStarts.set(stepKey, time)
    if (event.type === 'step/end') {
      const start = stepStarts.get(stepKey)
      if (Number.isFinite(start) && time !== null && time >= start) longestStepMs = Math.max(longestStepMs ?? 0, time - start)
    }
    if (event.type === 'assistant/attempt') retries++
    if (event.type === 'tool/call') {
      const name = text(data.name)
      const current = tools.get(name) ?? { name, calls: 0, successes: 0, errors: 0 }
      if (typeof data.callId === 'string') callNames.set(data.callId, name)
      current.calls++
      tools.set(name, current)
    } else if (event.type === 'tool/result') {
      const callId = resultCallId(data)
      const name = callNames.get(callId) ?? text(data.name)
      const current = tools.get(name) ?? { name, calls: 0, successes: 0, errors: 0 }
      if (data.error || data.message?.isError) current.errors++
      else current.successes++
      tools.set(name, current)
    }
  }
  for (const route of routes.values()) mergeTokenBreakdown(tokenBreakdown, route.tokenBreakdown)
  const elapsedMs = first !== null && last !== null && last >= first ? last - first : null
  const { durations: turnDurations, timingBreakdown } = measureTurns(events)
  const workspace = workspaceByPath.get(header.cwd)
  const toolRanking = [...tools.values()].map(item => ({
    name: item.name, calls: item.calls, successes: item.successes, errors: item.errors,
    errorRate: item.calls ? item.errors / item.calls : null,
  })).sort((a, b) => b.calls - a.calls || a.name.localeCompare(b.name))
  return {
    ...labelForHeader(header),
    createdAt: finite(header.createdAt),
    date: dateKey(first ?? finite(header.createdAt), timeZone),
    workspaceId: workspace?.workspaceId ?? workspace?.id ?? null,
    workspace: workspace?.title ?? null,
    provider: providerState.provider,
    model: providerState.model,
    turns,
    steps: stepStarts.size,
    turnErrors, longestStepMs,
    partial: (observation?.events?.length ?? 0) - int(observation?.inheritedEventCount) > MAX_EVENTS,
    elapsedMs,
    turnDurationMs: turnDurations.reduce((sum, value) => sum + value, 0),
    timedTurns: turnDurations.length,
    averageTurnMs: turnDurations.length ? turnDurations.reduce((sum, value) => sum + value, 0) / turnDurations.length : null,
    longestTurnMs: turnDurations.length ? Math.max(...turnDurations) : null,
    usage, tokenBreakdown, timingBreakdown,
    routes: routes.size ? [...routes.values()] : [{ ...providerState, usage, tokenBreakdown }],
    toolCalls: toolRanking.reduce((sum, item) => sum + item.calls, 0),
    toolSuccesses: toolRanking.reduce((sum, item) => sum + item.successes, 0),
    toolErrors: toolRanking.reduce((sum, item) => sum + item.errors, 0),
    retries,
    toolRanking,
    eventCount: events.length,
    inheritedEventCount: Math.max(0, int(observation?.inheritedEventCount)),
  }
}

function workspaceMap(registry) {
  const map = new Map()
  for (const workspace of registry?.list?.() ?? []) {
    const key = workspace.path
    if (typeof key === 'string') map.set(key, workspace)
  }
  return map
}

async function observe(sessionQuery, id, signal) {
  if (typeof sessionQuery?.observeSession === 'function') return sessionQuery.observeSession(id, { signal, projectionMode: 'none' })
  if (typeof sessionQuery?.readSession === 'function') return sessionQuery.readSession(id)
  throw new Error('Session query service is unavailable.')
}

async function listRecords(sessionQuery, signal) {
  if (typeof sessionQuery?.listSessions !== 'function') throw new Error('Session query service is unavailable.')
  return sessionQuery.listSessions(signal)
}

function boundedLimit(value) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? Math.min(number, MAX_LIMIT) : DEFAULT_LIMIT
}

function buildTrend(byDate, dateFrom, dateTo, exactDate) {
  const undated = byDate.find(row => row.key === 'unknown') ?? null
  const dated = byDate.filter(row => row.key !== 'unknown').map(row => [calendarTime(row.key), row])
  const observed = dated.map(([time]) => time)
  const lower = exactDate === null ? dateFrom ?? Math.min(...observed) : Math.max(exactDate, dateFrom ?? -Infinity)
  const upper = exactDate === null ? dateTo ?? Math.max(...observed) : Math.min(exactDate, dateTo ?? Infinity)
  if (!Number.isFinite(lower) || !Number.isFinite(upper) || lower > upper) {
    return { granularity: 'day', from: null, to: null, points: [], undated, sparse: false }
  }

  const days = (upper - lower) / DAY_MS + 1
  const months = periodIndex(upper, 'month') - periodIndex(lower, 'month') + 1
  const granularity = days <= MAX_CONTIGUOUS_PERIODS ? 'day' : months <= MAX_CONTIGUOUS_PERIODS ? 'month' : 'year'
  const firstIndex = periodIndex(lower, granularity)
  const count = periodIndex(upper, granularity) - firstIndex + 1
  const sparse = count > MAX_CONTIGUOUS_PERIODS
  const totalsByPeriod = new Map()
  for (const [time, row] of dated) {
    const index = periodIndex(time, granularity)
    const totals = totalsByPeriod.get(index) ?? { sessions: 0, totalTokens: null, timedTurns: 0, turnDurationMs: 0, toolErrors: 0 }
    totals.sessions += row.sessions
    if (row.totalTokens !== null) totals.totalTokens = (totals.totalTokens ?? 0) + row.totalTokens
    totals.timedTurns += row.timedTurns
    totals.turnDurationMs += row.turnDurationMs
    totals.toolErrors += row.toolErrors
    totalsByPeriod.set(index, totals)
  }

  // An extremely long span keeps observed years only, bounded by the session scan cap.
  const indices = sparse ? [...totalsByPeriod.keys()].sort((a, b) => a - b) : Array.from({ length: count }, (_, index) => firstIndex + index)
  const points = indices.map(index => {
    const start = periodStart(index, granularity)
    const key = calendarKey(start).slice(0, granularity === 'day' ? 10 : granularity === 'month' ? 7 : 4)
    const totals = totalsByPeriod.get(index)
    return {
      key,
      from: calendarKey(Math.max(lower, start)),
      to: calendarKey(Math.min(upper, periodStart(index + 1, granularity) - DAY_MS)),
      sessions: totals?.sessions ?? 0,
      totalTokens: totals ? totals.totalTokens : 0,
      averageTurnMs: totals?.timedTurns ? totals.turnDurationMs / totals.timedTurns : null,
      timedTurns: totals?.timedTurns ?? 0,
      turnDurationMs: totals ? totals.timedTurns ? totals.turnDurationMs : null : 0,
      toolErrors: totals?.toolErrors ?? 0,
    }
  })
  return { granularity, from: calendarKey(lower), to: calendarKey(upper), points, undated, sparse }
}

async function summary(ctx, body, signal, loaded) {
  const query = service(ctx, 'sessionQuery')
  const registry = service(ctx, 'workspaceRegistry')
  const records = loaded ?? await listRecords(query, signal)
  const wanted = new Set(Array.isArray(body.sessionIds) ? body.sessionIds.filter(value => typeof value === 'string') : [])
  const workspaceByPath = workspaceMap(registry)
  const candidates = records.filter(record => record?.header?.id && (!wanted.size || wanted.has(record.header.id)))
    .sort((a, b) => (b.header.createdAt ?? 0) - (a.header.createdAt ?? 0))
  const cap = boundedLimit(body.limit)
  // Cold sessions replay their logs, so read them concurrently instead of one at a time.
  const selected = candidates.slice(0, cap)
  const results = await mapLimit(selected, observeConcurrency, async record => {
    signal?.throwIfAborted()
    let observation
    try {
      observation = await observe(query, record.header.id, signal)
      return summarizeObservation(observation, workspaceByPath, body.timeZone)
    } catch {
      signal?.throwIfAborted()
      return null
    } finally {
      observation?.[Symbol.dispose]?.()
    }
  })
  const metrics = results.filter(Boolean)
  const unavailableCount = results.length - metrics.length
  const dateFrom = calendarTime(body.dateFrom)
  const dateTo = calendarTime(body.dateTo)
  const fromKey = dateFrom === null ? null : body.dateFrom
  const toKey = dateTo === null ? null : body.dateTo
  const dated = fromKey || toKey ? metrics.filter(metric => metric.date !== 'unknown'
    && (!fromKey || metric.date >= fromKey) && (!toKey || metric.date <= toKey)) : metrics
  const matching = dated.flatMap(metric => {
    if (body.date && metric.date !== body.date) return []
    if (body.workspaceId && (metric.workspaceId ?? 'unknown') !== body.workspaceId) return []
    if (!body.provider && !body.model) return [metric]
    const routes = metric.routes.filter(route => (!body.provider || route.provider === body.provider) && (!body.model || route.model === body.model))
    if (!routes.length) return []
    const usage = {}, tokenBreakdown = emptyTokenBreakdown()
    for (const route of routes) {
      addUsage(usage, route.usage)
      mergeTokenBreakdown(tokenBreakdown, route.tokenBreakdown)
    }
    return [{ ...metric, routes, usage, tokenBreakdown }]
  })
  const groups = (key, label, items = matching) => {
    const map = new Map()
    const byRoute = key === 'provider' || key === 'model'
    for (const metric of items) {
      const groupedUsage = new Map()
      if (byRoute) for (const route of metric.routes) {
        const usage = groupedUsage.get(route[key]) ?? {}
        addUsage(usage, route.usage)
        groupedUsage.set(route[key], usage)
      }
      else groupedUsage.set(metric[key] ?? 'unknown', metric.usage)
      for (const [value, usage] of groupedUsage) {
        const group = map.get(value) ?? blankGroup(value, label ? label(metric, value) : value)
        mergeGroup(group, { ...metric, usage })
        map.set(value, group)
      }
    }
    return [...map.values()].sort((a, b) => b.sessions - a.sessions || String(a.label).localeCompare(String(b.label)))
  }
  const tools = new Map()
  for (const item of matching) for (const entry of item.toolRanking) {
    const total = tools.get(entry.name) ?? { name: entry.name, calls: 0, successes: 0, errors: 0 }
    for (const key of ['calls', 'successes', 'errors']) total[key] += entry[key]
    tools.set(entry.name, total)
  }
  const workspaceLabel = (item, value) => item.workspace ?? value
  const options = (key, label) => groups(key, label, key === 'date' ? dated : metrics).map(({ key, label }) => ({ key, label }))
  const byDate = groups('date')
  const tokenBreakdown = emptyTokenBreakdown()
  for (const metric of matching) mergeTokenBreakdown(tokenBreakdown, metric.tokenBreakdown)
  return {
    tokenBreakdown, timingBreakdown: sumTimingBreakdowns(matching),
    generatedAt: Date.now(), sessionCount: matching.length, scannedCount: metrics.length, unavailableCount,
    truncated: candidates.length > cap, partialCount: matching.filter(item => item.partial).length,
    options: { dates: options('date'), workspaces: options('workspaceId', workspaceLabel), providers: options('provider'), models: options('model') },
    toolRanking: [...tools.values()].sort((a, b) => b.calls - a.calls || a.name.localeCompare(b.name)).slice(0, 12),
    totals: matching.reduce((total, item) => {
      mergeGroup(total, item)
      return total
    }, blankGroup('all', 'All sessions')),
    byDate,
    trend: buildTrend(byDate, dateFrom, dateTo, calendarTime(body.date)),
    byWorkspace: groups('workspaceId', workspaceLabel),
    byProvider: groups('provider'),
    byModel: groups('model'),
    sessions: matching.map(({ routes, ...item }) => item),
  }
}

function safeMessage(data) {
  const message = data?.message ?? data
  if (!message || typeof message !== 'object') return null
  const content = Array.isArray(message.content) ? message.content : []
  const textBlocks = content.filter(block => block?.type === 'text' || block?.type === 'reasoning').map(block => ({ type: block.type, text: text(block.text, '').slice(0, 2000) })).filter(block => block.text)
  return { role: message.role ?? null, blocks: textBlocks.slice(0, 12) }
}

function timelineEvent(event, expand = false) {
  const data = event?.data ?? {}
  const result = { seq: int(event?.seq, -1), time: eventTime(event), type: event?.type ?? 'unknown' }
  if (expand && ['user/message', 'assistant/message', 'developer/message', 'system/message', 'tool/result'].includes(event?.type)) result.message = safeMessage(data)
  if (event?.type === 'assistant/message') {
    result.provider = data.message?.source?.provider ?? null
    result.model = data.message?.source?.model ?? null
    result.usage = usageMetrics(usageForTokenEvent(event))
    result.interrupted = Boolean(data.interrupted)
  }
  if (event?.type === 'tool/call') result.tool = { name: text(data.name), callId: text(data.callId, '') }
  if (event?.type === 'tool/result') result.tool = { callId: text(resultCallId(data), ''), error: Boolean(data.error || data.message?.isError) }
  if (event?.type === 'turn/end') result.reason = data.reason?.kind ?? null
  if (event?.type === 'request/header') result.request = { reason: data.reason ?? null, provider: data.header?.config?.provider ?? null, model: data.header?.config?.model ?? null }
  if (event?.type === 'request/context') result.request = { provider: data.provider ?? null, model: data.model ?? null }
  if (event?.type === 'assistant/attempt') result.retry = true
  return result
}

async function sessionCosts(ctx, body, signal) {
  if (typeof body.sessionId !== 'string' || !body.sessionId) throw new RequestError('请指定会话 ID。')
  const observation = await observe(service(ctx, 'sessionQuery'), body.sessionId, signal)
  try {
    // This endpoint reads one selected session. Its cumulative charts include activity past the cross-session dashboard cap.
    const events = ownEvents(observation, Infinity)
    const tokenBreakdown = emptyTokenBreakdown()
    let turns = 0
    let cacheReadsComplete = true
    for (const event of events) {
      if (event.type === 'turn/start') turns++
      if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') continue
      const usage = usageForTokenEvent(event)
      addTokenUsage(tokenBreakdown, usage)
      if (!Number.isSafeInteger(usage?.cacheReadTokens) || usage.cacheReadTokens < 0) cacheReadsComplete = false
    }
    const { durations, timingBreakdown } = measureTurns(events)
    return { tokenBreakdown, timingBreakdown, cacheReadsComplete: tokenBreakdown.records > 0 && cacheReadsComplete, timedTurns: durations.length, turns }
  } finally { observation?.[Symbol.dispose]?.() }
}

async function timeline(ctx, body, signal) {
  const id = typeof body.sessionId === 'string' ? body.sessionId : ''
  if (!id) throw new RequestError('请指定会话 ID。')
  const query = service(ctx, 'sessionQuery')
  const observation = await observe(query, id, signal)
  try {
    const events = (Array.isArray(observation?.events) ? observation.events : []).slice(-MAX_EVENTS).map(item => timelineEvent(item))
    let lineage = null
    if (typeof query?.traceSession === 'function') {
      try {
        const trace = await query.traceSession(id, signal)
        lineage = { complete: Boolean(trace.complete), ancestors: trace.ancestors?.map(item => labelForHeader(item.header)) ?? [], descendants: [] }
        const stack = [...(trace.descendants ?? [])].reverse()
        while (stack.length && lineage.descendants.length < 128) {
          signal?.throwIfAborted()
          const node = stack.pop()
          const item = labelForHeader(node.session?.header)
          if (lineage.descendants.length < 12 && item.sessionId) {
            let child
            try {
              child = await observe(query, item.sessionId, signal)
              item.elapsedMs = summarizeObservation(child).elapsedMs
            } catch { signal?.throwIfAborted() } finally { child?.[Symbol.dispose]?.() }
          }
          lineage.descendants.push(item)
          for (const descendant of [...(node.descendants ?? [])].reverse()) stack.push(descendant)
        }
        lineage.truncated = stack.length > 0
      } catch { signal?.throwIfAborted(); lineage = null }
    }
    const { usage, tokenBreakdown, timingBreakdown, toolRanking, partial } = summarizeObservation(observation)
    return {
      session: labelForHeader(observation?.header ?? observation?.session), usage, tokenBreakdown, timingBreakdown, toolRanking, partial,
      inheritedEventCount: int(observation?.inheritedEventCount), events, lineage, truncated: (observation?.events?.length ?? 0) > MAX_EVENTS,
    }
  } finally { observation?.[Symbol.dispose]?.() }
}

async function event(ctx, body, signal) {
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
  const seq = Number(body.seq)
  if (!sessionId || !Number.isInteger(seq) || seq < 0) throw new RequestError('请指定会话 ID 和有效的事件编号。')
  const query = service(ctx, 'sessionQuery')
  if (typeof query?.readEvent !== 'function') throw new Error('Event detail is unavailable.')
  const result = await query.readEvent({ sessionId, seq, before: 2, after: 2 }, signal)
  const target = timelineEvent(result.target, true)
  let trace = null
  if (typeof query.traceEvent === 'function') {
    try { trace = await query.traceEvent({ sessionId, seq }, signal) } catch { trace = null }
  }
  return {
    session: labelForHeader(result.session), inheritedEventCount: int(result.inheritedEventCount), target,
    context: (result.events ?? []).map(item => timelineEvent(item)), trace: trace ? {
      replacedBy: trace.replacedBy ?? null, replacementChain: trace.replacementChain ?? [], replacedEventSeqs: trace.replacedEventSeqs ?? [], sourceEventSeqs: trace.sourceEventSeqs ?? [], derivedEventSeqs: trace.derivedEventSeqs ?? [],
    } : null,
  }
}

function summaryKey(body) {
  const ids = Array.isArray(body.sessionIds) ? [...body.sessionIds].sort() : []
  return JSON.stringify([body.limit ?? null, body.timeZone ?? null, body.dateFrom ?? null, body.dateTo ?? null,
    body.date ?? null, body.workspaceId ?? null, body.provider ?? null, body.model ?? null, ids])
}

export function sessionAnalyticsOperations(ctx) {
  // Reopening the overview within a few seconds reuses the last scan instead of replaying every session.
  const recent = new Map()
  async function memoSummary(body, signal) {
    // The signature changes when sessions are created or deleted, so a new session is never hidden by the cache.
    const records = await listRecords(service(ctx, 'sessionQuery'), signal)
    const newest = records.reduce((latest, record) => Math.max(latest, record?.header?.createdAt ?? 0), 0)
    const key = `${summaryKey(body)}|${records.length}:${newest}`
    const hit = recent.get(key)
    if (hit && Date.now() - hit.at < summaryTtlMs) return hit.value
    const value = await summary(ctx, body, signal, records)
    recent.set(key, { at: Date.now(), value })
    if (recent.size > 24) recent.delete(recent.keys().next().value)
    return value
  }
  return async (body = {}, signal) => {
    switch (body.action) {
      case 'summary': return memoSummary(body, signal)
      case 'costs': return sessionCosts(ctx, body, signal)
      case 'timeline': return timeline(ctx, body, signal)
      case 'event': return event(ctx, body, signal)
      default: throw new RequestError('会话分析操作无效。')
    }
  }
}

export { summarizeObservation }
