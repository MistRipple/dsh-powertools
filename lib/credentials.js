import { open } from 'node:fs/promises'
import path from 'node:path'
import { parseDocument } from 'yaml'
import { RequestError, requireValue } from './errors.js'
import { homeRoot, readOpenFlags, statOrMissing } from './platform.js'

const refPattern = /^[A-Za-z_][A-Za-z0-9_]*$/
const maxRefLength = 128
const maxValueBytes = 16 * 1024
const maxCredentialDocBytes = 512 * 1024
const credentialTemplatePattern = /\$\{credential:([A-Za-z_][A-Za-z0-9_]*)\}/g

export function validateCredentialRef(value) {
  const name = typeof value === 'string' ? value.trim() : ''
  requireValue(
    name && name.length <= maxRefLength && refPattern.test(name) && !['__proto__', 'prototype', 'constructor'].includes(name),
    '凭据名称须为合法环境变量标识符（字母或下划线开头，仅含字母、数字与下划线）。',
  )
  return name
}

export function validateCredentialValue(value) {
  requireValue(
    typeof value === 'string' && value.length > 0 && Buffer.byteLength(value) <= maxValueBytes && !/[\0\r\n]/.test(value),
    '凭据值须为非空单行文本，且不超过 16 KiB。',
  )
  return value
}

async function readManagedRefNames(home) {
  const file = path.join(home, '.credentials.yaml')
  const info = await statOrMissing(file)
  if (!info || !info.isFile() || info.isSymbolicLink() || info.size === 0 || info.size > maxCredentialDocBytes) return []
  let text = ''
  try {
    const handle = await open(file, readOpenFlags())
    try {
      const opened = await handle.stat()
      if (!opened.isFile() || opened.ino !== info.ino || opened.dev !== info.dev || opened.size > maxCredentialDocBytes) return []
      const buffer = Buffer.alloc(opened.size)
      const { bytesRead } = await handle.read({ buffer, length: buffer.length })
      text = buffer.subarray(0, bytesRead).toString('utf8')
    } finally {
      await handle.close()
    }
  } catch {
    return []
  }
  try {
    const doc = parseDocument(text)
    if (doc.errors.length > 0) return []
    const root = doc.toJS()
    if (!root || typeof root !== 'object' || Array.isArray(root)) return []
    const source = Object.hasOwn(root, 'refs') && root.refs && typeof root.refs === 'object' && !Array.isArray(root.refs)
      ? root.refs
      : !Object.hasOwn(root, 'version') ? root : {}
    return Object.keys(source).filter(key => key.length <= maxRefLength && refPattern.test(key))
  } catch {
    return []
  }
}

function collectMcpReferencedCredentials(settings) {
  const byRef = new Map()
  if (!settings || typeof settings.describe !== 'function') return byRef
  let doc
  try {
    doc = settings.describe({ redactSecrets: true }).find(row => row.ns === 'mcp-manager')
  } catch {
    return byRef
  }
  const servers = doc?.value?.servers
  if (!servers || typeof servers !== 'object') return byRef
  for (const [serverName, entry] of Object.entries(servers)) {
    if (!entry || typeof entry !== 'object') continue
    for (const section of [entry.env, entry.headers]) {
      if (!section || typeof section !== 'object') continue
      for (const raw of Object.values(section)) {
        if (typeof raw !== 'string') continue
        for (const match of raw.matchAll(credentialTemplatePattern)) {
          const ref = match[1]
          const list = byRef.get(ref) ?? []
          if (!list.includes(serverName)) list.push(serverName)
          byRef.set(ref, list)
        }
      }
    }
  }
  return byRef
}

function publicCredentialInfo(name, info, referencedBy = []) {
  return {
    name,
    configured: Boolean(info?.configured),
    source: typeof info?.source === 'string' ? info.source : undefined,
    writable: Boolean(info?.writable),
    masked: typeof info?.masked === 'string' ? info.masked : undefined,
    referencedBy,
  }
}

export function credentialOperations(ctx) {
  let tail = Promise.resolve()

  async function describeOne(name, referencedBy = []) {
    const info = await ctx.credentials.describe(name)
    return publicCredentialInfo(name, info, referencedBy)
  }

  async function list(signal) {
    signal?.throwIfAborted()
    const home = ctx.profileContext?.home ?? homeRoot(process.env.DSH_HOME, '.dsh')
    const managed = await readManagedRefNames(home)
    const mcpRefs = collectMcpReferencedCredentials(ctx.get?.('settings'))
    const allNames = [...new Set([...managed, ...mcpRefs.keys()])].sort((a, b) => a.localeCompare(b))
    const rows = []
    for (const name of allNames) {
      signal?.throwIfAborted()
      const row = await describeOne(name, mcpRefs.get(name) ?? [])
      if (row.configured || row.referencedBy.length > 0) rows.push(row)
    }
    rows.sort((a, b) => {
      const aMissing = !a.configured && a.referencedBy.length > 0 ? 0 : 1
      const bMissing = !b.configured && b.referencedBy.length > 0 ? 0 : 1
      if (aMissing !== bMissing) return aMissing - bMissing
      return a.name.localeCompare(b.name)
    })
    return { credentials: rows }
  }

  async function runAction(body, signal) {
    signal?.throwIfAborted()
    if (body.action === 'list') return list(signal)
    if (body.action === 'describe') {
      const name = validateCredentialRef(body.name)
      const mcpRefs = collectMcpReferencedCredentials(ctx.get?.('settings'))
      return { credential: await describeOne(name, mcpRefs.get(name) ?? []) }
    }
    if (body.action === 'set') {
      const name = validateCredentialRef(body.name)
      const value = validateCredentialValue(body.value)
      try {
        await ctx.credentials.set(name, value)
      } catch (error) {
        if (error instanceof RequestError) throw error
        throw new RequestError('无法保存凭据。请检查凭据文件权限（须为当前用户独占读写）后重试。', 409)
      }
      const mcpRefs = collectMcpReferencedCredentials(ctx.get?.('settings'))
      return { credential: await describeOne(name, mcpRefs.get(name) ?? []) }
    }
    if (body.action === 'unset') {
      const name = validateCredentialRef(body.name)
      requireValue(body.confirm === name, '请确认要移除的凭据名称。', 409)
      try {
        await ctx.credentials.unset(name)
      } catch (error) {
        if (error instanceof RequestError) throw error
        throw new RequestError('无法移除凭据。请检查凭据文件权限后重试。', 409)
      }
      const mcpRefs = collectMcpReferencedCredentials(ctx.get?.('settings'))
      return { credential: await describeOne(name, mcpRefs.get(name) ?? []) }
    }
    throw new RequestError('凭据操作无效。')
  }

  return (body, signal) => {
    if (body.action === 'list' || body.action === 'describe') return runAction(body, signal)
    const pending = tail.then(() => runAction(body, signal))
    tail = pending.catch(() => {})
    return pending
  }
}
