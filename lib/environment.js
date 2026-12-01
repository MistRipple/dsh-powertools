import { stat } from 'node:fs/promises'
import { collectAllSessions } from './sessions.js'

const fiberStates = ['pending', 'loading', 'active', 'failed', 'disposed', 'unloading']

function service(ctx, name) {
  return typeof ctx?.get === 'function' ? ctx.get(name) : ctx?.[name]
}

function finiteNumber(value) {
  return Number.isFinite(value) ? value : null
}

function normalizePreset(row, defaultIds) {
  if (!row || typeof row !== 'object') return null
  const id = typeof row.id === 'string' ? row.id : typeof row.agentPreset === 'string' ? row.agentPreset : ''
  if (!id) return null
  return {
    id,
    name: typeof row.name === 'string' ? row.name : undefined,
    description: typeof row.description === 'string' ? row.description : undefined,
    isDefault: Boolean(row.isDefault || defaultIds.has(id)),
    broken: typeof row.broken === 'string' ? row.broken : undefined,
  }
}

function normalizeComposition(row) {
  if (!row || typeof row !== 'object' || typeof row.id !== 'string') return null
  const rows = Array.isArray(row.rows) ? row.rows.map(item => {
    if (!item || typeof item !== 'object') return null
    const fiberState = typeof item.fiberState === 'number'
      ? fiberStates[item.fiberState] ?? 'unknown'
      : typeof item.fiberState === 'string' ? item.fiberState : undefined
    return {
      entryId: typeof item.entryId === 'string' ? item.entryId : null,
      moduleName: typeof item.moduleName === 'string' ? item.moduleName : 'unknown module',
      enabled: item.enabled === true || item.enabled === false || item.enabled === 'conditional' ? item.enabled : 'unknown',
      condition: typeof item.condition === 'string' ? item.condition : undefined,
      fiberState,
    }
  }).filter(Boolean) : []
  return {
    id: row.id,
    name: typeof row.name === 'string' ? row.name : undefined,
    isDefault: Boolean(row.isDefault),
    broken: typeof row.broken === 'string' ? row.broken : undefined,
    rows,
  }
}

function normalizeInspection(value) {
  if (!value || typeof value !== 'object') return null
  const modules = Array.isArray(value.modules) ? value.modules.map(module => ({
    moduleName: typeof module?.moduleName === 'string' ? module.moduleName : 'unknown module',
    useHostBase: Boolean(module?.useHostBase),
  })) : []
  return {
    id: typeof value.id === 'string' ? value.id : undefined,
    modules,
    leakedServices: Array.isArray(value.leakedServices)
      ? value.leakedServices.filter(item => typeof item === 'string') : [],
  }
}

async function directoryStatus(location) {
  if (typeof location !== 'string' || !location) return { state: 'unknown' }
  try {
    const info = await stat(location)
    return info.isDirectory() ? { state: 'available' } : { state: 'not-directory' }
  } catch (error) {
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') return { state: 'missing' }
    if (error?.code === 'EACCES' || error?.code === 'EPERM') return { state: 'unreadable' }
    return { state: 'unknown' }
  }
}

async function readPresetData(presets) {
  if (!presets) return { presets: null, rosterAvailable: false }
  let roster = []
  if (typeof presets.remoteExportList === 'function') {
    try {
      const result = await presets.remoteExportList()
      roster = Array.isArray(result?.presets) ? result.presets : []
    } catch { /* list remains authoritative when remote roster is unavailable */ }
  }
  const defaultIds = new Set(roster.filter(row => row?.isDefault && typeof row.id === 'string').map(row => row.id))
  let listed = []
  try { listed = typeof presets.list === 'function' ? await presets.list() : [] } catch { return { presets: null, rosterAvailable: false } }
  const rows = Array.isArray(listed) ? listed.map(row => normalizePreset(row, defaultIds)).filter(Boolean) : []
  for (const row of roster) {
    const normalized = normalizePreset(row, defaultIds)
    if (normalized && !rows.some(item => item.id === normalized.id)) rows.push(normalized)
  }
  return { presets: rows, rosterAvailable: roster.length > 0 || typeof presets.remoteExportList === 'function' }
}

function inspectionForAgent(presets, agent) {
  if (!presets || !agent?.ctx) return null
  try {
    const inspections = presets.inspectCompositions(agent.ctx)
    if (!Array.isArray(inspections) || inspections.length === 0) return null
    return inspections.map(normalizeInspection).filter(Boolean)
  } catch { return null }
}

