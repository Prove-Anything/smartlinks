// src/api/ai.ts
// AI endpoints: public and admin helpers
import { post, request, del, requestStream } from "../http"
import { guide as guideApi, content as contentApi, startLive } from "./aiGuide"
import type {
  // Chat Completions types
  ContentPart,
  FunctionCall,
  ToolCall,
  ChatMessage,
  ToolDefinition,
  ResponseTool,
  ResponseInputItem,
  ResponsesRequest,
  ResponsesResult,
  ResponsesStreamEvent,
  ChatCompletionRequest,
  ChatCompletionChoice,
  ChatCompletionResponse,
  ChatCompletionChunk,
  // Model types
  AIModel,
  AIModelListParams,
  AIModelListResponse,
  // Agent (tool-registry loop) types
  AgentRunRequest,
  AgentRunResult,
  AgentToolsQuery,
  AgentToolDefinition,
  ToolRunResult,
  AiToolName,
  AiToolArgsMap,
  PublicAgentRunRequest,
  AgentToolbelt,
  ClientTool,
  ClientToolDeclaration,
  RunWithClientToolsOptions,
  // Skills + catalog types
  SkillDescriptor,
  CatalogResponse,
  Session,
  RateLimitStatus,
  SessionStatistics,
  AiSession,
  AiSessionCreate,
  AiUsageReport,
  // Voice types
  VoiceSessionRequest,
  VoiceSessionResponse,
  EphemeralTokenRequest,
  EphemeralTokenResponse,
  TranscriptionResponse,
  TTSRequest,
  // Podcast types
  GeneratePodcastRequest,
  PodcastScript,
  GeneratePodcastResponse,
  PodcastStatus,
  // Legacy types
  AIGenerateContentRequest,
  AIGenerateContentCandidate,
  AIGenerateContentResponse,
  AIGenerateImageRequest,
  AIGenerateImageResponse,
  AIGeneratedImage,
  AISearchPhotosRequest,
  AISearchPhotosPhoto,
  AISearchPhotosResponse,
  AIUploadedFile,
  AICacheRef,
} from "../types/ai"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

// Re-export types for backwards compatibility
export type {
  ContentPart,
  FunctionCall,
  ToolCall,
  ChatMessage,
  ToolDefinition,
  ResponseTool,
  ResponseInputItem,
  ResponsesRequest,
  ResponsesResult,
  ResponsesStreamEvent,
  ChatCompletionRequest,
  ChatCompletionChoice,
  ChatCompletionResponse,
  ChatCompletionChunk,
  AIModel,
  AIModelListParams,
  AIModelListResponse,
  Session,
  RateLimitStatus,
  SessionStatistics,
  AiSession,
  AiSessionCreate,
  AiUsageReport,
  VoiceSessionRequest,
  VoiceSessionResponse,
  EphemeralTokenRequest,
  EphemeralTokenResponse,
  TranscriptionResponse,
  TTSRequest,
  GeneratePodcastRequest,
  PodcastScript,
  GeneratePodcastResponse,
  PodcastStatus,
  AIGenerateContentRequest,
  AIGenerateContentCandidate,
  AIGenerateContentResponse,
  AIGenerateImageRequest,
  AIGenerateImageResponse,
  AIGeneratedImage,
  AISearchPhotosRequest,
  AISearchPhotosPhoto,
  AISearchPhotosResponse,
  AIUploadedFile,
  AICacheRef,
}

function encodeQueryParams(params?: { [key: string]: string | undefined }): string {
  if (!params) return ''
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.append(key, value)
  })
  const search = query.toString()
  return search ? `?${search}` : ''
}

namespace aiInternal {
  // ============================================================================
  // Chat APIs
  // ============================================================================

