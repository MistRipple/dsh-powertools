import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { access, mkdir, mkdtemp, readFile, realpath, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { backupDeletedSessions, listRecoveryBatches, restoreRecoveryBatch } from '../lib/session-recovery.js'

const signal = new AbortController().signal

async function fixture(t) {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'dpt-recovery-')))
  t.after(() => rm(root, { recursive: true, force: true }))
  const profile = path.join(root, 'profile')
  const cwd = path.join(root, 'workspace')
  const storage = path.join(root, 'sessions')
  const project = path.join(storage, '--project--')
  await Promise.all([mkdir(profile), mkdir(project, { recursive: true }), mkdir(cwd)])
  const entries = new Map()
  const stat = async id => {
    const entry = entries.get(id)
    if (!entry || !existsSync(entry.file)) return undefined
    return { header: { id, cwd }, location: { kind: 'jsonl', path: entry.file } }
  }
  const ctx = {
    profileContext: { dir: profile },
    sessions: { get: () => undefined },
    agents: { get: () => undefined },
    workspaceRegistry: { list: () => [] },
    sessionPersistence: {
      config: { root: storage, compression: 'zstd' }, stat,
      list: async () => (await Promise.all([...entries.keys()].map(stat))).filter(Boolean),
    },
    sessionQuery: { readTitleSnapshots: async ids => ids.map(id => ({ sessionId: id, status: 'fulfilled', value: { title: { title: `Title ${id}` } } })) },
  }
  async function seed(id, parentSessionId = null) {
    const dir = path.join(project, id)
    const file = path.join(dir, 'session.v4.jsonl.zstd')
    const target = { id, parentSessionId, isSubagent: parentSessionId !== null, cwd, archived: false, pinned: false, pinnedRank: -1, workspaces: [] }
    await mkdir(dir)
    await writeFile(file, `session:${id}\n`)
    const entry = { dir, file, target }
    entries.set(id, entry)
    return entry
  }
  const backup = (roots, abort = signal) => backupDeletedSessions(ctx, [...entries.values()], roots, null, abort)
  const restore = (batchId, sessionId) => restoreRecoveryBatch(ctx, sessionId
    ? { action: 'restore', batchId, sessionId, confirm: sessionId }
    : { action: 'batch-restore', batchId, confirm: true }, signal)
  return { root, profile, ctx, cwd, seed, backup, restore }
}

test('restores a selected root and all descendants before restoring the rest of the batch', async t => {
  const { ctx, cwd, seed, backup, restore } = await fixture(t)
  const a = await seed('a')
  const child = await seed('a-child', 'a')
  const grandchild = await seed('a-grandchild', 'a-child')
  const b = await seed('b')
  const { batchId } = await backup(['a', 'a-child', 'b'])
  const { batches: [batch] } = await listRecoveryBatches(ctx, signal)
  assert.deepEqual(batch.rootSessionIds, ['a', 'b'])
  assert.deepEqual(batch.items[0], { id: 'a', isSubagent: false, parentSessionId: null, cwd, title: 'Title a' })
  await assert.rejects(restore(batchId, 'a-child'), { status: 404 })
  assert.deepEqual(await restore(batchId, 'a'), { batchId, restoredIds: ['a', 'a-child', 'a-grandchild'], remainingCount: 1, metadataWarnings: [] })
  for (const entry of [a, child, grandchild]) assert.equal(await readFile(entry.file, 'utf8'), `session:${entry.target.id}\n`)
  await assert.rejects(access(b.file), { code: 'ENOENT' })
  const remaining = await listRecoveryBatches(ctx, signal)
  assert.deepEqual(remaining.batches[0].rootSessionIds, ['b'])
  assert.deepEqual((await restore(batchId)).restoredIds, ['b'])
  assert.equal(await readFile(b.file, 'utf8'), 'session:b\n')
  assert.deepEqual(await listRecoveryBatches(ctx, signal), { batches: [] })
})

