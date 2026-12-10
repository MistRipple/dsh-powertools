import { AsyncLocalStorage } from 'node:async_hooks'
import { createHash, randomUUID } from 'node:crypto'
import { lstat, mkdir, open, readdir, readlink, realpath, rename, rm, rmdir, stat, symlink, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'
import { RequestError, requireValue } from './errors.js'
import { inside, readOpenFlags, statOrMissing } from './platform.js'

const maxListEntries = 500
const maxSearchResults = 150
const maxSearchVisited = 15_000
const maxSearchDepth = 12
const ignoredSearchDirs = new Set(['.git', 'node_modules', '.next', '.nuxt', 'dist', 'build', 'target', '.venv', '__pycache__', '.turbo', '.cache'])

function absoluteDirectory(value) {
  if (typeof value !== 'string' || value.includes('\0') || !path.isAbsolute(value)) return false
  const root = path.parse(value).root
  return process.platform !== 'win32' || (root !== '\\' && root !== '/')
}

function folderBaseName(directory) {
  const trimmed = directory.replace(/[/\\]+$/, '')
  return path.basename(trimmed) || trimmed
}

function sanitizeLinkSegment(value) {
  const cleaned = value.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').trim().replace(/^\.+$/, 'folder')
  return cleaned || 'folder'
}

export function buildLinkNames(directories) {
  const baseCounts = new Map()
  for (const dir of directories) {
    const base = sanitizeLinkSegment(folderBaseName(dir))
    baseCounts.set(base, (baseCounts.get(base) ?? 0) + 1)
  }
  const used = new Set()
  return directories.map(dir => {
    const base = sanitizeLinkSegment(folderBaseName(dir))
    let candidate = base
    if ((baseCounts.get(base) ?? 0) > 1) {
      const parent = sanitizeLinkSegment(folderBaseName(path.dirname(dir)))
      if (parent && parent !== base) candidate = `${base} (${parent})`
    }
    let finalName = candidate
    let suffix = 2
    while (used.has(finalName.toLowerCase())) {
      finalName = `${candidate} (${suffix++})`
    }
    used.add(finalName.toLowerCase())
    return { name: finalName, path: dir }
  })
}

async function resolveDirectory(directory) {
  const resolved = await realpath(directory)
  return (await stat(resolved)).isDirectory() ? resolved : undefined
}

async function selectedDirectory(directory) {
  requireValue(absoluteDirectory(directory), '请选择有效的绝对文件夹路径。')
  try {
    return requireValue(await resolveDirectory(directory), '选中的路径不是文件夹。')
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) {
      throw new RequestError('选中的文件夹已不存在或无法解析，请重新选择。', 409)
    }
    if (['EACCES', 'EPERM'].includes(error.code)) throw new RequestError('无法访问选中的文件夹。', 403)
    throw error
  }
}

function rootIdOf(directory) {
  return createHash('sha256').update(directory).digest('hex').slice(0, 16)
}

function describe(workspace, project) {
  const container = project?.kind === 'container'
  const paths = container ? [...project.paths] : [workspace.path, ...(project?.extras ?? [])]
  const value = {
    workspaceId: workspace.id,
    name: workspace.title,
    managed: container,
    primaryPath: container ? null : workspace.path,
    paths,
    writable: project?.writable ?? (container ? true : false),
  }
  const revision = createHash('sha256').update(JSON.stringify(value)).digest('hex')
  return { ...value, revision }
}

