import { app, safeStorage } from 'electron'
import path from 'node:path'
import fs from 'node:fs'

/**
 * AI 配置：OpenAI 兼容接口（DeepSeek / Kimi / 通义 / GLM / 硅基流动 / OpenAI 等）。
 * baseUrl + model 明文存 userData/ai-config.json，apiKey 用 safeStorage 加密。
 */

export interface AiConfig {
  baseUrl: string
  model: string
  /** safeStorage 加密后的 apiKey（base64） */
  apiKeyEnc?: string
}

function configFile(): string {
  return path.join(app.getPath('userData'), 'ai-config.json')
}

export function getAiConfig(): { baseUrl: string; model: string; hasKey: boolean } {
  try {
    const c = JSON.parse(fs.readFileSync(configFile(), 'utf-8')) as AiConfig
    return { baseUrl: c.baseUrl ?? '', model: c.model ?? '', hasKey: !!c.apiKeyEnc }
  } catch {
    return { baseUrl: '', model: '', hasKey: false }
  }
}

export function setAiConfig(baseUrl: string, model: string, apiKey?: string): void {
  const prev = fs.existsSync(configFile())
    ? (JSON.parse(fs.readFileSync(configFile(), 'utf-8')) as AiConfig)
    : ({} as AiConfig)
  const next: AiConfig = { baseUrl: baseUrl.trim(), model: model.trim() }
  if (apiKey && apiKey.trim()) {
    if (safeStorage.isEncryptionAvailable()) {
      next.apiKeyEnc = safeStorage.encryptString(apiKey.trim()).toString('base64')
    } else {
      // 加密不可用时退化为 base64 明文（提示风险）
      next.apiKeyEnc = Buffer.from(apiKey.trim(), 'utf-8').toString('base64')
    }
  } else if (prev.apiKeyEnc) {
    next.apiKeyEnc = prev.apiKeyEnc // 不传则保留旧 key
  }
  fs.mkdirSync(path.dirname(configFile()), { recursive: true })
  fs.writeFileSync(configFile(), JSON.stringify(next, null, 2), 'utf-8')
}

export function getAiApiKey(): string {
  try {
    const c = JSON.parse(fs.readFileSync(configFile(), 'utf-8')) as AiConfig
    if (!c.apiKeyEnc) return ''
    const buf = Buffer.from(c.apiKeyEnc, 'base64')
    if (safeStorage.isEncryptionAvailable() && !buf.subarray(0, 4).equals(Buffer.from([0x78, 0x01, 0x00, 0x00]))) {
      try {
        return safeStorage.decryptString(buf)
      } catch {
        return ''
      }
    }
    return buf.toString('utf-8')
  } catch {
    return ''
  }
}

/** OpenAI 兼容 Chat Completions 调用（流式：实时回调增量，避免长响应期间"假死"） */
export async function chatCompletion(
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  opts: {
    temperature?: number
    maxTokens?: number
    jsonMode?: boolean
    /** 收到增量时的回调（用于进度心跳） */
    onDelta?: (receivedChars: number) => void
    /** 外部取消信号 */
    signal?: AbortSignal
  } = {}
): Promise<string> {
  const { baseUrl, model } = getAiConfig()
  const apiKey = getAiApiKey()
  if (!baseUrl || !model || !apiKey) throw new Error('AI 未配置（baseUrl / 模型 / API Key）')

  const url = baseUrl.replace(/\/+$/, '').endsWith('/chat/completions')
    ? baseUrl.replace(/\/+$/, '')
    : baseUrl.replace(/\/+$/, '') + '/chat/completions'

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 300_000) // 5 分钟超时
  if (opts.signal) {
    if (opts.signal.aborted) { clearTimeout(timer); throw new Error('已取消') }
    opts.signal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts.temperature ?? 0.3,
        max_tokens: opts.maxTokens ?? 8192,
        stream: true,
        ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {})
      }),
      signal: controller.signal
    })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`API ${res.status}: ${text.slice(0, 300)}`)
    }
    if (!res.body) {
      // 个别网关不支持流式：退化为整包读取
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
      return data.choices?.[0]?.message?.content ?? ''
    }

    // 解析 SSE
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    let content = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) {
        const s = line.trim()
        if (!s.startsWith('data:')) continue
        const payload = s.slice(5).trim()
        if (payload === '[DONE]') continue
        try {
          const j = JSON.parse(payload) as {
            choices?: { delta?: { content?: string }; message?: { content?: string } }[]
          }
          const delta = j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? ''
          if (delta) {
            content += delta
            opts.onDelta?.(content.length)
          }
        } catch {
          /* 跳过不完整行 */
        }
      }
    }
    return content
  } finally {
    clearTimeout(timer)
  }
}

/** 连接测试：问一句并要求 JSON 应答 */
export async function testAiConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const out = await chatCompletion(
      [
        { role: 'system', content: '你是连通性测试。' },
        { role: 'user', content: '请返回 JSON：{"ok": true}' }
      ],
      { maxTokens: 50, jsonMode: true, temperature: 0 }
    )
    return { success: out.includes('true'), message: out.includes('true') ? '连接成功' : `应答异常：${out.slice(0, 120)}` }
  } catch (e) {
    return { success: false, message: String(e) }
  }
}
