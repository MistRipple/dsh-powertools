import { constants } from 'node:fs'
import { access, lstat, mkdir, mkdtemp, open, realpath, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { RequestError, requireValue } from './errors.js'
import { confinedPath, homeRoot, moveLocal, readOpenFlags, statOrMissing } from './platform.js'
import { readWorkspaceProjectPaths } from './projects.js'

const maxInstructionBytes = 512 * 1024
const baseCandidates = ['AGENTS.md', 'CLAUDE.md']
const localCandidates = ['AGENTS.local.md', 'CLAUDE.local.md']
const projectCandidates = [...baseCandidates, ...localCandidates]
const digest = text => createHash('sha256').update(text).digest('hex')
const idHash = value => createHash('sha256').update(value).digest('hex').slice(0, 16)

async function findProjectRoot(cwd) {
  for (let current = path.resolve(cwd); ; current = path.dirname(current)) {
    if (await statOrMissing(path.join(current, '.git'))) return current
    if (path.dirname(current) === current) return path.resolve(cwd)
  }
}

function directoryChain(projectRoot, cwd) {
  const chain = []
  const resolvedRoot = path.resolve(projectRoot)
  let current = path.resolve(cwd)
  while (true) {
    chain.push(current)
    if (current === resolvedRoot) break
    const parent = path.dirname(current)
    if (parent === current) break
    current = parent
  }
  return chain.reverse()
}

async function readInstructionFile(file) {
  const info = await lstat(file)
  requireValue(info.isFile() && info.nlink === 1 && info.size <= maxInstructionBytes, '指令文件须为普通文件，且不超过 512 KiB。', 409)
  const handle = await open(file, readOpenFlags())
  try {
    const opened = await handle.stat()
    requireValue(
      opened.isFile() && opened.ino === info.ino && opened.dev === info.dev && opened.nlink === 1 && opened.size <= maxInstructionBytes,
      '指令文件已变化，请刷新。',
      409,
    )
    const buffer = Buffer.alloc(maxInstructionBytes + 1)
    const { bytesRead } = await handle.read({ buffer, length: buffer.length })
    requireValue(bytesRead <= maxInstructionBytes, '指令文件超过 512 KiB。', 409)
    return { text: buffer.subarray(0, bytesRead).toString('utf8'), mode: opened.mode & 0o777, size: bytesRead, mtimeMs: opened.mtimeMs }
  } finally {
    await handle.close()
  }
}

async function inspectCandidate(candidate) {
  const info = await statOrMissing(candidate.file)
  const dirInfo = await statOrMissing(candidate.dir)
  if (!info) {
    let creatable = false
    if (dirInfo) {
      if (dirInfo.isDirectory() && !dirInfo.isSymbolicLink()) {
        try {
          await access(candidate.dir, constants.W_OK)
          creatable = true
        } catch { creatable = false }
      }
    } else if (candidate.scope === 'user-dsh' || candidate.scope === 'user-agents') {
      creatable = true
    }
    return {
      ...candidate,
      exists: false,
      editable: creatable,
      bytes: 0,
      mtimeMs: 0,
      symlink: false,
    }
  }
  if (info.isSymbolicLink() || !info.isFile()) {
    return {
      ...candidate,
      exists: true,
      editable: false,
      bytes: info.size ?? 0,
      mtimeMs: info.mtimeMs ?? 0,
      symlink: info.isSymbolicLink(),
    }
  }
  let editable = false
  try {
    if (info.nlink === 1 && dirInfo?.isDirectory() && !dirInfo.isSymbolicLink() && await confinedPath(candidate.dir, candidate.file)) {
      await access(candidate.file, constants.W_OK)
      await access(candidate.dir, constants.W_OK)
      editable = true
    }
  } catch {
    editable = false
  }
  return {
    ...candidate,
    exists: true,
    editable,
    bytes: info.size,
    mtimeMs: info.mtimeMs,
    symlink: false,
  }
}

async function stillCanonicalDirectory(directory) {
  try {
    return await realpath(directory) === directory && (await lstat(directory)).isDirectory()
  } catch (error) {
    if (['ENOENT', 'ENOTDIR', 'ELOOP', 'EACCES', 'EPERM'].includes(error.code)) return false
    throw error
  }
}

async function projectInstructionDirectories(roots) {
  const directories = new Map()
  for (const root of roots) {
    const cwd = path.resolve(root.path)
    const repo = await findProjectRoot(cwd)
    for (const dir of directoryChain(repo, cwd)) {
      const entry = directories.get(dir) ?? { dir, repo, inheritedBy: new Set() }
      if (dir === cwd) entry.owner = root
      else if (root.name) entry.inheritedBy.add(root.name)
      directories.set(dir, entry)
    }
  }
  return directories.values()
}

function describeDirectory({ dir, repo, owner, inheritedBy }) {
  const relative = path.relative(repo, dir).split(path.sep).join('/')
  let prefix = relative
  let scopeLabel = relative ? `项目子目录 · ${relative}` : '项目根目录'
  if (owner?.name) {
    scopeLabel = owner.container ? owner.name : `工程 · ${owner.name}`
    prefix = owner.container ? '' : owner.name
  } else if (inheritedBy.size) {
    scopeLabel = relative ? '上级目录' : '仓库根目录'
    prefix = dir
  }
  if (inheritedBy.size) scopeLabel += ` · 由 ${[...inheritedBy].sort().join('、')} 继承`
  return { prefix, scopeLabel }
}

export async function discoverInstructionCandidates(home, agentsHome, cwdOrRoots) {
  const candidates = []
  const seen = new Set()
  const add = entry => {
    const resolved = path.resolve(entry.file)
    if (seen.has(resolved)) return
    seen.add(resolved)
    candidates.push({
      id: `${entry.scope}:${idHash(resolved)}`,
      scope: entry.scope,
      scopeLabel: entry.scopeLabel,
      name: path.basename(resolved),
      displayPath: entry.displayPath,
      dir: path.dirname(resolved),
      file: resolved,
      primary: Boolean(entry.primary),
      localOverlay: Boolean(entry.localOverlay),
    })
  }

  add({
    scope: 'user-dsh',
    scopeLabel: '个人 · DSH',
    displayPath: '~/.dsh/AGENTS.md',
    file: path.join(home, 'AGENTS.md'),
    primary: true,
  })
  add({
    scope: 'user-agents',
    scopeLabel: '个人 · Agents',
    displayPath: '~/.agents/AGENTS.md',
    file: path.join(agentsHome, 'AGENTS.md'),
    primary: false,
  })

  const rootList = Array.isArray(cwdOrRoots)
    ? cwdOrRoots.filter(item => item && typeof item.path === 'string' && item.path)
    : (typeof cwdOrRoots === 'string' && cwdOrRoots ? [{ name: '', path: cwdOrRoots }] : [])

  for (const entry of await projectInstructionDirectories(rootList)) {
    const { prefix, scopeLabel } = describeDirectory(entry)
    for (const fileName of projectCandidates) {
      add({
        scope: entry.dir === entry.repo ? 'project-root' : 'project-dir',
        scopeLabel,
        displayPath: path.join(prefix, fileName).split(path.sep).join('/'),
        file: path.join(entry.dir, fileName),
        primary: Boolean(entry.owner) && fileName === 'AGENTS.md',
        localOverlay: localCandidates.includes(fileName),
      })
    }
  }

  return Promise.all(candidates.map(inspectCandidate))
}

export function instructionOperations(ctx) {
  let tail = Promise.resolve()

  async function resolveCandidates(body) {
    const workspace = body.workspaceId ? ctx.workspaceRegistry.get(body.workspaceId) : undefined
    requireValue(!body.workspaceId || workspace, '工作区已移除，请刷新。', 404)
    const home = ctx.profileContext?.home ?? homeRoot(process.env.DSH_HOME, '.dsh')
    const agentsHome = homeRoot(process.env.DSH_AGENTS_HOME, '.agents')
    const linked = workspace ? await readWorkspaceProjectPaths(ctx.profileContext?.dir, workspace) : null
    if (!linked) return discoverInstructionCandidates(home, agentsHome, workspace?.path)
    // A native workspace is already among its source folders. A managed workspace
    // starts sessions in a separate container, with its own applicable chain.
    if (!linked.some(root => root.path === workspace.path)) {
      linked.unshift({ path: workspace.path, name: '工作区容器', container: true })
    }
    const current = []
    for (const root of linked) {
      if (await stillCanonicalDirectory(root.path)) current.push(root)
    }
    return discoverInstructionCandidates(home, agentsHome, current)
  }

  function publicRow(entry) {
    return {
      id: entry.id,
      scope: entry.scope,
      scopeLabel: entry.scopeLabel,
      name: entry.name,
      displayPath: entry.displayPath,
      path: entry.file,
      exists: entry.exists,
      editable: entry.editable,
      bytes: entry.bytes,
      mtimeMs: entry.mtimeMs,
      symlink: entry.symlink,
      primary: entry.primary,
      localOverlay: entry.localOverlay,
    }
  }

  async function runAction(body, signal) {
    signal?.throwIfAborted()
    const candidates = await resolveCandidates(body)

    if (body.action === 'list') {
      // Return all existing instruction files + primary creatable anchors (user-dsh AGENTS.md & workspace AGENTS.md)
      const rows = candidates
        .filter(item => item.exists || item.primary)
        .map(publicRow)
      return { instructions: rows }
    }

    const id = typeof body.id === 'string' ? body.id.trim() : ''
    requireValue(id, '请指定指令文件。')
    const target = candidates.find(item => item.id === id)
    requireValue(target, '指令文件不在当前作用域的合法范围内。', 404)

    if (body.action === 'preview') {
      if (!target.exists) {
        return {
          ...publicRow(target),
          content: '',
          revision: null,
        }
      }
      requireValue(!target.symlink, '此指令文件为符号链接，暂不支持在工具箱内直接读取与写入。', 409)
      const { text, size } = await readInstructionFile(target.file)
      return {
        ...publicRow(target),
        bytes: size,
        content: text,
        revision: digest(text),
      }
    }

    if (body.action === 'save') {
      requireValue(target.editable, '此指令文件当前不可写。', 409)
      requireValue(typeof body.content === 'string', '请输入有效的 Markdown 内容。')
      requireValue(Buffer.byteLength(body.content) <= maxInstructionBytes, '指令文件内容不能超过 512 KiB。')

      if (!target.exists) {
        requireValue(body.revision === null || body.revision === undefined || body.revision === '', '指令文件已存在或状态已变化，请刷新。', 409)
        await mkdir(target.dir, { recursive: true })
        const dirInfo = await lstat(target.dir)
        requireValue(dirInfo.isDirectory() && !dirInfo.isSymbolicLink(), '指令文件所在目录不是本地普通目录。', 409)
        const temporary = path.join(target.dir, `.powertools-${randomUUID()}.tmp`)
        try {
          await writeFile(temporary, body.content, { flag: 'wx', mode: 0o644 })
          signal?.throwIfAborted()
          requireValue(!await statOrMissing(target.file), '指令文件已被其他进程创建，请刷新。', 409)
          await moveLocal(temporary, target.file)
        } finally {
          await rm(temporary, { force: true }).catch(() => {})
        }
        return { revision: digest(body.content), bytes: Buffer.byteLength(body.content) }
      }

      const { text, mode } = await readInstructionFile(target.file)
      requireValue(body.revision === digest(text), '指令文件已被外部修改，请重新打开后再保存。', 409)
      const temporary = path.join(target.dir, `.powertools-${randomUUID()}.tmp`)
      try {
        await writeFile(temporary, body.content, { flag: 'wx', mode })
        signal?.throwIfAborted()
        requireValue((await readInstructionFile(target.file)).text === text, '指令文件已被外部修改，请重新打开。', 409)
        await moveLocal(temporary, target.file)
      } finally {
        await rm(temporary, { force: true }).catch(() => {})
      }
      return { revision: digest(body.content), bytes: Buffer.byteLength(body.content) }
    }

    if (body.action === 'remove') {
      requireValue(target.exists && target.editable, '此指令文件不存在或不可移除。', 409)
      requireValue(body.confirm === target.id, '请确认要移除的指令文件。', 409)
      const { text } = await readInstructionFile(target.file)
      requireValue(body.revision === digest(text), '指令文件已被修改，请刷新后重试。', 409)
      const profileDir = ctx.profileContext?.dir
      requireValue(typeof profileDir === 'string' && path.isAbsolute(profileDir), '无法定位可恢复目录。', 503)
      const recoveryRoot = path.join(profileDir, 'powertools-instruction-recovery')
      await mkdir(recoveryRoot, { recursive: true, mode: 0o700 })
      const recovery = await mkdtemp(path.join(recoveryRoot, 'removed-'))
      try {
        signal?.throwIfAborted()
        await moveLocal(target.file, path.join(recovery, target.name))
      } catch (error) {
        await rm(recovery, { recursive: true, force: true }).catch(() => {})
        throw error
      }
      return { recovery }
    }

    throw new RequestError('指令文件操作无效。')
  }

  return (body, signal) => {
    if (body.action === 'list' || body.action === 'preview') return runAction(body, signal)
    const pending = tail.then(() => runAction(body, signal))
    tail = pending.catch(() => {})
    return pending
  }
}