async function readProjects(file, selfReferences) {
  try {
    requireValue((await lstat(file)).isFile(), '项目文件夹配置无效。', 502)
    const handle = await open(file, readOpenFlags())
    try {
      const info = await handle.stat()
      requireValue(info.isFile() && info.nlink === 1, '项目文件夹配置无效。', 502)
      const value = JSON.parse(await handle.readFile('utf8'))
      requireValue((value?.version === 1 || value?.version === 2) && Array.isArray(value.projects), '项目文件夹配置无效。', 502)
      const projects = new Map()
      for (const raw of value.projects) {
        if (!raw || typeof raw !== 'object') throw new RequestError('项目文件夹配置无效。', 502)
        if (raw.kind === 'container') {
          const { workspaceId, anchorPath, paths, writable } = raw
          requireValue(
            typeof workspaceId === 'string' && workspaceId && !projects.has(workspaceId)
            && absoluteDirectory(anchorPath) && Array.isArray(paths)
            && paths.every(absoluteDirectory)
            && new Set(paths).size === paths.length && typeof writable === 'boolean',
            '项目文件夹配置无效。',
            502,
          )
          // Older editors could save the physical container as one of its own sources.
          // Keep even a source-less container editable without publishing a grant for its cwd.
          const sources = paths.filter(directory => path.relative(anchorPath, directory) !== '')
          if (sources.length !== paths.length) selfReferences?.set(workspaceId, paths)
          projects.set(workspaceId, { workspaceId, kind: 'container', anchorPath, paths: sources, writable })
        } else {
          const { workspaceId, primaryPath, extras, writable } = raw
          requireValue(
            typeof workspaceId === 'string' && workspaceId && !projects.has(workspaceId)
            && absoluteDirectory(primaryPath) && Array.isArray(extras)
            && extras.every(directory => absoluteDirectory(directory) && directory !== primaryPath)
            && new Set(extras).size === extras.length && typeof writable === 'boolean',
            '项目文件夹配置无效。',
            502,
          )
          projects.set(workspaceId, { workspaceId, kind: 'native', primaryPath, extras, writable })
        }
      }
      return projects
    } finally { await handle.close() }
  } catch (error) {
    if (error.code === 'ENOENT') return new Map()
    if (error instanceof RequestError) throw error
    throw new RequestError('无法读取项目文件夹配置。', 502)
  }
}

export async function readWorkspaceProjectPaths(profileDir, workspace) {
  if (!absoluteDirectory(profileDir) || !workspace?.id || !workspace?.path) return null
  const saved = await readProjects(path.join(profileDir, 'powertools-projects.json')).catch(() => new Map())
  const project = saved.get(workspace.id)
  if (!project) return null
  if (project.kind === 'container') {
    return workspace.path === project.anchorPath ? buildLinkNames(project.paths) : null
  }
  if (workspace.path === project.primaryPath && project.extras.length > 0) {
    return buildLinkNames([workspace.path, ...project.extras])
  }
  return null
}

async function writeProjects(file, projects) {
  const temporary = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, JSON.stringify({ version: 2, projects: [...projects.values()] }) + '\n', { flag: 'wx', mode: 0o600 })
    await rename(temporary, file)
  } finally { await rm(temporary, { force: true }).catch(() => {}) }
}

async function writableDirectories(project) {
  if (!project.writable) return []
  const candidates = project.kind === 'container' ? project.paths : project.extras
  const directories = []
  for (const directory of candidates) {
    // A grant stored for a physical path must never follow a replacement symlink.
    if (await resolveDirectory(directory).catch(() => undefined) === directory) directories.push(directory)
  }
  return directories
}

const linkType = process.platform === 'win32' ? 'junction' : 'dir'

async function checkedContainerRoot(containerRoot) {
  const root = path.join(await realpath(path.dirname(containerRoot)), path.basename(containerRoot))
  await mkdir(root, { recursive: true, mode: 0o700 })
  requireValue((await lstat(root)).isDirectory(), '项目容器目录不是有效的本地目录。', 409)
  return root
}

async function checkedAnchor(containerRoot, anchorPath) {
  const root = await checkedContainerRoot(containerRoot)
  requireValue(path.dirname(anchorPath) === root, '项目容器目录超出安全范围。', 409)
  await mkdir(anchorPath, { recursive: true, mode: 0o700 })
  requireValue((await lstat(anchorPath)).isDirectory() && await realpath(anchorPath) === anchorPath,
    '项目容器目录不是有效的本地目录。', 409)
}

async function pointsTo(file, target) {
  if (!target || !(await statOrMissing(file))?.isSymbolicLink()) return false
  const actual = path.resolve(path.dirname(file), await readlink(file))
  return path.relative(path.toNamespacedPath(actual), path.toNamespacedPath(target)) === ''
}

async function addLink(file, target) {
  try { await symlink(target, file, linkType) }
  catch (error) {
    if (error.code === 'EEXIST') throw new RequestError(`项目容器中已存在同名条目：${path.basename(file)}。`, 409)
    throw error
  }
}

