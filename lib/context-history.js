import { z } from 'zod'
import { usageForTokenEvent } from './token-breakdown.js'

const historyLimit = 16
const recentLimit = 12
const rankingLimit = 8
const nameLimit = 160
const count = z.int().nonnegative()
const kinds = ['compaction', 'prune', 'injection', 'modelSwitch']
const requestStatsSchema = z.strictObject({
  sampleCount: count,
  reportedCount: count,
  latest: count.nullable(),
  latestRequest: count.nullable(),
  minimum: count.nullable(),
  minimumRequest: count.nullable(),
  maximum: count.nullable(),
  maximumRequest: count.nullable(),
  average: z.number().finite().nonnegative().nullable(),
  variation: count.nullable(),
  coverage: z.number().finite().nonnegative().max(1).nullable(),
  largestChange: z.strictObject({
    fromRequest: count,
    toRequest: count,
    from: count,
    to: count,
    delta: count,
  }).nullable(),
})

const viewSchema = z.strictObject({
  totalRequests: count,
  samples: z.array(z.strictObject({ turn: count.nullable(), pressureTokens: count.nullable() })).max(historyLimit),
  insights: z.strictObject({
    turns: count, completedTurns: count, steps: count, assistantReplies: count, toolCalls: count,
    topTools: z.array(z.strictObject({ name: z.string().min(1).max(nameLimit), count })).max(rankingLimit),
    eventCounts: z.strictObject(Object.fromEntries(kinds.map(kind => [kind, count]))),
    recentEvents: z.array(z.strictObject({ kind: z.enum(kinds), seq: count.nullable(), turn: count.nullable(), time: count.nullable() })).max(recentLimit),
  }),
})

