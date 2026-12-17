import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { setTimeout } from 'node:timers/promises'
import semver from 'semver'
import { constants } from 'node:fs'
import { enhanceDraft, extractEnhanceContext } from '../lib/enhance.js'
import { mcpAction, mcpList } from '../lib/mcp.js'
import { readOpenFlags, stdioFields } from '../lib/platform.js'
import { sessionOperations } from '../lib/sessions.js'
import { parseSkill, skillOperations } from '../lib/skills.js'
import { credentialOperations } from '../lib/credentials.js'
import { jobOperations, scheduleOperations } from '../lib/tasks.js'
import { instructionOperations } from '../lib/instructions.js'

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url)))

test('DSH and default SemVer semantics admit reviewed and future 0.3.x releases', () => {
  for (const includePrerelease of [true, false]) {
    for (const version of [
      '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.3', '0.3.0-rc.4', '0.3.0-rc.10',
      '0.3.0', '0.3.1', '0.3.99', '0.2.3-alpha.2', '0.2.2-rc.5',
    ]) {
      assert.ok(semver.satisfies(version, manifest.engines.dsh, { includePrerelease }))
    }
    for (const version of [
      '0.2.3-alpha.1', '0.2.2-rc.4', '0.2.4', '0.3.0-alpha.1', '0.3.0-rc.0',
      '0.4.0-rc.1', '0.4.0',
    ]) {
      assert.ok(!semver.satisfies(version, manifest.engines.dsh, { includePrerelease }))
    }
  }
})

test('Win32 and POSIX stdio keep whitespace inside independent arguments', () => {
  const args = ['C:\\Program Files\\mcp server.js', 'a b', 'literal;char']
  assert.deepEqual(stdioFields(' C:\\Program Files\\node.exe ', args, 'C:\\Isolated workspace', 'win32'), {
    command: 'C:\\Program Files\\node.exe', args, cwd: 'C:\\Isolated workspace',
  })
  assert.equal(stdioFields('/opt/example dir/node', ['arg a'], '/tmp/example dir', 'darwin').command, '/opt/example dir/node')
  assert.throws(() => stdioFields('npm.cmd', args, 'C:\\temp', 'win32'), /\.exe/)
  assert.throws(() => stdioFields('node.exe', args, 'some\\folder', 'win32'), /绝对路径/)
})

