import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calendarDays,
  calendarEventsForDays,
  dateKeyInZone,
  projectScheduleDashboard,
} from '../lib/schedule-calendar.js'
import { scheduleOperations } from '../lib/tasks.js'

const schedule = {
  id: 'daily-1', title: '日报', status: 'active', kind: 'daily', timeZone: 'Asia/Shanghai',
  scheduledAt: '2026-11-30T01:00:00.000Z', target: { kind: 'session', sessionId: 'session-1' },
}

test('schedule dashboard action combines catalog and saved history without mutating schedules', async () => {
  const entry = { ...schedule }
  const op = scheduleOperations({ schedule: {
    catalog: async () => [entry],
    history: async () => ({ records: [{ scheduledAt: '2026-11-29T01:00:00.000Z', deliveredAt: '2026-11-29T01:00:02.000Z', targetSessionId: 'session-1', messageId: 'm1' }], earlierRecordsPruned: true, retention: { days: 30, records: 20 } }),
  } })
  const result = await op({ action: 'dashboard', anchor: '2026-11-29T00:00:00.000Z', mode: 'week', timeZone: 'Asia/Shanghai' }, new AbortController().signal)
  assert.equal(result.stateCounts.active, 1)
  assert.equal(result.historyById['daily-1'].records.length, 1)
  assert.equal(result.historyById['daily-1'].earlierRecordsPruned, true)
  assert.deepEqual(entry, schedule)
})

test('dateKeyInZone keeps an occurrence on the intended local date across UTC boundaries', () => {
  assert.equal(dateKeyInZone('2026-11-30T23:30:00.000Z', 'Asia/Shanghai'), '2026-12-01')
  assert.equal(dateKeyInZone('2026-11-30T23:30:00.000Z', 'America/Los_Angeles'), '2026-11-30')
})

test('calendarDays handles month edges with a complete Sunday-starting grid', () => {
  const days = calendarDays({ anchor: '2026-02-28T12:00:00Z', mode: 'month', timeZone: 'UTC' })
  assert.equal(days.length, 42)
  assert.equal(days[0].key, '2026-02-01')
  assert.equal(days.at(-1).key, '2026-03-14')
  assert.equal(days.filter(day => day.inRange).length, 28)
})

test('dashboard projection counts states, groups same-time occurrences, and preserves observed delay and partial history', () => {
  const projection = projectScheduleDashboard([
    schedule,
    { ...schedule, id: 'paused-1', title: '暂停', status: 'paused', scheduledAt: '2026-11-30T01:00:00.000Z' },
    { ...schedule, id: 'ended-1', title: '结束', status: 'ended', scheduledAt: '2026-12-01T01:00:00.000Z' },
  ], {
    'daily-1': {
      available: true, earlierRecordsUnavailable: true, earlierRecordsPruned: true,
      records: [{ scheduledAt: '2026-11-29T01:00:00.000Z', deliveredAt: '2026-11-29T01:00:02.500Z', targetSessionId: 'session-1', messageId: 'm1' }],
    },
  }, { now: Date.parse('2026-11-29T00:00:00.000Z') })
  assert.deepEqual(projection.stateCounts, { active: 1, paused: 1, ended: 1, executing: 0 })
  assert.equal(projection.upcoming.length, 1)
  assert.equal(projection.groups.find(group => group.at === '2026-11-30T01:00:00.000Z').items.length, 1)
  assert.equal(projection.occurrences.find(item => item.id === 'm1').delaySeconds, 2.5)
  assert.equal(projection.historyById['daily-1'].earlierRecordsPruned, true)
})

test('calendarEventsForDays places observed and known-next occurrences in their schedule time zones', () => {
  const projection = projectScheduleDashboard([schedule], {}, { now: Date.parse('2026-11-29T00:00:00Z') })
  const days = calendarDays({ anchor: '2026-11-30T12:00:00Z', mode: 'week', timeZone: 'Asia/Shanghai' })
  const grouped = calendarEventsForDays(projection, days, 'Asia/Shanghai')
  assert.equal(grouped.get('2026-11-30').length, 1)
  assert.equal(grouped.get('2026-11-30')[0].id, 'daily-1:next')
})