  export namespace chat {
    export namespace responses {
      /**
       * Create a Responses API request (streaming or non-streaming)
       * @param collectionId - Collection identifier
       * @param request - Responses API request
       * @returns Responses API result or async iterable for streaming events
       */
      export async function create(
        collectionId: string,
        request: ResponsesRequest
      ): Promise<ResponsesResult | AsyncIterable<ResponsesStreamEvent>> {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/v1/responses`

        if (request.multi_agent?.enabled && request.stream) {
          throw new Error('Streaming is not supported when multi_agent.enabled is true')
        }

        if (request.stream) {
          return requestStream<ResponsesStreamEvent>(path, { method: 'POST', body: request })
        }

        return post<ResponsesResult>(path, request)
      }
    }

    export namespace completions {
      /**
       * Create a chat completion (streaming or non-streaming)
       * @param collectionId - Collection identifier
       * @param request - Chat completion request
       * @returns Chat completion response or async iterable for streaming
       */
      export async function create(
        collectionId: string,
        request: ChatCompletionRequest
      ): Promise<ChatCompletionResponse | AsyncIterable<ChatCompletionChunk>> {
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/v1/chat/completions`
        
        if (request.stream) {
          return requestStream<ChatCompletionChunk>(path, { method: 'POST', body: request })
        }
        
        return post<ChatCompletionResponse>(path, request)
      }
    }
  }

  // ============================================================================
  // Agent API (server-side tool-registry loop)
  // ============================================================================

