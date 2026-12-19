// src/api/ai.ts
// AI endpoints: public and admin helpers
import { checkArgs } from "../args"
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
import { pickAdmin } from "../adminIf"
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
       * Create a Responses API request.
       * @param params - `collectionId` and the Responses API request, in one object
       * @returns The whole answer (read `output_text`) when `stream` is false or left out; an async
       *   iterable of events when `stream` is true.
       */
      export async function create(params: { collectionId: string } & ResponsesRequest & { stream: true }): Promise<AsyncIterable<ResponsesStreamEvent>>
      export async function create(params: { collectionId: string } & ResponsesRequest & { stream?: false }): Promise<ResponsesResult>
      export async function create(params: { collectionId: string } & ResponsesRequest): Promise<ResponsesResult | AsyncIterable<ResponsesStreamEvent>>
      export async function create(params: { collectionId: string } & ResponsesRequest
      ): Promise<ResponsesResult | AsyncIterable<ResponsesStreamEvent>> {
    checkArgs("ai.chat.responses.admin.create({ collectionId, … })", arguments, false)
    const { collectionId, ...request } = params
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
       * Create a chat completion.
       * @param params - `collectionId` and the chat completion request, in one object
       * @returns The whole answer when `stream` is false or left out; an async iterable of chunks when
       *   `stream` is true.
       */
      export async function create(params: { collectionId: string } & ChatCompletionRequest & { stream: true }): Promise<AsyncIterable<ChatCompletionChunk>>
      export async function create(params: { collectionId: string } & ChatCompletionRequest & { stream?: false }): Promise<ChatCompletionResponse>
      export async function create(params: { collectionId: string } & ChatCompletionRequest): Promise<ChatCompletionResponse | AsyncIterable<ChatCompletionChunk>>
      export async function create(params: { collectionId: string } & ChatCompletionRequest
      ): Promise<ChatCompletionResponse | AsyncIterable<ChatCompletionChunk>> {
    checkArgs("ai.chat.completions.admin.create({ collectionId, … })", arguments, false)
    const { collectionId, ...request } = params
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
    export async function run(params: { collectionId: string } & AgentRunRequest): Promise<AgentRunResult> {
    checkArgs("ai.agent.admin.run({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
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
     * const { items: tools } = await ai.agent.admin.listTools({ collectionId: 'coll_123', allowCapabilities: 'read' })
     * ```
     */
    export async function listTools(params: { collectionId: string } & AgentToolsQuery): Promise<ListResult<AgentToolDefinition>> {
    checkArgs("ai.agent.admin.listTools({ collectionId, … })", arguments, false)
    const { collectionId, ...query } = params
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
    export async function run<K extends AiToolName>(name: K, params: { collectionId: string; args: AiToolArgsMap[K] }): Promise<ToolRunResult>
    export async function run<T = any>(name: string, params: { collectionId: string; args?: Record<string, any> }): Promise<ToolRunResult<T>>
    export async function run(name: string, params: { collectionId: string; args?: Record<string, any> }): Promise<ToolRunResult> {
      checkArgs("ai.tools.admin.run(name, { collectionId, args })", arguments, true)
      const { collectionId, args = {} } = params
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
     * const { items: skills } = await ai.skills.admin.list({ collectionId: 'coll_123' })
     * ```
     */
    export async function list(params: { collectionId: string }): Promise<ListResult<SkillDescriptor>> {
    checkArgs("ai.skills.admin.list({ collectionId })", arguments, false)
    const { collectionId } = params
      return request<ListResult<SkillDescriptor>>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills`)
    }

    /**
     * Invoke a skill by name with structured input — the app-facing verb; no
     * prompt-shaping. POST /admin/collection/:collectionId/ai/skills/:name/run
     */
    export async function run<T = any>(name: string, params: { collectionId: string; input?: Record<string, any> }): Promise<T> {
    checkArgs("ai.skills.admin.run(name, { collectionId, input })", arguments, true)
    const { collectionId, input = {} } = params
      return post<T>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills/${encodeURIComponent(name)}/run`, input)
    }
  }

  /** The full self-describing catalog (tools + skills). GET /ai/catalog */
  export async function catalog(params: { collectionId: string }): Promise<CatalogResponse> {
    checkArgs("ai.admin.catalog({ collectionId })", arguments, false)
    const { collectionId } = params
    return request<CatalogResponse>(`/admin/collection/${encodeURIComponent(collectionId)}/ai/catalog`)
  }

  // ============================================================================
  // Models API
  // ============================================================================

  export namespace models {
    /**
     * List available AI models
     */
    export async function list(named: { collectionId: string } & AIModelListParams): Promise<AIModelListResponse> {
    checkArgs("ai.models.admin.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/models${encodeQueryParams({
        provider: params?.provider,
        capability: params?.capability,
      })}`
      return request<AIModelListResponse>(path)
    }

    /**
     * Get specific model information
     */
    export async function get(modelId: string, params: { collectionId: string }): Promise<AIModel> {
    checkArgs("ai.models.admin.get(modelId, { collectionId })", arguments, true)
    const { collectionId } = params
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
    export async function stats(params: { collectionId: string }): Promise<SessionStatistics> {
    checkArgs("ai.sessions.admin.stats({ collectionId })", arguments, false)
    const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/stats`
      return request<SessionStatistics>(path)
    }

    /**
     * Persisted AI assistant sessions (admin scope) — durable conversation history for
     * admin/host assistants. Create one, then either append your turns explicitly, OR pass
     * its `id` as `session_id` to `ai.chat.responses.admin.create` and the server threads prior
     * turns into the input and persists the new turn automatically (works with `server_tools`).
     */
    export async function create(params: { collectionId: string } & AiSessionCreate): Promise<AiSession> {
    checkArgs("ai.sessions.admin.create({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions`
      return post<AiSession>(path, body)
    }

    /** List sessions, most-recently-active first (optionally filtered by app): 50 a page, at most 200. */
    export async function list(named: { collectionId: string } & ({ appId?: string } & ListOptions)): Promise<ListResult<AiSession>> {
    checkArgs("ai.sessions.admin.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`
      return request<ListResult<AiSession>>(path)
    }

    /** Get one session, including its full transcript. */
    export async function get(id: string, params: { collectionId: string }): Promise<AiSession> {
    checkArgs("ai.sessions.admin.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
      return request<AiSession>(path)
    }

    /** Append Responses items (input/output/tool) to a session — the manual-persistence path. */
    export async function append(id: string, params: { collectionId: string; items: ResponseInputItem[] } & { usage?: Record<string, any> }
    ): Promise<AiSession> {
    checkArgs("ai.sessions.admin.append(id, { collectionId, items, … })", arguments, true)
    const { collectionId, items, ...opts } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`
      return post<AiSession>(path, { items, usage: opts?.usage })
    }

    /** Admin. Archive a session. It no longer appears in `list`, and `get` answers not found. */
    export async function remove(id: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("ai.sessions.admin.remove(id, { collectionId })", arguments, true)
    const { collectionId } = params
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
    export async function reset(params: { collectionId: string; userId: string }): Promise<{ success: boolean; userId: string }> {
    checkArgs("ai.rateLimit.admin.reset({ collectionId, userId })", arguments, false)
    const { collectionId, userId } = params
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
    export async function generate(params: { collectionId: string } & GeneratePodcastRequest
    ): Promise<GeneratePodcastResponse> {
    checkArgs("ai.podcasts.admin.generate({ collectionId, … })", arguments, false)
    const { collectionId, ...request } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generatePodcast`
      return post<GeneratePodcastResponse>(path, request)
    }

    /**
     * Get podcast generation status
     */
    export async function getStatus(podcastId: string, params: { collectionId: string }): Promise<PodcastStatus> {
    checkArgs("ai.podcasts.admin.getStatus(podcastId, { collectionId })", arguments, true)
    const { collectionId } = params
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
    export async function generate(params: { collectionId: string } & TTSRequest
    ): Promise<Blob> {
    checkArgs("ai.tts.admin.generate({ collectionId, … })", arguments, false)
    const { collectionId, ...request } = params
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
    export async function agentRun(params: { collectionId: string } & PublicAgentRunRequest
    ): Promise<AgentRunResult> {
    checkArgs("ai.agent.run({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/agent/run`
      return post<AgentRunResult>(path, body)
    }

    /**
     * Get session history
     */
    export async function getSession(sessionId: string, params: { collectionId: string }): Promise<Session> {
    checkArgs("ai.getSession(sessionId, { collectionId })", arguments, true)
    const { collectionId } = params
      const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/session/${encodeURIComponent(sessionId)}`
      return request<Session>(path)
    }

    /**
     * Clear session history
     */
    export async function clearSession(sessionId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("ai.clearSession(sessionId, { collectionId })", arguments, true)
    const { collectionId } = params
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
      /**
       * Start a saved assistant conversation for a visitor. `scope: 'public'` (the default) needs no sign-in:
       * whoever holds the id can read and add to it. `scope: 'owner'` ties it to the signed-in person, and
       * only they can read, add to or remove it.
       */
      export async function create(params: { collectionId: string } & (AiSessionCreate & { scope?: 'owner' | 'public' })
      ): Promise<AiSession> {
    checkArgs("ai.sessions.create({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions`
        return post<AiSession>(path, body)
      }

      /** List the signed-in consumer's own ('owner') sessions (50 a page, at most 200) — requires an authKit bearer. */
      export async function list(named: { collectionId: string } & ({ appId?: string } & ListOptions)
      ): Promise<ListResult<AiSession>> {
    checkArgs("ai.sessions.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`
        return request<ListResult<AiSession>>(path)
      }

      /** One of the visitor's own assistant sessions (public). */
      export async function get(id: string, params: { collectionId: string }): Promise<AiSession> {
    checkArgs("ai.sessions.get(id, { collectionId })", arguments, true)
    const { collectionId } = params
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
        return request<AiSession>(path)
      }

      /** Add items to a visitor's assistant session (public). */
      export async function append(id: string, params: { collectionId: string; items: ResponseInputItem[] } & { usage?: Record<string, any> }
      ): Promise<AiSession> {
    checkArgs("ai.sessions.append(id, { collectionId, items, … })", arguments, true)
    const { collectionId, items, ...opts } = params
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`
        return post<AiSession>(path, { items, usage: opts?.usage })
      }

      /**
       * Archive one of the visitor's own sessions. An `owner` session needs that person's sign-in; a `public`
       * one needs only its id. An archived session no longer appears in `list` and `get` answers not found.
       */
      export async function remove(id: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("ai.sessions.remove(id, { collectionId })", arguments, true)
    const { collectionId } = params
        const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`
        return del<Deleted>(path)
      }
    }

    /**
     * Check rate limit status
     */
    export async function getRateLimit(params: { collectionId: string; userId: string }): Promise<RateLimitStatus> {
    checkArgs("ai.rateLimit.get({ collectionId, userId })", arguments, false)
    const { collectionId, userId } = params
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
  export async function generateImage(named: { collectionId: string } & AIGenerateImageRequest): Promise<AIGenerateImageResponse> {
    checkArgs("ai.admin.generateImage({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generateImage`
    return post<AIGenerateImageResponse>(path, params)
  }

  /**
   * Search stock photos or similar via AI (admin)
   */
  export async function searchPhotos(named: { collectionId: string } & AISearchPhotosRequest
  ): Promise<AISearchPhotosResponse> {
    checkArgs("ai.admin.searchPhotos({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/searchPhotos`
    // The API wraps the photos in an envelope — the array is on `.results`.
    return post<AISearchPhotosResponse>(path, params)
  }

  /**
   * Upload a file for AI usage (admin). Pass FormData for binary uploads.
   */
  export async function uploadFile(named: { collectionId: string } & Record<string, any>): Promise<AIUploadedFile> {
    checkArgs("ai.admin.uploadFile({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/uploadFile`
    return post<AIUploadedFile>(path, params)
  }

  /**
   * Create or warm a cache for AI (admin)
   */
  export async function createCache(named: { collectionId: string } & Record<string, any>): Promise<AICacheRef> {
    checkArgs("ai.admin.createCache({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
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
  export async function runWithClientTools(params: { collectionId: string } & RunWithClientToolsOptions
  ): Promise<AgentRunResult> {
    checkArgs("ai.runWithClientTools({ collectionId, … })", arguments, false)
    const { collectionId, ...opts } = params
    const { tools, surface = 'admin', maxRounds = 8 } = opts
    const byName = new Map(tools.map((t) => [t.declaration.name, t]))
    const clientTools = tools.map((t) => t.declaration)
    const toolbelt: AgentToolbelt = { ...(opts.toolbelt || {}), clientTools }

    let input: any = opts.input
    for (let round = 0; round < maxRounds; round++) {
      const body: any = { input, instructions: opts.instructions, model: opts.model, maxSteps: opts.maxSteps, toolbelt }
      const res: any = surface === 'public'
        ? await publicClient.agentRun({ collectionId, ...body })
        : await agent.run({ collectionId, ...(body as AgentRunRequest) })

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

// What `ai.sessions.adminIf` and `ai.agent.adminIf` hand back: the same functions as in `ai` below.
const sessionsPublic = {
  create: aiInternal.publicClient.sessions.create,
  list: aiInternal.publicClient.sessions.list,
  get: aiInternal.publicClient.sessions.get,
  append: aiInternal.publicClient.sessions.append,
  remove: aiInternal.publicClient.sessions.remove,
}
const sessionsAdmin = {
  stats: aiInternal.sessions.stats,
  create: aiInternal.sessions.create,
  list: aiInternal.sessions.list,
  get: aiInternal.sessions.get,
  append: aiInternal.sessions.append,
  remove: aiInternal.sessions.remove,
}
/**
 * The admin session calls or the public ones, by the `isAdmin` the host passed in. Only functions both have
 * can be called through it. It makes no request.
 */
function sessionsAdminIf(isAdmin: true): typeof sessionsAdmin
function sessionsAdminIf(isAdmin: false): typeof sessionsPublic
function sessionsAdminIf(isAdmin: boolean): typeof sessionsAdmin | typeof sessionsPublic
function sessionsAdminIf(isAdmin: boolean): typeof sessionsAdmin | typeof sessionsPublic {
  return pickAdmin('ai.sessions', isAdmin, sessionsAdmin, sessionsPublic)
}
const agentPublic = {
  run: aiInternal.publicClient.agentRun,
}
const agentAdmin = {
  run: aiInternal.agent.run,
  listTools: aiInternal.agent.listTools,
}
/**
 * The admin agent calls or the public ones, by the `isAdmin` the host passed in. Only functions both have
 * can be called through it. It makes no request.
 */
function agentAdminIf(isAdmin: true): typeof agentAdmin
function agentAdminIf(isAdmin: false): typeof agentPublic
function agentAdminIf(isAdmin: boolean): typeof agentAdmin | typeof agentPublic
function agentAdminIf(isAdmin: boolean): typeof agentAdmin | typeof agentPublic {
  return pickAdmin('ai.agent', isAdmin, agentAdmin, agentPublic)
}

/** The assistant: chat and responses, models, saved sessions, speech and usage limits. */
export const ai = {
  /** Talk to a model: the Responses API and OpenAI-compatible chat completions. */
  chat: {
    /** The Responses API: one request in, text or tool calls back, streamed or whole. */
    responses: {
      /** The calls that need an admin sign-in. */
      admin: {
        create: aiInternal.chat.responses.create,
      },
    },
    /** OpenAI-compatible chat completions, for code written against that shape. */
    completions: {
      /** The calls that need an admin sign-in. */
      admin: {
        create: aiInternal.chat.completions.create,
      },
    },
  },
  /** The models a collection can use. */
  models: {
    /** The calls that need an admin sign-in. */
    admin: {
      list: aiInternal.models.list,
      get: aiInternal.models.get,
    },
  },
  /**
   * Saved assistant conversations. The plain calls are a visitor's own; `ai.sessions.admin` is the
   * business's view of them all. Create one, then pass its id as `session_id` to a chat or agent call.
   */
  sessions: {
    create: aiInternal.publicClient.sessions.create,
    list: aiInternal.publicClient.sessions.list,
    get: aiInternal.publicClient.sessions.get,
    append: aiInternal.publicClient.sessions.append,
    remove: aiInternal.publicClient.sessions.remove,
    /** Every conversation, as the business sees them. Needs an admin sign-in. */
    admin: {
      stats: aiInternal.sessions.stats,
      create: aiInternal.sessions.create,
      list: aiInternal.sessions.list,
      get: aiInternal.sessions.get,
      append: aiInternal.sessions.append,
      remove: aiInternal.sessions.remove,
    },
    /** `ai.sessions.admin` or the visitor's own calls, by the `isAdmin` the host passed in. It makes no request. */
    adminIf: sessionsAdminIf,
  },
  /** The assistant's per-person usage limits: a visitor reads their own; the business can reset one. */
  rateLimit: {
    get: aiInternal.publicClient.getRateLimit,
    /** The calls that need an admin sign-in. */
    admin: {
      reset: aiInternal.rateLimit.reset,
    },
  },
  /** Turn content into a spoken, two-voice podcast, and follow the job. */
  podcasts: {
    /** The calls that need an admin sign-in. */
    admin: {
      generate: aiInternal.podcast.generate,
      getStatus: aiInternal.podcast.getStatus,
    },
  },
  /** Text to speech. */
  tts: {
    /** The calls that need an admin sign-in. */
    admin: {
      generate: aiInternal.tts.generate,
    },
  },
  /** A visitor's earlier, unsaved conversation by its id: read it. `ai.sessions` replaces it for saved ones. */
  getSession: aiInternal.publicClient.getSession,
  /** Clear a visitor's earlier, unsaved conversation by its id. */
  clearSession: aiInternal.publicClient.clearSession,
  /** Voice in the browser: listen to the person and speak a reply. */
  voice: {
    isSupported: aiInternal.voice.isSupported,
    listen: aiInternal.voice.listen,
    speak: aiInternal.voice.speak,
  },
  /** The guide: the assistant a visitor talks to on a site or app, including a hand-over to a person. */
  guide: {
    get: guideApi.get,
    start: guideApi.start,
    teamChat: guideApi.teamChat,
  },
  /** What is on screen, in words: an app tells the host, so the assistant can talk about it. */
  content: {
    provide: contentApi.provide,
    request: contentApi.request,
  },
  /** A live, spoken conversation with the assistant. */
  live: {
    start: startLive,
  },
  /** The agent: the tool loop. The plain call is the one for visitors; `ai.agent.admin` is the server-side agent. */
  agent: {
    run: aiInternal.publicClient.agentRun,
    /** The server-side agent, with every tool the business allows. Needs an admin sign-in. */
    admin: {
      run: aiInternal.agent.run,
      listTools: aiInternal.agent.listTools,
    },
    /** `ai.agent.admin` or the visitors' agent, by the `isAdmin` the host passed in. It makes no request. */
    adminIf: agentAdminIf,
  },
  /** Run one of the platform's built-in server tools directly, without a model. */
  tools: {
    /** The calls that need an admin sign-in. */
    admin: {
      run: aiInternal.tools.run,
    },
  },
  defineClientTool: aiInternal.defineClientTool,
  runWithClientTools: aiInternal.runWithClientTools,
  /** Skills apps can call by name with structured input: list them and run one. */
  skills: {
    /** The calls that need an admin sign-in. */
    admin: {
      list: aiInternal.skills.list,
      run: aiInternal.skills.run,
    },
  },
  /** The calls that need an admin sign-in. */
  admin: {
    catalog: aiInternal.catalog,
    generateImage: aiInternal.generateImage,
    searchPhotos: aiInternal.searchPhotos,
    uploadFile: aiInternal.uploadFile,
    createCache: aiInternal.createCache,
  },
}