// Only these mutations belong to this request. A rollback must also preserve anything
// the user created or replaced while the project configuration was being saved.
async function undoLinks(anchorPath, changes) {
  if (!changes.length || await realpath(anchorPath).catch(() => undefined) !== anchorPath) return
  const errors = []
  for (const { file, target, created } of changes.reverse()) {
    try {
      if (created) {
        if (await pointsTo(file, target)) await unlink(file)
      } else if (!await statOrMissing(file)) {
        await addLink(file, target)
      }
    } catch (error) { errors.push(error) }
  }
  if (errors.length) throw new AggregateError(errors, '无法恢复全部项目链接。')
}

async function syncContainerLinks(containerRoot, anchorPath, previous, directories, changes, refresh = false) {
  await checkedAnchor(containerRoot, anchorPath)
  const old = new Map(buildLinkNames(previous).map(item => [item.name, item.path]))
  const desired = new Map(buildLinkNames(directories).map(item => [item.name, item.path]))
  for (const [name, target] of old) {
    if (desired.get(name) === target) continue
    const file = path.join(anchorPath, name)
    if (await pointsTo(file, target)) {
      await unlink(file)
      changes.push({ file, target, created: false })
    }
  }
  for (const [name, target] of desired) {
    const file = path.join(anchorPath, name)
    if (old.get(name) === target && await pointsTo(file, target)) continue
    // On startup a replaced entry belongs to the user. Refresh other missing links.
    if (refresh && await statOrMissing(file)) continue
    await addLink(file, target)
    changes.push({ file, target, created: true })
  }
}

async function verifySubpath(rootPath, relativePath = '') {
  const realRoot = await realpath(rootPath)
  const rel = typeof relativePath === 'string' ? relativePath.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') : ''
  const target = rel ? path.resolve(realRoot, rel) : realRoot
  if (target !== realRoot && !inside(realRoot, target)) {
    throw new RequestError('目录路径超出当前工程范围。', 403)
  }
  let resolvedTarget
  try {
    resolvedTarget = await realpath(target)
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) throw new RequestError('目标目录不存在或已移动。', 404)
    if (['EACCES', 'EPERM'].includes(error.code)) throw new RequestError('没有权限访问该目录。', 403)
    throw error
  }
  if (resolvedTarget !== realRoot && !inside(realRoot, resolvedTarget)) {
    throw new RequestError('目录路径指向工程外部，已拒绝访问。', 403)
  }
  return { realRoot, target: resolvedTarget, relativePath: path.relative(realRoot, resolvedTarget).split(path.sep).join('/') }
}

async function listDirectoryEntries(rootPath, relativePath, showHidden = false) {
  const { realRoot, target, relativePath: normalizedRel } = await verifySubpath(rootPath, relativePath)
  const targetStat = await stat(target)
  requireValue(targetStat.isDirectory(), '目标路径不是文件夹。', 400)
  const raw = await readdir(target, { withFileTypes: true })
  const items = []
  for (const entry of raw) {
    const hidden = entry.name.startsWith('.')
    if (hidden && !showHidden) continue
    const full = path.join(target, entry.name)
    let kind = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : entry.isSymbolicLink() ? 'symlink' : null
    if (!kind) continue
    let size
    if (kind === 'symlink') {
      const targetInfo = await stat(full).catch(() => undefined)
      if (!targetInfo) continue
      const realFull = await realpath(full).catch(() => undefined)
      if (!realFull || (realFull !== realRoot && !inside(realRoot, realFull))) continue
      kind = targetInfo.isDirectory() ? 'directory' : targetInfo.isFile() ? 'file' : null
      if (!kind) continue
      if (kind === 'file') size = targetInfo.size
    } else if (kind === 'file') {
      size = (await lstat(full).catch(() => undefined))?.size
    }
    const relPath = path.relative(realRoot, full).split(path.sep).join('/')
    items.push({ name: entry.name, path: full, relativePath: relPath, kind, hidden, size })
  }
  items.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  })
  return {
    rootPath: realRoot,
    path: target,
    relativePath: normalizedRel,
    entries: items.slice(0, maxListEntries),
    truncated: items.length > maxListEntries,
  }
}

function buildPathCrumbs(directory) {
  const root = path.parse(directory).root
  const remainder = directory.slice(root.length)
  const segments = remainder.split(/[\\/]+/).filter(Boolean)
  const crumbs = [{ name: root.replace(/[\\/]+$/, '') || root, path: root }]
  let current = root
  for (const segment of segments) {
    current = path.join(current, segment)
    crumbs.push({ name: segment, path: current })
  }
  return crumbs
}