export function environmentOperations(ctx) {
  return async (body = {}, signal) => {
    if (body.action && body.action !== 'list') throw new Error('未知的环境概览操作。')
    signal?.throwIfAborted()

    const presetsService = service(ctx, 'agentPresets')
    const registry = service(ctx, 'workspaceRegistry')
    const persistence = service(ctx, 'sessionPersistence')
    const agentsService = service(ctx, 'agents')
    const sessionsService = service(ctx, 'sessions')

    const [{ presets, rosterAvailable }, compositions, allSessions] = await Promise.all([
      readPresetData(presetsService),
      presetsService?.compositionInventory instanceof Function
        ? Promise.resolve().then(() => presetsService.compositionInventory()).then(rows => Array.isArray(rows) ? rows.map(normalizeComposition).filter(Boolean) : []).catch(() => null)
        : Promise.resolve(null),
      persistence && typeof persistence.list === 'function' && registry
        ? collectAllSessions({
          sessionPersistence: persistence,
          sessions: sessionsService,
          agents: agentsService,
          workspaceRegistry: registry,
        }, signal)
        : Promise.resolve([]),
    ])

    signal?.throwIfAborted()
    const liveSessions = new Map((sessionsService?.list?.() ?? []).map(session => [session.header?.id, session]))
    const liveAgents = typeof agentsService?.list === 'function' ? agentsService.list() : []
    const inspectionBySession = new Map()
    const composedBySession = new Map()
    for (const agent of liveAgents) {
      const id = agent?.id ?? agent?.sessionId
      if (!id || !presetsService) continue
      try {
        composedBySession.set(id, typeof presetsService.composedPreset === 'function'
          ? presetsService.composedPreset(agent.ctx) ?? null : null)
      } catch { composedBySession.set(id, null) }
      const inspection = inspectionForAgent(presetsService, agent)
      if (inspection) inspectionBySession.set(id, inspection)
    }

    const workspaces = typeof registry?.list === 'function' ? registry.list() : []
    const byPath = new Map(workspaces.filter(ws => ws.path).map(ws => [ws.path, ws]))
    const explicit = new Map()
    const assignedById = new Map()
    const byId = new Map(allSessions.map(row => [row.id, row]))
    for (const ws of workspaces) {
      for (const id of new Set(ws.sessionIds ?? [])) explicit.set(id, [...(explicit.get(id) ?? []), ws])
    }
    function ownWorkspaces(row) {
      return explicit.get(row.id) ?? (byPath.has(row.cwd) ? [byPath.get(row.cwd)] : [])
    }
    const sessionRows = allSessions.map(row => {
      const root = byId.get(row.rootSessionId)
      const assigned = !row.cwd && !explicit.has(row.id) && root ? ownWorkspaces(root) : ownWorkspaces(row)
      assignedById.set(row.id, assigned)
      const orphanWorkspace = Boolean(row.cwd && !assigned.length)
      const liveSession = liveSessions.get(row.id)
      let recordedPreset = row.agentPreset ?? null
      if (presetsService && liveSession && typeof presetsService.presetForSession === 'function') {
        try { recordedPreset = presetsService.presetForSession(liveSession) ?? recordedPreset } catch { /* preserve header evidence */ }
      }
      const composedPreset = composedBySession.get(row.id) ?? null
      return {
        id: row.id,
        cwd: row.cwd || null,
        createdAt: finiteNumber(row.createdAt),
        agentPreset: recordedPreset,
        composedPreset,
        revisionEvidence: inspectionBySession.get(row.id) ?? null,
        archived: Boolean(row.archived),
        active: !row.archived,
        isChild: Boolean(row.isSubagent),
        orphanSubagent: Boolean(row.orphanSubagent),
        orphanWorkspace,
        sizeBytes: finiteNumber(row.sizeBytes),
        resident: Boolean(row.resident),
        running: Boolean(row.running),
      }
    })

    const workspaceRows = await Promise.all(workspaces.map(async workspace => {
      const workspaceId = workspace?.workspaceId ?? workspace?.id
      const members = sessionRows.filter(row => assignedById.get(row.id)?.includes(workspace))
      const status = await directoryStatus(workspace?.path)
      const archivedCount = members.filter(row => !row.isChild && row.archived).length
      const activeCount = members.filter(row => (!row.isChild || row.orphanSubagent) && !row.archived).length
      return {
        workspaceId: typeof workspaceId === 'string' ? workspaceId : null,
        title: typeof workspace?.title === 'string' ? workspace.title : undefined,
        path: typeof workspace?.path === 'string' ? workspace.path : null,
        folder: status,
        registered: true,
        sessionCount: members.length,
        activeCount,
        archivedCount,
        childCount: members.filter(row => row.isChild).length,
        recordedBytes: members.reduce((sum, row) => sum + (row.sizeBytes ?? 0), 0),
        recordedSizeKnown: members.every(row => row.sizeBytes !== null),
        sessionIds: members.map(row => row.id),
      }
    }))

    const orphanRows = sessionRows.filter(row => row.orphanWorkspace)
    return {
      capabilities: {
        presets: presets !== null,
        compositions: compositions !== null,
        revisions: sessionRows.some(row => row.revisionEvidence),
        workspaces: Boolean(registry),
        sessions: Boolean(persistence),
      },
      presets,
      defaultPresetId: presets?.find(row => row.isDefault)?.id ?? null,
      compositions,
      sessions: sessionRows,
      workspaces: workspaceRows,
      orphan: {
        sessionCount: orphanRows.length,
        activeCount: orphanRows.filter(row => (!row.isChild || row.orphanSubagent) && !row.archived).length,
        archivedCount: orphanRows.filter(row => !row.isChild && row.archived).length,
        childCount: orphanRows.filter(row => row.isChild).length,
        recordedBytes: orphanRows.reduce((sum, row) => sum + (row.sizeBytes ?? 0), 0),
        recordedSizeKnown: orphanRows.every(row => row.sizeBytes !== null),
        sessionIds: orphanRows.map(row => row.id),
      },
      rosterAvailable,
    }
  }
}