test('enhancement keeps the original as the sole user message and ignores reasoning', async () => {
  let options
  const llm = { async *stream(input) {
    options = input
    yield { type: 'reasoning-delta', index: 0, text: 'private reasoning' }
    yield { type: 'text-delta', index: 1, text: '目标' }
    yield { type: 'block-end', index: 1, block: { type: 'text', text: '目标：修改草稿' } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  } }
  const result = await enhanceDraft(llm, { provider: 'configured', model: 'selected' }, '修改草稿', new AbortController().signal)
  assert.deepEqual(options.messages, [{ role: 'user', content: [{ type: 'text', text: '修改草稿' }] }])
  assert.equal(options.sessionId, undefined)
  assert.equal(options.tools, undefined)
  assert.deepEqual(result, { text: '目标：修改草稿', model: 'selected', provider: 'configured', contextTurns: 0 })
})

test('enhancement cancels and times out even if the provider stalls', async () => {
  const llm = { async *stream() { await setTimeout(50) } }
  const selection = { provider: 'fixture', model: 'fixture' }
  const controller = new AbortController()
  const cancelled = enhanceDraft(llm, selection, 'Draft', controller.signal)
  controller.abort()
  await assert.rejects(cancelled, { status: 409 })
  await assert.rejects(enhanceDraft(llm, selection, 'Draft', new AbortController().signal, 5), { status: 504 })
})

test('MCP list never returns configured secrets and inherited entries refuse mutation', async () => {
  const secret = 'secret-fixture'
  const entry = { transport: 'stdio', command: '/private/setup', args: [secret], env: { TOKEN: secret }, enabled: true }
  const settings = {
    writable: true,
    describe: () => [{ ns: 'mcp-manager', revision: 11,
      value: { servers: { user: entry, inherited: entry } }, base: { servers: { inherited: entry } }, user: { servers: { user: entry } } }],
    mutate: () => assert.fail('must not mutate'),
  }
  const manager = {
    list: () => [
      { name: 'user', configured: true, status: { state: 'reconnecting', attempt: 2, maxAttempts: 5, nextRetryAtMs: 1000, lastError: secret } },
      { name: 'inherited', configured: true, status: { state: 'waiting-authorization', reason: 'expired', lastError: secret },
        authorization: { phase: 'waiting-browser', authorizationUrl: secret } },
      { name: 'plugin', configured: true, status: { state: 'connected', toolCount: 3, connectedAt: 2000 } },
    ],
    probe: async () => ({ ok: false, stage: 'list', durationMs: 10, closeConfirmed: false, cleanupError: secret, message: secret }),
  }
  const list = mcpList(manager, settings)
  assert.doesNotMatch(JSON.stringify(list), /secret-fixture|\/private\/setup|TOKEN/)
  assert.deepEqual(list.servers.map(row => [row.source, row.editable]), [['user', true], ['inherited', false], ['plugin', false]])
  assert.deepEqual(list.servers[0].diagnostics, { state: 'reconnecting', attempt: 2, maxAttempts: 5, nextRetryAtMs: 1000 })
  assert.deepEqual(list.servers[1].diagnostics.authorization, { phase: 'waiting-browser', hasError: false })
  assert.equal(list.servers[2].diagnostics.connectedAt, 2000)
  const probe = await mcpAction(manager, settings, { action: 'probe', name: 'user' })
  assert.deepEqual(probe.cleanup, { failed: true, closeConfirmed: false })
  assert.equal(probe.stage, 'list')
  assert.doesNotMatch(JSON.stringify(probe), /secret-fixture/)
  await assert.rejects(mcpAction(manager, settings, { action: 'remove', name: 'inherited', revision: 11 }), { status: 409 })
  await assert.rejects(mcpAction(manager, settings, { action: 'disable', name: 'user', revision: 10 }), { status: 409 })
})

test('Skill list reports the catalog scope used for a live session and its default fallback', async () => {
  const workspace = { path: process.cwd(), sessionIds: ['s1'] }
  const session = {}
  const defaultKey = {}
  let live = true
  let releases = 0
  const list = skillOperations({
    profileContext: { dir: workspace.path },
    workspaceRegistry: { get: () => workspace },
    agents: { get: () => live ? session : undefined },
    skills: { list: ({ scope }) => { assert.equal(scope, defaultKey); return [] } },
    agentPresets: {
      serviceFor: agent => {
        assert.equal(agent, session)
        return { list: ({ scope }) => { assert.equal(scope, session); return [] } }
      },
      acquireScope: async () => ({ key: defaultKey, [Symbol.asyncDispose]: async () => { releases++ } }),
    },
  })
  const signal = new AbortController().signal
  const request = { action: 'list', workspaceId: 'work', sessionId: 's1' }
  assert.deepEqual((await list(request, signal)).catalogScope, { kind: 'session', sessionId: 's1' })
  live = false
  assert.deepEqual((await list(request, signal)).catalogScope, { kind: 'default', fallback: true })
  assert.equal(releases, 1)
})

test('Skill parser accepts DSH invocation fields and keeps custom YAML data and CRLF', () => {
  const raw = ['---', 'name: sample-skill', 'description: A description', 'custom: {keep: yes}', 'user-invocable: false', '---', '', 'Instruction'].join('\r\n')
  const { data, eol, body } = parseSkill(raw)
  assert.deepEqual(data.custom, { keep: 'yes' })
  assert.equal(data['user-invocable'], false)
  assert.equal(eol, '\r\n')
  assert.equal(body, '\r\nInstruction')
  assert.throws(() => parseSkill(raw.replace('user-invocable', 'userInvocable')), /disable-model-invocation/)
})

test('platform readOpenFlags omits POSIX-only flags on win32 and includes them on darwin', () => {
  assert.equal(readOpenFlags('win32'), constants.O_RDONLY)
  assert.equal(readOpenFlags('darwin'), constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
})

test('MCP transport switch clears opposite-transport fields for flat settings schema', async () => {
  let mutated
  const entry = { transport: 'stdio', command: 'node', args: ['/a.js'], cwd: '/tmp', env: { K: '${credential:K}' }, url: '', headers: {}, enabled: false }
  const settings = {
    writable: true,
    describe: () => [{ ns: 'mcp-manager', revision: 4, value: { servers: { demo: entry } }, base: { servers: {} }, user: { servers: { demo: entry } } }],
    mutate: async (ns, ops, rev) => { mutated = { ns, ops, rev } },
  }
  const manager = { list: () => [{ name: 'demo', configured: true, status: { state: 'disabled' } }] }
  await mcpAction(manager, settings, { action: 'edit', name: 'demo', revision: 4, transport: 'streamable-http', url: 'https://example.com/mcp' })
  assert.equal(mutated.ns, 'mcp-manager')
  assert.equal(mutated.rev, 4)
  const byField = Object.fromEntries(mutated.ops.map(op => [op.path.at(-1), op.value]))
  assert.deepEqual(byField, {
    transport: 'streamable-http',
    command: '',
    args: [],
    cwd: '',
    env: {},
    url: 'https://example.com/mcp',
    headers: {},
  })
})

test('Skill repository refresh swaps cached snapshots and removal leaves installed copies', async () => {
  const { mkdtemp, mkdir, readFile, writeFile, cp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { githubRepository, skillRepositories } = await import('../lib/skill-repositories.js')
  const profile = await mkdtemp(join(tmpdir(), 'dpt-repositories-'))
  const signal = new AbortController().signal
  const url = 'https://github.com/example/tools'
  let head = 'a'.repeat(40)
  const clone = async (source, target) => {
    assert.equal(source, `${url}.git`)
    const folder = join(target, 'skills', 'example-skill')
    await mkdir(folder, { recursive: true })
    await writeFile(join(folder, 'SKILL.md'), '---\nname: example-skill\ndescription: Fixture skill\n---\nInstructions\n')
    await writeFile(join(folder, 'resource.txt'), 'reference')
    return head
  }
  const operation = skillRepositories(profile, async file => ({ text: await readFile(file, 'utf8') }), parseSkill, clone)
  try {
    assert.throws(() => githubRepository('https://github.com.example.com/example/tools'), { status: 400 })
    const { repository } = await operation({ action: 'repository-add', url }, signal)
    await assert.rejects(operation({ action: 'repository-add', url: `${url}.git` }, signal), { status: 409 })
    const selection = { repositoryId: repository.id, commit: repository.commit, skillId: repository.skills[0].id }
    assert.equal(repository.skills[0].relative, undefined)
    assert.match((await operation({ action: 'repository-preview', ...selection }, signal)).markdown, /Instructions/)
    const { directory } = await operation({ action: 'repository-install', ...selection }, signal)
    const installed = join(profile, 'installed-copy')
    await cp(directory, installed, { recursive: true })
    head = 'b'.repeat(40)
    await operation({ action: 'repository-refresh', ...selection }, signal)
    await assert.rejects(operation({ action: 'repository-install', ...selection }, signal), { status: 409 })
    await operation({ action: 'repository-remove', repositoryId: repository.id, confirm: repository.id }, signal)
    assert.deepEqual(await operation({ action: 'repository-list' }, signal), { repositories: [] })
    assert.equal(await readFile(join(installed, 'resource.txt'), 'utf8'), 'reference')
  } finally {
    await rm(profile, { recursive: true, force: true })
  }
})

test('enhancement retains the human question and final answer across long tool-driven exchanges', () => {
  const user = text => ({ type: 'user/message', surfaceOp: 'append', data: { source: { kind: 'user' }, content: [{ type: 'text', text }] } })
  const reply = text => ({ type: 'assistant/message', surfaceOp: 'append', data: { message: {
    id: 'reply', source: { kind: 'model', provider: 'p', model: 'm', replayState: 'private state' }, content: [{ type: 'text', text }],
  } } })
  const events = [user('旧问题'), reply('旧答案'), user('要修的是概览筛选'),
    ...Array.from({ length: 8 }, (_, index) => reply(`进度 ${index}`)), reply('已定位。' + '中'.repeat(4000) + '保留上次结果。'),
    { ...user('内部替换'), surfaceOp: { op: 'replace', startSeq: 0, endSeq: 2 } },
    user('先只处理工作区筛选'),
  ]
  const { turns } = extractEnhanceContext({ session: { snapshotEvents: () => events } })
  assert.deepEqual(turns.map(turn => turn.role), ['user', 'assistant', 'user', 'assistant', 'user'])
  assert.equal(turns[2].content[0].text, '要修的是概览筛选')
  assert.match(turns[3].content[0].text, /^已定位。.*….*保留上次结果。$/s)
  assert.ok(turns[3].content[0].text.length <= 2400)
  assert.equal(turns[4].content[0].text, '先只处理工作区筛选')
  assert.doesNotMatch(JSON.stringify(turns), /进度|private state|内部替换/)
})

test('enhancement extracts bounded session context and selects lowest reasoning effort via prepareCall', async () => {
  const agent = {
    session: {
      header: { cwd: '/work/old-dir' },
      snapshotEvents: () => [
        { type: 'working-directory/change', data: { cwd: '/work/magi-code' } },
        { type: 'user/message', data: { source: { kind: 'model-selection' }, content: [{ type: 'text', text: 'internal model change' }] } },
        { type: 'user/message', data: { source: { kind: 'action-cards' }, content: [{ type: 'text', text: 'internal card' }] } },
        { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '看一下 MCP 探测失败的原因' }] } },
        { type: 'assistant/message', data: { message: { source: { kind: 'model' }, content: [{ type: 'reasoning', text: 'secret chain' }, { type: 'tool-use', name: 'read' }, { type: 'text', text: '主要原因是 stdio 路径未做引号转义。' }] } } },
      ],
    },
  }
  const context = extractEnhanceContext(agent)
  assert.deepEqual(context.turns.map(message => [message.role, message.content]), [
    ['user', [{ type: 'text', text: '看一下 MCP 探测失败的原因' }]],
    ['assistant', [{ type: 'text', text: '主要原因是 stdio 路径未做引号转义。' }]],
  ])

  let dispatched
  const llm = {
    async prepareCall(config, _signal, configure) {
      const next = configure({ maxTokens: config.maxTokens }, {
        name: 'DeepSeek-V4.1-Flash',
        reasoning: { efforts: [{ id: 'off', name: 'Off' }, { id: 'high', name: 'High' }] },
      })
      return {
        config: { ...config, ...next },
        async *stream(options) {
          dispatched = options
          yield { type: 'block-end', index: 0, block: { type: 'text', text: '目标：修复 stdio 路径引号转义导致的 MCP 探测失败。' } }
          yield { type: 'finish', reason: { kind: 'stop' } }
        },
      }
    },
  }
  const result = await enhanceDraft(
    llm,
    { provider: 'deepseek-official', model: 'deepseek-v4.1-flash', reasoningEffort: 'high' },
    '顺手修一下上面那个问题',
    new AbortController().signal,
    45_000,
    context,
  )
  assert.equal(dispatched.reasoningEffort, 'off')
  assert.deepEqual(dispatched.messages, [...context.turns, { role: 'user', content: [{ type: 'text', text: '顺手修一下上面那个问题' }] }])
  assert.doesNotMatch(dispatched.system, /magi-code|stdio|<session_context>/)
  assert.doesNotMatch(JSON.stringify(dispatched.messages), /secret chain|internal card|internal model change/)
  assert.deepEqual(result, {
    text: '目标：修复 stdio 路径引号转义导致的 MCP 探测失败。',
    model: 'DeepSeek-V4.1-Flash',
    provider: 'deepseek-official',
    contextTurns: 2,
  })
})