async function browseDirectories(rawPath, showHidden = false) {
  const home = homedir()
  const trimmed = typeof rawPath === 'string' ? rawPath.trim() : ''
  let candidate = home
  if (trimmed) {
    if (trimmed === '~') candidate = home
    else if (/^~[/\\]/.test(trimmed)) candidate = path.join(home, trimmed.slice(2))
    else {
      requireValue(absoluteDirectory(trimmed), '请输入完整的绝对路径（例如 /Users/... 或 ~/...）。')
      candidate = trimmed
    }
  }
  let resolved
  try {
    resolved = await realpath(candidate)
    const info = await stat(resolved)
    requireValue(info.isDirectory(), '输入路径不是文件夹。')
  } catch (error) {
    if (error instanceof RequestError) throw error
    if (['ENOENT', 'ENOTDIR', 'ELOOP'].includes(error.code)) throw new RequestError('目录不存在或无法解析。', 404)
    if (['EACCES', 'EPERM'].includes(error.code)) throw new RequestError('没有权限访问该目录。', 403)
    throw error
  }
  let rawEntries
  try {
    rawEntries = await readdir(resolved, { withFileTypes: true })
  } catch (error) {
    if (['EACCES', 'EPERM'].includes(error.code)) throw new RequestError('没有权限读取该目录内容。', 403)
    throw error
  }
  const entries = []
  for (const entry of rawEntries) {
    const hidden = entry.name.startsWith('.')
    if (hidden && !showHidden) continue
    const full = path.join(resolved, entry.name)
    let entryPath = full
    if (entry.isSymbolicLink()) {
      const targetInfo = await stat(full).catch(() => undefined)
      if (!targetInfo?.isDirectory()) continue
      entryPath = await realpath(full).catch(() => undefined)
      if (!entryPath) continue
    } else if (!entry.isDirectory()) {
      continue
    }
    entries.push({ name: entry.name, path: entryPath, hidden })
  }
  entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
  const crumbs = buildPathCrumbs(resolved)
  return {
    path: resolved,
    parent: crumbs.length > 1 ? crumbs.at(-2).path : null,
    crumbs,
    entries: entries.slice(0, maxListEntries),
    truncated: entries.length > maxListEntries,
  }
}

async function searchAcrossRoots(roots, query, showHidden, signal) {
  const needle = query.toLowerCase()
  const results = []
  let visited = 0
  let truncated = false

  for (const root of roots) {
    if (root.missing || results.length >= maxSearchResults || visited >= maxSearchVisited) break
    let realRoot
    try { realRoot = await realpath(root.path) } catch { continue }
    const queue = [{ dir: realRoot, depth: 0 }]
    while (queue.length > 0) {
      signal?.throwIfAborted()
      if (results.length >= maxSearchResults || visited >= maxSearchVisited) {
        truncated = true
        break
      }
      const { dir, depth } = queue.shift()
      let entries
      try { entries = await readdir(dir, { withFileTypes: true }) } catch { continue }
      for (const entry of entries) {
        visited++
        if (visited > maxSearchVisited) { truncated = true; break }
        const hidden = entry.name.startsWith('.')
        if (hidden && !showHidden) continue
        if (entry.isDirectory() && ignoredSearchDirs.has(entry.name)) continue
        const full = path.join(dir, entry.name)
        const rel = path.relative(realRoot, full).split(path.sep).join('/')
        const isDir = entry.isDirectory()
        const isFile = entry.isFile()
        if (!isDir && !isFile) continue
        if (rel.toLowerCase().includes(needle)) {
          results.push({
            rootId: root.id,
            rootName: root.name,
            name: entry.name,
            path: full,
            relativePath: rel,
            kind: isDir ? 'directory' : 'file',
          })
          if (results.length >= maxSearchResults) { truncated = true; break }
        }
        if (isDir && depth < maxSearchDepth) {
          queue.push({ dir: full, depth: depth + 1 })
        }
      }
    }
  }

  results.sort((a, b) => {
    const aName = a.name.toLowerCase().includes(needle) ? 0 : 1
    const bName = b.name.toLowerCase().includes(needle) ? 0 : 1
    if (aName !== bName) return aName - bName
    if (a.kind !== b.kind) return a.kind === 'file' ? -1 : 1
    return a.relativePath.length - b.relativePath.length || a.relativePath.localeCompare(b.relativePath)
  })
  return { query, results, truncated }
}