function numberOrNull(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

function promptTokens(usage) {
  if (!usage) return null
  // DSH normalizes inputTokens to uncached input. Optional cache buckets are additive.
  const parts = [usage.inputTokens, usage.cacheReadTokens ?? 0, usage.cacheWriteTokens ?? 0]
  if (!parts.every(value => Number.isSafeInteger(value) && value >= 0)) return null
  const total = parts[0] + parts[1] + parts[2]
  return Number.isSafeInteger(total) ? total : null
}

function recordToolCall(state, name) {
  const { view } = state
  const insights = { ...view.insights, toolCalls: view.insights.toolCalls + 1 }
  if (typeof name !== 'string' || !name.length) return { ...state, view: { ...view, insights } }

  // Prefix dictionary keys so any tool identifier survives ordinary JSON objects and checkpoint validation.
  const key = `:${name}`
  const toolCounts = { ...state.toolCounts, [key]: (state.toolCounts[key] ?? 0) + 1 }
  // Only this tool can rise. Keep full identities for replay and shorten only names sent to the client.
  const topToolNames = state.topToolNames.filter(previous => previous !== name)
  topToolNames.push(name)
  topToolNames.sort((a, b) => toolCounts[`:${b}`] - toolCounts[`:${a}`] || (a < b ? -1 : a > b ? 1 : 0))
  if (topToolNames.length > rankingLimit) topToolNames.pop()
  insights.topTools = topToolNames.map(tool => ({
    name: tool.length <= nameLimit ? tool : `${tool.slice(0, nameLimit - 1)}…`,
    count: toolCounts[`:${tool}`],
  }))
  return { ...state, toolCounts, topToolNames, view: { ...view, insights } }
}

function lifecycleKind(event) {
  // Start, summary, and the replacement user message belong to the same compaction.
  if (event.type === 'compaction/end' && event.data && event.data.error === undefined) return 'compaction'
  if (event.type === 'compaction/prune') return 'prune'
  if (event.type === 'user/message') {
    if (event.data?.source?.kind === 'runtime-context') return 'injection'
    if (event.data?.source?.kind === 'model-selection') return 'modelSwitch'
  }
  return null
}

export function contextHistoryStats(samples = [], totalRequests = samples.length) {
  const list = Array.isArray(samples) ? samples : []
  const sampleCount = list.length
  const total = Number.isSafeInteger(totalRequests) && totalRequests >= sampleCount ? totalRequests : sampleCount
  const firstRequest = total - sampleCount + 1
  let reportedCount = 0
  let sum = 0
  let latest = null
  let minimum = null
  let maximum = null
  let previous = null
  let largestChange = null
  for (const [index, sample] of list.entries()) {
    const request = firstRequest + index
    const value = numberOrNull(sample?.pressureTokens)
    if (value === null) {
      previous = null
      continue
    }
    latest = { request, value }
    if (minimum === null || value < minimum.value) minimum = latest
    if (maximum === null || value > maximum.value) maximum = latest
    if (previous !== null) {
      const delta = Math.abs(value - previous)
      if (largestChange === null || delta > largestChange.delta) {
        largestChange = { fromRequest: request - 1, toRequest: request, from: previous, to: value, delta }
      }
    }
    reportedCount++
    sum += value
    previous = value
  }
  return {
    sampleCount, reportedCount,
    latest: latest?.value ?? null, latestRequest: latest?.request ?? null,
    minimum: minimum?.value ?? null, minimumRequest: minimum?.request ?? null,
    maximum: maximum?.value ?? null, maximumRequest: maximum?.request ?? null,
    average: reportedCount > 0 ? sum / reportedCount : null,
    variation: minimum === null ? null : maximum.value - minimum.value,
    coverage: sampleCount > 0 ? reportedCount / sampleCount : null,
    largestChange,
  }
}

const viewCache = new WeakMap()

export const contextHistoryProjection = {
  key: 'dshPowerToolsContextHistory',
  stateVersion: 2,
  stateSchema: z.strictObject({
    view: viewSchema, openTurn: count.nullable(), toolCounts: z.record(z.string(), count),
    topToolNames: z.array(z.string()).max(rankingLimit),
  }),
  init: () => ({
    openTurn: null, toolCounts: {}, topToolNames: [],
    view: {
      totalRequests: 0, samples: [],
      insights: {
        turns: 0, completedTurns: 0, steps: 0, assistantReplies: 0, toolCalls: 0, topTools: [],
        eventCounts: { compaction: 0, prune: 0, injection: 0, modelSwitch: 0 }, recentEvents: [],
      },
    },
  }),
  apply(state, event) {
    const { view } = state
    const { insights } = view
    switch (event.type) {
      case 'turn/start':
        return { ...state, openTurn: numberOrNull(event.data?.turn), view: { ...view, insights: { ...insights, turns: insights.turns + 1 } } }
      case 'turn/end':
        return { ...state, openTurn: null, view: { ...view, insights: { ...insights, completedTurns: insights.completedTurns + 1 } } }
      case 'step/start':
        return { ...state, view: { ...view, insights: { ...insights, steps: insights.steps + 1 } } }
      case 'tool/call':
        return recordToolCall(state, event.data?.name)
      case 'assistant/message':
      case 'assistant/attempt': {
        // The agent loop settles each request once, including failed or interrupted attempts.
        const sample = { turn: numberOrNull(event.data?.turn), pressureTokens: promptTokens(usageForTokenEvent(event)) }
        return { ...state, view: {
          totalRequests: view.totalRequests + 1,
          samples: [...view.samples.slice(1 - historyLimit), sample],
          insights: event.type === 'assistant/message' ? { ...insights, assistantReplies: insights.assistantReplies + 1 } : insights,
        } }
      }
    }
    const kind = lifecycleKind(event)
    if (kind === null) return state
    // Manual compaction between turns has an explicit null owner. Other lifecycle records omit the owner.
    const turn = kind === 'compaction' ? numberOrNull(event.data.turn) : state.openTurn
    const recent = { kind, seq: numberOrNull(event.seq), time: numberOrNull(event.time), turn }
    return { ...state, view: { ...view, insights: {
      ...insights,
      eventCounts: { ...insights.eventCounts, [kind]: insights.eventCounts[kind] + 1 },
      recentEvents: [recent, ...insights.recentEvents.slice(0, recentLimit - 1)],
    } } }
  },
  wire: {
    viewSchema: viewSchema.extend({ requestStats: requestStatsSchema }),
    view: state => {
      const cached = viewCache.get(state.view)
      if (cached) return cached
      const view = { ...state.view, requestStats: contextHistoryStats(state.view.samples, state.view.totalRequests) }
      viewCache.set(state.view, view)
      return view
    },
    summary: false,
  },
}
