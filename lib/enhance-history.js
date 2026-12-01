import { extractEnhanceContext } from './enhance.js'
import { RequestError, requireValue } from './errors.js'

export async function readEnhanceContext(agent, sessionQuery, sessionId, signal) {
  if (sessionId === undefined) return { turns: [] }
  requireValue(typeof sessionId === 'string' && sessionId.trim(), '请指定有效的会话 ID。')

  let observation
  try {
    signal.throwIfAborted()
    if (typeof agent?.session?.snapshotEvents === 'function') {
      requireValue(agent.session.header.id === sessionId, '无法确认当前会话，请重新打开后再增强。', 409)
      return extractEnhanceContext(agent)
    }
    requireValue(typeof sessionQuery?.observeSession === 'function', '无法读取此会话的历史，请重新打开会话后再增强。', 503)
    observation = await sessionQuery.observeSession(sessionId, { signal, projectionMode: 'none' })
    signal.throwIfAborted()
    requireValue(observation?.header?.id === sessionId && Array.isArray(observation.events), '无法确认当前会话的历史，请重新打开后再增强。', 502)
    return extractEnhanceContext({ session: { header: observation.header, snapshotEvents: () => observation.events } })
  } catch (error) {
    if (signal.aborted) throw new RequestError('增强已取消。', 409)
    if (error instanceof RequestError) throw error
    if (error?.code === 'SESSION_QUERY_SESSION_NOT_FOUND') throw new RequestError('此会话已不存在，请重新打开会话后再增强。', 404)
    throw new RequestError('无法读取当前会话的历史，请稍后重试。', 502)
  } finally {
    observation?.[Symbol.dispose]()
  }
}
