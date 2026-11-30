import { RequestError, requireValue } from './errors.js'
import { calendarDays, projectScheduleDashboard } from './schedule-calendar.js'

const liveJobStates = new Set(['running', 'stopping'])
const maxJobOutputBytes = 16 * 1024

function projectJob(view) {
  return {
    id: view.id,
    kind: view.kind ?? 'job',
    label: view.label ?? view.id,
    owner: view.owner ?? null,
    status: view.status,
    progress: view.progress ?? undefined,
    detail: view.detail ?? undefined,
    exitCode: Number.isInteger(view.exitCode) ? view.exitCode : undefined,
    startedAt: view.startedAt ?? 0,
    finishedAt: view.finishedAt ?? undefined,
    output: {
      total: view.output?.total ?? 0,
      earliest: view.output?.earliest ?? 0,
      hasSpill: Boolean(view.output?.spillPaths?.length),
    },
  }
}

function collectAllJobs(ctx) {
  const byId = new Map()
  const addList = list => {
    if (!Array.isArray(list)) return
    for (const view of list) {
      if (view?.id && !byId.has(view.id)) byId.set(view.id, view)
    }
  }
  addList(ctx.jobs.list())
  const sessions = typeof ctx.sessions?.list === 'function' ? ctx.sessions.list() : []
  for (const session of sessions) {
    const id = session?.header?.id
    if (id) addList(ctx.jobs.list(id))
  }
  return [...byId.values()].sort((a, b) => {
    const aLive = liveJobStates.has(a.status) ? 0 : 1
    const bLive = liveJobStates.has(b.status) ? 0 : 1
    if (aLive !== bLive) return aLive - bLive
    return (b.startedAt ?? 0) - (a.startedAt ?? 0) || String(a.id).localeCompare(String(b.id))
  })
}

export function jobOperations(ctx) {
  return (body, signal) => {
    signal?.throwIfAborted()
    if (body.action === 'list') {
      return { jobs: collectAllJobs(ctx).map(projectJob) }
    }
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    requireValue(id, '请指定后台任务 ID。')
    const all = collectAllJobs(ctx)
    const found = all.find(item => item.id === id)
    requireValue(found, '后台任务已不存在，请刷新列表。', 404)
    const caller = found.owner ?? undefined

    if (body.action === 'output') {
      const total = found.output?.total ?? 0
      const earliest = found.output?.earliest ?? 0
      const from = Math.max(earliest, total - maxJobOutputBytes)
      const read = ctx.jobs.readAt(id, from, caller)
      const chunks = Array.isArray(read?.chunks) ? read.chunks : []
      let text = chunks.map(chunk => chunk.text ?? '').join('')
      const truncated = from > 0 || Boolean(read?.lossy) || Buffer.byteLength(text) > maxJobOutputBytes
      if (Buffer.byteLength(text) > maxJobOutputBytes) {
        text = Buffer.from(text, 'utf8').subarray(-maxJobOutputBytes).toString('utf8')
      }
      return {
        id,
        text,
        truncated,
        total,
        earliest,
        status: found.status,
      }
    }

    if (body.action === 'kill') {
      requireValue(body.confirm === id, '请确认要停止的后台任务。', 409)
      const outcome = ctx.jobs.kill(id, caller, '由 DSH 工具箱手动停止')
      return { id, outcome }
    }

    if (body.action === 'remove') {
      requireValue(!liveJobStates.has(found.status), '运行中的任务无法清理记录，请先停止。', 409)
      ctx.jobs.remove(id, caller)
      return { id }
    }

    throw new RequestError('后台任务操作无效。')
  }
}

function projectSchedule(entry) {
  return {
    id: entry.id,
    kind: entry.kind,
    title: entry.title ?? entry.id,
    prompt: entry.prompt ?? '',
    scheduledAt: entry.scheduledAt ?? '',
    status: entry.status,
    target: entry.target
      ? {
        kind: entry.target.kind,
        sessionId: entry.target.sessionId ?? null,
        cwd: entry.target.create?.cwd ?? null,
        agentPreset: entry.target.create?.agentPreset ?? null,
      }
      : null,
    involvedSessionIds: Array.isArray(entry.involvedSessionIds) ? entry.involvedSessionIds : [],
    executionActive: Boolean(entry.executionActive),
    createdAt: entry.createdAt ?? null,
    updatedAt: entry.updatedAt ?? null,
    lastDelivery: entry.lastDelivery
      ? {
        scheduledAt: entry.lastDelivery.scheduledAt,
        deliveredAt: entry.lastDelivery.deliveredAt,
        targetSessionId: entry.lastDelivery.targetSessionId,
      }
      : null,
    afterSeconds: entry.afterSeconds ?? undefined,
    everySeconds: entry.everySeconds ?? undefined,
    time: entry.time ?? undefined,
    timeZone: entry.timeZone ?? undefined,
    weekdays: Array.isArray(entry.weekdays) ? entry.weekdays : undefined,
    expression: entry.expression ?? undefined,
    rrule: entry.rrule ?? undefined,
  }
}

function projectScheduleHistory(result, available = true) {
  return {
    available,
    records: (result?.records ?? []).map(rec => ({
      scheduledAt: rec.scheduledAt,
      deliveredAt: rec.deliveredAt,
      targetSessionId: rec.targetSessionId,
      messageId: rec.messageId,
    })),
    earlierRecordsUnavailable: Boolean(result?.earlierRecordsUnavailable),
    earlierRecordsPruned: Boolean(result?.earlierRecordsPruned),
    retention: result?.retention ? {
      days: result.retention.days,
      records: result.retention.records,
    } : null,
    nextBefore: result?.nextBefore ?? null,
  }
}

