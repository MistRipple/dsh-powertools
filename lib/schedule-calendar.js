const DAY_MS = 24 * 60 * 60 * 1000

function finiteDate(value) {
  const ms = value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value ?? '')
  return Number.isFinite(ms) ? ms : null
}

function partsFor(ms, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timeZone || undefined,
    year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
  })
  const parts = Object.fromEntries(formatter.formatToParts(new Date(ms)).map(part => [part.type, part.value]))
  return {
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), weekday: parts.weekday,
  }
}

function dateKeyFromParts(parts) {
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
}

function keyToUtc(key) {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function utcToKey(ms) {
  const date = new Date(ms)
  return `${date.getUTCFullYear().toString().padStart(4, '0')}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`
}

function shiftKey(key, offset) {
  return utcToKey(keyToUtc(key) + offset * DAY_MS)
}

function weekdayIndex(key) {
  return new Date(keyToUtc(key)).getUTCDay()
}

export function dateKeyInZone(value, timeZone) {
  const ms = finiteDate(value)
  return ms === null ? null : dateKeyFromParts(partsFor(ms, timeZone))
}

export function calendarDays({ anchor = Date.now(), mode = 'month', timeZone } = {}) {
  const anchorKey = dateKeyInZone(anchor, timeZone)
  if (!anchorKey) return []
  const first = mode === 'week' ? shiftKey(anchorKey, -weekdayIndex(anchorKey)) : (() => {
    const [year, month] = anchorKey.split('-').map(Number)
    const monthKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`
    return shiftKey(monthKey, -weekdayIndex(monthKey))
  })()
  const count = mode === 'week' ? 7 : 42
  return Array.from({ length: count }, (_, index) => {
    const key = shiftKey(first, index)
    const [year, month, day] = key.split('-').map(Number)
    return { key, year, month, day, weekday: weekdayIndex(key), inRange: mode === 'week' || month === Number(anchorKey.slice(5, 7)) }
  })
}

function knownOccurrence(item, nowMs) {
  if (item.status !== 'active') return null
  const scheduledMs = finiteDate(item.scheduledAt)
  if (scheduledMs === null || scheduledMs < nowMs) return null
  return {
    id: `${item.id}:next`, scheduleId: item.id, title: item.title ?? item.id,
    at: new Date(scheduledMs).toISOString(), scheduledAt: new Date(scheduledMs).toISOString(),
    kind: 'next', observed: false, projected: false,
    timeZone: item.timeZone || undefined, rrule: item.rrule || undefined,
    targetSessionId: item.target?.sessionId || item.involvedSessionIds?.[0] || null,
  }
}

function observedDeliveries(item, history) {
  if (!history?.available) return []
  return (history.records ?? []).flatMap((record, index) => {
    const deliveredMs = finiteDate(record.deliveredAt)
    const scheduledMs = finiteDate(record.scheduledAt)
    if (deliveredMs === null) return []
    return [{
      id: record.messageId || `${item.id}:delivery:${index}`, scheduleId: item.id, title: item.title ?? item.id,
      at: new Date(deliveredMs).toISOString(), scheduledAt: scheduledMs === null ? null : new Date(scheduledMs).toISOString(),
      deliveredAt: new Date(deliveredMs).toISOString(), kind: 'delivery', observed: true, projected: false,
      delaySeconds: scheduledMs === null ? null : Math.max(0, (deliveredMs - scheduledMs) / 1000),
      timeZone: item.timeZone || undefined, rrule: item.rrule || undefined,
      targetSessionId: record.targetSessionId || item.target?.sessionId || null,
    }]
  })
}

export function projectScheduleDashboard(schedules = [], histories = {}, { now = Date.now(), timeZone } = {}) {
  const items = Array.isArray(schedules) ? schedules : []
  const occurrences = []
  const historyById = {}
  for (const item of items) {
    const history = histories?.[item.id] ?? { available: false, records: [], earlierRecordsPruned: false }
    historyById[item.id] = {
      available: history.available !== false,
      records: Array.isArray(history.records) ? history.records : [],
      earlierRecordsPruned: Boolean(history.earlierRecordsPruned),
      earlierRecordsUnavailable: Boolean(history.earlierRecordsUnavailable),
      retention: history.retention ?? null,
      nextBefore: history.nextBefore ?? null,
    }
    const next = knownOccurrence(item, now)
    if (next) occurrences.push(next)
    occurrences.push(...observedDeliveries(item, history))
  }
  const groups = new Map()
  for (const occurrence of occurrences) {
    const key = occurrence.at
    if (!groups.has(key)) groups.set(key, { at: key, items: [] })
    groups.get(key).items.push(occurrence)
  }
  const upcoming = occurrences
    .filter(item => !item.observed && finiteDate(item.at) >= now)
    .concat(items.filter(item => item.status === 'active' && !knownOccurrence(item, now)).map(item => ({
      id: `${item.id}:next-unknown`, scheduleId: item.id, title: item.title ?? item.id, at: null,
      kind: 'next', observed: false, projected: false, unknown: true,
      timeZone: item.timeZone || undefined, rrule: item.rrule || undefined,
      targetSessionId: item.target?.sessionId || item.involvedSessionIds?.[0] || null,
    })))
    .sort((a, b) => (finiteDate(a.at) ?? Number.POSITIVE_INFINITY) - (finiteDate(b.at) ?? Number.POSITIVE_INFINITY) || a.title.localeCompare(b.title))
  return {
    stateCounts: {
      active: items.filter(item => item.status === 'active').length,
      paused: items.filter(item => item.status === 'paused').length,
      ended: items.filter(item => item.status === 'ended').length,
      executing: items.filter(item => item.executionActive).length,
    },
    occurrences,
    groups: [...groups.values()].sort((a, b) => finiteDate(a.at) - finiteDate(b.at)),
    upcoming,
    historyById,
    timeZone: timeZone || undefined,
  }
}

export function calendarEventsForDays(projection, days, timeZone) {
  const byDay = new Map((days ?? []).map(day => [day.key, []]))
  for (const occurrence of projection?.occurrences ?? []) {
    const key = dateKeyInZone(occurrence.at, occurrence.timeZone || timeZone)
    if (key && byDay.has(key)) byDay.get(key).push(occurrence)
  }
  return byDay
}
