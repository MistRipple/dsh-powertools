import { skillRepositories } from './skill-repositories.js'
import { constants } from 'node:fs'
import { access, copyFile, lstat, mkdir, mkdtemp, open, opendir, readdir, readlink, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { parseDocument } from 'yaml'
import { requireValue } from './errors.js'
import { confinedPath, homeRoot, inside, moveLocal, readOpenFlags, statOrMissing } from './platform.js'

const maxMarkdown = 512 * 1024
const maxSkillFiles = 500
const maxSkillDepth = 20
const maxSkillBytes = 32 * 1024 * 1024
const maxUpdateMarkdown = 32 * 1024
const maxUpdateChanges = 100
const validName = name => typeof name === 'string' && name.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)
const digest = text => createHash('sha256').update(text).digest('hex')

export function parseSkill(text) {
  const match = /^---\r?\n([\s\S]*?)^---(?:\r?\n|$)/m.exec(text)
  requireValue(match?.index === 0, 'SKILL.md 缺少 YAML frontmatter。')
  const document = parseDocument(match[1])
  requireValue(!document.errors.length, 'SKILL.md 的 YAML frontmatter 无效。')
  const data = document.toJS()
  requireValue(data && validName(data.name) && typeof data.description === 'string' && data.description.trim(), 'Skill 须有有效的 name 和 description。')
  requireValue(!['disableModelInvocation', 'modelInvocable', 'userInvocable'].some(key => Object.hasOwn(data, key)), '请使用 disable-model-invocation 和 user-invocable。')
  for (const key of ['disable-model-invocation', 'user-invocable']) {
    if (!Object.hasOwn(data, key)) continue
    requireValue(['true', 'false', '1', '0', 'yes', 'no', 'on', 'off'].includes(String(data[key]).toLowerCase()), `${key} 值无效。`)
  }
  return { document, data, body: text.slice(match[0].length), eol: text.startsWith('---\r\n') ? '\r\n' : '\n' }
}

async function readSkillFile(file) {
  const info = await lstat(file)
  requireValue(info.isFile() && info.nlink === 1 && info.size <= maxMarkdown, 'SKILL.md 须为普通文件，且不超过 512 KiB。', 409)
  const handle = await open(file, readOpenFlags())
  try {
    const opened = await handle.stat()
    requireValue(opened.isFile() && opened.ino === info.ino && opened.dev === info.dev && opened.nlink === 1 && opened.size <= maxMarkdown, 'SKILL.md 已变化，请刷新。', 409)
    const buffer = Buffer.alloc(maxMarkdown + 1)
    const { bytesRead } = await handle.read({ buffer, length: buffer.length })
    requireValue(bytesRead <= maxMarkdown, 'SKILL.md 超过 512 KiB。', 409)
    return { text: buffer.subarray(0, bytesRead).toString('utf8'), mode: opened.mode & 0o777 }
  } finally { await handle.close() }
}

async function projectRoot(cwd) {
  for (let current = cwd; ; current = path.dirname(current)) {
    if (await statOrMissing(path.join(current, '.git'))) return current
    if (path.dirname(current) === current) return cwd
  }
}

async function rootsFor(home, cwd) {
  const project = cwd ? await projectRoot(cwd) : undefined
  return {
    'user-dsh': path.join(home ?? homeRoot(process.env.DSH_HOME, '.dsh'), 'skills'),
    'user-agents': path.join(homeRoot(process.env.DSH_AGENTS_HOME, '.agents'), 'skills'),
    ...(project && {
      'project-dsh': path.join(project, '.dsh', 'skills'),
      'project-agents': path.join(project, '.agents', 'skills'),
    }),
  }
}

async function localSkillFile(skill, roots) {
  const root = roots[skill.source]
  if (skill.provider !== 'filesystem' || !root || !skill.path || !inside(root, skill.path)) return undefined
  const segments = path.relative(root, skill.path).split(path.sep)
  if (segments[0] === '.system') return undefined
  if (!(segments.length === 1 || segments.length === 2 && segments[1] === 'SKILL.md')) return undefined
  const target = segments.length === 1 ? skill.path : path.dirname(skill.path)
  try {
    if (!(await lstat(root)).isDirectory() || !(await lstat(path.dirname(root))).isDirectory()) return undefined
    const info = await lstat(skill.path)
    const targetInfo = await lstat(target)
    if (info.isFile() && info.nlink === 1 && !targetInfo.isSymbolicLink() && await confinedPath(root, skill.path)) {
      return { file: skill.path, target, root }
    }
  } catch (error) {
    if (!['ENOENT', 'EACCES', 'EPERM', 'EROFS'].includes(error.code)) throw error
  }
  return undefined
}

