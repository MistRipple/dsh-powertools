const zeroBuckets = {
  uncachedInput: 0, cacheRead: 0, cacheWrite: 0, unspecifiedInput: 0,
  reasoningOutput: 0, otherOutput: 0, unspecifiedOutput: 0, unattributed: 0,
}
const bucketNames = Object.keys(zeroBuckets)

export function emptyTokenBreakdown() {
  return {
    totalTokens: null, buckets: { ...zeroBuckets },
    records: 0, withTotal: 0, missingTotal: 0, conflicting: 0, overflow: false,
  }
}

// The final assistant message repeats the attempt's cumulative usage sample.
// A failed attempt may carry that sample only inside its compact stream.
export function usageForTokenEvent(event) {
  if (event?.type !== 'assistant/message' && event?.type !== 'assistant/attempt') return null
  const data = event.data
  const final = data?.usage ?? data?.message?.usage
  if (final != null) return final
  if (Array.isArray(data?.stream)) {
    for (let i = data.stream.length - 1; i >= 0; i--) {
      const chunk = data.stream[i]?.chunk
      if (chunk?.type === 'usage') return chunk.usage ?? null
    }
  }
  return null
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function normalizeUsage(usage) {
  const record = emptyTokenBreakdown()
  record.records = 1
  const { totalTokens, inputTokens, outputTokens, cacheReadTokens, cacheWriteTokens, reasoningTokens } = usage ?? {}
  const promptParts = [inputTokens, cacheReadTokens, cacheWriteTokens]
  const counts = [totalTokens, ...promptParts, outputTokens, reasoningTokens]
  const invalid = counts.some(value => value != null && !count(value))
  const completePrompt = promptParts.every(count)
  const knownPrompt = promptParts.reduce((sum, value) => sum + (count(value) ? value : 0), 0)
  let total = totalTokens
  if (total == null && completePrompt && count(outputTokens)) total = knownPrompt + outputTokens
  if (!count(total)) {
    record.missingTotal = 1
    record.conflicting = Number(invalid || total != null)
    return record
  }

  record.totalTokens = total
  record.withTotal = 1
  const buckets = record.buckets
  if (outputTokens != null && (!count(outputTokens) || outputTokens > total)) {
    buckets.unattributed = total
    record.conflicting = 1
    return record
  }

  // When all three input buckets are explicit, the total fixes output as well.
  let output = outputTokens
  if (output == null && completePrompt && knownPrompt <= total) output = total - knownPrompt
  const haveOutput = count(output)
  if (!haveOutput && count(reasoningTokens) && knownPrompt + reasoningTokens > total) {
    buckets.unattributed = total
    record.conflicting = 1
    return record
  }
  const knownReasoning = count(reasoningTokens) ? reasoningTokens : 0
  const outputContribution = haveOutput ? output : knownReasoning
  const promptBudget = total - outputContribution
  const inconsistentPrompt = promptParts.some(value => value != null && !count(value))
    || knownPrompt > promptBudget
    || (haveOutput && completePrompt && knownPrompt !== promptBudget)
  if (inconsistentPrompt) {
    // Some historical providers include cache hits in input. Total and output
    // still bound the prompt, but those input counters cannot partition it.
    buckets[haveOutput ? 'unspecifiedInput' : 'unattributed'] = promptBudget
  } else {
    buckets.uncachedInput = inputTokens ?? 0
    buckets.cacheRead = cacheReadTokens ?? 0
    buckets.cacheWrite = cacheWriteTokens ?? 0
    buckets[haveOutput ? 'unspecifiedInput' : 'unattributed'] = promptBudget - knownPrompt
  }

  const invalidReasoning = reasoningTokens != null && (!count(reasoningTokens)
    || reasoningTokens > (haveOutput ? output : total))
  if (haveOutput) {
    if (count(reasoningTokens) && !invalidReasoning) {
      buckets.reasoningOutput = reasoningTokens
      buckets.otherOutput = output - reasoningTokens
    } else {
      buckets.unspecifiedOutput = output
    }
  } else {
    // A provider may report the reasoning subset without an output total.
    buckets.reasoningOutput = outputContribution
  }
  record.conflicting = Number(invalid || inconsistentPrompt || invalidReasoning)
  return record
}

// Only records with a known denominator contribute to the chart. Retaining
// coverage separately keeps an explicit zero distinguishable from missing data.
export function addTokenUsage(target, usage) {
  return mergeTokenBreakdown(target, normalizeUsage(usage))
}

export function mergeTokenBreakdown(target, source) {
  if (!source) return target
  target.records += source.records
  target.withTotal += source.withTotal
  target.missingTotal += source.missingTotal
  target.conflicting += source.conflicting
  if (target.overflow) return target
  const total = (target.totalTokens ?? 0) + (source.totalTokens ?? 0)
  if (source.overflow || !Number.isSafeInteger(total)) {
    target.overflow = true
    target.totalTokens = null
    target.buckets = { ...zeroBuckets }
  } else if (source.totalTokens !== null) {
    target.totalTokens = total
    for (const name of bucketNames) target.buckets[name] += source.buckets[name]
  }
  return target
}
