// The customer guide, and "what's on my screen" for AI (browser side of prove docs/design/customer-assistant.md).
//
//   ai.guide.get({ collectionId, surface })   is the guide on here, its name, modes and opening questions
//   ai.guide.start({ collectionId, … })       a live conversation with it, by voice or by text
//   ai.guide.teamChat(sessionId, { collectionId, onMessages }) after a hand-over: the visitor's chat with a person at the business
//   ai.content.provide(handler)               an app says what its screen shows, in words
//   ai.content.request(options)               a host asks the app on screen what it shows
//
// The guide runs as the visitor (anonymous, or signed in with Auth Kit). Everything that shapes it — its
// instructions, voice and tools — is fixed by SmartLinks when the conversation starts; the page only says
// where the visitor is and what is on their screen.

import { checkArgs } from "../args"
import { post, request } from '../http'
import { startLive, type LiveHandle, type LiveOptions, type LiveState, type LiveToolHandler, type LiveMintReply, type LiveEvent } from '../live'

export type GuideSurface = 'portal' | 'hub'

/** What a page may know about a business's guide before starting one. */
export interface GuideInfo {
  enabled: boolean
  name?: string
  modes?: { voice: boolean; text: boolean; start: 'voice' | 'text' }
  suggestions?: string[]
  handoff?: { kind: 'email' | 'phone' | 'url'; value: string } | null
}

/** What is on the visitor's screen, in words. */
export interface ScreenContent {
  appId?: string | null
  title?: string | null
  content?: string | null
}

/** Where the visitor is: the app on screen and the page in it (as the host's deep link). */
export interface GuideWhere {
  appId?: string | null
  path?: string | null
  params?: Record<string, string>
}

/** A page the guide opened (the host moves the app there). */
export interface GuideNavigate {
  appId: string
  path: string
  params?: Record<string, string>
}

/**
 * Something the guide wants to do for a signed-in visitor that changes something (cancel an order, book a
 * slot). The words are the app's, with the visitor's own values: show them with Yes and No.
 */
export interface GuideConfirm {
  title: string
}

/**
 * The guide's message to a person at the business, for the visitor to check and send. needEmail: the
 * business has no email address for them yet, so ask for one (a reply comes by email).
 */
export interface GuideHandOver {
  summary: string
  needEmail: boolean
}

/** What happened when the visitor answered a card. */
export interface GuideCardResult {
  ok: boolean
  /** Why it didn't work, in plain words (English). */
  message?: string
  /**
   * After a hand-over: a person at the business can answer in this chat. Open it with
   * ai.guide.teamChat(handle.session(), { collectionId, onMessages }).
   */
  chat?: boolean
}

/** One turn of the chat with the guide, as the page showed it (sent with a hand-over). */
export interface GuideTurn {
  who: 'visitor' | 'guide'
  text: string
}

/** One message in the visitor's chat with the business, after a hand-over. */
export interface GuideTeamMessage {
  id: string
  /** you: the visitor; team: a person at the business; guide: the guide, earlier in the chat. */
  who: 'you' | 'team' | 'guide'
  text: string
  /** An answer that went another way, because the chat wasn't open then (e.g. 'email'). */
  by?: string
  /** Only the start of a long email: the whole of it is in their inbox. */
  cut?: boolean
  /** The chat with the guide before the hand-over (a page that showed it already can leave it out). */
  earlier?: boolean
  at: string
}

export interface GuideTeamChatOptions {
  collectionId: string
  /** The whole chat, each time something is new (oldest first). */
  onMessages: (messages: GuideTeamMessage[]) => void
  /** How often to check when the live stream isn't available, and to keep the chat counted as open. Default 30 s. */
  pollMs?: number
}

/**
 * The visitor's chat with a person at the business, after a hand-over. While it is open the business's
 * answers come into it at once; once it's closed (close(), or the page left), they go by email instead.
 */
export interface GuideTeamChat {
  sessionId: string
  messages: () => GuideTeamMessage[]
  send: (text: string) => Promise<GuideCardResult>
  close: () => void
}

/** Products the guide found, for the screen: each row can take the visitor there. */
export interface GuideCard {
  title: string
  rows: Array<{ title: string; detail?: string | null; goTo?: string }>
  more?: number
}