async function canEdit(local) {
  if (!local) return false
  try {
    await access(local.file, constants.W_OK)
    await access(path.dirname(local.file), constants.W_OK)
    return true
  } catch (error) {
    if (!['ENOENT', 'EACCES', 'EPERM', 'EROFS'].includes(error.code)) throw error
    return false
  }
}

async function safeSkillRoot(root) {
  // The resolved workspace/home may itself be a link. New discovery folders
  // below it must be real directories, so an import cannot escape that anchor.
  const parent = path.dirname(root)
  await mkdir(parent, { recursive: true })
  requireValue((await lstat(parent)).isDirectory(), 'Skill 目录的上级必须是本地目录。', 409)
  await mkdir(root, { recursive: true })
  requireValue((await lstat(root)).isDirectory(), 'Skill 根目录必须是本地目录。', 409)
}

async function importFolder(source, destination) {
  let size = 0
  let count = 0
  async function copy(from, to, depth) {
    requireValue(depth <= maxSkillDepth, 'Skill 目录层级过深。')
    for (const item of await readdir(from, { withFileTypes: true })) {
      requireValue(++count <= maxSkillFiles, 'Skill 文件数量超过 500。')
      if (item.name === '.git') continue
      const input = path.join(from, item.name)
      const output = path.join(to, item.name)
      if (item.isDirectory()) {
        await mkdir(output)
        await copy(input, output, depth + 1)
      } else {
        requireValue(item.isFile(), 'Skill 导入目录仅支持普通文件和目录。')
        const info = await lstat(input)
        requireValue(info.isFile() && info.nlink === 1, 'Skill 导入目录仅支持独立的普通文件。')
        size += info.size
        requireValue(size <= maxSkillBytes, 'Skill 导入目录超过 32 MiB。')
        await copyFile(input, output, constants.COPYFILE_EXCL)
      }
    }
  }
  await copy(source, destination, 0)
}

async function fingerprintFile(file, expected, buffer, markdown, signal) {
  const changed = '比较时 Skill 文件已变化，请重试。'
  const matches = stat => stat.isFile() && stat.nlink === 1 && stat.dev === expected.dev && stat.ino === expected.ino
    && stat.size === expected.size && stat.mtimeMs === expected.mtimeMs && stat.ctimeMs === expected.ctimeMs
  const handle = await open(file, readOpenFlags())
  try {
    requireValue(matches(await handle.stat()), changed, 409)
    const hash = createHash('sha256')
    let offset = 0
    while (offset < expected.size) {
      signal.throwIfAborted()
      const { bytesRead } = await handle.read(buffer, 0, Math.min(buffer.length, expected.size - offset), offset)
      requireValue(bytesRead, changed, 409)
      hash.update(buffer.subarray(0, bytesRead))
      if (markdown && offset < markdown.length) buffer.copy(markdown, offset, 0, Math.min(bytesRead, markdown.length - offset))
      offset += bytesRead
    }
    requireValue(matches(await handle.stat()), changed, 409)
    return `file:${Boolean(expected.mode & 0o111)}:${hash.digest('hex')}`
  } finally { await handle.close() }
}