test('preflights collisions for the entire batch while an unaffected root stays restorable', async t => {
  const { ctx, seed, backup, restore } = await fixture(t)
  const a = await seed('a')
  const b = await seed('b')
  const { batchId } = await backup(['a', 'b'])
  await mkdir(b.dir)
  const foreign = path.join(b.dir, 'foreign.txt')
  await writeFile(foreign, 'keep me\n')
  await assert.rejects(restore(batchId), { status: 409 })
  await assert.rejects(access(a.file), { code: 'ENOENT' })
  assert.equal(await readFile(foreign, 'utf8'), 'keep me\n')
  const { batches: [batch] } = await listRecoveryBatches(ctx, signal)
  assert.equal(batch.restoreReason, undefined)
  assert.ok(batch.batchRestoreReason)
  assert.equal(batch.items.find(item => item.id === 'a').restoreReason, undefined)
  assert.match(batch.items.find(item => item.id === 'b').restoreReason, /已存在/)
  assert.deepEqual((await restore(batchId, 'a')).restoredIds, ['a'])
})

test('a late empty-directory collision is never replaced and leaves the batch retryable', async t => {
  const { ctx, seed, backup, restore } = await fixture(t)
  const a = await seed('a')
  const b = await seed('b')
  const { batchId, moved } = await backup(['a', 'b'])
  ctx.sessions.get = id => {
    if (id === 'b' && existsSync(a.file) && !existsSync(b.dir)) mkdirSync(b.dir)
  }
  await assert.rejects(restore(batchId), { status: 409 })
  await assert.rejects(access(a.dir), { code: 'ENOENT' })
  await access(b.dir)
  for (const entry of moved) assert.equal(await readFile(path.join(entry.recoveredDir, entry.fileName), 'utf8'), `session:${entry.id}\n`)
  await rmdir(b.dir)
  ctx.sessions.get = () => undefined
  assert.deepEqual((await restore(batchId)).restoredIds, ['a', 'b'])
})

test('interrupted delete retains recoverable files when rollback meets a collision', async t => {
  const { ctx, seed, backup, restore } = await fixture(t)
  const a = await seed('a')
  const b = await seed('b')
  let interrupted = false
  const interruptAfterFirstMove = { throwIfAborted() {
    if (!interrupted && !existsSync(a.dir)) {
      interrupted = true
      mkdirSync(a.dir)
      writeFileSync(path.join(a.dir, 'foreign.txt'), 'collision\n')
      throw new Error('injected delete interruption')
    }
  } }
  await assert.rejects(backup(['a', 'b'], interruptAfterFirstMove), { status: 409 })
  assert.equal(await readFile(b.file, 'utf8'), 'session:b\n')
  const { batches: [batch] } = await listRecoveryBatches(ctx, signal)
  assert.deepEqual(batch.rootSessionIds, ['a'])
  const foreign = path.join(a.dir, 'foreign.txt')
  assert.equal(await readFile(foreign, 'utf8'), 'collision\n')
  await rm(foreign)
  await rmdir(a.dir)
  assert.deepEqual((await restore(batch.batchId)).restoredIds, ['a'])
  assert.equal(await readFile(a.file, 'utf8'), 'session:a\n')
})

test('legacy manifests use safe relative backup names after a profile move and keep invalid batches visible', async t => {
  const { root, profile, ctx, seed, backup, restore } = await fixture(t)
  await seed('a')
  const { batchDir, batchId, moved: [item] } = await backup(['a'])
  const { id, isSubagent, parentSessionId, sourceDir, recoveredDir } = item
  const legacy = { deletedAt: 2, rootSessionId: id, items: [{
    id, isSubagent, parentSessionId, sourceDir,
    recoveredDir: path.join(root, 'former-profile', 'powertools-session-recovery', batchId, path.basename(recoveredDir)),
  }] }
  await writeFile(path.join(batchDir, 'manifest.json'), JSON.stringify(legacy))
  const malformed = path.join(profile, 'powertools-session-recovery', 'deleted-abcdef')
  await mkdir(malformed)
  await writeFile(path.join(malformed, 'manifest.json'), JSON.stringify({
    deletedAt: 1, items: [{ ...legacy.items[0], sourceDir: `${root}${path.sep}..${path.sep}outside` }],
  }))
  const { batches } = await listRecoveryBatches(ctx, signal)
  assert.equal(batches.find(row => row.batchId === batchId).restoreReason, undefined)
  assert.match(batches.find(row => row.batchId === 'deleted-abcdef').restoreReason, /备份清单/)
  assert.deepEqual((await restore(batchId)).restoredIds, ['a'])
})