export interface GuideStartOptions {
  surface: GuideSurface
  mode?: 'voice' | 'text'
  productId?: string | null
  proofId?: string | null
  /** The apps on the visitor's page: the guide reads their pages and may open them. A core app says so. */
  apps?: Array<{ id: string; title: string; kind?: 'core' | 'app'; channel?: string }>
  /** Where the visitor is when the conversation starts. Later, tell it with handle.note(). */
  where?: GuideWhere
  /** The visitor's language (e.g. 'fr'); default: theirs as the browser says. */
  language?: string
  /** What's on screen when the conversation starts. Later, the guide asks with read_screen. */
  screen?: ScreenContent
  /** Read the screen now (the guide's read_screen tool). Default: ask the app on screen (ai.content.request). */
  readScreen?: () => Promise<ScreenContent | null> | ScreenContent | null
  /** Open one of the business's apps at its start (the guide's show_app tool). */
  showApp?: (appId: string) => Promise<void> | void
  /** Open a page of an app (the guide's open_page tool: SmartLinks resolves the page's address). */
  openPage?: (to: GuideNavigate) => Promise<void> | void
  /** Go to another product's page (the guide's go_to tool). */
  goTo?: (productId: string) => Promise<void> | void
  /** Products the guide found, to show (each row can call goTo). */
  onShow?: (card: GuideCard) => void
  /** Show how to reach a person (the guide's offer_person tool). */
  offerPerson?: (handoff: GuideInfo['handoff']) => Promise<void> | void
  /**
   * Show a confirmation for something the guide would do for a signed-in visitor (a customer tool that
   * changes something). Call yes() when they tap Yes, no() for No: the guide is told either way. Without
   * this, the guide isn't offered tools that need a confirmation.
   */
  onConfirm?: (card: GuideConfirm, answer: { yes: () => Promise<GuideCardResult>; no: () => void }) => void
  /**
   * Show the guide's message to a person for the visitor to check and send (the business's hand-over is
   * "Send to the inbox"). Call send() with what they send. Without this, the guide doesn't offer it.
   */
  onHandOver?: (form: GuideHandOver, send: (input: { message: string; email?: string; name?: string; transcript?: GuideTurn[] }) => Promise<GuideCardResult>) => void
  onState?: (s: LiveState) => void
  onCaption?: (text: string) => void
  onReply?: (text: string) => void
  onError?: (message: string) => void
  /** The visitor turned the microphone off or on (handle.mute / unmute). */
  onMuted?: (muted: boolean) => void
}

