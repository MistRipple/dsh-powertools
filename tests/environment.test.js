import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { environmentOperations } from '../lib/environment.js'

function fixtureContext({ root, workspacePath }) {
  const agent = { id: 'live-1', ctx: {} }
  const presetService = {
    async list() {
      return [
        { id: 'default', name: 'Default', isDefault: true },
        { id: 'broken', broken: 'activation failed' },
      ]
    },
    async remoteExportList() { return { presets: [{ id: 'default', isDefault: true }] } },
    async compositionInventory() {
      return [{ id: 'default', isDefault: true, rows: [
        { entryId: 'plugin-a', moduleName: 'plugin-a', enabled: true, fiberState: 2 },
        { entryId: 'plugin-b', moduleName: 'plugin-b', enabled: 'conditional', condition: 'platform === darwin', fiberState: 4 },
      ] }]
    },
    presetForSession: () => 'default',
    composedPreset: () => 'default',
    inspectCompositions: () => [{ id: 'default', modules: [{ moduleName: 'plugin-a', useHostBase: true }], leakedServices: [] }],
  }
  const services = {
    agentPresets: presetService,
    agents: { list: () => [agent], get: () => agent },
    sessions: { list: () => [{ header: { id: 'live-1', cwd: workspacePath, agentPreset: 'default' } }] },
    sessionPersistence: {
      async list() {
        return [{ header: { id: 'live-1', createdAt: 1000, cwd: workspacePath, agentPreset: 'default' }, sizeBytes: 12, location: { kind: 'jsonl', path: path.join(root, 'session.jsonl') } }]
      },
    },
    workspaceRegistry: {
      archivedSessionIds: [],
      list: () => [{ workspaceId: 'ws1', title: 'Project', path: workspacePath, sessionIds: ['live-1'] }],
    },
  }
  return { get: name => services[name] }
}

test('environment overview exposes preset and revision evidence without declaration content', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dpt-environment-'))
  const workspacePath = path.join(root, 'project')
  await mkdir(workspacePath)
  try {
    const result = await environmentOperations(fixtureContext({ root, workspacePath }))({ action: 'list' }, new AbortController().signal)
    assert.deepEqual(result.presets.map(row => [row.id, row.isDefault]), [['default', true], ['broken', false]])
    assert.equal(result.compositions[0].rows[1].enabled, 'conditional')
    assert.equal(result.compositions[0].rows[1].fiberState, 'disposed')
    assert.equal(result.sessions[0].composedPreset, 'default')
    assert.equal(result.sessions[0].revisionEvidence[0].id, 'default')
    assert.equal(result.workspaces[0].folder.state, 'available')
    assert.equal(result.workspaces[0].recordedBytes, 12)
    assert.equal(Object.hasOwn(result, 'content'), false)
    assert.equal(JSON.stringify(result).includes('raw'), false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('environment overview keeps path members and child-only registrations drillable', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dpt-environment-members-'))
  const workspacePath = path.join(root, 'project')
  await mkdir(workspacePath)
  try {
    const context = fixtureContext({ root, workspacePath })
    context.get('sessions').list = () => []
    context.get('workspaceRegistry').archivedSessionIds = ['archived-root']
    context.get('workspaceRegistry').list = () => [{ workspaceId: 'ws1', title: 'Project', path: workspacePath, sessionIds: [] }]
    context.get('sessionPersistence').list = async () => [
      { header: { id: 'archived-root', createdAt: 1000, cwd: workspacePath }, sizeBytes: 5, location: { kind: 'jsonl', path: path.join(root, 'archived.jsonl') } },
      { header: { id: 'child-only', createdAt: 1100, cwd: workspacePath, parentSession: 'archived-root', origin: 'subagent' }, sizeBytes: 7, location: { kind: 'jsonl', path: path.join(root, 'child.jsonl') } },
    ]
    const result = await environmentOperations(context)({ action: 'list' }, new AbortController().signal)
    assert.deepEqual(result.workspaces[0].sessionIds, ['archived-root', 'child-only'])
    assert.equal(result.workspaces[0].sessionCount, 2)
    assert.equal(result.workspaces[0].activeCount, 0)
    assert.equal(result.workspaces[0].archivedCount, 1)
    assert.equal(result.workspaces[0].childCount, 1)
    assert.equal(result.orphan.sessionCount, 0)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('environment overview distinguishes missing registered folders from orphaned registrations', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'dpt-environment-missing-'))
  const missing = path.join(root, 'missing')
  const orphan = path.join(root, 'orphan')
  try {
    const context = fixtureContext({ root, workspacePath: missing })
    context.get('sessions').list = () => []
    context.get('sessionPersistence').list = async () => [
      { header: { id: 'orphan-1', createdAt: 2000, cwd: orphan }, sizeBytes: 8, location: { kind: 'jsonl', path: path.join(root, 'orphan.jsonl') } },
    ]
    context.get('workspaceRegistry').list = () => [{ workspaceId: 'missing-ws', title: 'Missing', path: missing, sessionIds: [] }]
    const result = await environmentOperations(context)({ action: 'list' }, new AbortController().signal)
    assert.equal(result.workspaces[0].folder.state, 'missing')
    assert.equal(result.workspaces[0].registered, true)
    assert.equal(result.orphan.sessionCount, 1)
    assert.equal(result.orphan.recordedBytes, 8)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