async function skillInventory(directory, signal, includeMarkdown = false) {
  const entries = new Map()
  const buffer = Buffer.allocUnsafe(64 * 1024)
  let count = 0
  let size = 0
  let markdown = null
  let markdownTruncated = false
  async function walk(folder, prefix, depth) {
    requireValue(depth <= maxSkillDepth, 'Skill 比较最多支持 20 层目录。', 422)
    requireValue((await statOrMissing(folder))?.isDirectory(), '比较时 Skill 目录已变化，请重试。', 409)
    for await (const item of await opendir(folder)) {
      signal.throwIfAborted()
      requireValue(++count <= maxSkillFiles, 'Skill 比较最多支持 500 个文件与目录。', 422)
      if (item.name === '.git') continue
      const file = path.join(folder, item.name)
      const relative = prefix ? `${prefix}/${item.name}` : item.name
      const stat = await lstat(file)
      if (stat.isSymbolicLink()) {
        entries.set(relative, `link:${digest(await readlink(file))}`)
      } else if (stat.isDirectory()) {
        requireValue(await confinedPath(directory, file), 'Skill 目录超出比较范围。', 409)
        entries.set(relative, 'directory')
        await walk(file, relative, depth + 1)
      } else if (stat.isFile() && stat.nlink === 1) {
        requireValue(await confinedPath(directory, file), 'Skill 文件超出比较范围。', 409)
        size += stat.size
        requireValue(size <= maxSkillBytes, 'Skill 比较最多支持 32 MiB 的文件。', 422)
        const text = includeMarkdown && relative === 'SKILL.md' ? Buffer.alloc(Math.min(stat.size, maxUpdateMarkdown)) : undefined
        entries.set(relative, await fingerprintFile(file, stat, buffer, text, signal))
        if (text) {
          markdownTruncated = stat.size > text.length
          markdown = new TextDecoder().decode(text, { stream: markdownTruncated })
        }
      } else {
        entries.set(relative, stat.isFile() ? 'hardlink' : `special:${stat.mode & constants.S_IFMT}`)
      }
    }
  }
  await walk(directory, '', 0)
  return { entries, markdown, markdownTruncated }
}

function compareInventories(before, after) {
  const changes = []
  const paths = new Set([...before.keys(), ...after.keys()])
  for (const file of [...paths].sort()) {
    if (before.get(file) === after.get(file)) continue
    if (changes.length === maxUpdateChanges) return { changes, truncated: true }
    const kind = !before.has(file) ? 'added' : after.has(file) ? 'modified' : 'removed'
    changes.push({ path: file, kind })
  }
  return { changes, truncated: false }
}

async function listSkillFiles(target, skillFile) {
  const info = await statOrMissing(target)
  if (!info?.isDirectory()) return []
  const files = []
  async function walk(dir, prefix, depth) {
    if (depth > 5 || files.length >= 100) return
    const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))
    for (const item of entries) {
      if (files.length >= 100) break
      if (item.name.startsWith('.powertools-')) continue
      const full = path.join(dir, item.name)
      const rel = prefix ? `${prefix}/${item.name}` : item.name
      if (item.isDirectory()) {
        await walk(full, rel, depth + 1)
      } else if (item.isFile() && full !== skillFile) {
        const stat = await statOrMissing(full)
        if (stat?.isFile()) files.push({ path: rel, size: stat.size })
      }
    }
  }
  await walk(target, '', 0)
  return files
}

function summarizeFrontmatter(data) {
  if (!data || typeof data !== 'object') return []
  const skip = new Set(['name', 'description', 'disable-model-invocation', 'user-invocable'])
  return Object.entries(data)
    .filter(([key]) => !skip.has(key))
    .map(([key, value]) => ({
      key,
      value: typeof value === 'string' ? value : JSON.stringify(value),
    }))
}