const base = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/ai/guide`

export namespace guide {
  /** Is the guide on for this surface, and how does it present itself? */
  export async function get(params: { collectionId: string; surface?: GuideSurface }): Promise<GuideInfo> {
    checkArgs("ai.guide.get({ collectionId, surface })", arguments, false)
    const { collectionId, surface } = params
    return request<GuideInfo>(`${base(collectionId)}${surface ? `?surface=${surface}` : ''}`)
  }

  /** Start a live conversation with the guide. Resolves once connected; the handle pauses, stops, sends text. */
  export async function start(params: { collectionId: string } & GuideStartOptions): Promise<LiveHandle> {
    checkArgs("ai.guide.start({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    let handoff: GuideInfo['handoff'] = null
    let live: LiveHandle | null = null
    const said = (r: unknown): GuideCardResult => {
      const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>
      const err = o['error'] ?? (o['result'] && typeof o['result'] === 'object' ? (o['result'] as Record<string, unknown>)['error'] : undefined)
      return err ? { ok: false, message: String(err) } : { ok: true }
    }
    const failed = (e: unknown): GuideCardResult => ({ ok: false, message: (e as { message?: string })?.message || "That didn't work." })
    const language = options.language || (typeof navigator !== 'undefined' ? (navigator.language || '').split('-')[0] : '') || undefined
    const screenTools: Record<string, LiveToolHandler> = {
      read_screen: async () => {
        const s = options.readScreen ? await options.readScreen() : await content.request({ timeoutMs: 1500 })
        return s && s.content ? { title: s.title ?? null, content: String(s.content).slice(0, 12000) } : { error: 'Nothing to read on the screen right now.' }
      },
      show_app: async (args) => {
        if (!options.showApp) return { error: "That can't be opened from here." }
        await options.showApp(String(args['appId'] ?? ''))
        return { opened: String(args['appId'] ?? '') }
      },
      go_to: async (args) => {
        const id = String(args['productId'] ?? '')
        if (!id) return { error: 'Which product?' }
        if (!options.goTo) return { error: "That can't be opened from here." }
        await options.goTo(id)
        return { opened: id }
      },
      offer_person: async () => {
        if (!handoff) return { error: 'There is no way to reach a person set up.' }
        await options.offerPerson?.(handoff)
        return { shown: handoff.kind }
      },
    }
    // The chat so far, for a hand-over: what the visitor typed and what the guide answered (a page that shows
    // more, such as what was said by voice, passes its own transcript to send()).
    const turns: GuideTurn[] = []
    const opts: LiveOptions = {
      mode: options.mode,
      build: 'sdk-guide-1',
      screenTools,
      endpoints: {
        mint: async () => {
          const reply = await post<LiveMintReply & { handoff?: GuideInfo['handoff'] }>(`${base(collectionId)}/session`, {
            surface: options.surface,
            mode: options.mode,
            productId: options.productId ?? undefined,
            proofId: options.proofId ?? undefined,
            apps: options.apps,
            where: options.where,
            language,
            screen: options.screen,
            // What this page can put on screen: tools that need it are offered only then.
            abilities: { confirm: !!options.onConfirm, handOver: !!options.onHandOver },
          })
          handoff = reply.handoff ?? null
          return reply
        },
        tool: (name, args, sessionId) => post(`${base(collectionId)}/tool`, { name, args, sessionId }),
        event: (event: LiveEvent) => { void post(`${base(collectionId)}/event`, event).catch(() => undefined) },
        // What each reply used: the business is charged for it. One retry; a repeat is counted once.
        usage: (report) => {
          const send = () => post(`${base(collectionId)}/usage`, report)
          void send().catch(() => new Promise((r) => setTimeout(r, 3000)).then(send)).catch(() => undefined)
        },
      },
      onToolReply: async (name, reply, args) => {
        if (reply['show']) options.onShow?.(reply['show'] as GuideCard)
        if (reply['navigate']) await options.openPage?.(reply['navigate'] as GuideNavigate)
        const confirm = reply['confirm'] as (GuideConfirm & { token: string }) | undefined
        if (confirm && options.onConfirm) {
          let answered = false
          options.onConfirm({ title: confirm.title }, {
            yes: async () => {
              if (answered) return { ok: false, message: 'Already answered.' }
              answered = true
              try {
                const out = await post<Record<string, unknown>>(`${base(collectionId)}/tool`, { name, args: args ?? {}, sessionId: live?.session(), confirm: confirm.token })
                const r = said(out)
                live?.report(r.ok ? `[Done] ${JSON.stringify(out['result'] ?? null).slice(0, 4000)}` : `[Done] It didn't work: ${r.message}`)
                return r
              } catch (e) {
                const r = failed(e)
                live?.report(`[Done] It didn't work: ${r.message}`)
                return r
              }
            },
            no: () => {
              if (answered) return
              answered = true
              live?.report('[Declined] The visitor chose not to go ahead.')
            },
          })
        }
        const form = reply['handOver'] as GuideHandOver | undefined
        if (form && options.onHandOver) {
          options.onHandOver({ summary: String(form.summary || ''), needEmail: !!form.needEmail }, async (input) => {
            try {
              const out = await post<{ sent?: boolean; chat?: boolean }>(`${base(collectionId)}/handover`, {
                sessionId: live?.session(), message: input.message, email: input.email, name: input.name,
                transcript: (input.transcript ?? turns).slice(-40),
              })
              live?.report(out?.chat
                ? '[Handed over] The message has gone to the business. A person will answer here in this chat, or by email if the visitor has left by then.'
                : '[Handed over] The message has gone to the business; they will reply by email.')
              return { ok: true, chat: !!out?.chat }
            } catch (e) {
              return failed(e)
            }
          })
        }
      },
      onState: options.onState,
      onCaption: options.onCaption,
      onReply: (text: string) => {
        if (text) turns.push({ who: 'guide', text })
        options.onReply?.(text)
      },
      onError: options.onError,
      onMuted: options.onMuted,
    }
    live = await startLive(opts)
    const say = live.send
    live.send = (text: string) => {
      if (text && text.trim()) turns.push({ who: 'visitor', text: text.trim() })
      say(text)
    }
    return live
  }

  /**
   * After a hand-over: the visitor's chat with a person at the business (null if this conversation wasn't
   * handed over). Keep the session id (handle.session()) to open it again after the page reloads.
   */
  export async function teamChat(sessionId: string, options: GuideTeamChatOptions): Promise<GuideTeamChat | null> {
    const { collectionId } = options
    type Read = { handedOver: boolean; messages: GuideTeamMessage[]; live?: { transport: string; url: string; expiresAt: number } | null }
    const path = `${base(collectionId)}/chat?sessionId=${encodeURIComponent(sessionId)}`
    let all: GuideTeamMessage[] = []
    let closed = false
    let stream: EventSource | null = null
    let poll: ReturnType<typeof setInterval> | null = null
    let renew: ReturnType<typeof setTimeout> | null = null
    let reading: Promise<Read | null> | null = null

    const merge = (list: GuideTeamMessage[]) => {
      let changed = false
      for (const m of list) {
        if (!all.some((x) => x.id === m.id)) { all.push(m); changed = true }
      }
      if (!changed) return
      all = [...all].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
      options.onMessages([...all])
    }
    const openStream = (live: NonNullable<Read['live']>) => {
      if (closed || typeof EventSource === 'undefined' || live.transport !== 'sse' || !live.url) return
      stream?.close()
      stream = new EventSource(live.url)
      stream.onmessage = () => { void read(false) }
      // The stream's key lasts an hour: a new one shortly before.
      if (renew) clearTimeout(renew)
      const wait = Math.max(60_000, (live.expiresAt || Date.now() + 3_600_000) - Date.now() - 120_000)
      renew = setTimeout(() => { void read(true) }, wait)
    }
    const read = (live: boolean): Promise<Read | null> => {
      if (closed) return Promise.resolve(null)
      if (reading && !live) return reading
      const last = all.length ? all[all.length - 1].at : null
      const run = request<Read>(`${path}${last ? `&after=${encodeURIComponent(last)}` : ''}${live ? '&live=1' : ''}`)
        .then((r) => {
          merge(r.messages || [])
          if (live && r.live) openStream(r.live)
          return r
        })
        .catch(() => null)
        .finally(() => { if (reading === run) reading = null })
      reading = run
      return run
    }

    const first = await request<Read>(`${path}&live=1`)
    if (!first.handedOver) return null
    merge(first.messages || [])
    if (first.live) openStream(first.live)
    // Checking in keeps the chat counted as open (and catches anything the stream missed).
    poll = setInterval(() => { void read(false) }, Math.max(10_000, options.pollMs ?? 30_000))

    return {
      sessionId,
      messages: () => [...all],
      send: async (text: string) => {
        if (closed) return { ok: false, message: 'This chat is closed.' }
        try {
          const out = await post<{ sent: boolean; message?: GuideTeamMessage }>(`${base(collectionId)}/chat`, { sessionId, text })
          if (out.message) merge([out.message])
          return { ok: true }
        } catch (e) {
          return { ok: false, message: (e as { message?: string })?.message || "That didn't send." }
        }
      },
      close: () => {
        closed = true
        stream?.close()
        stream = null
        if (poll) clearInterval(poll)
        if (renew) clearTimeout(renew)
      },
    }
  }
}

