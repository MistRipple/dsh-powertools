import { constants } from 'node:fs'
import { copyFile, link, lstat, mkdir, mkdtemp, open, readdir, realpath, rename, rm, rmdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { RequestError, requireValue } from './errors.js'
import { inside, readOpenFlags, statOrMissing } from './platform.js'

export const allowedArtifactFile = /^(?:session(?:\.v\d+)?\.jsonl(?:\.zstd?)?|session\.lock|[\w.-]+\.jsonl(?:\.zstd?)?)$/i
const batchName = /^deleted-[a-zA-Z0-9]{6}$/
const recoveryName = 'powertools-session-recovery'
const manifestName = 'manifest.json'
const manifestLimit = 16 * 1024 * 1024
const invalidBackup = '备份清单或会话文件不完整，已保留备份目录供检查。'
const isAbsolute = value => typeof value === 'string' && !value.includes('\0') && path.isAbsolute(value)
const isNormalized = value => isAbsolute(value) && path.resolve(value) === value
const samePath = (a, b) => path.relative(a, b) === ''
const overlaps = (a, b) => samePath(a, b) || inside(a, b) || inside(b, a)

function privateEntry(stats) {
  return !stats.isSymbolicLink() && (typeof process.getuid !== 'function'
    || (stats.uid === process.getuid() && (stats.mode & 0o022) === 0))
}

async function recoveryRoot(ctx, create = false) {
  const profile = ctx.profileContext?.dir
  requireValue(isAbsolute(profile), '无法定位 Profile 可恢复目录。', 503)
  const root = path.join(await realpath(profile), recoveryName)
  if (create) await mkdir(root, { mode: 0o700 }).catch(error => { if (error.code !== 'EEXIST') throw error })
  const info = await statOrMissing(root)
  if (!info) return undefined
  requireValue(info.isDirectory() && privateEntry(info), '回收目录的类型、权限或所有者不安全。', 409)
  return root
}

async function checkedBatch(root, id) {
  requireValue(typeof id === 'string' && batchName.test(id), '回收批次 ID 无效。')
  requireValue(root, '回收批次不存在，请刷新列表。', 404)
  const dir = path.join(root, id)
  const stats = await statOrMissing(dir)
  requireValue(stats, '回收批次不存在，请刷新列表。', 404)
  requireValue(stats.isDirectory() && privateEntry(stats), '回收批次目录的类型、权限或所有者不安全。', 409)
  return dir
}

// Mirrors the two reviewed JSONL backends' per-session directory encoding.
function encodedSessionId(id) {
  if (id === '.') return '~002E'
  if (id === '..') return '~002E~002E'
  return id.replace(/[^A-Za-z0-9._-]/g, char => `~${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`)
}

async function storageRoot(ctx, required) {
  const config = ctx.sessionPersistence?.config
  if (!isAbsolute(config?.root)) {
    requireValue(!required, '当前 DSH 配置未提供可验证的 JSONL 存储根目录。', 409)
    return undefined
  }
  const configured = path.resolve(config.root)
  const real = await realpath(configured).catch(error => {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw new RequestError('原会话存储根目录已不存在。', 409)
    throw error
  })
  requireValue((await lstat(real)).isDirectory(), '原会话存储根目录已不存在。', 409)
  return { configured, real, compression: config.compression }
}

async function originalDirectory(item, storage, forbiddenPaths) {
  const source = item.sourceDir
  requireValue(isNormalized(source) && path.basename(source) === encodedSessionId(item.id), invalidBackup, 409)
  let resolved = source
  if (storage) {
    const anchor = [storage.configured, storage.real].find(root => inside(root, source))
    requireValue(anchor, `会话 ${item.id} 的原位置已不在当前 JSONL 存储中。`, 409)
    const parts = path.relative(anchor, source).split(path.sep)
    requireValue(parts.length === 2, `会话 ${item.id} 的原位置不符合 JSONL 存储结构。`, 409)
    resolved = path.join(storage.real, ...parts)
  }
  const parent = path.dirname(resolved)
  const parentInfo = await statOrMissing(parent)
  requireValue(parentInfo?.isDirectory() && !parentInfo.isSymbolicLink(), `会话 ${item.id} 的原存储目录不存在或是符号链接。`, 409)
  const canonicalParent = await realpath(parent)
  if (storage) requireValue(samePath(parent, canonicalParent), `会话 ${item.id} 的原存储路径经过符号链接。`, 409)
  resolved = path.join(canonicalParent, path.basename(resolved))
  requireValue(!forbiddenPaths.some(folder => overlaps(folder, resolved)), '会话位置与工作区或回收目录重叠。', 409)
  return resolved
}

async function protectedPaths(ctx, root) {
  const paths = [root]
  for (const workspace of ctx.workspaceRegistry?.list?.() ?? []) {
    if (!isAbsolute(workspace.path)) continue
    paths.push(path.resolve(workspace.path))
    const canonical = await realpath(workspace.path).catch(() => undefined)
    if (canonical) paths.push(canonical)
  }
  return paths
}

async function readManifest(dir) {
  const file = path.join(dir, manifestName)
  const info = await statOrMissing(file)
  requireValue(info?.isFile() && privateEntry(info) && info.size <= manifestLimit, invalidBackup, 409)
  const handle = await open(file, readOpenFlags())
  let payload
  try {
    const opened = await handle.stat()
    requireValue(opened.isFile() && opened.dev === info.dev && opened.ino === info.ino && opened.size <= manifestLimit, invalidBackup, 409)
    const bytes = Buffer.alloc(opened.size + 1)
    let offset = 0
    while (offset < bytes.length) {
      const { bytesRead } = await handle.read(bytes, offset, bytes.length - offset, offset)
      if (bytesRead === 0) break
      offset += bytesRead
    }
    requireValue(offset === opened.size, invalidBackup, 409)
    try { payload = JSON.parse(bytes.subarray(0, offset).toString('utf8')) } catch { throw new RequestError(invalidBackup, 409) }
  } finally {
    await handle.close()
  }
  requireValue(payload && (payload.version === undefined || payload.version === 1)
    && Number.isSafeInteger(payload.deletedAt) && payload.deletedAt >= 0
    && Array.isArray(payload.items), invalidBackup, 409)
  const { items } = payload
  const byId = new Map()
  const backups = new Set()
  const destinations = new Set()
  for (const item of items) {
    requireValue(item && typeof item.id === 'string' && item.id.length > 0 && typeof item.isSubagent === 'boolean'
      && (item.parentSessionId === null || typeof item.parentSessionId === 'string')
      && isNormalized(item.sourceDir) && isNormalized(item.recoveredDir), invalidBackup, 409)
    const name = path.basename(item.recoveredDir)
    const suffix = `-${path.basename(item.sourceDir)}`
    const oldBatch = path.dirname(item.recoveredDir)
    requireValue(name.endsWith(suffix) && /^\d{2,}$/.test(name.slice(0, -suffix.length))
      && path.basename(oldBatch) === path.basename(dir)
      && path.basename(path.dirname(oldBatch)) === recoveryName
      && !backups.has(name) && !destinations.has(item.sourceDir) && !byId.has(item.id), invalidBackup, 409)
    byId.set(item.id, item)
    backups.add(name)
    destinations.add(item.sourceDir)
  }
  const children = new Map()
  for (const item of items) {
    if (!item.isSubagent || !byId.has(item.parentSessionId)) continue
    const siblings = children.get(item.parentSessionId) ?? []
    siblings.push(item)
    children.set(item.parentSessionId, siblings)
  }
  const rootIds = new Set(items.filter(item => !item.isSubagent || !byId.has(item.parentSessionId)).map(item => item.id))
  const requested = Array.isArray(payload.rootSessionIds) ? payload.rootSessionIds : [payload.rootSessionId]
  const rootSessionIds = [...new Set([...requested.filter(id => rootIds.has(id)), ...rootIds])]
  const reachable = [...rootSessionIds]
  for (let i = 0; i < reachable.length; i++) {
    for (const child of children.get(reachable[i]) ?? []) reachable.push(child.id)
  }
  requireValue(reachable.length === items.length, invalidBackup, 409)
  return { payload, children, rootSessionIds }
}

async function writeManifest(dir, payload) {
  const temporary = path.join(dir, `.manifest-${randomUUID()}`)
  try {
    const contents = JSON.stringify(payload, null, 2) + '\n'
    requireValue(Buffer.byteLength(contents) <= manifestLimit, '回收清单过大。', 409)
    await writeFile(temporary, contents, { flag: 'wx', mode: 0o600, flush: true })
    await rename(temporary, path.join(dir, manifestName))
  } finally {
    await unlink(temporary).catch(() => {})
  }
}

async function sessionFiles(dir, primary, compression, privateBackup = false) {
  const existing = await statOrMissing(dir)
  requireValue(existing?.isDirectory() && !existing.isSymbolicLink() && (!privateBackup || privateEntry(existing)), invalidBackup, 409)
  const entries = await readdir(dir, { withFileTypes: true })
  requireValue(entries.every(entry => entry.isFile() && allowedArtifactFile.test(entry.name)), invalidBackup, 409)
  const names = entries.map(entry => entry.name)
  const logs = names.filter(name => name.toLowerCase().includes('.jsonl'))
  requireValue(logs.length > 0 && (primary === undefined || logs.includes(primary)), invalidBackup, 409)
  if (compression === 'none' || compression === 'zstd') {
    requireValue(logs.every(name => name.endsWith(compression === 'zstd' ? '.jsonl.zstd' : '.jsonl')), '备份的日志编码与当前 JSONL 存储配置不兼容。', 409)
  }
  // Publish the authoritative generation after the other files when it is known.
  return names.filter(name => name !== primary).concat(primary === undefined ? [] : [primary])
}

async function copyFiles(source, destination, names) {
  await mkdir(destination, { mode: 0o700 })
  for (const name of names) {
    const input = path.join(source, name)
    const output = path.join(destination, name)
    const before = await lstat(input)
    requireValue(before.isFile() && !before.isSymbolicLink(), invalidBackup, 409)
    await copyFile(input, output, constants.COPYFILE_EXCL)
    requireValue(sameFile(await statOrMissing(input), before), '复制期间会话文件发生变化，请重试。', 409)
    const handle = await open(output, process.platform === 'win32' ? 'r+' : 'r')
    try { await handle.sync() } finally { await handle.close() }
  }
}

function sameFile(a, b) {
  return a && a.dev === b.dev && a.ino === b.ino && a.size === b.size && a.mtimeMs === b.mtimeMs
}

async function rollbackPublished(destination, mutation) {
  if (!mutation.directory) return true
  try {
    const dirInfo = await lstat(destination)
    if (!dirInfo.isDirectory() || dirInfo.dev !== mutation.directory.dev || dirInfo.ino !== mutation.directory.ino) return false
    for (const [file, identity] of mutation.files) {
      if (!sameFile(await statOrMissing(file), identity)) return false
    }
    if ((await readdir(destination)).length !== mutation.files.length) return false
    for (const [file] of mutation.files.reverse()) await unlink(file)
    await rmdir(destination)
    return true
  } catch {
    return false
  }
}

// An exclusive reservation and exclusive hard links protect both empty
// directories and existing files while publishing already-complete staged data.
async function publishDirectory(staged, destination, names, mutation) {
  await mkdir(destination, { mode: 0o700 })
  mutation.directory = await lstat(destination)
  for (const name of names) {
    const source = path.join(staged, name)
    const file = path.join(destination, name)
    const identity = await lstat(source)
    await link(source, file)
    mutation.files.push([file, identity])
  }
}

async function removePrivate(dir) {
  if (dir) await rm(dir, { recursive: true, force: true }).catch(() => {})
}

export async function backupDeletedSessions(ctx, validated, requestedIds, singleRootId, signal) {
  const root = await recoveryRoot(ctx, true)
  const storage = await storageRoot(ctx, false)
  const forbidden = await protectedPaths(ctx, root)
  const batchDir = await mkdtemp(path.join(root, 'deleted-'))
  const batchId = path.basename(batchDir)
  const padWidth = Math.max(2, String(validated.length).length)
  const entries = []
  const payload = {
    version: 1, state: 'deleting', deletedAt: Date.now(),
    ...(singleRootId ? { rootSessionId: singleRootId } : {}), rootSessionIds: requestedIds, items: [],
  }
  try {
    const query = typeof ctx.get === 'function' ? ctx.get('sessionQuery') : ctx.sessionQuery
    const titles = typeof query?.readTitleSnapshots === 'function'
      ? await query.readTitleSnapshots(requestedIds, signal).catch(() => []) : []
    const titleById = new Map(titles.filter(result => result.status === 'fulfilled').map(result => [result.sessionId, result.value.title?.title]))
    const seen = new Set()
    for (const [index, { target, dir, file }] of validated.entries()) {
      signal.throwIfAborted()
      const item = {
        id: target.id, isSubagent: target.isSubagent, parentSessionId: target.parentSessionId,
        sourceDir: dir, fileName: path.basename(file),
        recoveredDir: path.join(batchDir, `${String(index + 1).padStart(padWidth, '0')}-${path.basename(dir)}`),
        cwd: target.cwd, title: titleById.get(target.id), archived: target.archived,
        pinned: target.pinned, pinnedRank: target.pinnedRank,
        workspaceIds: target.workspaces.map(workspace => workspace.workspaceId).filter(id => typeof id === 'string'),
      }
      const source = await originalDirectory(item, storage, forbidden)
      requireValue(!seen.has(source), '多个会话指向同一个存储目录。', 409)
      seen.add(source)
      const names = await sessionFiles(source, item.fileName, storage?.compression)
      item.sourceDir = source
      entries.push({ item, names, original: [] })
      payload.items.push(item)
    }
    await writeManifest(batchDir, payload)
    for (const entry of entries) {
      signal.throwIfAborted()
      const { item, names } = entry
      for (const name of names) entry.original.push([name, await lstat(path.join(item.sourceDir, name))])
      await copyFiles(item.sourceDir, item.recoveredDir, names)
    }
    for (const entry of entries) {
      signal.throwIfAborted()
      const { item } = entry
      const current = await sessionFiles(item.sourceDir, item.fileName, storage?.compression)
      requireValue(current.length === entry.original.length, '删除期间会话文件发生变化，请重试。', 409)
      for (const [name, identity] of entry.original) {
        requireValue(sameFile(await statOrMissing(path.join(item.sourceDir, name)), identity), '删除期间会话文件发生变化，请重试。', 409)
      }
      entry.stageDir = await mkdtemp(path.join(path.dirname(item.sourceDir), '.powertools-delete-'))
      entry.staged = path.join(entry.stageDir, 'session')
      await rename(item.sourceDir, entry.staged)
      entry.moved = true
    }
    await writeManifest(batchDir, { ...payload, state: 'ready' })
  } catch (error) {
    const unresolved = []
    for (const entry of [...entries].reverse()) {
      if (entry.moved) {
        const mutation = { files: [] }
        try {
          await publishDirectory(entry.staged, entry.item.sourceDir, entry.names, mutation)
        } catch {
          await rollbackPublished(entry.item.sourceDir, mutation)
          unresolved.push(entry.item)
          // Preserve the staged original as well as its recovery copy.
          continue
        }
      }
      await removePrivate(entry.stageDir)
    }
    if (unresolved.length === 0) {
      await removePrivate(batchDir)
      throw error
    }
    try {
      await writeManifest(batchDir, { ...payload, state: 'ready', items: unresolved.reverse() })
      for (const entry of entries) {
        if (!unresolved.includes(entry.item)) await removePrivate(entry.item.recoveredDir)
      }
    } catch {
      // The original journal and all backup directories remain available.
    }
    throw new RequestError(`删除中断，部分会话未能自动移回。备份已保留于回收批次 ${batchId}。`, 409)
  }
  for (const entry of entries) await removePrivate(entry.stageDir)
  return { batchDir, batchId, moved: payload.items }
}

function publicItem(item) {
  return {
    id: item.id, isSubagent: item.isSubagent, parentSessionId: item.parentSessionId,
    ...(typeof item.title === 'string' && item.title ? { title: item.title } : {}),
    ...(typeof item.cwd === 'string' && item.cwd ? { cwd: item.cwd } : {}),
  }
}

function checkReady(payload) {
  requireValue(payload.state === undefined || payload.state === 'ready', '删除批次尚未提交或上次删除已中断。备份目录已保留。', 409)
}

function selectGroup(items, children, rootSessionId) {
  const ids = new Set([rootSessionId])
  for (const id of ids) {
    for (const child of children.get(id) ?? []) ids.add(child.id)
  }
  return items.filter(item => ids.has(item.id))
}

async function prepareRestore(batch, entries, ctx, forbidden, signal, storage, activeIds) {
  const candidates = []
  const seen = new Set()
  for (const item of entries) {
    signal.throwIfAborted()
    const source = path.join(batch, path.basename(item.recoveredDir))
    const destination = await originalDirectory(item, storage, forbidden)
    requireValue(!seen.has(destination), '多个会话指向同一个存储目录。', 409)
    seen.add(destination)
    const names = await sessionFiles(source, item.fileName, storage.compression, true)
    if (activeIds) {
      requireValue(!activeIds.has(item.id) && !ctx.sessions?.get?.(item.id) && !ctx.agents?.get?.(item.id)
        && !await statOrMissing(destination), `会话 ${item.id} 已存在，无法恢复。备份已保留。`, 409)
    }
    candidates.push({ item, source, destination, names, mutation: { files: [] } })
  }
  return candidates
}

export async function listRecoveryBatches(ctx, signal) {
  const root = await recoveryRoot(ctx)
  if (!root) return { batches: [] }
  const batches = []
  for (const batchId of await readdir(root)) {
    signal.throwIfAborted()
    if (!batchName.test(batchId)) continue
    const row = { batchId, deletedAt: null, rootSessionIds: [], items: [] }
    try {
      const batch = await checkedBatch(root, batchId)
      const { payload, rootSessionIds, children } = await readManifest(batch)
      Object.assign(row, { deletedAt: payload.deletedAt, rootSessionIds, items: payload.items.map(publicItem) })
      checkReady(payload)
      if (payload.items.length === 0) continue
      requireValue(!await statOrMissing(path.join(batch, '.restore-lock')), '该批次正在恢复，或上次恢复意外中断。备份目录已保留。', 409)
      const storage = await storageRoot(ctx, true)
      const activeIds = new Set((await ctx.sessionPersistence.list({ signal })).map(entry => entry.header?.id))
      const forbidden = await protectedPaths(ctx, root)
      const groups = []
      for (const rootSessionId of rootSessionIds) {
        const groupItems = selectGroup(payload.items, children, rootSessionId)
        const group = { rootSessionId, items: groupItems.map(publicItem) }
        try {
          await prepareRestore(batch, groupItems, ctx, forbidden, signal, storage, activeIds)
        } catch (error) {
          signal.throwIfAborted()
          group.restoreReason = error instanceof RequestError ? error.message : invalidBackup
        }
        groups.push(group)
      }
      const blocked = new Map(groups.filter(group => group.restoreReason).map(group => [group.rootSessionId, group.restoreReason]))
      if (blocked.size > 0) {
        row.batchRestoreReason = '该批次包含无法安全恢复的会话组。请检查各组诊断。'
        for (const item of row.items) {
          if (blocked.has(item.id)) item.restoreReason = blocked.get(item.id)
        }
      }
    } catch (error) {
      signal.throwIfAborted()
      row.restoreReason = error instanceof RequestError ? error.message : invalidBackup
    }
    batches.push(row)
  }
  batches.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0) || a.batchId.localeCompare(b.batchId))
  return { batches }
}

