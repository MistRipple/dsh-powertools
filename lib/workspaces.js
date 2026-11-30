import { realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { RequestError, requireValue } from './errors.js'

export function workspaceOperations(ctx) {
  return async (body, signal) => {
    requireValue(body.action === 'readd', '未知的工作区操作。')
    const sessionId = requireValue(typeof body.sessionId === 'string' && body.sessionId, '请指定会话 ID。')
    const live = ctx.sessions.list().find(session => session.header?.id === sessionId)?.header
    const header = live ?? (await ctx.sessionPersistence.list({ signal })).find(session => session.header?.id === sessionId)?.header
    requireValue(header, '此会话已不存在。', 404)
    requireValue(typeof header.cwd === 'string' && path.isAbsolute(header.cwd), '此会话没有可重新添加的工作目录。', 409)

    let directory
    try {
      directory = await realpath(header.cwd)
      requireValue((await stat(directory)).isDirectory(), '原工作目录已不可用。', 409)
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') throw new RequestError('原工作目录已不存在。', 409)
      if (error.code === 'EACCES' || error.code === 'EPERM') throw new RequestError('无法访问原工作目录。', 403)
      throw error
    }
    signal.throwIfAborted()
    const workspace = await ctx.workspaceRegistry.create(directory, path.basename(header.cwd) || undefined)
    return { title: workspace.title }
  }
}