// ---- what's on the screen ---------------------------------------------------------------------------

export type ContentHandler = (ctx: { reason?: string }) => Promise<ScreenContent | null> | ScreenContent | null

const REQUEST = 'smartlinks:ai-content-request'
const REPLY = 'smartlinks:ai-content'
const local = new Set<ContentHandler>()

export namespace content {
  /**
   * An app says what its screen shows, in words (an exhibit's text, a recipe, a form's purpose). Called
   * whenever an assistant needs it. Works in an iframe (the host asks by message) and in the same page
   * (a direct component). Returns a function that stops providing.
   */
  export function provide(handler: ContentHandler): () => void {
    local.add(handler)
    let onMessage: ((e: MessageEvent) => void) | null = null
    if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
      onMessage = (e: MessageEvent) => {
        const d = e.data as { type?: string; id?: string; reason?: string } | null
        if (e.source !== window.parent || !d || d.type !== REQUEST || !d.id) return
        void Promise.resolve(handler({ reason: d.reason }))
          .catch(() => null)
          .then((c) => window.parent.postMessage({ type: REPLY, id: d.id, content: c ?? null }, '*'))
      }
      window.addEventListener('message', onMessage)
    }
    return () => {
      local.delete(handler)
      if (onMessage) window.removeEventListener('message', onMessage)
    }
  }

  /**
   * A host asks what the app on screen shows: an app in an iframe (pass its window as `frame`), or apps in
   * this page that called `provide`. Resolves null if nothing answers within the time.
   */
  export async function request(options: { frame?: Window | null; reason?: string; timeoutMs?: number } = {}): Promise<ScreenContent | null> {
    const timeoutMs = options.timeoutMs ?? 1000
    if (options.frame) {
      const frame = options.frame
      const id = Math.random().toString(36).slice(2)
      return new Promise((resolve) => {
        const done = (c: ScreenContent | null) => { clearTimeout(timer); window.removeEventListener('message', onMessage); resolve(c) }
        const onMessage = (e: MessageEvent) => {
          const d = e.data as { type?: string; id?: string; content?: ScreenContent | null } | null
          if (e.source === frame && d && d.type === REPLY && d.id === id) done(d.content ?? null)
        }
        const timer = setTimeout(() => done(null), timeoutMs)
        window.addEventListener('message', onMessage)
        frame.postMessage({ type: REQUEST, id, reason: options.reason }, '*')
      })
    }
    for (const handler of [...local].reverse()) {
      const c = await Promise.race([
        Promise.resolve(handler({ reason: options.reason })).catch(() => null),
        new Promise<null>((r) => setTimeout(() => r(null), timeoutMs)),
      ])
      if (c && c.content) return c
    }
    return null
  }
}

export { startLive }
export type { LiveHandle, LiveState, LiveOptions, LiveToolHandler, LiveMintReply, LiveEvent }
