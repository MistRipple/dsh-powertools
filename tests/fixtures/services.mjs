import { createServer } from 'node:http'
import { appendFile } from 'node:fs/promises'
import { reply } from './mcp.js'

const port = Number(process.argv[2] ?? 0)
const modelLog = process.argv[3]
const contextTurns = JSON.parse(process.env.DSH_FIXTURE_CONTEXT_TURNS ?? '[]')
const server = createServer(async (request, response) => {
  if (request.method !== 'POST') { response.writeHead(405).end(); return }
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const body = JSON.parse(Buffer.concat(chunks).toString())
  if (request.url === '/mcp' || request.url === '/mcp-many') {
    const result = request.url === '/mcp-many' && body.method === 'tools/list' && body.id !== undefined
      ? { jsonrpc: '2.0', id: body.id, result: { tools: Array.from({ length: 30 }, (_, index) => ({ name: `bulk_tool_${String(index + 1).padStart(2, '0')}`, description: 'Bulk fixture', inputSchema: { type: 'object' } })) } }
      : reply(body)
    if (!result) { response.writeHead(202).end(); return }
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result))
    return
  }
  if (request.url !== '/v1/messages') { response.writeHead(404).end(); return }
  // The provider can combine consecutive user messages into one array of text blocks.
  function lastText(message) {
    const content = message?.content
    return typeof content === 'string' ? content : content?.findLast(part => part.type === 'text')?.text ?? ''
  }
  const draft = lastText(body.messages.at(-1))
  const enhancement = JSON.stringify(body.system).includes('Rewrite the user')
  if (modelLog) await appendFile(modelLog, `${JSON.stringify({ enhancement, text: draft, system: body.system, messages: body.messages, tools: body.tools })}\n`)
  if (enhancement && draft.includes('模拟失败')) { response.writeHead(400).end('{"error":{"message":"fixture failure"}}'); return }
  if (enhancement && draft.includes('模拟慢速')) await new Promise(resolve => setTimeout(resolve, 2000))
  const replyText = '隔离测试会话回复。'
  let result = replyText
  if (enhancement) {
    const priorReply = body.messages.at(-2)
    const hasReference = draft === '顺手补充上面回复的细节' && priorReply?.role === 'assistant' && lastText(priorReply) === replyText
    const target = hasReference ? `补充「${replyText}」的细节` : draft.trim()
    result = `目标：${target}\n交付物：待确认。`
  }
  const overviewSample = process.env.DSH_SMOKE_DASHBOARDS_ONLY === '1' && !enhancement
  const lastContent = body.messages.at(-1)?.content
  const toolResult = Array.isArray(lastContent) && lastContent.find(part => part.type === 'tool_result')
  const contextTurn = contextTurns.find(turn => toolResult ? turn.tool?.id === toolResult.tool_use_id : JSON.stringify(lastContent).includes(turn.prompt))
  if (contextTurn && !enhancement) result = contextTurn.reply
  const tool = !toolResult && contextTurn?.tool
  const promptTokens = overviewSample ? 1_250_000 : tool?.inputTokens ?? contextTurn?.inputTokens ?? 10
  const cacheRead = contextTurn ? Math.floor(promptTokens / 2) : 0
  const usage = { input_tokens: promptTokens - cacheRead, output_tokens: 0 }
  if (contextTurn) usage.cache_read_input_tokens = cacheRead
  const events = [
    { type: 'message_start', message: { id: 'msg_powertools', model: body.model, usage } },
    { type: 'content_block_start', index: 0, content_block: tool
      ? { type: 'tool_use', id: tool.id, name: tool.name, input: {} } : { type: 'text', text: '' } },
    { type: 'content_block_delta', index: 0, delta: tool
      ? { type: 'input_json_delta', partial_json: JSON.stringify(tool.input) } : { type: 'text_delta', text: result } },
    { type: 'content_block_stop', index: 0 },
    { type: 'message_delta', delta: { stop_reason: tool ? 'tool_use' : 'end_turn' }, usage: { output_tokens: overviewSample ? 1500 : contextTurn ? 256 : 10 } },
    { type: 'message_stop' },
  ]
  const encodeEvents = events => events.map(event => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('')
  response.writeHead(200, { 'content-type': 'text/event-stream' })
  if (contextTurn?.streamPauseMs) {
    response.write(encodeEvents(events.splice(0, 3)))
    await new Promise(resolve => setTimeout(resolve, contextTurn.streamPauseMs))
  }
  response.end(encodeEvents(events))
})
server.listen(port, '127.0.0.1', () => process.stdout.write(`${server.address().port}\n`))