async function restoreMetadata(ctx, entries) {
  const warnings = []
  const registry = ctx.workspaceRegistry
  const pinned = []
  for (const { item } of entries) {
    const { id, archived, cwd, workspaceIds } = item
    const warn = message => warnings.push({ sessionId: id, message })
    if (!Array.isArray(workspaceIds)) continue
    for (const workspaceId of workspaceIds) {
      try {
        const workspace = registry?.get?.(workspaceId) ?? registry?.list?.().find(ws => (ws.id ?? ws.workspaceId) === workspaceId)
        requireValue(workspace, '原工作区已不存在。')
        if (workspace.sessionIds?.includes(id)) continue
        requireValue(isAbsolute(cwd) && isAbsolute(workspace.path)
          && samePath(await realpath(cwd), await realpath(workspace.path)), '原工作区路径与会话工作目录不匹配。')
        requireValue(typeof workspace.attachSession === 'function', '当前 DSH 版本不支持重新关联工作区会话。')
        await workspace.attachSession(id)
        requireValue(workspace.sessionIds?.includes(id), '工作区会话关联尚未同步，请重启 DSH。')
      } catch (error) {
        warn(error instanceof RequestError ? error.message : '工作区关联未恢复。')
      }
    }
    if (archived === true) {
      try { await registry.archiveSession(id) } catch { warn('归档状态未恢复。') }
    } else if (item.pinned === true) {
      pinned.push(item)
    }
  }
  pinned.sort((a, b) => (b.pinnedRank ?? -1) - (a.pinnedRank ?? -1))
  for (const { id } of pinned) {
    try { await registry.pinSession(id) } catch { warnings.push({ sessionId: id, message: '置顶状态未恢复。' }) }
  }
  return warnings
}