  export namespace agent {
    /**
     * Run the server-side AI agent loop once: assembles the tool set, runs the
     * model, executes tool calls, and returns the final text + the tool trace.
     * POST /admin/collection/:collectionId/ai/agent/run
     */
    export async function run(collectionId: string, body: AgentRunRequest): Promise<AgentRunResult> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/agent/run`
      return post<AgentRunResult>(path, body)
    }

    /**
     * List the tools the agent can use (optionally scoped by capability / name). Returns
     * `{ items, nextCursor }`: the tools are in `items`. The list is not paged, so `nextCursor` is
     * always `null`.
     * GET /admin/collection/:collectionId/ai/agent/tools
     *
     * @example
     * ```typescript
     * const { items: tools } = await ai.agent.listTools('coll_123', { allowCapabilities: 'read' })
     * ```
     */
    export async function listTools(collectionId: string, query: AgentToolsQuery = {}): Promise<ListResult<AgentToolDefinition>> {
      const search = new URLSearchParams()
      for (const [k, v] of Object.entries(query)) { if (v) search.set(k, String(v)) }
      const qs = search.toString()
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/agent/tools${qs ? `?${qs}` : ''}`
      return request<ListResult<AgentToolDefinition>>(path)
    }
  }

  // ============================================================================
  // Tools (direct, deterministic single-tool invocation — no model loop)
  // ============================================================================

  export namespace tools {
    /**
     * Invoke ONE built-in server tool directly — no model in the loop. This is the
     * "direct code" caller of the orchestration-neutral tool registry: the SAME tools the
     * agent loop and the Responses `server_tools` path run, but called as a plain, typed,
     * deterministic API. A front end can use it two ways: (1) call a tool straight as an
     * API (e.g. `pdf.render` / `pdf.extract` behind a PDF UX), or (2) drive its OWN agent
     * loop and execute each model tool-call here. Capability-gated server-side to the
     * caller's grants (same blast-radius rules as the agent loop).
     * POST /admin/collection/:collectionId/ai/tools/:name/run
     */
    export async function run<K extends AiToolName>(
      collectionId: string,
      name: K,
      args: AiToolArgsMap[K],
    ): Promise<ToolRunResult>
    export async function run<T = any>(
      collectionId: string,
      name: string,
      args?: Record<string, any>,
    ): Promise<ToolRunResult<T>>
    export async function run(
      collectionId: string,
      name: string,
      args: Record<string, any> = {},
    ): Promise<ToolRunResult> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/tools/${encodeURIComponent(name)}/run`
      return post<ToolRunResult>(path, args)
    }
  }

  // ============================================================================
  // Skills + Catalog (app-facing discovery)
  // ============================================================================

  export namespace skills {
    /**
     * List the skills apps can invoke (name, description, input/output schema). Returns
     * `{ items, nextCursor }`: the skills are in `items`. The list is not paged, so `nextCursor` is
     * always `null`.
     *
     * @example
     * ```typescript
     * const { items: skills } = await ai.skills.list('coll_123')
     * ```
     */
    export async function list(collectionId: string): Promise<ListResult<SkillDescriptor>> {
      return request<ListResult<SkillDescriptor>>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills`)
    }

    /**
     * Invoke a skill by name with structured input — the app-facing verb; no
     * prompt-shaping. POST /admin/collection/:collectionId/ai/skills/:name/run
     */
    export async function run<T = any>(collectionId: string, name: string, input: Record<string, any> = {}): Promise<T> {
      return post<T>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills/${encodeURIComponent(name)}/run`, input)
    }
  }

  /** The full self-describing catalog (tools + skills). GET /ai/catalog */
  export async function catalog(collectionId: string): Promise<CatalogResponse> {
    return request<CatalogResponse>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/catalog`)
  }

  // ============================================================================
  // Models API
  // ============================================================================

  export namespace models {
    /**
     * List available AI models
     */
    export async function list(collectionId: string, params?: AIModelListParams): Promise<AIModelListResponse> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/models${encodeQueryParams({
        provider: params?.provider,
        capability: params?.capability,
      })}`
      return request<AIModelListResponse>(path)
    }

    /**
     * Get specific model information
     */
    export async function get(collectionId: string, modelId: string): Promise<AIModel> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/models/${encodeURIComponent(modelId)}`
      return request<AIModel>(path)
    }
  }

  // ============================================================================
  // Sessions API
  // ============================================================================

  export namespace sessions {
    /**
     * Get session statistics
     */
    export async function stats(collectionId: string): Promise<SessionStatistics> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/stats`
      return request<SessionStatistics>(path)
    }

    /**
     * Persisted AI assistant sessions (admin scope) — durable conversation history for
     * admin/host assistants. Create one, then either append your turns explicitly, OR pass
     * its `id` as `session_id` to `ai.chat.responses.create` and the server threads prior
     * turns into the input and persists the new turn automatically (works with `server_tools`).
     */
    export async function create(collectionId: string, body: AiSessionCreate = {}): Promise<AiSession> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions`
      return post<AiSession>(path, body)
    }

    /** List sessions, most-recently-active first (optionally filtered by app): 50 a page, at most 200. */
    export async function list(collectionId: string, params: { appId?: string } & ListOptions = {}): Promise<ListResult<AiSession>> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`
      return request<ListResult<AiSession>>(path)
    }

    /** Get one session, including its full transcript. */
    export async function get(collectionId: string, id: string): Promise<AiSession> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
      return request<AiSession>(path)
    }

    /** Append Responses items (input/output/tool) to a session — the manual-persistence path. */
    export async function append(
      collectionId: string,
      id: string,
      items: ResponseInputItem[],
      opts?: { usage?: Record<string, any> }
    ): Promise<AiSession> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`
      return post<AiSession>(path, { items, usage: opts?.usage })
    }

    /** Archive (soft-delete) a session. */
    export async function remove(collectionId: string, id: string): Promise<Deleted> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
      return del<Deleted>(path)
    }
  }

  /**
   * AI usage for a collection (daily totals), grouped by any of model/appId/feature/mode/surface/provider/day
   * over an optional date window (YYYY-MM-DD). Usage only — requests, tokens, images; no cost figures.
   */
  export async function usage(
    collectionId: string,
    params?: { groupBy?: string | string[]; from?: string; to?: string }
  ): Promise<AiUsageReport> {
    const groupBy = Array.isArray(params?.groupBy) ? params!.groupBy.join(',') : params?.groupBy
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/usage${encodeQueryParams({
      groupBy,
      from: params?.from,
      to: params?.to,
    })}`
    return request<AiUsageReport>(path)
  }

  // ============================================================================
  // Rate Limiting API
  // ============================================================================

  export namespace rateLimit {
    /**
     * Reset rate limit for a user
     */
    export async function reset(collectionId: string, userId: string): Promise<{ success: boolean; userId: string }> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/rate-limit/${encodeURIComponent(userId)}/reset`
      return post<{ success: boolean; userId: string }>(path, {})
    }
  }

  // ============================================================================
  // Podcast API
  // ============================================================================

  export namespace podcast {
    /**
     * Generate a NotebookLM-style conversational podcast from product documents
     */
    export async function generate(
      collectionId: string,
      request: GeneratePodcastRequest
    ): Promise<GeneratePodcastResponse> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generatePodcast`
      return post<GeneratePodcastResponse>(path, request)
    }

    /**
     * Get podcast generation status
     */
    export async function getStatus(collectionId: string, podcastId: string): Promise<PodcastStatus> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/podcast/${encodeURIComponent(podcastId)}`
      return request<PodcastStatus>(path)
    }
  }

  // ============================================================================
  // TTS API
  // ============================================================================

  export namespace tts {
    /**
     * Generate text-to-speech audio
     */
    export async function generate(
      collectionId: string,
      request: TTSRequest
    ): Promise<Blob> {
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/tts`
      // Note: This would need special handling for binary response
      return post<Blob>(path, request)
    }
  }

  // ============================================================================
  // Public API (no authentication required)
  // ============================================================================

  export namespace publicClient {
    /**
     * Public agent loop — run the orchestration-neutral tool loop on the consumer surface. Exposes an
     * app's PUBLIC server functions (`agent.tool:true`, `visibility:'public'`) to a consumer assistant;
     * built-in tools are opt-in by explicit `server_tools[]` allowlist only. The caller runs as the
     * signed-in consumer ('owner', send the authKit bearer) or anonymous ('public').
     * POST /public/collection/:collectionId/ai/agent/run
     */
    export async function agentRun(
      collectionId: string,
      body: PublicAgentRunRequest
    ): Promise<AgentRunResult> {
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/agent/run`
      return post<AgentRunResult>(path, body)
    }

    /**
     * Get session history
     */
    export async function getSession(collectionId: string, sessionId: string): Promise<Session> {
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/session/${encodeURIComponent(sessionId)}`
      return request<Session>(path)
    }

    /**
     * Clear session history
     */
    export async function clearSession(collectionId: string, sessionId: string): Promise<Deleted> {
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/session/${encodeURIComponent(sessionId)}`
      return del<Deleted>(path)
    }

    /**
     * Persisted consumer AI sessions (durable — the replacement for getSession/clearSession above).
     * `scope: 'owner'` keys the history to the signed-in consumer (send the authKit bearer, and
     * only that consumer can read/append/clear it); `scope: 'public'` (default) is an anonymous
     * session where possession of the id is the capability.
     */
    export namespace sessions {
      export async function create(
        collectionId: string,
        body: AiSessionCreate & { scope?: 'owner' | 'public' } = {}
      ): Promise<AiSession> {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions`
        return post<AiSession>(path, body)
      }

      /** List the signed-in consumer's own ('owner') sessions (50 a page, at most 200) — requires an authKit bearer. */
      export async function list(
        collectionId: string,
        params: { appId?: string } & ListOptions = {}
      ): Promise<ListResult<AiSession>> {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`
        return request<ListResult<AiSession>>(path)
      }

      export async function get(collectionId: string, id: string): Promise<AiSession> {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
        return request<AiSession>(path)
      }

      export async function append(
        collectionId: string,
        id: string,
        items: ResponseInputItem[],
        opts?: { usage?: Record<string, any> }
      ): Promise<AiSession> {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`
        return post<AiSession>(path, { items, usage: opts?.usage })
      }

      /** Archive (soft-delete) a session. */
      export async function remove(collectionId: string, id: string): Promise<Deleted> {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
        return del<Deleted>(path)
      }
    }

    /**
     * Check rate limit status
     */
    export async function getRateLimit(collectionId: string, userId: string): Promise<RateLimitStatus> {
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/rate-limit/${encodeURIComponent(userId)}`
      return request<RateLimitStatus>(path)
    }
  }

  // ============================================================================
  // Voice Helpers (Browser-only)
  // ============================================================================

  export namespace voice {
    /**
     * Check if voice is supported in browser
     */
    export function isSupported(): boolean {
      if (typeof window === 'undefined') return false
      return ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) && 'speechSynthesis' in window
    }

    /**
     * Listen for voice input
     */
    export async function listen(language = 'en-US'): Promise<string> {
      if (typeof window === 'undefined') {
        throw new Error('Voice input is only available in the browser')
      }

      if (!isSupported()) {
        throw new Error('Speech recognition not supported in this browser')
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      const recognition = new SpeechRecognition()
      recognition.lang = language
      recognition.continuous = false
      recognition.interimResults = false

      return new Promise((resolve, reject) => {
        recognition.onresult = (event: any) => {
          resolve(event.results[0][0].transcript)
        }
        recognition.onerror = reject
        recognition.start()
      })
    }

    /**
     * Speak text
     */
    export async function speak(text: string, options?: { voice?: string; rate?: number }): Promise<void> {
      if (typeof window === 'undefined') {
        throw new Error('Speech synthesis is only available in the browser')
      }

      if (!('speechSynthesis' in window)) {
        throw new Error('Speech synthesis not supported in this browser')
      }

      const utterance = new SpeechSynthesisUtterance(text)
      if (options?.rate) utterance.rate = options.rate

      if (options?.voice) {
        const voices = speechSynthesis.getVoices()
        const voice = voices.find(v => v.name === options.voice)
        if (voice) utterance.voice = voice
      }

      return new Promise((resolve) => {
        utterance.onend = () => resolve()
        speechSynthesis.speak(utterance)
      })
    }
  }

  // ============================================================================
  // Legacy Methods (backwards compatibility)
  // ============================================================================

  /**
   * Generate an image via AI (admin)
   */
  export async function generateImage(collectionId: string, params: AIGenerateImageRequest): Promise<AIGenerateImageResponse> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generateImage`
    return post<AIGenerateImageResponse>(path, params)
  }

  /**
   * Search stock photos or similar via AI (admin)
   */
  export async function searchPhotos(
    collectionId: string,
    params: AISearchPhotosRequest
  ): Promise<AISearchPhotosResponse> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/searchPhotos`
    // The API wraps the photos in an envelope — the array is on `.results`.
    return post<AISearchPhotosResponse>(path, params)
  }

  /**
   * Upload a file for AI usage (admin). Pass FormData for binary uploads.
   */
  export async function uploadFile(collectionId: string, params: any): Promise<AIUploadedFile> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/uploadFile`
    return post<AIUploadedFile>(path, params)
  }

  /**
   * Create or warm a cache for AI (admin)
   */
  export async function createCache(collectionId: string, params: any): Promise<AICacheRef> {
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/createCache`
    return post<AICacheRef>(path, params)
  }

  // ============================================================================
  // Client tools (kind c) — front-end tools the model calls, executed in the page
  // ============================================================================

  /**
   * Declare a client tool + its browser-side handler. The `declaration` (name/description/input) is
   * sent to the model; the `handler` runs in the page when the model calls it — so it can touch the
   * DOM, the user's session, local state, etc. Pair with `runWithClientTools`.
   */
  export function defineClientTool(
    name: string,
    spec: { description?: string; input?: Record<string, any> },
    handler: (args: Record<string, any>) => any | Promise<any>
  ): ClientTool {
    const declaration: ClientToolDeclaration = { name, description: spec?.description, input: spec?.input }
    return { declaration, handler }
  }

  /**
   * Run an agent conversation that can call CLIENT tools, resolving them in the browser automatically.
   * Drives the suspend/resume loop: call the agent → if it suspends on a client tool
   * (`status:'requires_action'`), run the matching handler(s), append their outputs, and resubmit —
   * until a final answer. Built-ins + app functions ride along via `toolbelt`. Only declared tools run
   * (a call for an unknown tool throws), and each runs with the user's own auth.
   */
  export async function runWithClientTools(
    collectionId: string,
    opts: RunWithClientToolsOptions
  ): Promise<AgentRunResult> {
    const { tools, surface = 'admin', maxRounds = 8 } = opts
    const byName = new Map(tools.map((t) => [t.declaration.name, t]))
    const clientTools = tools.map((t) => t.declaration)
    const toolbelt: AgentToolbelt = { ...(opts.toolbelt || {}), clientTools }

    let input: any = opts.input
    for (let round = 0; round < maxRounds; round++) {
      const body: any = { input, instructions: opts.instructions, model: opts.model, maxSteps: opts.maxSteps, toolbelt }
      const res: any = surface === 'public'
        ? await publicClient.agentRun(collectionId, body)
        : await agent.run(collectionId, body as AgentRunRequest)

      if (!res || res.status !== 'requires_action') return res as AgentRunResult

      const outputs: any[] = []
      for (const call of (res.client_tool_calls || [])) {
        const tool = byName.get(call.name)
        if (!tool) throw new Error(`runWithClientTools: model called undeclared client tool "${call.name}"`)
        const out = await tool.handler(call.args || {})
        outputs.push({ type: 'function_call_output', call_id: call.callId, output: typeof out === 'string' ? out : JSON.stringify(out ?? null) })
      }
      input = [...(res.items || []), ...outputs]
    }
    throw new Error('runWithClientTools: exceeded maxRounds without a final answer')
  }
}