export function skillOperations(ctx) {
  const repository = skillRepositories(ctx.profileContext.dir, readSkillFile, parseSkill)

  async function updatePreview(body, local, signal) {
    requireValue(local && local.target !== local.file, '此 Skill 的来源不支持目录比较。', 409)
    const entries = await repository.registry()
    const origin = await repository.installedOrigin(local.target)
    const explicit = ['repositoryId', 'skillId', 'commit'].some(key => Object.hasOwn(body, key))
    let selection = body
    if (!explicit) {
      requireValue(origin, '没有此 Skill 的仓库安装记录，请选择仓库中的 Skill 进行比较。', 409)
      const current = repository.describeOrigin(origin, entries)
      selection = { ...current, commit: current.upstreamCommit }
    }
    const { directory, origin: upstream } = await repository.selectSkill(selection, entries, signal)
    const [installed, source] = await Promise.all([skillInventory(local.target, signal, true), skillInventory(directory, signal, true)])
    const tracked = origin?.repositoryId === upstream.repositoryId && origin.skillId === upstream.skillId
    const baseline = tracked ? new Map(origin.baseline) : undefined
    const direct = compareInventories(installed.entries, source.entries)
    const localDiff = baseline && compareInventories(baseline, installed.entries)
    const upstreamDiff = baseline && compareInventories(baseline, source.entries)
    return {
      repository: {
        repositoryId: upstream.repositoryId, skillId: upstream.skillId,
        installedCommit: tracked ? origin.installedCommit : null, upstreamCommit: upstream.installedCommit,
        provenance: tracked ? 'tracked' : 'unknown',
        status: upstreamDiff ? upstreamDiff.changes.length ? 'update-available' : 'current' : 'unknown',
      },
      localChanges: localDiff?.changes ?? null,
      upstreamChanges: upstreamDiff?.changes ?? null,
      changes: direct.changes,
      changesTruncated: { localChanges: localDiff?.truncated ?? false, upstreamChanges: upstreamDiff?.truncated ?? false, changes: direct.truncated },
      markdown: { local: installed.markdown, upstream: source.markdown, truncated: installed.markdownTruncated || source.markdownTruncated },
    }
  }
  let tail = Promise.resolve()
  let invalidate = () => {}
  if (typeof ctx.skills.registerProvider === 'function') {
    ctx.skills.registerProvider(control => {
      invalidate = control.invalidate
      return { name: 'dsh-powertools-changes', list: async () => [], get: async () => undefined }
    })
  }
  async function withCatalog(body, signal, operation) {
    const workspace = body.workspaceId ? ctx.workspaceRegistry.get(body.workspaceId) : undefined
    requireValue(!body.workspaceId || workspace, '工作区已移除，请刷新。', 404)
    const workspaceSession = Boolean(body.sessionId && workspace?.sessionIds.includes(body.sessionId))
    const session = workspaceSession ? ctx.agents.get(body.sessionId) : undefined
    const presets = ctx.agentPresets
    const registry = (session && presets?.serviceFor?.(session, 'skills')) ?? ctx.skills
    const lease = session ? undefined : await presets?.acquireScope?.()
    try {
      const lookup = { cwd: workspace?.path, scope: session ?? lease?.key, signal }
      const roots = await rootsFor(ctx.profileContext?.home, lookup.cwd)
      const catalogScope = session ? { kind: 'session', sessionId: body.sessionId }
        : { kind: lease?.key ? 'default' : 'global', fallback: workspaceSession }
      return await operation(registry, lookup, roots, catalogScope)
    } finally { await lease?.[Symbol.asyncDispose]() }
  }
  return (body, signal) => {
    const run = () => {
      signal.throwIfAborted()
      if (typeof body.action === 'string' && body.action.startsWith('repository-') && !['repository-install', 'repository-update-preview'].includes(body.action)) {
        return repository(body, signal)
      }
      return withCatalog(body, signal, async (registry, lookup, roots, catalogScope) => {
        signal.throwIfAborted()
        if (body.action === 'list') {
          const skills = await registry.list(lookup)
          const rows = await Promise.all(skills.map(async skill => {
            const local = await localSkillFile(skill, roots)
            const origin = local && local.target !== local.file ? await repository.installedOrigin(local.target) : undefined
            return {
              name: skill.name, description: skill.description, source: skill.source,
              provider: skill.provider, ...skill.invocation, editable: await canEdit(local), origin,
            }
          }))
          const entries = rows.some(row => row.origin) ? await repository.registry() : []
          return {
            skills: rows.map(({ origin, ...row }) => origin ? { ...row, repository: repository.describeOrigin(origin, entries) } : row),
            catalogScope,
          }
        }
        if (body.action === 'import' || body.action === 'repository-install') {
          const root = body.destination === 'project' ? roots['project-dsh'] : body.destination === 'personal' ? roots['user-dsh'] : undefined
          requireValue(root, '请选择可用的导入位置。')
          const selected = body.action === 'repository-install' ? await repository(body, signal) : undefined
          const directory = selected ? selected.directory : body.directory
          requireValue(typeof directory === 'string' && path.isAbsolute(directory), '请输入本地 Skill 目录的绝对路径。')
          const source = path.resolve(directory)
          requireValue((await lstat(source)).isDirectory(), '请选择包含 SKILL.md 的普通目录。')
          const { text } = await readSkillFile(path.join(source, 'SKILL.md'))
          const { data } = parseSkill(text)
          requireValue(!(await registry.list(lookup)).some(skill => skill.name === data.name), '当前目录范围中已有同名 Skill。', 409)
          const destination = path.join(root, data.name)
          requireValue(!inside(source, destination) && source !== destination, '导入目标不能在源目录内。')
          await safeSkillRoot(root)
          const staging = await mkdtemp(path.join(path.dirname(root), '.powertools-import-'))
          try {
            await importFolder(source, staging)
            const copied = await readSkillFile(path.join(staging, 'SKILL.md'))
            requireValue(copied.text === text, '导入时 SKILL.md 已变化，请重试。', 409)
            if (selected) {
              const { entries } = await skillInventory(staging, signal)
              requireValue(!await statOrMissing(destination), '目标目录已存在。', 409)
              await repository.recordInstall(staging, destination, selected.origin, [...entries])
            }
            signal.throwIfAborted()
            requireValue(!await statOrMissing(destination), '目标目录已存在。', 409)
            await moveLocal(staging, destination)
          } finally { await rm(staging, { recursive: true, force: true }) }
          invalidate()
          return { name: data.name }
        }
        requireValue(validName(body.name), 'Skill 名称无效。')
        const skill = await registry.get(body.name, lookup)
        requireValue(skill, 'Skill 已变化，请刷新。', 404)
        const local = await localSkillFile(skill, roots)
        if (body.action === 'repository-update-preview') return updatePreview(body, local, signal)
        const writable = await canEdit(local) ? local : undefined
        if (body.action === 'preview' && !writable) {
          const content = skill.content ?? ''
          return { name: skill.name, markdown: content, bytes: Buffer.byteLength(content), raw: false, editable: false, files: [], meta: [], ...skill.invocation }
        }
        requireValue(writable, '此 Skill 的来源不支持写入。', 409)
        const { text, mode } = await readSkillFile(writable.file)
        const { document, data, body: markdown, eol } = parseSkill(text)
        requireValue(data.name === body.name, 'Skill 已变化，请刷新。', 409)
        const revision = digest(text)
        if (body.action === 'preview') {
          const files = await listSkillFiles(writable.target, writable.file)
          return { name: skill.name, markdown: text, bytes: Buffer.byteLength(text), raw: true, editable: true, revision,
            description: data.description, body: markdown, files, meta: summarizeFrontmatter(data), ...skill.invocation }
        }
        requireValue(body.revision === revision, '文件已被修改，请重新打开 Skill。', 409)
        if (body.action === 'remove') {
          requireValue(body.confirm === skill.name, '请确认要移除的 Skill。', 409)
          const recovery = await mkdtemp(path.join(path.dirname(writable.root), 'powertools-recovery-'))
          try {
            signal.throwIfAborted()
            await moveLocal(writable.target, path.join(recovery, path.basename(writable.target)))
          } catch (error) {
            await rm(recovery, { recursive: true, force: true })
            throw error
          }
          invalidate()
          return { recovery }
        }
        requireValue(body.action === 'edit', 'Skill 操作无效。')
        requireValue(typeof body.description === 'string' && body.description.trim() && body.description.length <= 8000, '请输入 Skill 描述。')
        requireValue(typeof body.body === 'string' && typeof body.modelInvocable === 'boolean' && typeof body.userInvocable === 'boolean', 'Skill 内容或调用权限无效。')
        if (body.description !== data.description) document.set('description', body.description)
        if (body.modelInvocable !== skill.invocation.modelInvocable) document.set('disable-model-invocation', !body.modelInvocable)
        if (body.userInvocable !== skill.invocation.userInvocable) document.set('user-invocable', body.userInvocable)
        const yaml = document.toString({ lineWidth: 0 }).replace(/\n/g, eol)
        const frontmatter = yaml.endsWith(eol) ? yaml : `${yaml}${eol}`
        const next = `---${eol}${frontmatter}---${eol}${body.body}`
        requireValue(Buffer.byteLength(next) <= maxMarkdown, 'SKILL.md 超过 512 KiB。')
        const temporary = path.join(path.dirname(writable.file), `.powertools-${randomUUID()}.tmp`)
        try {
          await writeFile(temporary, next, { flag: 'wx', mode })
          signal.throwIfAborted()
          requireValue((await readSkillFile(writable.file)).text === text, '文件已被修改，请重新打开 Skill。', 409)
          await moveLocal(temporary, writable.file)
        } finally { await rm(temporary, { force: true }) }
        invalidate()
        return {}
      })
    }
    if (['list', 'preview', 'repository-list'].includes(body.action)) return run()
    const pending = tail.then(run)
    tail = pending.catch(() => {})
    return pending
  }
}