export async function restoreRecoveryBatch(ctx, body, signal) {
  const { batchId } = body
  let sessionId
  if (body.action === 'restore') {
    sessionId = requireValue(typeof body.sessionId === 'string' && body.sessionId, '请指定要恢复的会话 ID。')
    requireValue(body.confirm === sessionId, '请确认要恢复的目标会话。', 409)
  } else {
    requireValue(body.confirm === true, '请确认恢复整个删除批次。', 409)
  }
  const root = await recoveryRoot(ctx)
  const batch = await checkedBatch(root, batchId)
  const lock = path.join(batch, '.restore-lock')
  try { await mkdir(lock, { mode: 0o700 }) } catch (error) {
    if (error.code === 'EEXIST') throw new RequestError('该批次正在恢复，或上次恢复意外中断。备份目录已保留。', 409)
    throw error
  }
  let canRemoveBatch = false
  try {
    const { payload, rootSessionIds, children } = await readManifest(batch)
    checkReady(payload)
    let entries = payload.items
    if (sessionId !== undefined) {
      requireValue(rootSessionIds.includes(sessionId), '指定会话不在该批次的可恢复会话组中。', 404)
      const selected = new Set([sessionId])
      for (const id of selected) {
        for (const child of children.get(id) ?? []) selected.add(child.id)
      }
      entries = entries.filter(item => selected.has(item.id))
    }
    requireValue(entries.length > 0, '该批次已没有待恢复的会话。', 404)
    const storage = await storageRoot(ctx, true)
    const idsInUse = new Set((await ctx.sessionPersistence.list({ signal })).map(entry => entry.header?.id))
    const forbidden = await protectedPaths(ctx, root)
    const candidates = await prepareRestore(batch, entries, ctx, forbidden, signal, storage, idsInUse)
    const restoredIds = new Set(entries.map(item => item.id))
    const remaining = payload.items.filter(item => !restoredIds.has(item.id))
    try {
      for (const candidate of candidates) {
        signal.throwIfAborted()
        candidate.stageDir = await mkdtemp(path.join(path.dirname(candidate.destination), '.powertools-restore-'))
        candidate.staged = path.join(candidate.stageDir, 'session')
        await copyFiles(candidate.source, candidate.staged, candidate.names)
      }
      const currentIds = new Set((await ctx.sessionPersistence.list({ signal })).map(entry => entry.header?.id))
      for (const candidate of candidates) {
        signal.throwIfAborted()
        requireValue(!currentIds.has(candidate.item.id) && !ctx.sessions?.get?.(candidate.item.id) && !ctx.agents?.get?.(candidate.item.id),
          `会话 ${candidate.item.id} 已存在，无法恢复。备份已保留。`, 409)
        requireValue(samePath(path.dirname(candidate.destination), await realpath(path.dirname(candidate.destination))),
          `会话 ${candidate.item.id} 的原存储路径经过符号链接。`, 409)
        await publishDirectory(candidate.staged, candidate.destination, candidate.names, candidate.mutation)
      }
      if (typeof ctx.sessionPersistence.stat === 'function') {
        for (const { item, destination } of candidates) {
          const snapshot = await ctx.sessionPersistence.stat(item.id, { signal })
          const log = snapshot?.location?.path
          requireValue(snapshot?.location?.kind === 'jsonl' && isAbsolute(log)
            && samePath(path.dirname(await realpath(log)), destination),
          `DSH 无法识别恢复后的会话 ${item.id}，备份已保留。`, 409)
        }
      }
      signal.throwIfAborted()
      await writeManifest(batch, { ...payload, rootSessionIds, items: remaining })
    } catch (error) {
      let rolledBack = true
      for (const candidate of [...candidates].reverse()) {
        if (!await rollbackPublished(candidate.destination, candidate.mutation)) rolledBack = false
      }
      if (!rolledBack) throw new RequestError('恢复中断，部分目标未能自动回滚。备份已保留，请检查原存储位置后重试。', 409)
      if (error.code === 'EEXIST') throw new RequestError('会话原位置已有文件或目录。备份已保留。', 409)
      throw error
    } finally {
      for (const candidate of candidates) await removePrivate(candidate.stageDir)
    }
    for (const candidate of candidates) await removePrivate(candidate.source)
    canRemoveBatch = remaining.length === 0
    const metadataWarnings = await restoreMetadata(ctx, candidates)
    return { batchId, restoredIds: [...restoredIds], remainingCount: remaining.length, metadataWarnings }
  } finally {
    if (canRemoveBatch) {
      const contents = await readdir(batch).catch(() => [])
      if (contents.length === 2 && contents.includes(manifestName) && contents.includes('.restore-lock')) {
        await unlink(path.join(batch, manifestName)).catch(() => {})
      }
    }
    await rmdir(lock).catch(() => {})
    if (canRemoveBatch) await rmdir(batch).catch(() => {})
  }
}