export function projectOperations(ctx) {
  const registry = ctx.workspaceRegistry
  const canConfigure = absoluteDirectory(ctx.profileContext.dir)
    && typeof registry.create === 'function' && typeof registry.delete === 'function'
    && typeof ctx.sandboxPolicy.registerWritableRoot === 'function'
  if (!canConfigure) return undefined

  const file = path.join(ctx.profileContext.dir, 'powertools-projects.json')
  const containerRoot = path.join(ctx.profileContext.dir, 'powertools-projects')
  const creation = new AsyncLocalStorage()
  const agents = new Map()
  const writableRoots = new Map()
  let projects = new Map()
  let loadError
  let closed = false
  let tail = Promise.resolve()

  function matchesWorkspace(workspace, project) {
    if (!workspace || !project) return false
    return project.kind === 'container' ? workspace.path === project.anchorPath : workspace.path === project.primaryPath
  }

  const selfReferences = new Map()
  const ready = readProjects(file, selfReferences).then(async saved => {
    for (const [id, project] of saved) {
      const workspace = registry.get(id)
      if (!matchesWorkspace(workspace, project)) continue
      projects.set(id, project)
      if (project.kind === 'container') {
        const previous = selfReferences.get(id) ?? project.paths
        await syncContainerLinks(containerRoot, project.anchorPath, previous, project.paths, [], true).catch(error => {
          ctx.logger?.warn('PowerTools could not refresh project links: %s', error)
        })
      }
      const roots = await writableDirectories(project)
      if (matchesWorkspace(registry.get(id), project)) writableRoots.set(id, roots)
    }
    if (selfReferences.size) {
      await writeProjects(file, saved).catch(error => ctx.logger?.warn('PowerTools could not persist repaired project sources: %s', error))
      selfReferences.clear()
    }
  }).catch(error => { loadError = error })

  function enqueue(operation, { allowDuringClose = false } = {}) {
    const result = tail.then(async () => {
      await ready
      await initialTracking
      requireValue(allowDuringClose || !closed, '项目功能已卸载。', 503)
      if (loadError) throw loadError
      return operation()
    })
    tail = result.catch(() => {})
    return result
  }

  function setRoots(agent, binding, id, directories = []) {
    const desired = new Set(directories)
    for (const [directory, dispose] of binding.grants) {
      if (desired.has(directory)) continue
      binding.grants.delete(directory)
      dispose()
    }
    binding.workspaceId = id
    for (const directory of desired) {
      if (binding.grants.has(directory)) continue
      try {
        const policy = agent.ctx.get('sandboxPolicy')
        if (!policy) continue
        const dispose = policy.registerWritableRoot(agent.session, directory)
        binding.grants.set(directory, dispose)
      } catch (error) {
        ctx.logger?.warn('PowerTools could not apply a project folder grant: %s', error)
      }
    }
  }

  function syncWorkspace(id, sessionIds) {
    const workspace = registry.get(id)
    const project = projects.get(id)
    const directories = matchesWorkspace(workspace, project) ? writableRoots.get(id) : undefined
    const members = new Set(sessionIds ?? workspace?.sessionIds)
    for (const [agent, binding] of agents) {
      const subagentInContainer = binding.isSubagent && project?.kind === 'container'
      const belongs = workspace && workspace.path === binding.cwd && (members.has(agent.id) || subagentInContainer)
      if (belongs || binding.workspaceId === id) {
        setRoots(agent, binding, belongs ? id : undefined, belongs ? directories : [])
      }
    }
  }

  async function trackAgent(agent, signal) {
    if (closed || agents.has(agent)) return
    const header = agent.session?.header
    if (!absoluteDirectory(header?.cwd)) return
    const isSubagent = header?.origin === 'subagent'
    const binding = { cwd: undefined, workspaceId: undefined, isSubagent, grants: new Map() }
    agents.set(agent, binding)
    const cwd = await resolveDirectory(header.cwd).catch(() => undefined)
    await ready
    if (!cwd || closed || signal?.aborted || agents.get(agent) !== binding) return
    binding.cwd = cwd
    const workspace = registry.list().find(item => {
      if (item.path !== cwd) return false
      if (item.sessionIds.includes(agent.id)) return true
      return isSubagent && projectOf(item)?.kind === 'container'
    })
    if (workspace) setRoots(agent, binding, workspace.id, writableRoots.get(workspace.id))
  }

  function untrackAgent(agent) {
    const binding = agents.get(agent)
    if (!binding) return
    agents.delete(agent)
    setRoots(agent, binding)
  }

  ctx.on('agent/created', ({ agent, signal }) => trackAgent(agent, signal))
  ctx.on('agent/disposed', ({ agent }) => untrackAgent(agent))
  ctx.inject(['systemPrompt'], child => {
    const prompt = child.systemPrompt
    prompt.context({
      name: 'powertools:project-folders',
      order: prompt.getContextOrder('SANDBOX_POLICY') + 1,
      interpolate: false,
      text: ({ agent }) => {
        const id = agents.get(agent)?.workspaceId
        const workspace = id === undefined ? undefined : registry.get(id)
        const project = workspace && projectOf(workspace)
        if (!project) return ''
        if (project.kind === 'container') {
          const links = buildLinkNames(project.paths)
          const mapping = links.map(item => ({ folder: item.name, path: item.path }))
          return `This workspace is a multi-directory project container. Its source folders are ${JSON.stringify(mapping)}. Treat all listed folders as equal project roots, use their real paths for file access and searches, and read each repository's applicable instructions (such as AGENTS.md / CLAUDE.md) before editing its files.`
        }
        if (!project.extras.length) return ''
        return `This project's source folders are ${JSON.stringify([workspace.path, ...project.extras])}. Read and follow each linked repository's applicable instructions before editing its files.`
      },
    })
  })
  ctx.on('domain/changed', change => {
    if (change.domain !== 'workspace') return
    const { table, key, operation, value } = change
    if (table === '' && operation === 'put') {
      const attempt = creation.getStore()
      const pending = value.pendingMutation
      if (attempt && pending?.operation === 'create') attempt.id = pending.workspaceId
    }
    if (table !== 'workspaces') return
    if (operation === 'put') {
      syncWorkspace(key, value.sessionIds)
      return
    }
    if (operation !== 'deleted') return
    writableRoots.delete(key)
    syncWorkspace(key, [])
    void enqueue(async () => {
      // Native removal retains the cwd and its contents for live and persisted sessions.
      if (!projects.has(key)) return
      const next = new Map(projects)
      next.delete(key)
      await writeProjects(file, next)
      projects = next
    }, { allowDuringClose: true }).catch(error => { ctx.logger?.warn('PowerTools could not remove the project folder record: %s', error) })
  })
  ctx.effect(() => () => {
    closed = true
    for (const agent of agents.keys()) untrackAgent(agent)
    return tail
  }, 'dsh-powertools project grants')
  const initialTracking = Promise.all(ctx.agents.list().map(agent => trackAgent(agent).catch(error => {
    ctx.logger?.warn('PowerTools could not track a project session: %s', error)
  })))

  function workspaceOf(id) {
    requireValue(typeof id === 'string' && id, '请指定项目 ID。')
    return requireValue(registry.get(id), '此项目已不存在。', 404)
  }

  function projectOf(workspace) {
    const project = projects.get(workspace.id)
    return matchesWorkspace(workspace, project) ? project : undefined
  }

  function checkRevision(workspace, revision) {
    requireValue(revision === describe(workspace, projectOf(workspace)).revision, '项目已发生更改，请重新打开后再保存。', 409)
  }

  async function resolveRootsForScope(body) {
    let workspace = typeof body.workspaceId === 'string' && body.workspaceId ? registry.get(body.workspaceId) : undefined
    let sessionCwd = ''
    if (!workspace && typeof body.sessionId === 'string' && body.sessionId) {
      const sessionId = body.sessionId
      workspace = registry.list().find(item => item.sessionIds.includes(sessionId))
      const liveAgent = ctx.agents?.get?.(sessionId)
      const liveSession = liveAgent?.session ?? ctx.get?.('sessions')?.get?.(sessionId)
      let cwd = liveSession?.header?.cwd
      if (!cwd) {
        const persistence = ctx.get?.('sessionPersistence')
        const listed = typeof persistence?.list === 'function' ? await persistence.list().catch(() => []) : []
        const persisted = Array.isArray(listed)
          ? listed.find(item => (item?.id ?? item?.header?.id) === sessionId)
          : undefined
        cwd = persisted?.cwd ?? persisted?.header?.cwd
      }
      if (typeof cwd === 'string' && absoluteDirectory(cwd)) {
        sessionCwd = await resolveDirectory(cwd).catch(() => cwd)
        if (!workspace) workspace = registry.list().find(item => item.path === sessionCwd)
      }
    }
    const project = workspace ? projectOf(workspace) : undefined
    const rawPaths = project?.kind === 'container'
      ? project.paths
      : workspace
        ? [workspace.path, ...(project?.extras ?? [])]
        : (sessionCwd ? [sessionCwd] : [])
    const named = buildLinkNames(rawPaths)
    const roots = await Promise.all(named.map(async item => ({
      id: rootIdOf(item.path),
      name: item.name,
      path: item.path,
      missing: !(await resolveDirectory(item.path).catch(() => undefined)),
    })))
    return {
      workspaceId: workspace?.id ?? null,
      name: workspace?.title ?? (roots[0]?.name || ''),
      managed: project?.kind === 'container',
      roots,
    }
  }

  async function save(workspace, record, roots) {
    const next = new Map(projects)
    if (record) next.set(workspace.id, record)
    else next.delete(workspace.id)
    if (next.has(workspace.id) || projects.has(workspace.id)) await writeProjects(file, next)
    projects = next
    workspaceOf(workspace.id)
    writableRoots.set(workspace.id, roots)
    if (!closed) syncWorkspace(workspace.id)
    return describe(workspace, projectOf(workspace))
  }

  async function handleReadOnly(body, signal) {
    await ready
    signal.throwIfAborted()
    if (body.action === 'browse') {
      return browseDirectories(body.path, Boolean(body.showHidden))
    }
    if (body.action === 'resolve') {
      return resolveRootsForScope(body)
    }
    if (body.action === 'list-dir') {
      const resolved = await resolveRootsForScope(body)
      const root = resolved.roots.find(item => item.id === body.rootId)
      requireValue(root, '工程目录不在当前项目范围内。', 404)
      requireValue(!root.missing, '该工程目录当前不可访问或已被移动。', 404)
      const listed = await listDirectoryEntries(root.path, body.relativePath ?? '', Boolean(body.showHidden))
      return { rootId: root.id, rootName: root.name, ...listed }
    }
    if (body.action === 'search-files') {
      const query = typeof body.query === 'string' ? body.query.trim() : ''
      requireValue(query && query.length <= 200, '请输入 200 字以内的文件名搜索词。')
      const resolved = await resolveRootsForScope(body)
      return searchAcrossRoots(resolved.roots, query, Boolean(body.showHidden), signal)
    }
    return undefined
  }

  return (body, signal) => {
    if (['browse', 'resolve', 'list-dir', 'search-files'].includes(body.action)) {
      return handleReadOnly(body, signal)
    }
    return enqueue(async () => {
      signal.throwIfAborted()
      if (body.action === 'read') {
        const workspace = workspaceOf(body.workspaceId)
        return describe(workspace, projectOf(workspace))
      }
      requireValue(body.action === 'create' || body.action === 'update', '未知的项目操作。')
      requireValue(typeof body.writable === 'boolean', '请明确设置工程目录的写入权限。')
      requireValue(Array.isArray(body.paths) && body.paths.length > 0 && body.paths.every(absoluteDirectory), '请至少选择一个工程目录。')

      const editing = body.action === 'update'
      const existing = editing ? workspaceOf(body.workspaceId) : undefined
      const existingProject = existing ? projectOf(existing) : undefined
      if (editing) checkRevision(existing, body.revision)

      const isContainer = !editing || existingProject?.kind === 'container'
      const retained = new Set(
        existingProject?.kind === 'container'
          ? existingProject.paths
          : existingProject?.kind === 'native'
            ? existingProject.extras
            : [],
      )
      const canonicalSet = new Set()
      for (const directory of new Set(body.paths)) {
        const keepAsIs = (!isContainer && existing && directory === existing.path) || retained.has(directory)
        const canonical = keepAsIs ? directory : await selectedDirectory(directory)
        if (existingProject?.kind === 'container') {
          const physical = keepAsIs ? await realpath(canonical).catch(() => canonical) : canonical
          requireValue(path.relative(existingProject.anchorPath, physical) !== '', '项目容器本身不能作为工程目录。', 409)
        }
        canonicalSet.add(canonical)
      }
      const canonicalPaths = [...canonicalSet]
      requireValue(canonicalPaths.length > 0, '请至少选择一个工程目录。')

      const rawName = typeof body.name === 'string' ? body.name.trim() : ''
      requireValue(!rawName.includes('\0'), '项目名称包含无效字符。')
      const name = rawName || (canonicalPaths.length === 1 ? folderBaseName(canonicalPaths[0]) : '')
      requireValue(name, canonicalPaths.length > 1 ? '包含多个工程目录时，请输入项目名称。' : '请输入有效的项目名称。')

      if (editing) {
        const workspace = workspaceOf(body.workspaceId)
        checkRevision(workspace, body.revision)

        let nextRecord
        let roots
        if (isContainer) {
          nextRecord = {
            workspaceId: workspace.id,
            kind: 'container',
            anchorPath: existingProject.anchorPath,
            paths: canonicalPaths,
            writable: body.writable,
          }
          roots = await writableDirectories(nextRecord)
        } else {
          // Legacy native workspace: keep native workspace.path fixed, update linked extras.
          requireValue(canonicalSet.has(workspace.path), '已有原生工作区的主文件夹无法移除。', 409)
          const extras = canonicalPaths.filter(dir => dir !== workspace.path)
          nextRecord = extras.length || body.writable
            ? { workspaceId: workspace.id, kind: 'native', primaryPath: workspace.path, extras, writable: body.writable }
            : null
          roots = nextRecord ? await writableDirectories(nextRecord) : []
        }

        signal.throwIfAborted()
        const previousTitle = workspace.title
        if (name !== previousTitle) {
          requireValue(!registry.list().some(item => item.id !== workspace.id && item.title === name), '此项目名称已在使用。', 409)
          await workspace.setTitle(name)
        }
        const changes = []
        try {
          if (isContainer) await syncContainerLinks(containerRoot, nextRecord.anchorPath, existingProject.paths, nextRecord.paths, changes)
          return await save(workspace, nextRecord, roots)
        } catch (error) {
          await undoLinks(workspace.path, changes).catch(err => ctx.logger?.warn('PowerTools could not restore project links: %s', err))
          if (name !== previousTitle && registry.get(workspace.id) === workspace && workspace.title === name) {
            try { await workspace.setTitle(previousTitle) }
            catch { throw new RequestError('项目文件夹未保存，项目名称可能已更新。请重新打开项目重试。', 502) }
          }
          throw error
        }
      }

      // Creating a new project: always allocate a dedicated container directory + symlinks.
      requireValue(!registry.list().some(item => item.title === name), '此项目名称已在使用。', 409)
      const root = await checkedContainerRoot(containerRoot)
      const anchorPath = path.join(root, `proj-${randomUUID().slice(0, 12)}`)
      await mkdir(anchorPath, { mode: 0o700 })
      const changes = []
      const attempt = { id: undefined }
      let workspace
      try {
        await syncContainerLinks(containerRoot, anchorPath, [], canonicalPaths, changes)
        workspace = await creation.run(attempt, () => registry.create(anchorPath, name))
        requireValue(attempt.id === workspace.id, '无法创建项目容器工作区，请重试。', 409)
        const record = { workspaceId: workspace.id, kind: 'container', anchorPath, paths: canonicalPaths, writable: body.writable }
        return await save(workspace, record, await writableDirectories(record))
      } catch (error) {
        let disposable = !attempt.id && !registry.list().some(item => item.path === anchorPath)
        if (workspace && workspace.id === attempt.id && registry.get(workspace.id) === workspace
            && workspace.title === name && workspace.sessionIds.length === 0) {
          disposable = await registry.delete(workspace.id).catch(() => false)
        }
        if (disposable && !ctx.agents.list().some(agent => agent.session?.header?.cwd === anchorPath)) {
          await undoLinks(anchorPath, changes).catch(err => ctx.logger?.warn('PowerTools could not remove new project links: %s', err))
          if (await realpath(anchorPath).catch(() => undefined) === anchorPath) {
            await rmdir(anchorPath).catch(() => {}) // A concurrent user entry keeps the directory alive.
          }
        }
        if (error instanceof RequestError) throw error
        throw new RequestError('项目文件夹未保存。请重新创建项目。', 502)
      }
    })
  }
}