function mapScheduleError(error, fallback) {
  if (error instanceof RequestError) return error
  const code = error?.code ?? error?.rpcError?.code
  if (code === 'schedule/target-archived') return new RequestError('目标会话已归档，请先恢复会话后再执行。', 409)
  if (code === 'schedule/input-invalid') return new RequestError('定时任务参数无效，请检查后重试。', 400)
  return new RequestError(fallback, 409)
}

export function scheduleOperations(ctx) {
  let tail = Promise.resolve()

  async function listAll() {
    if (typeof ctx.schedule.catalog === 'function') {
      const entries = await ctx.schedule.catalog()
      return { schedules: entries.map(projectSchedule) }
    }
    const page = await ctx.schedule.list({ limit: 500 })
    return { schedules: (page?.items ?? []).map(projectSchedule) }
  }

  async function runAction(body, signal) {
    signal?.throwIfAborted()
    if (body.action === 'list') return listAll()
    if (body.action === 'dashboard') {
      const { schedules } = await listAll()
      const timeZone = typeof body.timeZone === 'string' ? body.timeZone : 'UTC'
      try {
        new Intl.DateTimeFormat('en-US', { timeZone })
      } catch {
        throw new RequestError('日历时区无效。')
      }
      const days = calendarDays({ anchor: body.anchor ?? Date.now(), mode: body.mode, timeZone })
      requireValue(days.length > 0, '日历日期无效。')
      const histories = Object.create(null)
      for (const { id } of schedules) {
        signal?.throwIfAborted()
        try {
          const result = await ctx.schedule.history?.({ id, limit: 20 })
          histories[id] = projectScheduleHistory(result, Boolean(result && !result.code))
        } catch {
          histories[id] = projectScheduleHistory(undefined, false)
        }
      }
      signal?.throwIfAborted()
      return { days, ...projectScheduleDashboard(schedules, histories, { timeZone }) }
    }

    if (body.action === 'delete-inactive') {
      requireValue(body.confirm === true, '请确认清理已结束的定时任务。', 409)
      requireValue(typeof ctx.schedule.deleteInactive === 'function', '当前 DSH 版本不支持批量清理已结束任务。', 501)
      const result = await ctx.schedule.deleteInactive()
      return { deleted: result?.deleted ?? 0 }
    }

    const id = typeof body.id === 'string' ? body.id.trim() : ''
    requireValue(id, '请指定定时任务 ID。')

    if (body.action === 'history') {
      requireValue(typeof ctx.schedule.history === 'function', '当前 DSH 版本不支持查看投递历史。', 501)
      const result = await ctx.schedule.history({ id, limit: 20 })
      if (result?.code === 'schedule_not_found') throw new RequestError('定时任务不存在，请刷新列表。', 404)
      return { id, ...projectScheduleHistory(result) }
    }

    if (body.action === 'run') {
      requireValue(typeof ctx.schedule.run === 'function', '当前 DSH 版本不支持手动触发定时任务。', 501)
      let result
      try {
        result = await ctx.schedule.run({ id }, signal)
      } catch (error) {
        throw mapScheduleError(error, '无法立即触发此定时任务。')
      }
      if (result?.code === 'schedule_not_found') throw new RequestError('定时任务不存在，请刷新列表。', 404)
      if (result?.code === 'schedule_execution_pending') throw new RequestError('此定时任务正在执行中或处于触发间隔保护期内，请稍后重试。', 409)
      return { schedule: projectSchedule(result) }
    }

    if (body.action === 'toggle') {
      requireValue(typeof body.active === 'boolean', '请指定要切换的状态。')
      requireValue(typeof ctx.schedule.edit === 'function', '当前 DSH 版本不支持编辑定时任务状态。', 501)
      let result
      try {
        result = await ctx.schedule.edit({
          id,
          action: 'update',
          patch: { active: body.active },
          ...(body.expectedUpdatedAt !== undefined ? { expectedUpdatedAt: body.expectedUpdatedAt } : {}),
        })
      } catch (error) {
        throw mapScheduleError(error, '无法更新定时任务状态。')
      }
      if (result?.code === 'schedule_not_found') throw new RequestError('定时任务不存在，请刷新列表。', 404)
      if (result?.code === 'schedule_conflict') throw new RequestError('定时任务已变化，请刷新后重试。', 409)
      return { schedule: projectSchedule(result) }
    }

    if (body.action === 'delete') {
      requireValue(body.confirm === id, '请确认要删除的定时任务。', 409)
      requireValue(typeof ctx.schedule.edit === 'function', '当前 DSH 版本不支持删除定时任务。', 501)
      let result
      try {
        result = await ctx.schedule.edit({
          id,
          action: 'delete',
          ...(body.expectedUpdatedAt !== undefined ? { expectedUpdatedAt: body.expectedUpdatedAt } : {}),
        })
      } catch (error) {
        throw mapScheduleError(error, '无法删除此定时任务。')
      }
      if (result?.code === 'schedule_not_found') throw new RequestError('定时任务不存在，请刷新列表。', 404)
      if (result?.code === 'schedule_conflict') throw new RequestError('定时任务已变化，请刷新后重试。', 409)
      return { id, deleted: true }
    }

    throw new RequestError('定时任务操作无效。')
  }

  return (body, signal) => {
    if (['list', 'history', 'dashboard'].includes(body.action)) return runAction(body, signal)
    const pending = tail.then(() => runAction(body, signal))
    tail = pending.catch(() => {})
    return pending
  }
}
