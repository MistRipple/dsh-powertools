import assert from 'node:assert/strict'
import { access, mkdir, mkdtemp, readFile, realpath, rename, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { instructionOperations } from '../lib/instructions.js'

async function fixture(t) {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'dpt-instruction-scopes-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const profile = path.join(root, 'profile')
  await mkdir(profile)
  const previousAgentsHome = process.env.DSH_AGENTS_HOME
  process.env.DSH_AGENTS_HOME = path.join(root, 'agents-home')
  t.after(() => {
    if (previousAgentsHome === undefined) delete process.env.DSH_AGENTS_HOME
    else process.env.DSH_AGENTS_HOME = previousAgentsHome
  })
  const workspace = { id: 'test-workspace', path: path.join(profile, 'projects', 'container') }
  await mkdir(workspace.path, { recursive: true })
  const run = instructionOperations({
    profileContext: { home: path.join(root, 'dsh-home'), dir: profile },
    workspaceRegistry: { get: id => id === workspace.id ? workspace : undefined },
  })
  const request = body => run({ workspaceId: workspace.id, ...body }, new AbortController().signal)
  async function configure(record) {
    await writeFile(path.join(profile, 'powertools-projects.json'), JSON.stringify({
      version: 2, projects: [{ workspaceId: workspace.id, writable: true, ...record }],
    }))
  }
  const select = paths => configure({ kind: 'container', anchorPath: workspace.path, paths })
  return { root, profile, workspace, request, configure, select }
}

const titlePath = file => file.split(path.sep).join('/')

function rowAt(rows, dir, name = 'AGENTS.md') {
  const file = path.join(dir, name)
  const matches = rows.filter(row => row.path === file)
  assert.equal(matches.length, 1, `expected exactly one row for ${file}`)
  return matches[0]
}

test('linked folders share inherited rules and retain their own filenames, scopes and edit targets', async t => {
  const { root, select, request } = await fixture(t)
  const repo = path.join(root, 'monorepo')
  const packages = path.join(repo, 'packages')
  const web = path.join(packages, 'web')
  const api = path.join(packages, 'api')
  await Promise.all([path.join(repo, '.git'), web, api].map(dir => mkdir(dir, { recursive: true })))
  await writeFile(path.join(repo, 'AGENTS.md'), 'shared')
  await writeFile(path.join(packages, 'CLAUDE.md'), 'inherited')
  await writeFile(path.join(web, 'AGENTS.local.md'), 'overlay')
  await select([web, api])

  const { instructions } = await request({ action: 'list' })
  const shared = rowAt(instructions, repo)
  const inherited = rowAt(instructions, packages, 'CLAUDE.md')
  const overlay = rowAt(instructions, web, 'AGENTS.local.md')
  const anchor = rowAt(instructions, api)
  assert.equal(shared.displayPath, titlePath(shared.path))
  assert.equal(shared.scopeLabel, '仓库根目录 · 由 api、web 继承')
  assert.equal(inherited.displayPath, titlePath(inherited.path))
  assert.equal(inherited.scopeLabel, '上级目录 · 由 api、web 继承')
  assert.equal(overlay.displayPath, 'web/AGENTS.local.md')
  assert.equal(overlay.scopeLabel, '工程 · web')
  assert.equal(overlay.localOverlay, true)
  assert.equal(anchor.displayPath, 'api/AGENTS.md')
  assert.equal(anchor.scopeLabel, '工程 · api')
  assert.equal(anchor.exists, false)
  assert.equal(anchor.primary, true)

  const preview = await request({ action: 'preview', id: shared.id })
  await select([api, web])
  const reordered = (await request({ action: 'list' })).instructions
  assert.deepEqual(rowAt(reordered, repo), shared)
  assert.deepEqual(rowAt(reordered, packages, 'CLAUDE.md'), inherited)
  await request({ action: 'save', id: anchor.id, revision: null, content: 'api rules' })
  assert.equal(await readFile(anchor.path, 'utf8'), 'api rules')
  const { recovery } = await request({ action: 'remove', id: shared.id, confirm: shared.id, revision: preview.revision })
  await assert.rejects(access(shared.path), { code: 'ENOENT' })
  assert.equal(await readFile(path.join(recovery, shared.name), 'utf8'), 'shared')
  assert.equal(await readFile(anchor.path, 'utf8'), 'api rules')
})

test('a folder selected both directly and through a descendant owns its creatable anchor in either order', async t => {
  const { root, select, request } = await fixture(t)
  const repo = path.join(root, 'monorepo')
  const parent = path.join(repo, 'packages')
  const child = path.join(parent, 'ui')
  await mkdir(path.join(repo, '.git'), { recursive: true })
  await mkdir(child, { recursive: true })
  await select([child, parent])
  const nested = rowAt((await request({ action: 'list' })).instructions, parent)
  assert.equal(nested.primary, true)
  assert.equal(nested.displayPath, 'packages/AGENTS.md')
  assert.equal(nested.scopeLabel, '工程 · packages · 由 ui 继承')
  await select([parent, child])
  assert.deepEqual(rowAt((await request({ action: 'list' })).instructions, parent), nested)
})

test('the container cwd has its own instruction chain up to the actual git root', async t => {
  const { root, profile, workspace, select, request } = await fixture(t)
  const folder = path.join(root, 'source')
  await mkdir(folder)
  await mkdir(path.join(profile, '.git'))
  await writeFile(path.join(profile, 'CLAUDE.md'), 'container repo')
  await writeFile(path.join(profile, 'projects', 'AGENTS.local.md'), 'container parent')
  await writeFile(path.join(workspace.path, 'AGENTS.md'), 'container cwd')
  await writeFile(path.join(folder, 'AGENTS.md'), 'linked folder')
  await select([folder])
  const { instructions } = await request({ action: 'list' })
  const parent = rowAt(instructions, profile, 'CLAUDE.md')
  const intermediate = rowAt(instructions, path.join(profile, 'projects'), 'AGENTS.local.md')
  const container = rowAt(instructions, workspace.path)
  const selected = rowAt(instructions, folder)
  assert.equal(parent.displayPath, titlePath(parent.path))
  assert.equal(parent.scopeLabel, '仓库根目录 · 由 工作区容器 继承')
  assert.equal(intermediate.scopeLabel, '上级目录 · 由 工作区容器 继承')
  assert.equal(container.scopeLabel, '工作区容器')
  assert.equal(container.displayPath, 'AGENTS.md')
  assert.equal(container.primary, true)
  assert.equal(selected.scopeLabel, '工程 · source')
  assert.equal(selected.displayPath, 'source/AGENTS.md')
})

test('instruction actions skip a stored folder when its path disappears or resolves to another directory', async t => {
  const { root, workspace, select, request } = await fixture(t)
  const parent = path.join(root, 'projects')
  const selected = path.join(parent, 'web')
  const otherParent = path.join(root, 'other')
  const other = path.join(otherParent, 'web')
  await Promise.all([selected, other].map(dir => mkdir(dir, { recursive: true })))
  await Promise.all([selected, other].map(dir => writeFile(path.join(dir, 'AGENTS.md'), 'rules')))
  await select([selected])
  const selectedRule = rowAt((await request({ action: 'list' })).instructions, selected)
  const { id, revision } = await request({ action: 'preview', id: selectedRule.id })
  await rename(parent, path.join(root, 'moved'))
  const missing = (await request({ action: 'list' })).instructions
  assert.equal(missing.some(row => row.id === id), false)
  assert.equal(rowAt(missing, workspace.path).scopeLabel, '工作区容器')

  await symlink(otherParent, parent, process.platform === 'win32' ? 'junction' : 'dir')
  assert.equal((await request({ action: 'list' })).instructions.some(row => row.id === id), false)
  await assert.rejects(request({ action: 'preview', id }), { status: 404 })
  await assert.rejects(request({ action: 'save', id, revision, content: 'new' }), { status: 404 })
  await assert.rejects(request({ action: 'remove', id, revision, confirm: id }), { status: 404 })
  assert.equal(await readFile(path.join(other, 'AGENTS.md'), 'utf8'), 'rules')
})

test('native workspaces retain standalone labels and include their primary directory once alongside extras', async t => {
  const { root, workspace, request, configure } = await fixture(t)
  const repo = path.join(root, 'repo')
  const extra = path.join(root, 'extra')
  workspace.path = path.join(repo, 'app')
  await Promise.all([workspace.path, path.join(repo, '.git'), extra].map(dir => mkdir(dir, { recursive: true })))
  await writeFile(path.join(repo, 'AGENTS.md'), 'native')
  const standalone = (await request({ action: 'list' })).instructions
  const original = rowAt(standalone, repo)
  assert.equal(original.displayPath, 'AGENTS.md')
  assert.equal(original.scopeLabel, '项目根目录')
  assert.equal(rowAt(standalone, workspace.path).displayPath, 'app/AGENTS.md')
  assert.equal(rowAt(standalone, workspace.path).scopeLabel, '项目子目录 · app')
  await configure({ kind: 'native', primaryPath: workspace.path, extras: [extra] })
  const { instructions } = await request({ action: 'list' })
  assert.equal(rowAt(instructions, repo).id, original.id)
  assert.equal(rowAt(instructions, workspace.path).scopeLabel, '工程 · app')
  assert.equal(rowAt(instructions, extra).scopeLabel, '工程 · extra')
  assert.equal(instructions.some(row => row.scopeLabel.includes('容器')), false)
})
