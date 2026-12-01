import assert from 'node:assert/strict'
import test from 'node:test'
import { addTokenUsage, emptyTokenBreakdown, mergeTokenBreakdown, usageForTokenEvent } from '../lib/token-breakdown.js'

function breakdown(...samples) {
  return samples.reduce(addTokenUsage, emptyTokenBreakdown())
}

function positiveBuckets(result) {
  const entries = Object.entries(result.buckets)
  assert.equal(entries.reduce((sum, [, value]) => sum + value, 0), result.totalTokens ?? 0)
  assert.equal(result.records, result.withTotal + result.missingTotal)
  return Object.fromEntries(entries.filter(([, value]) => value > 0))
}

test('selects a single final usage sample for each settled attempt', () => {
  const estimated = { outputTokens: 2 }
  const settled = { inputTokens: 7, outputTokens: 5, totalTokens: 12 }
  const stream = [estimated, settled].map(usage => ({ type: 'chunk', chunk: { type: 'usage', usage } }))
  stream.push({ type: 'chunk', chunk: { type: 'finish' } })
  assert.equal(usageForTokenEvent({ type: 'assistant/attempt', data: { stream } }), settled)
  assert.equal(usageForTokenEvent({ type: 'assistant/message', data: { stream, usage: estimated } }), estimated)
  assert.equal(usageForTokenEvent({ type: 'assistant/message', data: { message: { usage: settled } } }), settled)
  assert.equal(usageForTokenEvent({ type: 'assistant/message', data: { stream: [] } }), null)
  assert.equal(usageForTokenEvent({ type: 'request/context', data: { usage: estimated } }), null)
})

test('DSH bills uncached input, cache read and cache write separately, with reasoning inside output', () => {
  const result = breakdown({ inputTokens: 60, cacheReadTokens: 30, cacheWriteTokens: 10, outputTokens: 20, reasoningTokens: 9 })
  assert.equal(result.totalTokens, 120)
  assert.deepEqual(positiveBuckets(result), { uncachedInput: 60, cacheRead: 30, cacheWrite: 10, reasoningOutput: 9, otherOutput: 11 })
  assert.equal(result.conflicting, 0)
})

test('preserves known total even when some attributes or the entire split are missing', () => {
  const result = breakdown(
    { inputTokens: 60, cacheReadTokens: 10, outputTokens: 20, totalTokens: 100 },
    { outputTokens: 5, totalTokens: 20, reasoningTokens: 0 },
    { totalTokens: 40 },
    { inputTokens: 5, reasoningTokens: 3, totalTokens: 15 },
  )
  assert.deepEqual(positiveBuckets(result), { uncachedInput: 65, cacheRead: 10, unspecifiedInput: 25, reasoningOutput: 3, otherOutput: 5, unspecifiedOutput: 20, unattributed: 47 })
  assert.equal(result.conflicting, 0)
})

test('an exact total and all explicit input buckets determine a missing output total', () => {
  const result = breakdown({ totalTokens: 20, inputTokens: 6, cacheReadTokens: 3, cacheWriteTokens: 1, reasoningTokens: 4 })
  assert.deepEqual(positiveBuckets(result), { uncachedInput: 6, cacheRead: 3, cacheWrite: 1, reasoningOutput: 4, otherOutput: 6 })
})

test('cache-inclusive legacy counts and invalid nested counts retain the provable allocations', () => {
  const result = breakdown(
    { inputTokens: 100, cacheReadTokens: 20, outputTokens: 8, totalTokens: 108 },
    { inputTokens: 10, outputTokens: 3, reasoningTokens: 5, totalTokens: 13 },
    { inputTokens: 0, outputTokens: 5.5, totalTokens: 7 },
    { inputTokens: -1, outputTokens: 4, totalTokens: 9 },
    { inputTokens: 2, cacheReadTokens: 1, cacheWriteTokens: 0, outputTokens: 2, totalTokens: 7 },
  )
  assert.deepEqual(positiveBuckets(result), { uncachedInput: 10, unspecifiedInput: 110, unspecifiedOutput: 17, unattributed: 7 })
  assert.equal(result.conflicting, 5)
})

test('covers incomplete samples without guessing absent buckets and distinguishes reported zero', () => {
  const incomplete = breakdown(null, {}, { inputTokens: 5, outputTokens: 2 }, { totalTokens: -1 }, { inputTokens: 6, cacheReadTokens: 1, outputTokens: 2 })
  assert.equal(incomplete.records, 5)
  assert.equal(incomplete.missingTotal, 5)
  assert.equal(incomplete.conflicting, 1)
  assert.equal(incomplete.totalTokens, null)
  assert.deepEqual(positiveBuckets(incomplete), {})
  const withZero = mergeTokenBreakdown(incomplete, breakdown({ totalTokens: 0 }))
  assert.equal(withZero.withTotal, 1)
  assert.equal(withZero.totalTokens, 0)
  assert.deepEqual(positiveBuckets(withZero), {})
})

test('merging route breakdowns gives the same totals and coverage as a session fold', () => {
  const routeA = [{ totalTokens: 11, outputTokens: 3 }, null]
  const routeB = [{ totalTokens: 10, outputTokens: 5, reasoningTokens: 3 }, { inputTokens: 1, totalTokens: 1 }]
  const byRoute = mergeTokenBreakdown(breakdown(...routeA), breakdown(...routeB))
  assert.deepEqual(byRoute, breakdown(...routeA, ...routeB))
  assert.deepEqual(positiveBuckets(byRoute), { uncachedInput: 1, unspecifiedInput: 13, reasoningOutput: 3, otherOutput: 2, unspecifiedOutput: 3 })
})

test('an unsafe accumulated sum never publishes rounded chart weights', () => {
  const large = { totalTokens: Number.MAX_SAFE_INTEGER }
  const result = breakdown(large, { totalTokens: 2 }, { totalTokens: 1 })
  assert.equal(result.totalTokens, null)
  assert.equal(result.overflow, true)
  assert.deepEqual(positiveBuckets(result), {})
  assert.deepEqual(mergeTokenBreakdown(breakdown({ totalTokens: 1 }), breakdown(large, { totalTokens: 2 })), result)
})
