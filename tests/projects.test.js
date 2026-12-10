import assert from 'node:assert/strict'
import { access, lstat, mkdir, mkdtemp, readdir, readFile, realpath, rename, rm, symlink, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { buildLinkNames, projectOperations, readWorkspaceProjectPaths } from '../lib/projects.js'
import { instructionOperations } from '../lib/instructions.js'

const signal = new AbortController().signal
const directoryLink = process.platform === 'win32' ? 'junction' : 'dir'

async function fixture(t) {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'powertools-projects-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const [profile, repoA, repoB, repoC, other] = ['profile', 'repo-a', 'repo b', 'repo-c', 'other'].map(name => path.join(root, name))
  await Promise.all([profile, repoA, repoB, repoC, other].map(directory => mkdir(directory)))
  await mkdir(path.join(repoA, 'src'), { recursive: true })
  await writeFile(path.join(repoA, 'src', 'index.js'), 'export const a = 1\n')
  await writeFile(path.join(repoA, '.secret-hidden'), 'hidden\n')
  await writeFile(path.join(repoB, 'README.md'), '# Repo B\n')

  const activeAgents = new Map()
  const workspaces = new Map()
  const permissions = new Map()
  const hosts = new Set()
  let nativeTail = Promise.resolve()
  let nextWorkspace = 0

  async function fire(event, payload) {
    await Promise.all([...hosts].map(host => host.listeners.get(event)?.(payload)))
  }
  function change(operation, key, value, table = 'workspaces') {
    for (const host of hosts) host.listeners.get('domain/changed')?.({ domain: 'workspace', table, key, operation, value })
  }
  function reconcile(workspace, sessionIds) {
    const record = { path: workspace.path, title: workspace.title, sessionIds }
    change('put', workspace.id, record)
    workspace.sessionIds = sessionIds
  }
  function nativeEnqueue(operation) {
    const result = nativeTail.then(operation)
    nativeTail = result.catch(() => {})
    return result
  }
  const registry = {
    get: id => workspaces.get(id),
    list: () => [...workspaces.values()],
    create(directory, title) {
      return nativeEnqueue(async () => {
        const existing = registry.list().find(item => item.path === directory)
        if (existing) return existing
        const id = String(++nextWorkspace)
        const workspace = {
          id, path: directory, title, sessionIds: [],
          async setTitle(nextTitle) {
            change('put', id, { path: directory, title: nextTitle, sessionIds: workspace.sessionIds })
            workspace.title = nextTitle
          },
        }
        workspaces.set(id, workspace)
        change('put', '', { pendingMutation: { operation: 'create', workspaceId: id } }, '')
        reconcile(workspace, [])
        change('put', '', {}, '')
        return workspace
      })
    },
    delete(id) {
      return nativeEnqueue(() => {
        if (!workspaces.delete(id)) return false
        change('deleted', id)
        return true
      })
    },
  }
  const policy = {
    registerWritableRoot(session, directory) {
      const registrations = permissions.get(session) ?? new Map()
      permissions.set(session, registrations)
      const key = Symbol(directory)
      registrations.set(key, directory)
      return () => registrations.delete(key)
    },
  }
  async function agent(id, cwd, origin) {
    const session = { header: Object.freeze({ id, cwd, origin }) }
    const agent = { id, session, ctx: { get: name => name === 'sandboxPolicy' ? policy : undefined } }
    activeAgents.set(id, agent)
    await fire('agent/created', { agent, signal })
    return agent
  }
  async function dispose(agent) {
    activeAgents.delete(agent.id)
    await fire('agent/disposed', { agent })
  }
  const persistedSessions = []
  function start() {
    const host = { listeners: new Map(), cleanup: [], prompt: undefined }
    hosts.add(host)
    const stop = async () => {
      if (!hosts.delete(host)) return
      await Promise.all(host.cleanup.map(cleanup => cleanup()))
    }
    t.after(stop)
    const ctx = {
      workspaceRegistry: registry,
      sandboxPolicy: policy,
      agents: { list: () => [...activeAgents.values()], get: id => activeAgents.get(id) },
      profileContext: { dir: profile },
      get: name => name === 'sessionPersistence' ? { list: async () => [...persistedSessions] } : undefined,
      on: (event, callback) => host.listeners.set(event, callback),
      effect: setup => host.cleanup.push(setup()),
      inject: (services, setup) => setup({ systemPrompt: {
        getContextOrder: () => 10,
        context: value => { host.prompt = value },
      } }),
    }
    const handle = projectOperations(ctx)
    return { request: body => handle(body, signal), stop, context: agent => host.prompt.text({ agent }), ctx }
  }
  return {
    root, profile, repoA, repoB, repoC, other, registry, agent, dispose, start, persistedSessions,
    grants: agent => [...new Set(permissions.get(agent.session)?.values())].sort(),
    attach: (workspace, agent) => reconcile(workspace, [...workspace.sessionIds, agent.id]),
    detach: (workspace, agent) => reconcile(workspace, workspace.sessionIds.filter(id => id !== agent.id)),
  }
}

test('single-folder project defaults name to folder name, multi-folder requires explicit name, and all folders are freely replaceable', async t => {
  const env = await fixture(t)
  const { repoA, repoB, repoC } = env
  const host = env.start()

  // Single folder with blank name defaults to folder basename
  const single = await host.request({ action: 'create', name: '', paths: [repoA], writable: true })
  assert.equal(single.name, 'repo-a')
  assert.equal(single.managed, true)
  assert.equal(single.primaryPath, null)
  assert.deepEqual(single.paths, [repoA])

  // Multi-folder with blank name is rejected
  await assert.rejects(
    host.request({ action: 'create', name: '   ', paths: [repoA, repoB], writable: true }),
    { status: 400 },
  )

  // Another project can share the exact same repoA without collision because each project owns its container
  const multi = await host.request({ action: 'create', name: 'Fullstack', paths: [repoA, repoB], writable: true })
  assert.equal(multi.name, 'Fullstack')
  assert.deepEqual(multi.paths, [repoA, repoB])
  const ws = env.registry.get(multi.workspaceId)
  assert.notEqual(ws.path, repoA)
  assert.notEqual(ws.path, repoB)

  // Verify symlinks created inside container
  const linkEntries = (await readdir(ws.path)).sort()
  assert.deepEqual(linkEntries, ['repo b', 'repo-a'])
  assert.equal((await lstat(path.join(ws.path, 'repo-a'))).isSymbolicLink(), true)
  assert.equal(await realpath(path.join(ws.path, 'repo-a')), repoA)

  // Member session receives writable grants for ALL project folders and prompt context
  const member = await env.agent('s-1', ws.path)
  env.attach(ws, member)
  assert.deepEqual(env.grants(member), [repoB, repoA].sort())
  assert.ok(host.context(member).includes(repoA))
  assert.ok(host.context(member).includes(repoB))

  // Replace the original folder completely (remove repoA, keep repoB, add repoC) — no locked primary folder!
  const replaced = await host.request({
    action: 'update', workspaceId: multi.workspaceId, revision: multi.revision,
    name: 'Backend Only', paths: [repoB, repoC], writable: true,
  })
  assert.deepEqual(replaced.paths, [repoB, repoC])
  assert.deepEqual((await readdir(ws.path)).sort(), ['repo b', 'repo-c'])
  assert.deepEqual(env.grants(member), [repoB, repoC].sort())
  // Real repoA on disk is completely untouched
  await access(path.join(repoA, 'src', 'index.js'))

  // Toggle writable off revokes grants immediately
  await host.request({
    action: 'update', workspaceId: multi.workspaceId, revision: replaced.revision,
    name: 'Backend Only', paths: [repoB, repoC], writable: false,
  })
  assert.deepEqual(env.grants(member), [])

  // Native deletion leaves sessions' real cwd, its links and the source repositories usable.
  await symlink(repoA, path.join(ws.path, 'my-link'), directoryLink)
  await writeFile(path.join(ws.path, 'notes'), 'keep')
  await env.registry.delete(ws.id)
  await host.stop()
  assert.equal(await realpath(member.session.header.cwd), ws.path)
  assert.equal(await realpath(path.join(ws.path, 'my-link')), repoA)
  assert.equal(await readFile(path.join(ws.path, 'notes'), 'utf8'), 'keep')
  await access(path.join(ws.path, 'repo b', 'README.md'))
  assert.equal(await realpath(path.join(ws.path, 'repo-c')), repoC)
  const reopened = env.start()
  assert.deepEqual((await reopened.request({ action: 'resolve', sessionId: member.id })).roots.map(r => r.path), [ws.path])
  assert.equal(await readWorkspaceProjectPaths(env.profile, ws), null)
})

test('untracked entries and replaced managed links survive refresh, updates and deletion', async t => {
  const env = await fixture(t)
  const { repoA, repoB, repoC, other, profile } = env
  const first = env.start()
  const project = await first.request({ action: 'create', name: 'Links', paths: [repoA, repoB], writable: true })
  const ws = env.registry.get(project.workspaceId)
  const entry = name => path.join(ws.path, name)
  const arbitrary = entry('my-link')
  const replaced = entry('repo-a')
  await first.stop()
  await symlink(other, arbitrary, directoryLink)
  await unlink(replaced)
  await symlink(repoC, replaced, directoryLink)
  await unlink(entry('repo b'))

  const host = env.start()
  await host.request({ action: 'read', workspaceId: ws.id })
  assert.equal(await realpath(arbitrary), other)
  assert.equal(await realpath(replaced), repoC)
  assert.equal(await realpath(entry('repo b')), repoB)
  const member = await env.agent('s-links', ws.path)
  env.attach(ws, member)
  assert.deepEqual(env.grants(member), [repoA, repoB].sort())
  const update = paths => host.request({ action: 'update', workspaceId: ws.id, revision: project.revision, name: 'Renamed', paths, writable: true })
  // An occupied destination is a conflict even if its symlink already points to the requested source.
  const collision = entry('repo-c')
  await symlink(repoC, collision, directoryLink)
  await assert.rejects(update([repoC]), { status: 409 })
  assert.equal(await realpath(collision), repoC)
  assert.equal(await realpath(entry('repo b')), repoB)
  assert.equal(ws.title, project.name)
  await unlink(collision)
  await writeFile(collision, 'mine')
  await assert.rejects(update([repoC]), { status: 409 })
  assert.equal(await readFile(collision, 'utf8'), 'mine')
  await assert.rejects(update([repoA, repoB]), { status: 409 })
  assert.equal(await realpath(replaced), repoC)
  assert.deepEqual(env.grants(member), [repoA, repoB].sort())
  assert.deepEqual((await readWorkspaceProjectPaths(profile, ws)).map(p => p.path), [repoA, repoB])

  await update([repoB])
  assert.deepEqual(env.grants(member), [repoB])
  await env.registry.delete(ws.id)
  assert.deepEqual(env.grants(member), [])
  await host.stop()
  assert.equal(await realpath(replaced), repoC)
  assert.equal(await realpath(arbitrary), other)
  assert.equal(await readFile(collision, 'utf8'), 'mine')
  assert.equal(await realpath(entry('repo b')), repoB)
})

test('configuration failures restore exact link changes and serialized edits reject a stale revision', async t => {
  const env = await fixture(t)
  const { profile, repoA, repoB, repoC, other } = env
  const host = env.start()
  const project = await host.request({ action: 'create', name: 'Transactional', paths: [repoA, repoB], writable: true })
  const ws = env.registry.get(project.workspaceId)
  const member = await env.agent('s-transaction', ws.path)
  env.attach(ws, member)
  const config = path.join(profile, 'powertools-projects.json')
  const update = (name, paths) => host.request({ action: 'update', workspaceId: ws.id, revision: project.revision, name, paths, writable: true })
  await symlink(other, path.join(ws.path, 'my-link'), directoryLink)
  // A missing old link is also part of the state to restore on a failed save.
  await unlink(path.join(ws.path, 'repo b'))
  await rename(config, `${config}.saved`)
  await mkdir(config)
  await assert.rejects(update('Pending', [repoB, repoC]))
  assert.equal(ws.title, 'Transactional')
  assert.deepEqual(await readdir(ws.path).then(names => names.sort()), ['my-link', 'repo-a'])
  assert.equal(await realpath(path.join(ws.path, 'repo-a')), repoA)
  assert.equal(await realpath(path.join(ws.path, 'my-link')), other)
  assert.deepEqual(env.grants(member), [repoA, repoB].sort())
  await rm(config, { recursive: true })
  await rename(`${config}.saved`, config)
  const [winner, stale] = await Promise.allSettled([update('Winner', [repoB]), update('Stale', [repoC])])
  assert.equal(winner.status, 'fulfilled')
  assert.equal(stale.status, 'rejected')
  assert.equal(stale.reason.status, 409)
  await host.stop()
  const reopened = env.start()
  const saved = await reopened.request({ action: 'read', workspaceId: ws.id })
  assert.deepEqual(saved.paths, [repoB])
  assert.deepEqual(env.grants(member), [repoB])
  assert.equal(await realpath(path.join(ws.path, 'my-link')), other)
})

test('failed fresh creations clean their own links and preserve user entries and surviving session cwd', async t => {
  const env = await fixture(t)
  const { profile, repoA, other, registry } = env
  const host = env.start()
  let anchor
  const nativeCreate = registry.create.bind(registry)
  registry.create = async directory => {
    anchor = directory
    await symlink(other, path.join(anchor, 'user-link'), directoryLink)
    throw new Error('failed to register')
  }
  const create = () => host.request({ action: 'create', name: 'Failed', paths: [repoA], writable: true })
  await assert.rejects(create(), { status: 502 })
  assert.deepEqual(await readdir(anchor), ['user-link'])
  assert.equal(await realpath(path.join(anchor, 'user-link')), other)

  // A session can attach after native registration and before the plugin saves its record.
  let member
  registry.create = async (directory, title) => {
    const workspace = await nativeCreate(directory, title)
    member = await env.agent('survivor', directory)
    env.attach(workspace, member)
    return workspace
  }
  await mkdir(path.join(profile, 'powertools-projects.json'))
  await assert.rejects(create(), { status: 502 })
  const [surviving] = registry.list()
  assert.equal(await realpath(member.session.header.cwd), surviving.path)
  assert.equal(await realpath(path.join(surviving.path, 'repo-a')), repoA)
  assert.deepEqual(env.grants(member), [])
})

test('managed projects reject their physical anchor and legacy self-source records remain repairable', async t => {
  const env = await fixture(t)
  const { repoA, repoB, repoC, root, profile } = env
  const host = env.start()
  const damaged = await host.request({ action: 'create', name: 'Damaged', paths: [repoA], writable: true })
  const empty = await host.request({ action: 'create', name: 'Empty', paths: [repoB], writable: true })
  const healthy = await host.request({ action: 'create', name: 'Healthy', paths: [repoC], writable: true })
  const ws = env.registry.get(damaged.workspaceId)
  const emptyWs = env.registry.get(empty.workspaceId)
  const healthyWs = env.registry.get(healthy.workspaceId)
  const alias = path.join(root, 'self-alias')
  await symlink(ws.path, alias, directoryLink)
  for (const self of [ws.path, alias]) {
    await assert.rejects(host.request({ action: 'update', workspaceId: ws.id, revision: damaged.revision, name: 'Invalid', paths: [repoA, self], writable: true }), { status: 409 })
  }
  assert.equal(ws.title, damaged.name)
  const config = path.join(profile, 'powertools-projects.json')
  const saved = JSON.parse(await readFile(config, 'utf8'))
  await host.stop()
  saved.projects.find(p => p.workspaceId === ws.id).paths.push(ws.path)
  saved.projects.find(p => p.workspaceId === emptyWs.id).paths = [emptyWs.path]
  const selfLink = path.join(ws.path, path.basename(ws.path))
  const replacedSelfLink = path.join(emptyWs.path, path.basename(emptyWs.path))
  await symlink(ws.path, selfLink, directoryLink)
  await symlink(repoB, replacedSelfLink, directoryLink)
  await writeFile(config, JSON.stringify(saved))

  const reopened = env.start()
  for (const [workspace, expected] of [[ws, [repoA]], [emptyWs, []], [healthyWs, [repoC]]]) {
    const read = await reopened.request({ action: 'read', workspaceId: workspace.id })
    assert.equal(read.managed, true)
    assert.deepEqual(read.paths, expected)
    assert.deepEqual((await readWorkspaceProjectPaths(profile, workspace)).map(p => p.path), expected)
    const member = await env.agent(`s-${workspace.id}`, workspace.path)
    env.attach(workspace, member)
    assert.deepEqual(env.grants(member), expected)
  }
  await assert.rejects(lstat(selfLink), { code: 'ENOENT' })
  assert.equal(await realpath(replacedSelfLink), repoB)
  const migrated = JSON.parse(await readFile(config, 'utf8'))
  assert.deepEqual(migrated.projects.find(p => p.workspaceId === emptyWs.id).paths, [])
  const sourceLess = await reopened.request({ action: 'read', workspaceId: emptyWs.id })
  await reopened.request({ action: 'update', workspaceId: emptyWs.id, revision: sourceLess.revision, name: 'Repaired', paths: [repoC], writable: true })
  const repaired = JSON.parse(await readFile(config, 'utf8'))
  for (const record of repaired.projects) assert.ok(!record.paths.includes(record.anchorPath))
})

test('multi-root file tree resolve, list-dir, search-files, and boundary containment work across all linked folders', async t => {
  const env = await fixture(t)
  const { repoA, repoB, other } = env
  const host = env.start()
  const project = await host.request({ action: 'create', name: 'Workspace Tree', paths: [repoA, repoB], writable: true })
  const ws = env.registry.get(project.workspaceId)
  const member = await env.agent('s-tree', ws.path)
  env.attach(ws, member)

  // Add an escaping symlink inside repoA pointing outside to `other`
  await symlink(other, path.join(repoA, 'escape-link'), process.platform === 'win32' ? 'junction' : 'dir')

  const resolved = await host.request({ action: 'resolve', sessionId: 's-tree' })
  assert.equal(resolved.workspaceId, ws.id)
  assert.equal(resolved.managed, true)
  assert.equal(resolved.roots.length, 2)

  const rootA = resolved.roots.find(r => r.path === repoA)
  const rootB = resolved.roots.find(r => r.path === repoB)
  assert.ok(rootA && rootB)

  // Default listing omits hidden files and escaping symlinks
  const listedA = await host.request({ action: 'list-dir', sessionId: 's-tree', rootId: rootA.id, relativePath: '' })
  assert.deepEqual(listedA.entries.map(e => e.name), ['src'])

  // Listing with showHidden includes dotfiles but still excludes escaping symlink
  const listedAHidden = await host.request({ action: 'list-dir', sessionId: 's-tree', rootId: rootA.id, relativePath: '', showHidden: true })
  assert.deepEqual(listedAHidden.entries.map(e => e.name), ['src', '.secret-hidden'])

  // Traversal outside root is rejected with 403
  await assert.rejects(
    host.request({ action: 'list-dir', sessionId: 's-tree', rootId: rootA.id, relativePath: '../other' }),
    { status: 403 },
  )
  await assert.rejects(
    host.request({ action: 'list-dir', sessionId: 's-tree', rootId: rootA.id, relativePath: 'escape-link' }),
    { status: 403 },
  )

  // Cross-root file search finds files across both repoA and repoB
  const foundIndex = await host.request({ action: 'search-files', sessionId: 's-tree', query: 'index.js' })
  assert.equal(foundIndex.results.length, 1)
  assert.equal(foundIndex.results[0].rootId, rootA.id)
  assert.equal(foundIndex.results[0].relativePath, 'src/index.js')

  const foundReadme = await host.request({ action: 'search-files', sessionId: 's-tree', query: 'readme' })
  assert.equal(foundReadme.results.length, 1)
  assert.equal(foundReadme.results[0].rootId, rootB.id)
  assert.equal(foundReadme.results[0].name, 'README.md')
})

test('buildLinkNames disambiguates duplicate basenames cleanly', () => {
  const names = buildLinkNames(['/work/frontend/app', '/work/backend/app', '/work/shared'])
  assert.deepEqual(names.map(item => item.name), ['app (frontend)', 'app (backend)', 'shared'])
  const caseVariants = buildLinkNames(['/work/a/Repo', '/work/b/repo'])
  assert.deepEqual(caseVariants.map(item => item.name), ['Repo', 'repo (2)'])
})

test('preserves backward compatibility with legacy v1 native projects and rejects replacement symlinks', async t => {
  const env = await fixture(t)
  const { profile, repoA, repoB, repoC } = env
  const nativeWs = await env.registry.create(repoA, 'Legacy Native')
  await writeFile(path.join(profile, 'powertools-projects.json'), JSON.stringify({
    version: 1,
    projects: [{ workspaceId: nativeWs.id, primaryPath: repoA, extras: [repoB], writable: true }],
  }) + '\n', { mode: 0o600 })

  const host = env.start()
  const read = await host.request({ action: 'read', workspaceId: nativeWs.id })
  assert.equal(read.managed, false)
  assert.equal(read.primaryPath, repoA)
  assert.deepEqual(read.paths, [repoA, repoB])

  // Legacy native workspace still prevents removing its native workspace.path
  await assert.rejects(
    host.request({ action: 'update', workspaceId: nativeWs.id, revision: read.revision, name: 'Legacy Native', paths: [repoB], writable: true }),
    { status: 409 },
  )

  // Symlink replacement defense on container projects
  const container = await host.request({ action: 'create', name: 'Safe Grants', paths: [repoB], writable: true })
  const ws = env.registry.get(container.workspaceId)
  const moved = `${repoB}-moved`
  await rename(repoB, moved)
  await symlink(repoC, repoB, process.platform === 'win32' ? 'junction' : 'dir')
  await host.stop()

  const reopened = env.start()
  const member = await env.agent('s-safe', ws.path)
  env.attach(ws, member)
  assert.deepEqual(env.grants(member), [])
})

test('browse action lists directories, respects showHidden, resolves symlinks, and rejects invalid paths', async t => {
  const env = await fixture(t)
  const { root, repoA, repoB, repoC } = env
  const hiddenDir = path.join(root, '.hidden-dir')
  const linkedDir = path.join(root, 'link-to-c')
  await mkdir(hiddenDir)
  await writeFile(path.join(root, 'plain-file.txt'), 'not a directory')
  await symlink(repoC, linkedDir, process.platform === 'win32' ? 'junction' : 'dir')

  const host = env.start()
  const listing = await host.request({ action: 'browse', path: root })
  assert.equal(listing.path, root)
  assert.ok(listing.crumbs.length >= 2)
  assert.equal(listing.crumbs.at(-1).path, root)
  assert.equal(listing.parent, listing.crumbs.at(-2).path)
  assert.ok(listing.entries.some(e => e.name === 'repo-a' && e.path === repoA))
  assert.ok(listing.entries.some(e => e.name === 'repo b' && e.path === repoB))
  assert.ok(listing.entries.some(e => e.name === 'link-to-c' && e.path === repoC))
  assert.equal(listing.entries.some(e => e.name === 'plain-file.txt'), false)
  assert.equal(listing.entries.some(e => e.name === '.hidden-dir'), false)

  const withHidden = await host.request({ action: 'browse', path: root, showHidden: true })
  assert.ok(withHidden.entries.some(e => e.name === '.hidden-dir' && e.hidden === true))

  const homeListing = await host.request({ action: 'browse' })
  assert.ok(path.isAbsolute(homeListing.path))

  await assert.rejects(host.request({ action: 'browse', path: 'relative/path' }), { status: 400 })
  await assert.rejects(host.request({ action: 'browse', path: path.join(root, 'plain-file.txt') }), { status: 400 })
  await assert.rejects(host.request({ action: 'browse', path: path.join(root, 'does-not-exist') }), { status: 404 })
})

test('subagents in container projects inherit grants/prompt, persisted sessions resolve roots, and instructions scan linked repos', async t => {
  const env = await fixture(t)
  const { root, profile, repoA, repoB } = env
  await writeFile(path.join(repoA, 'AGENTS.md'), '# Alpha Rules\n')
  await writeFile(path.join(repoB, 'CLAUDE.md'), '# Beta Rules\n')

  const host = env.start()
  const created = await host.request({ action: 'create', name: 'Linked Suite', paths: [repoA, repoB], writable: true })
  const ws = env.registry.get(created.workspaceId)

  // Subagent spawned inside container directory automatically gets writable grants and prompt context
  const sub = await env.agent('sub-1', ws.path, 'subagent')
  assert.deepEqual(env.grants(sub), [repoB, repoA].sort())
  assert.match(host.context(sub), /multi-directory project container/)

  // Persisted/cold session not in activeAgents still resolves project roots via sessionPersistence fallback
  env.persistedSessions.push({ id: 'cold-session-1', cwd: ws.path })
  const resolved = await host.request({ action: 'resolve', sessionId: 'cold-session-1' })
  assert.equal(resolved.workspaceId, ws.id)
  assert.deepEqual(resolved.roots.map(r => r.path), [repoA, repoB])

  // Instructions panel discovers AGENTS.md / CLAUDE.md across ALL linked project folders
  const instr = instructionOperations({
    workspaceRegistry: env.registry,
    profileContext: { dir: profile, home: path.join(root, 'fake-home') },
  })
  const listed = await instr({ action: 'list', workspaceId: ws.id }, signal)
  const alphaAgents = listed.instructions.find(item => item.path === path.join(repoA, 'AGENTS.md'))
  const betaClaude = listed.instructions.find(item => item.path === path.join(repoB, 'CLAUDE.md'))
  assert.ok(alphaAgents && alphaAgents.exists && alphaAgents.scopeLabel === '工程 · repo-a')
  assert.ok(betaClaude && betaClaude.exists && betaClaude.scopeLabel === '工程 · repo b')
})
