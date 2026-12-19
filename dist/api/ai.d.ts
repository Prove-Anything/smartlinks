import { guide as guideApi, content as contentApi, startLive } from "./aiGuide.js";
import type { ContentPart, FunctionCall, ToolCall, ChatMessage, ToolDefinition, ResponseTool, ResponseInputItem, ResponsesRequest, ResponsesResult, ResponsesStreamEvent, ChatCompletionRequest, ChatCompletionChoice, ChatCompletionResponse, ChatCompletionChunk, AIModel, AIModelListParams, AIModelListResponse, AgentRunRequest, AgentRunResult, AgentToolsQuery, AgentToolDefinition, ToolRunResult, AiToolName, AiToolArgsMap, PublicAgentRunRequest, ClientTool, RunWithClientToolsOptions, SkillDescriptor, CatalogResponse, Session, RateLimitStatus, SessionStatistics, AiSession, AiSessionCreate, AiUsageReport, VoiceSessionRequest, VoiceSessionResponse, EphemeralTokenRequest, EphemeralTokenResponse, TranscriptionResponse, TTSRequest, GeneratePodcastRequest, PodcastScript, GeneratePodcastResponse, PodcastStatus, AIGenerateContentRequest, AIGenerateContentCandidate, AIGenerateContentResponse, AIGenerateImageRequest, AIGenerateImageResponse, AIGeneratedImage, AISearchPhotosRequest, AISearchPhotosPhoto, AISearchPhotosResponse, AIUploadedFile, AICacheRef } from "../types/ai.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
export type { ContentPart, FunctionCall, ToolCall, ChatMessage, ToolDefinition, ResponseTool, ResponseInputItem, ResponsesRequest, ResponsesResult, ResponsesStreamEvent, ChatCompletionRequest, ChatCompletionChoice, ChatCompletionResponse, ChatCompletionChunk, AIModel, AIModelListParams, AIModelListResponse, Session, RateLimitStatus, SessionStatistics, AiSession, AiSessionCreate, AiUsageReport, VoiceSessionRequest, VoiceSessionResponse, EphemeralTokenRequest, EphemeralTokenResponse, TranscriptionResponse, TTSRequest, GeneratePodcastRequest, PodcastScript, GeneratePodcastResponse, PodcastStatus, AIGenerateContentRequest, AIGenerateContentCandidate, AIGenerateContentResponse, AIGenerateImageRequest, AIGenerateImageResponse, AIGeneratedImage, AISearchPhotosRequest, AISearchPhotosPhoto, AISearchPhotosResponse, AIUploadedFile, AICacheRef, };
declare namespace aiInternal {
    namespace chat {
        namespace responses {
            /**
             * Create a Responses API request.
             * @param params - `collectionId` and the Responses API request, in one object
             * @returns The whole answer (read `output_text`) when `stream` is false or left out; an async
             *   iterable of events when `stream` is true.
             */
            function create(params: {
                collectionId: string;
            } & ResponsesRequest & {
                stream: true;
            }): Promise<AsyncIterable<ResponsesStreamEvent>>;
            function create(params: {
                collectionId: string;
            } & ResponsesRequest & {
                stream?: false;
            }): Promise<ResponsesResult>;
            function create(params: {
                collectionId: string;
            } & ResponsesRequest): Promise<ResponsesResult | AsyncIterable<ResponsesStreamEvent>>;
        }
        namespace completions {
            /**
             * Create a chat completion.
             * @param params - `collectionId` and the chat completion request, in one object
             * @returns The whole answer when `stream` is false or left out; an async iterable of chunks when
             *   `stream` is true.
             */
            function create(params: {
                collectionId: string;
            } & ChatCompletionRequest & {
                stream: true;
            }): Promise<AsyncIterable<ChatCompletionChunk>>;
            function create(params: {
                collectionId: string;
            } & ChatCompletionRequest & {
                stream?: false;
            }): Promise<ChatCompletionResponse>;
            function create(params: {
                collectionId: string;
            } & ChatCompletionRequest): Promise<ChatCompletionResponse | AsyncIterable<ChatCompletionChunk>>;
        }
    }
    namespace agent {
        /**
         * Run the server-side AI agent loop once: assembles the tool set, runs the
         * model, executes tool calls, and returns the final text + the tool trace.
         * POST /admin/collection/:collectionId/ai/agent/run
         */
        function run(params: {
            collectionId: string;
        } & AgentRunRequest): Promise<AgentRunResult>;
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
        function listTools(params: {
            collectionId: string;
        } & AgentToolsQuery): Promise<ListResult<AgentToolDefinition>>;
    }
    namespace tools {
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
        function run<K extends AiToolName>(name: K, params: {
            collectionId: string;
            args: AiToolArgsMap[K];
        }): Promise<ToolRunResult>;
        function run<T = any>(name: string, params: {
            collectionId: string;
            args?: Record<string, any>;
        }): Promise<ToolRunResult<T>>;
    }
    namespace skills {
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
        function list(params: {
            collectionId: string;
        }): Promise<ListResult<SkillDescriptor>>;
        /**
         * Invoke a skill by name with structured input — the app-facing verb; no
         * prompt-shaping. POST /admin/collection/:collectionId/ai/skills/:name/run
         */
        function run<T = any>(name: string, params: {
            collectionId: string;
            input?: Record<string, any>;
        }): Promise<T>;
    }
    /** The full self-describing catalog (tools + skills). GET /ai/catalog */
    function catalog(params: {
        collectionId: string;
    }): Promise<CatalogResponse>;
    namespace models {
        /**
         * List available AI models
         */
        function list(named: {
            collectionId: string;
        } & AIModelListParams): Promise<AIModelListResponse>;
        /**
         * Get specific model information
         */
        function get(modelId: string, params: {
            collectionId: string;
        }): Promise<AIModel>;
    }
    namespace sessions {
        /**
         * Get session statistics
         */
        function stats(params: {
            collectionId: string;
        }): Promise<SessionStatistics>;
        /**
         * Persisted AI assistant sessions (admin scope) — durable conversation history for
         * admin/host assistants. Create one, then either append your turns explicitly, OR pass
         * its `id` as `session_id` to `ai.chat.responses.admin.create` and the server threads prior
         * turns into the input and persists the new turn automatically (works with `server_tools`).
         */
        function create(params: {
            collectionId: string;
        } & AiSessionCreate): Promise<AiSession>;
        /** List sessions, most-recently-active first (optionally filtered by app): 50 a page, at most 200. */
        function list(named: {
            collectionId: string;
        } & ({
            appId?: string;
        } & ListOptions)): Promise<ListResult<AiSession>>;
        /** Get one session, including its full transcript. */
        function get(id: string, params: {
            collectionId: string;
        }): Promise<AiSession>;
        /** Append Responses items (input/output/tool) to a session — the manual-persistence path. */
        function append(id: string, params: {
            collectionId: string;
            items: ResponseInputItem[];
        } & {
            usage?: Record<string, any>;
        }): Promise<AiSession>;
        /** Admin. Archive a session. It no longer appears in `list`, and `get` answers not found. */
        function remove(id: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
    }
    /**
     * AI usage for a collection (daily totals), grouped by any of model/appId/feature/mode/surface/provider/day
     * over an optional date window (YYYY-MM-DD). Usage only — requests, tokens, images; no cost figures.
     */
    function usage(collectionId: string, params?: {
        groupBy?: string | string[];
        from?: string;
        to?: string;
    }): Promise<AiUsageReport>;
    namespace rateLimit {
        /**
         * Reset rate limit for a user
         */
        function reset(params: {
            collectionId: string;
            userId: string;
        }): Promise<{
            success: boolean;
            userId: string;
        }>;
    }
    namespace podcast {
        /**
         * Generate a NotebookLM-style conversational podcast from product documents
         */
        function generate(params: {
            collectionId: string;
        } & GeneratePodcastRequest): Promise<GeneratePodcastResponse>;
        /**
         * Get podcast generation status
         */
        function getStatus(podcastId: string, params: {
            collectionId: string;
        }): Promise<PodcastStatus>;
    }
    namespace tts {
        /**
         * Generate text-to-speech audio
         */
        function generate(params: {
            collectionId: string;
        } & TTSRequest): Promise<Blob>;
    }
    namespace publicClient {
        /**
         * Public agent loop — run the orchestration-neutral tool loop on the consumer surface. Exposes an
         * app's PUBLIC server functions (`agent.tool:true`, `visibility:'public'`) to a consumer assistant;
         * built-in tools are opt-in by explicit `server_tools[]` allowlist only. The caller runs as the
         * signed-in consumer ('owner', send the authKit bearer) or anonymous ('public').
         * POST /public/collection/:collectionId/ai/agent/run
         */
        function agentRun(params: {
            collectionId: string;
        } & PublicAgentRunRequest): Promise<AgentRunResult>;
        /**
         * Get session history
         */
        function getSession(sessionId: string, params: {
            collectionId: string;
        }): Promise<Session>;
        /**
         * Clear session history
         */
        function clearSession(sessionId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * Persisted consumer AI sessions (durable — the replacement for getSession/clearSession above).
         * `scope: 'owner'` keys the history to the signed-in consumer (send the authKit bearer, and
         * only that consumer can read/append/clear it); `scope: 'public'` (default) is an anonymous
         * session where possession of the id is the capability.
         */
        namespace sessions {
            /**
             * Start a saved assistant conversation for a visitor. `scope: 'public'` (the default) needs no sign-in:
             * whoever holds the id can read and add to it. `scope: 'owner'` ties it to the signed-in person, and
             * only they can read, add to or remove it.
             */
            function create(params: {
                collectionId: string;
            } & (AiSessionCreate & {
                scope?: 'owner' | 'public';
            })): Promise<AiSession>;
            /** List the signed-in consumer's own ('owner') sessions (50 a page, at most 200) — requires an authKit bearer. */
            function list(named: {
                collectionId: string;
            } & ({
                appId?: string;
            } & ListOptions)): Promise<ListResult<AiSession>>;
            /** One of the visitor's own assistant sessions (public). */
            function get(id: string, params: {
                collectionId: string;
            }): Promise<AiSession>;
            /** Add items to a visitor's assistant session (public). */
            function append(id: string, params: {
                collectionId: string;
                items: ResponseInputItem[];
            } & {
                usage?: Record<string, any>;
            }): Promise<AiSession>;
            /**
             * Archive one of the visitor's own sessions. An `owner` session needs that person's sign-in; a `public`
             * one needs only its id. An archived session no longer appears in `list` and `get` answers not found.
             */
            function remove(id: string, params: {
                collectionId: string;
            }): Promise<Deleted>;
        }
        /**
         * Check rate limit status
         */
        function getRateLimit(params: {
            collectionId: string;
            userId: string;
        }): Promise<RateLimitStatus>;
    }
    namespace voice {
        /**
         * Check if voice is supported in browser
         */
        function isSupported(): boolean;
        /**
         * Listen for voice input
         */
        function listen(language?: string): Promise<string>;
        /**
         * Speak text
         */
        function speak(text: string, options?: {
            voice?: string;
            rate?: number;
        }): Promise<void>;
    }
    /**
     * Generate an image via AI (admin)
     */
    function generateImage(named: {
        collectionId: string;
    } & AIGenerateImageRequest): Promise<AIGenerateImageResponse>;
    /**
     * Search stock photos or similar via AI (admin)
     */
    function searchPhotos(named: {
        collectionId: string;
    } & AISearchPhotosRequest): Promise<AISearchPhotosResponse>;
    /**
     * Upload a file for AI usage (admin). Pass FormData for binary uploads.
     */
    function uploadFile(named: {
        collectionId: string;
    } & Record<string, any>): Promise<AIUploadedFile>;
    /**
     * Create or warm a cache for AI (admin)
     */
    function createCache(named: {
        collectionId: string;
    } & Record<string, any>): Promise<AICacheRef>;
    /**
     * Declare a client tool + its browser-side handler. The `declaration` (name/description/input) is
     * sent to the model; the `handler` runs in the page when the model calls it — so it can touch the
     * DOM, the user's session, local state, etc. Pair with `runWithClientTools`.
     */
    function defineClientTool(name: string, spec: {
        description?: string;
        input?: Record<string, any>;
    }, handler: (args: Record<string, any>) => any | Promise<any>): ClientTool;
    /**
     * Run an agent conversation that can call CLIENT tools, resolving them in the browser automatically.
     * Drives the suspend/resume loop: call the agent → if it suspends on a client tool
     * (`status:'requires_action'`), run the matching handler(s), append their outputs, and resubmit —
     * until a final answer. Built-ins + app functions ride along via `toolbelt`. Only declared tools run
     * (a call for an unknown tool throws), and each runs with the user's own auth.
     */
    function runWithClientTools(params: {
        collectionId: string;
    } & RunWithClientToolsOptions): Promise<AgentRunResult>;
}
declare const sessionsPublic: {
    create: typeof publicClient.sessions.create;
    list: typeof publicClient.sessions.list;
    get: typeof publicClient.sessions.get;
    append: typeof publicClient.sessions.append;
    remove: typeof publicClient.sessions.remove;
};
declare const sessionsAdmin: {
    stats: typeof sessions.stats;
    create: typeof sessions.create;
    list: typeof sessions.list;
    get: typeof sessions.get;
    append: typeof sessions.append;
    remove: typeof sessions.remove;
};
/**
 * The admin session calls or the public ones, by the `isAdmin` the host passed in. Only functions both have
 * can be called through it. It makes no request.
 */
declare function sessionsAdminIf(isAdmin: true): typeof sessionsAdmin;
declare function sessionsAdminIf(isAdmin: false): typeof sessionsPublic;
declare function sessionsAdminIf(isAdmin: boolean): typeof sessionsAdmin | typeof sessionsPublic;
declare const agentPublic: {
    run: typeof publicClient.agentRun;
};
declare const agentAdmin: {
    run: typeof agent.run;
    listTools: typeof agent.listTools;
};
/**
 * The admin agent calls or the public ones, by the `isAdmin` the host passed in. Only functions both have
 * can be called through it. It makes no request.
 */
declare function agentAdminIf(isAdmin: true): typeof agentAdmin;
declare function agentAdminIf(isAdmin: false): typeof agentPublic;
declare function agentAdminIf(isAdmin: boolean): typeof agentAdmin | typeof agentPublic;
/** The assistant: chat and responses, models, saved sessions, speech and usage limits. */
export declare const ai: {
    /** Talk to a model: the Responses API and OpenAI-compatible chat completions. */
    chat: {
        /** The Responses API: one request in, text or tool calls back, streamed or whole. */
        responses: {
            /** The calls that need an admin sign-in. */
            admin: {
                create: typeof aiInternal.chat.responses.create;
            };
        };
        /** OpenAI-compatible chat completions, for code written against that shape. */
        completions: {
            /** The calls that need an admin sign-in. */
            admin: {
                create: typeof aiInternal.chat.completions.create;
            };
        };
    };
    /** The models a collection can use. */
    models: {
        /** The calls that need an admin sign-in. */
        admin: {
            list: typeof aiInternal.models.list;
            get: typeof aiInternal.models.get;
        };
    };
    /**
     * Saved assistant conversations. The plain calls are a visitor's own; `ai.sessions.admin` is the
     * business's view of them all. Create one, then pass its id as `session_id` to a chat or agent call.
     */
    sessions: {
        create: typeof aiInternal.publicClient.sessions.create;
        list: typeof aiInternal.publicClient.sessions.list;
        get: typeof aiInternal.publicClient.sessions.get;
        append: typeof aiInternal.publicClient.sessions.append;
        remove: typeof aiInternal.publicClient.sessions.remove;
        /** Every conversation, as the business sees them. Needs an admin sign-in. */
        admin: {
            stats: typeof aiInternal.sessions.stats;
            create: typeof aiInternal.sessions.create;
            list: typeof aiInternal.sessions.list;
            get: typeof aiInternal.sessions.get;
            append: typeof aiInternal.sessions.append;
            remove: typeof aiInternal.sessions.remove;
        };
        /** `ai.sessions.admin` or the visitor's own calls, by the `isAdmin` the host passed in. It makes no request. */
        adminIf: typeof sessionsAdminIf;
    };
    /** The assistant's per-person usage limits: a visitor reads their own; the business can reset one. */
    rateLimit: {
        get: typeof aiInternal.publicClient.getRateLimit;
        /** The calls that need an admin sign-in. */
        admin: {
            reset: typeof aiInternal.rateLimit.reset;
        };
    };
    /** Turn content into a spoken, two-voice podcast, and follow the job. */
    podcasts: {
        /** The calls that need an admin sign-in. */
        admin: {
            generate: typeof aiInternal.podcast.generate;
            getStatus: typeof aiInternal.podcast.getStatus;
        };
    };
    /** Text to speech. */
    tts: {
        /** The calls that need an admin sign-in. */
        admin: {
            generate: typeof aiInternal.tts.generate;
        };
    };
    /** A visitor's earlier, unsaved conversation by its id: read it. `ai.sessions` replaces it for saved ones. */
    getSession: typeof aiInternal.publicClient.getSession;
    /** Clear a visitor's earlier, unsaved conversation by its id. */
    clearSession: typeof aiInternal.publicClient.clearSession;
    /** Voice in the browser: listen to the person and speak a reply. */
    voice: {
        isSupported: typeof aiInternal.voice.isSupported;
        listen: typeof aiInternal.voice.listen;
        speak: typeof aiInternal.voice.speak;
    };
    /** The guide: the assistant a visitor talks to on a site or app, including a hand-over to a person. */
    guide: {
        get: typeof guideApi.get;
        start: typeof guideApi.start;
        teamChat: typeof guideApi.teamChat;
    };
    /** What is on screen, in words: an app tells the host, so the assistant can talk about it. */
    content: {
        provide: typeof contentApi.provide;
        request: typeof contentApi.request;
    };
    /** A live, spoken conversation with the assistant. */
    live: {
        start: typeof startLive;
    };
    /** The agent: the tool loop. The plain call is the one for visitors; `ai.agent.admin` is the server-side agent. */
    agent: {
        run: typeof aiInternal.publicClient.agentRun;
        /** The server-side agent, with every tool the business allows. Needs an admin sign-in. */
        admin: {
            run: typeof aiInternal.agent.run;
            listTools: typeof aiInternal.agent.listTools;
        };
        /** `ai.agent.admin` or the visitors' agent, by the `isAdmin` the host passed in. It makes no request. */
        adminIf: typeof agentAdminIf;
    };
    /** Run one of the platform's built-in server tools directly, without a model. */
    tools: {
        /** The calls that need an admin sign-in. */
        admin: {
            run: typeof aiInternal.tools.run;
        };
    };
    defineClientTool: typeof aiInternal.defineClientTool;
    runWithClientTools: typeof aiInternal.runWithClientTools;
    /** Skills apps can call by name with structured input: list them and run one. */
    skills: {
        /** The calls that need an admin sign-in. */
        admin: {
            list: typeof aiInternal.skills.list;
            run: typeof aiInternal.skills.run;
        };
    };
    /** The calls that need an admin sign-in. */
    admin: {
        catalog: typeof aiInternal.catalog;
        generateImage: typeof aiInternal.generateImage;
        searchPhotos: typeof aiInternal.searchPhotos;
        uploadFile: typeof aiInternal.uploadFile;
        createCache: typeof aiInternal.createCache;
    };
};