export const ai = {
  chat: {
    responses: {
      create: aiInternal.chat.responses.create,
    },
    completions: {
      create: aiInternal.chat.completions.create,
    },
  },
  models: {
    list: aiInternal.models.list,
    get: aiInternal.models.get,
  },
  /** Saved assistant conversations (admin): create one, then pass its id as `session_id` to `ai.chat.responses.create`. */
  sessions: {
    stats: aiInternal.sessions.stats,
    create: aiInternal.sessions.create,
    list: aiInternal.sessions.list,
    get: aiInternal.sessions.get,
    append: aiInternal.sessions.append,
    remove: aiInternal.sessions.remove,
  },
  rateLimit: {
    reset: aiInternal.rateLimit.reset,
  },
  podcast: {
    generate: aiInternal.podcast.generate,
    getStatus: aiInternal.podcast.getStatus,
  },
  tts: {
    generate: aiInternal.tts.generate,
  },
  public: {
    agentRun: aiInternal.publicClient.agentRun,
    getSession: aiInternal.publicClient.getSession,
    clearSession: aiInternal.publicClient.clearSession,
    getRateLimit: aiInternal.publicClient.getRateLimit,
    /** Saved conversations for a visitor: `scope: 'owner'` belongs to the signed-in person, `'public'` to whoever holds the id. */
    sessions: {
      create: aiInternal.publicClient.sessions.create,
      list: aiInternal.publicClient.sessions.list,
      get: aiInternal.publicClient.sessions.get,
      append: aiInternal.publicClient.sessions.append,
      remove: aiInternal.publicClient.sessions.remove,
    },
  },
  voice: {
    isSupported: aiInternal.voice.isSupported,
    listen: aiInternal.voice.listen,
    speak: aiInternal.voice.speak,
  },
  /** The customer guide: a business's assistant for its visitors (docs/customer-guide.md). */
  guide: {
    get: guideApi.get,
    start: guideApi.start,
    teamChat: guideApi.teamChat,
  },
  /** What's on screen, in words, for an assistant: apps provide it, hosts request it. */
  content: {
    provide: contentApi.provide,
    request: contentApi.request,
  },
  /** A live conversation by voice or text, with your own endpoints (the guide and the Studio assistant use it). */
  live: {
    start: startLive,
  },
  agent: {
    run: aiInternal.agent.run,
    listTools: aiInternal.agent.listTools,
  },
  tools: {
    run: aiInternal.tools.run,
  },
  defineClientTool: aiInternal.defineClientTool,
  runWithClientTools: aiInternal.runWithClientTools,
  skills: {
    list: aiInternal.skills.list,
    run: aiInternal.skills.run,
  },
  catalog: aiInternal.catalog,
  generateImage: aiInternal.generateImage,
  searchPhotos: aiInternal.searchPhotos,
  uploadFile: aiInternal.uploadFile,
  createCache: aiInternal.createCache,
}