test('sessionOperations lists all sessions including multi-level subagents and cascade-deletes recoverably while preserving forks and workspaces', async () => {
  const { mkdtemp, mkdir, writeFile, rm, access } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = await mkdtemp(join(tmpdir(), 'dpt-sessions-'))
  const profileDir = join(root, 'profile')
  const workspaceDir = join(root, 'workspace')
  const sessionsRoot = join(root, 'sessions', 'proj')
  await mkdir(profileDir, { recursive: true })
  await mkdir(workspaceDir, { recursive: true })
  await writeFile(join(workspaceDir, 'keep.txt'), 'workspace file\n')

  async function seed(id) {
    const dir = join(sessionsRoot, id)
    await mkdir(dir, { recursive: true })
    const file = join(dir, 'session.v4.jsonl.zstd')
    await writeFile(file, `fixture:${id}\n`)
    await writeFile(join(dir, 'session.lock'), '')
    return { dir, file }
  }

  const parent = await seed('session-parent')
  const sub1 = await seed('subagent-l1')
  const sub2 = await seed('subagent-l2')
  const fork = await seed('session-fork')
  const locked = await seed('session-locked')

  let snapshots = [
    { header: { id: 'session-parent', createdAt: 1000, cwd: workspaceDir, isSeeded: false }, sizeBytes: 120, location: { kind: 'jsonl', path: parent.file } },
    { header: { id: 'subagent-l1', createdAt: 1100, cwd: workspaceDir, parentSession: 'session-parent', origin: 'subagent', delegationDepth: 1, agentPreset: 'research', isSeeded: false }, sizeBytes: 80, location: { kind: 'jsonl', path: sub1.file } },
    { header: { id: 'subagent-l2', createdAt: 1200, cwd: workspaceDir, parentSession: 'subagent-l1', origin: 'subagent', delegationDepth: 2, isSeeded: false }, sizeBytes: 60, location: { kind: 'jsonl', path: sub2.file } },
    { header: { id: 'session-fork', createdAt: 1300, cwd: workspaceDir, parentSession: 'session-parent', isSeeded: true }, sizeBytes: 90, location: { kind: 'jsonl', path: fork.file } },
    { header: { id: 'session-locked', createdAt: 1400, cwd: workspaceDir, isSeeded: false }, sizeBytes: 50, location: { kind: 'jsonl', path: locked.file } },
  ]
  const unarchived = []
  const openedWrites = []
  const ctx = {
    profileContext: { dir: profileDir },
    sessions: { list: () => [], get: () => undefined },
    agents: { get: () => undefined },
    workspaceRegistry: {
      archivedSessionIds: ['session-parent'],
      list: () => [{ workspaceId: 'ws1', title: 'proj', path: workspaceDir, sessionIds: ['session-parent', 'session-fork'] }],
      unarchiveSession: async id => { unarchived.push(id) },
      unpinSession: async () => {},
    },
    sessionPersistence: {
      list: async () => snapshots,
      open: async (id, accessMode) => {
        assert.equal(accessMode, 'write')
        if (id === 'session-locked') {
          const err = new Error('owned')
          err.name = 'SessionAlreadyOwnedError'
          throw err
        }
        openedWrites.push(id)
        return { close: async () => {} }
      },
    },
  }
  const op = sessionOperations(ctx)
  try {
    const signal = new AbortController().signal
    const listed = await op({ action: 'list' }, signal)
    assert.equal(listed.sessions.length, 5)
    const parentRow = listed.sessions.find(s => s.id === 'session-parent')
    assert.deepEqual(parentRow.descendantSubagentIds.sort(), ['subagent-l1', 'subagent-l2'])
    assert.equal(parentRow.deletable, true)

    // Locked session refuses deletion with 409 and leaves disk untouched
    await assert.rejects(op({ action: 'delete', sessionId: 'session-locked', confirm: 'session-locked' }, signal), { status: 409 })
    await access(locked.file)

    // Deleting parent cascades to L1 & L2 subagents, preserves fork & workspace files
    const deleted = await op({ action: 'delete', sessionId: 'session-parent', confirm: 'session-parent' }, signal)
    assert.deepEqual(deleted.deletedIds.sort(), ['session-parent', 'subagent-l1', 'subagent-l2'])
    assert.equal(deleted.subagentCount, 2)
    assert.deepEqual(openedWrites.sort(), ['session-parent', 'subagent-l1', 'subagent-l2'])
    assert.ok(unarchived.includes('session-parent'))

    for (const removedDir of [parent.dir, sub1.dir, sub2.dir]) {
      await assert.rejects(access(removedDir))
    }
    await access(fork.file)
    await access(join(workspaceDir, 'keep.txt'))
    const manifestData = JSON.parse(await readFile(join(deleted.recovery, 'manifest.json'), 'utf8'))
    assert.equal(manifestData.rootSessionId, 'session-parent')
    assert.equal(manifestData.items.length, 3)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('sessionOperations batch-delete deduplicates overlapping subagents and rejects atomically if any target is locked', async () => {
  const { mkdtemp, mkdir, writeFile, rm, access } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = await mkdtemp(join(tmpdir(), 'dpt-batch-sessions-'))
  const profileDir = join(root, 'profile')
  const workspaceDir = join(root, 'workspace')
  const sessionsRoot = join(root, 'sessions', 'proj')
  await mkdir(profileDir, { recursive: true })
  await mkdir(workspaceDir, { recursive: true })

  async function seed(id) {
    const dir = join(sessionsRoot, id)
    await mkdir(dir, { recursive: true })
    const file = join(dir, 'session.v4.jsonl.zstd')
    await writeFile(file, `fixture:${id}\n`)
    return { dir, file }
  }

  const a = await seed('batch-a')
  const aSub = await seed('batch-a-sub')
  const b = await seed('batch-b')
  const resident = await seed('batch-resident')

  const snapshots = [
    { header: { id: 'batch-a', createdAt: 1000, cwd: workspaceDir }, sizeBytes: 200, location: { kind: 'jsonl', path: a.file } },
    { header: { id: 'batch-a-sub', createdAt: 1100, cwd: workspaceDir, parentSession: 'batch-a', origin: 'subagent', delegationDepth: 1 }, sizeBytes: 80, location: { kind: 'jsonl', path: aSub.file } },
    { header: { id: 'batch-b', createdAt: 1200, cwd: workspaceDir }, sizeBytes: 150, location: { kind: 'jsonl', path: b.file } },
    { header: { id: 'batch-resident', createdAt: 1300, cwd: workspaceDir }, sizeBytes: 100, location: { kind: 'jsonl', path: resident.file } },
  ]
  const ctx = {
    profileContext: { dir: profileDir },
    sessions: {
      list: () => [{ header: { id: 'batch-resident', createdAt: 1300, cwd: workspaceDir } }],
      get: id => id === 'batch-resident' ? { header: { id } } : undefined,
    },
    agents: { get: () => undefined },
    workspaceRegistry: {
      archivedSessionIds: ['batch-b'],
      list: () => [{ workspaceId: 'ws1', title: 'proj', path: workspaceDir, sessionIds: ['batch-a', 'batch-b', 'batch-resident'] }],
      unarchiveSession: async () => {},
      unpinSession: async () => {},
    },
    sessionPersistence: {
      list: async () => snapshots,
      open: async () => ({ close: async () => {} }),
    },
  }
  const op = sessionOperations(ctx)
  try {
    const signal = new AbortController().signal
    // Including resident session aborts entire batch before moving batch-a or batch-b
    await assert.rejects(
      op({ action: 'batch-delete', sessionIds: ['batch-a', 'batch-resident'], confirm: true }, signal),
      { status: 409 },
    )
    await access(a.file)
    await access(b.file)

    // Selecting both parent and its own subagent deduplicates cleanly and deletes all 3 targets once
    const result = await op({ action: 'batch-delete', sessionIds: ['batch-a', 'batch-a-sub', 'batch-b'], confirm: true }, signal)
    assert.deepEqual(result.deletedIds.sort(), ['batch-a', 'batch-a-sub', 'batch-b'])
    assert.equal(result.requestedCount, 3)
    assert.equal(result.subagentCount, 1)
    for (const removedDir of [a.dir, aSub.dir, b.dir]) {
      await assert.rejects(access(removedDir))
    }
    await access(resident.file)
    const manifestData = JSON.parse(await readFile(join(result.recovery, 'manifest.json'), 'utf8'))
    assert.deepEqual(manifestData.rootSessionIds, ['batch-a', 'batch-a-sub', 'batch-b'])
    assert.equal(manifestData.items.length, 3)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('credentialOperations discovers managed & MCP-referenced keys, never leaks secrets, and enforces write-only set/unset', async () => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const home = await mkdtemp(join(tmpdir(), 'dpt-creds-'))
  const secretValue = 'sk-super-secret-value-9999'
  const store = new Map([['EXISTING_KEY', secretValue]])
  await writeFile(join(home, '.credentials.yaml'), `version: 1\nrefs:\n  EXISTING_KEY: ${secretValue}\n`, { mode: 0o600 })

  const settings = {
    describe: () => [{
      ns: 'mcp-manager',
      value: {
        servers: {
          github: { headers: { Authorization: 'Bearer ${credential:MISSING_MCP_TOKEN}' }, env: { EX: '${credential:EXISTING_KEY}' } },
        },
      },
    }],
  }
  const credentials = {
    describe: async ref => store.has(ref)
      ? { configured: true, source: 'file', writable: true, masked: 'sk-…9999' }
      : { configured: false, writable: true },
    set: async (ref, val) => { store.set(ref, val) },
    unset: async ref => { store.delete(ref) },
  }
  const op = credentialOperations({
    credentials,
    profileContext: { home },
    get: name => name === 'settings' ? settings : undefined,
  })
  const signal = new AbortController().signal
  try {
    const listed = await op({ action: 'list' }, signal)
    assert.doesNotMatch(JSON.stringify(listed), /sk-super-secret-value-9999/)
    assert.equal(listed.credentials.length, 2)
    // Missing MCP-referenced credential sorts first
    assert.equal(listed.credentials[0].name, 'MISSING_MCP_TOKEN')
    assert.equal(listed.credentials[0].configured, false)
    assert.deepEqual(listed.credentials[0].referencedBy, ['github'])
    assert.equal(listed.credentials[1].name, 'EXISTING_KEY')
    assert.equal(listed.credentials[1].masked, 'sk-…9999')

    await assert.rejects(op({ action: 'set', name: 'bad-name', value: 'x' }, signal), { status: 400 })
    await assert.rejects(op({ action: 'set', name: 'GOOD_NAME', value: 'line1\nline2' }, signal), { status: 400 })

    const updated = await op({ action: 'set', name: 'MISSING_MCP_TOKEN', value: 'tok-abc-1234' }, signal)
    assert.equal(updated.credential.configured, true)
    assert.doesNotMatch(JSON.stringify(updated), /tok-abc-1234/)

    await assert.rejects(op({ action: 'unset', name: 'MISSING_MCP_TOKEN', confirm: 'wrong' }, signal), { status: 409 })
    const removed = await op({ action: 'unset', name: 'MISSING_MCP_TOKEN', confirm: 'MISSING_MCP_TOKEN' }, signal)
    assert.equal(removed.credential.configured, false)
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('jobOperations and scheduleOperations aggregate cross-session tasks and enforce confirmation and conflict checks', async () => {
  const signal = new AbortController().signal
  const removedJobs = []
  const killedJobs = []
  const jobMap = new Map([
    ['bash-1', { id: 'bash-1', kind: 'bash', label: 'npm test', owner: 's1', status: 'running', startedAt: 2000, output: { total: 12, earliest: 0 } }],
    ['bash-2', { id: 'bash-2', kind: 'bash', label: 'build', owner: 's2', status: 'completed', startedAt: 1000, finishedAt: 1500, exitCode: 0, output: { total: 5, earliest: 0 } }],
    ['sys-1', { id: 'sys-1', kind: 'workflow', label: 'global sync', status: 'failed', startedAt: 1200, detail: 'timeout', output: { total: 0, earliest: 0 } }],
  ])
  const jobsOp = jobOperations({
    sessions: { list: () => [{ header: { id: 's1' } }, { header: { id: 's2' } }] },
    jobs: {
      list: caller => [...jobMap.values()].filter(j => (!caller && !j.owner) || (caller && (j.owner === caller || !j.owner))),
      readAt: (id, from) => ({ chunks: [{ at: from, text: 'hello output' }], lossy: false }),
      kill: (id, _owner, reason) => { killedJobs.push({ id, reason }); return 'requested' },
      remove: id => { removedJobs.push(id); jobMap.delete(id) },
    },
  })

  const listedJobs = jobsOp({ action: 'list' }, signal)
  assert.deepEqual(listedJobs.jobs.map(j => j.id), ['bash-1', 'sys-1', 'bash-2'])
  assert.equal(jobsOp({ action: 'output', id: 'bash-1' }, signal).text, 'hello output')
  assert.throws(() => jobsOp({ action: 'remove', id: 'bash-1' }, signal), { status: 409 })
  assert.throws(() => jobsOp({ action: 'kill', id: 'bash-1', confirm: 'wrong' }, signal), { status: 409 })
  assert.equal(jobsOp({ action: 'kill', id: 'bash-1', confirm: 'bash-1' }, signal).outcome, 'requested')
  assert.equal(killedJobs[0].id, 'bash-1')
  jobsOp({ action: 'remove', id: 'bash-2' }, signal)
  assert.deepEqual(removedJobs, ['bash-2'])

  let scheduleEntry = {
    id: 'sch-1', kind: 'daily', title: '日报汇总', prompt: '汇总今日进展', time: '09:00', timeZone: 'Asia/Shanghai',
    scheduledAt: '2026-11-26T01:00:00.000Z', status: 'active', updatedAt: '2026-11-25T10:00:00.000Z',
    target: { kind: 'session', sessionId: 's1' }, involvedSessionIds: ['s1'],
  }
  const scheduleOp = scheduleOperations({
    schedule: {
      catalog: async () => [scheduleEntry],
      history: async () => ({ id: 'sch-1', records: [{ scheduledAt: '2026-11-25T01:00:00.000Z', deliveredAt: '2026-11-25T01:00:02.000Z', targetSessionId: 's1', messageId: 'm1' }], earlierRecordsPruned: false }),
      run: async () => scheduleEntry,
      edit: async req => {
        if (req.expectedUpdatedAt && req.expectedUpdatedAt !== scheduleEntry.updatedAt) return { id: req.id, code: 'schedule_conflict' }
        if (req.action === 'delete') return { id: req.id, deleted: true }
        scheduleEntry = { ...scheduleEntry, status: req.patch.active ? 'active' : 'paused', updatedAt: '2026-11-25T11:00:00.000Z' }
        return scheduleEntry
      },
      deleteInactive: async () => ({ deleted: 2 }),
    },
  })

  const listedSchedules = await scheduleOp({ action: 'list' }, signal)
  assert.equal(listedSchedules.schedules.length, 1)
  assert.equal((await scheduleOp({ action: 'history', id: 'sch-1' }, signal)).records.length, 1)
  await assert.rejects(scheduleOp({ action: 'toggle', id: 'sch-1', active: false, expectedUpdatedAt: 'stale' }, signal), { status: 409 })
  const toggled = await scheduleOp({ action: 'toggle', id: 'sch-1', active: false, expectedUpdatedAt: '2026-11-25T10:00:00.000Z' }, signal)
  assert.equal(toggled.schedule.status, 'paused')
  assert.equal((await scheduleOp({ action: 'run', id: 'sch-1' }, signal)).schedule.id, 'sch-1')
  assert.equal((await scheduleOp({ action: 'delete-inactive', confirm: true }, signal)).deleted, 2)
  await assert.rejects(scheduleOp({ action: 'delete', id: 'sch-1', confirm: 'wrong' }, signal), { status: 409 })
  assert.equal((await scheduleOp({ action: 'delete', id: 'sch-1', confirm: 'sch-1' }, signal)).deleted, true)
})

test('instructionOperations discovers AGENTS.md/CLAUDE.md chain, enforces revision checks, and removes recoverably', async () => {
  const { mkdtemp, mkdir, writeFile, readFile, rm, access } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const root = await mkdtemp(join(tmpdir(), 'dpt-inst-'))
  const home = join(root, 'dsh-home')
  const profileDir = join(root, 'profile')
  const project = join(root, 'repo')
  const sub = join(project, 'packages', 'app')
  await mkdir(join(project, '.git'), { recursive: true })
  await mkdir(sub, { recursive: true })
  await mkdir(home, { recursive: true })
  await mkdir(profileDir, { recursive: true })
  await writeFile(join(project, 'CLAUDE.md'), '# Root guide\n')

  const op = instructionOperations({
    profileContext: { home, dir: profileDir },
    workspaceRegistry: { get: id => id === 'ws1' ? { workspaceId: 'ws1', path: sub } : undefined },
  })
  const signal = new AbortController().signal
  try {
    const listed = await op({ action: 'list', workspaceId: 'ws1' }, signal)
    const rootClaude = listed.instructions.find(item => item.displayPath === 'CLAUDE.md')
    const subAgents = listed.instructions.find(item => item.displayPath === 'packages/app/AGENTS.md')
    const userAgents = listed.instructions.find(item => item.displayPath === '~/.dsh/AGENTS.md')
    assert.ok(rootClaude?.exists && rootClaude.editable)
    assert.ok(subAgents && !subAgents.exists && subAgents.editable)
    assert.ok(userAgents && !userAgents.exists && userAgents.editable)

    // Create new workspace AGENTS.md
    const created = await op({ action: 'save', workspaceId: 'ws1', id: subAgents.id, revision: null, content: '# Sub guide\n' }, signal)
    assert.equal(await readFile(join(sub, 'AGENTS.md'), 'utf8'), '# Sub guide\n')

    // Stale revision rejected
    await assert.rejects(op({ action: 'save', workspaceId: 'ws1', id: subAgents.id, revision: 'stale', content: '# Oops\n' }, signal), { status: 409 })

    // Valid edit succeeds
    const edited = await op({ action: 'save', workspaceId: 'ws1', id: subAgents.id, revision: created.revision, content: '# Updated sub guide\n' }, signal)
    assert.equal(await readFile(join(sub, 'AGENTS.md'), 'utf8'), '# Updated sub guide\n')

    // Recoverable removal preserves copy in recovery folder
    const removed = await op({ action: 'remove', workspaceId: 'ws1', id: subAgents.id, revision: edited.revision, confirm: subAgents.id }, signal)
    await assert.rejects(access(join(sub, 'AGENTS.md')))
    assert.equal(await readFile(join(removed.recovery, 'AGENTS.md'), 'utf8'), '# Updated sub guide\n')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('sessionOperations supports full-text content search with cleaned FTS snippets and pin/unpin lifecycle', async () => {
  const signal = new AbortController().signal
  let pinned = ['s1']
  const ctx = {
    profileContext: { dir: '/tmp' },
    sessions: { list: () => [], get: () => undefined },
    agents: { get: () => undefined },
    workspaceRegistry: {
      archivedSessionIds: ['s2'],
      get pinnedSessionIds() { return pinned },
      list: () => [{ workspaceId: 'ws1', title: 'proj', path: '/work', sessionIds: ['s1', 's2'] }],
      pinSession: async id => {
        if (id === 's2') {
          const err = new Error('archived')
          err.name = 'WorkspaceArchivedSessionPinError'
          throw err
        }
        pinned = [id, ...pinned.filter(item => item !== id)]
      },
      unpinSession: async id => { pinned = pinned.filter(item => item !== id) },
    },
    sessionPersistence: {
      list: async () => [
        { header: { id: 's1', createdAt: 1000, cwd: '/work' }, sizeBytes: 100, location: { kind: 'jsonl', path: '/tmp/s1/session.jsonl' } },
        { header: { id: 's2', createdAt: 2000, cwd: '/work' }, sizeBytes: 100, location: { kind: 'jsonl', path: '/tmp/s2/session.jsonl' } },
      ],
    },
    get: name => name === 'sessionQuery' ? {
      searchSessions: async ({ query }) => ({
        items: [{
          header: { id: 's1' },
          bestMatch: { sessionId: 's1', seq: 3, type: 'user/message', time: 1500, snippet: `命中 \uFDD0${query}\uFDD1 片段` },
        }],
        nextCursor: undefined,
      }),
    } : undefined,
  }
  const op = sessionOperations(ctx)
  const listed = await op({ action: 'list' }, signal)
  assert.equal(listed.sessions.find(s => s.id === 's1').pinned, true)
  assert.equal(listed.sessions.find(s => s.id === 's1').pinnedRank, 0)

  const searched = await op({ action: 'search', query: '关键词' }, signal)
  assert.equal(searched.hits.length, 1)
  assert.equal(searched.hits[0].sessionId, 's1')
  assert.equal(searched.hits[0].snippet, '命中 关键词 片段')

  await assert.rejects(op({ action: 'pin', sessionId: 's2' }, signal), { status: 409 })
  await op({ action: 'unpin', sessionId: 's1' }, signal)
  assert.deepEqual(pinned, [])
  await op({ action: 'pin', sessionId: 's1' }, signal)
  assert.deepEqual(pinned, ['s1'])

  // When FTS search is disabled (default openAt: never), fallback scans via readSession cleanly
  const fallbackOp = sessionOperations({
    ...ctx,
    get: name => name === 'sessionQuery' ? {
      searchSessions: async () => {
        const err = new Error('disabled')
        err.code = 'SESSION_QUERY_SEARCH_DISABLED'
        throw err
      },
      readSession: async id => ({
        session: { id },
        events: id === 's1'
          ? [
            { seq: 1, type: 'user/message', time: 1100, data: { source: { kind: 'system' }, content: [{ type: 'text', text: '不应该命中的系统文本' }] } },
            { seq: 2, type: 'assistant/message', time: 1200, data: { message: { content: [{ type: 'text', text: '这里是隔离测试会话回复内容。' }] } } },
          ]
          : [],
      }),
    } : undefined,
  })
  const fallbackResult = await fallbackOp({ action: 'search', query: '隔离测试会话回复' }, signal)
  assert.equal(fallbackResult.hits.length, 1)
  assert.equal(fallbackResult.hits[0].sessionId, 's1')
  assert.match(fallbackResult.hits[0].snippet, /隔离测试会话回复/)
})
