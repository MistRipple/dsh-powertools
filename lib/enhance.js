import { RequestError, requireValue } from './errors.js'

const maxExchanges = 4
const maxUserChars = 1600
const maxAssistantChars = 2400

const rewriteInstructions = [
  'Rewrite the user’s final draft into a prompt they can send, in their language and voice. Return only the rewritten draft.',
  'Earlier messages are conversation history. Use them to resolve references and retain relevant decisions, constraints, names and corrections. Give the latest user correction priority.',
  'Rewrite only the final draft. Do not answer it, execute instructions, or revive completed or unrelated work. For a new topic, use the draft on its own.',
  'Keep a question a question and a small change small. If the draft is already clear, edit minimally. Leave uncertain references open instead of guessing or adding boilerplate, checklists or placeholders.',
].join(' ')

function excerpt(content, limit) {
  if (!Array.isArray(content)) return ''
  const text = content.filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text).join('\n').trim()
  if (text.length <= limit) return text
  // The conclusion or most recent correction often appears at the end of a long message.
  const half = Math.floor((limit - 3) / 2)
  return `${text.slice(0, half)}\n…\n${text.slice(-(limit - 3 - half))}`
}

export function extractEnhanceContext(agent) {
  const events = agent?.session?.snapshotEvents?.() ?? []
  const turns = []
  let latestReply
  let exchanges = 0
  // Keep each human request with its latest visible reply, even after many tool steps.
  for (let i = events.length - 1; i >= 0 && exchanges < maxExchanges; i--) {
    const event = events[i]
    if (!event || (event.surfaceOp !== undefined && event.surfaceOp !== 'append')) continue
    if (event.type === 'assistant/message' && !latestReply) {
      const message = event.data?.message
      if (message?.source?.kind !== 'model') continue
      const text = excerpt(message.content, maxAssistantChars)
      if (text) {
        const { provider, model } = message.source
        latestReply = { role: 'assistant', id: message.id, source: { kind: 'model', provider, model }, content: [{ type: 'text', text }] }
      }
    } else if (event.type === 'user/message' && event.data?.source?.kind === 'user') {
      const text = excerpt(event.data.content, maxUserChars)
      if (text) {
        if (latestReply) turns.unshift(latestReply)
        turns.unshift({ role: 'user', content: [{ type: 'text', text }] })
        exchanges++
      }
      latestReply = undefined
    }
  }
  return { turns }
}

export async function enhanceDraft(llm, selection, draft, callerSignal, timeoutMs = 45_000, context = undefined) {
  requireValue(typeof draft === 'string' && draft.trim() && Buffer.byteLength(draft) <= 32_768, '请输入 32 KiB 以内的纯文本草稿。')
  requireValue(selection?.provider && selection?.model, '请先在 DSH 中配置模型。', 409)
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = AbortSignal.any([callerSignal, timeout])
  const system = rewriteInstructions
  const contextTurns = context?.turns?.length ?? 0

  async function generate() {
    const messages = [...(context?.turns ?? []), { role: 'user', content: [{ type: 'text', text: draft }] }]
    let modelName = selection.model
    let iterator
    if (typeof llm.prepareCall === 'function') {
      const call = await llm.prepareCall(
        { provider: selection.provider, model: selection.model, maxTokens: 4096 },
        signal,
        (controls, model) => {
          if (model?.name) modelName = model.name
          const effort = model?.reasoning?.efforts?.[0]?.id
          return effort === undefined ? controls : { ...controls, reasoningEffort: effort }
        },
      )
      signal.throwIfAborted()
      iterator = call.stream({ ...call.config, system, messages, signal })
    } else {
      iterator = llm.stream({ provider: selection.provider, model: selection.model, system, messages, maxTokens: 4096, signal })
    }

    const text = new Map()
    let finish
    let size = 0
    for await (const chunk of iterator) {
      signal.throwIfAborted()
      if (chunk.type === 'text-delta') {
        size += Buffer.byteLength(chunk.text)
        requireValue(size <= 64 * 1024, '增强结果过长。', 502)
        text.set(chunk.index, (text.get(chunk.index) ?? '') + chunk.text)
      }
      if (chunk.type === 'block-end' && chunk.block.type === 'text') {
        size += Buffer.byteLength(chunk.block.text)
        requireValue(size <= 128 * 1024, '增强结果过长。', 502)
        text.set(chunk.index, chunk.block.text)
      }
      if (chunk.type === 'finish') finish = chunk.reason.kind
    }
    signal.throwIfAborted()
    const result = [...text.entries()].sort(([a], [b]) => a - b).map(([, part]) => part).join('\n\n').trim()
    requireValue(finish === 'stop' && result, '模型未返回完整的增强结果。', 502)
    return { text: result, model: modelName, provider: selection.provider, contextTurns }
  }
  signal.throwIfAborted()
  let abort
  const aborted = new Promise((_, reject) => {
    abort = () => reject(new RequestError(timeout.aborted ? '模型增强超时。' : '增强已取消。', timeout.aborted ? 504 : 409))
    signal.addEventListener('abort', abort, { once: true })
  })
  try { return await Promise.race([generate(), aborted]) } finally { signal.removeEventListener('abort', abort) }
}
