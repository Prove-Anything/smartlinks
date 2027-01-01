// src/adminCardsView.ts
/**
 * The admin card RENDERER — one look for a card everywhere it's drawn (Studio's dashboard, Forge's
 * preview), so what a developer previews is what the business sees. docs/admin-cards.md.
 *
 * Framework-light on purpose: the host passes its own React, so the SDK has no React dependency and
 * a page never gets a second copy of React.
 *
 * ```tsx
 * import React from 'react'
 * import { createAdminCardViews } from '@proveanything/smartlinks'
 * const { AdminCardView, AdminCardGrid, AdminCardTodo } = createAdminCardViews(React)
 *
 * <AdminCardTodo cards={cards} onAction={go} />
 * <AdminCardGrid>
 *   {cards.map((c) => <AdminCardView key={c.key} card={c} onAction={go} onRefresh={refresh} />)}
 * </AdminCardGrid>
 * ```
 *
 * Styling: plain classes (`slc-*`) injected once, coloured by CSS variables that default to the SDK
 * theme tokens (`--sl-color-*`) — set `--slc-*` on a parent to fit any host.
 */
import type { AdminCard, AdminCardAction, AdminCardActionResult, AdminCardItem, AdminCardPayload, AdminCardStatus } from './types/adminCards'

// The few React APIs the views use — the host's React satisfies this. Elements are the host's own
// (any), so the components drop straight into a host's JSX.
type Node = any
interface ReactLike {
  createElement: (type: any, props?: any, ...children: any[]) => Node
  Fragment: any
  useEffect: (fn: () => void | (() => void), deps?: unknown[]) => void
  useState: (initial: any) => [any, (next: any) => void]
}

/** The few words the cards say themselves, for a host that isn't in English. */
export interface AdminCardWords {
  cancel: string
  /** The name of a row's "…" button. */
  options: string
  working: string
  failed: string
}

const WORDS: AdminCardWords = { cancel: 'Cancel', options: 'Options', working: 'Working…', failed: "That didn't work. Try again in a moment." }

export interface AdminCardViewProps {
  card: Pick<AdminCard, 'title' | 'size' | 'state' | 'payload' | 'computedAt'> & Partial<AdminCard>
  /** A card button or list row was clicked: `path` = open the app's admin there; `url` = open it. */
  onAction?: (action: AdminCardAction, card: AdminCardViewProps['card']) => void
  /**
   * A button with `run` was pressed and the person said yes: ask the app, and answer with what it said
   * (POST …/cards/:appId/:cardId/action, …/contacts/:contactId/panels/:appId/:panelId/action). The card draws the new payload and the message.
   * Without this, buttons that `run` something aren't drawn.
   */
  onRun?: (action: AdminCardAction, card: AdminCardViewProps['card']) => Promise<Partial<AdminCardActionResult> | void>
  words?: Partial<AdminCardWords>
  /** Show a refresh button that calls this. */
  onRefresh?: (card: AdminCardViewProps['card']) => void
  /** The refresh is running (spins the button). */
  refreshing?: boolean
  /** Component cards: mount the app's component (the host loads its bundle). */
  renderComponent?: (card: AdminCardViewProps['card']) => Node
  /**
   * How much of it to draw. `summary`: always short (three rows, or one strip of small pictures), for the top of a
   * page. `full`: every row in `items`, for a tab or page that is this list. Left out, the card's size decides.
   */
  view?: 'summary' | 'full'
  /** For number formatting. Defaults to the browser's. */
  lang?: string
  /** "Now", for the "updated 5 min ago" line (tests, server render). */
  now?: number
  className?: string
}

export interface AdminCardTodoItem {
  card: AdminCardViewProps['card']
  text: string
  tone: 'attention' | 'error'
  action?: AdminCardAction
}

/** The To do strip's items: every card's `todo`, plus attention/error statuses without one. */
export function collectAdminCardTodo(cards: Array<AdminCardViewProps['card']>): AdminCardTodoItem[] {
  const out: AdminCardTodoItem[] = []
  for (const card of cards) {
    const p = card.payload
    if (!p) continue
    for (const t of p.todo || []) out.push({ card, text: t.text, tone: p.status?.tone === 'error' ? 'error' : 'attention', ...(t.action ? { action: t.action } : {}) })
    if (!(p.todo || []).length && p.status && (p.status.tone === 'attention' || p.status.tone === 'error')) {
      const action = (p.actions || [])[0]
      out.push({ card, text: `${card.title}: ${p.status.text}`, tone: p.status.tone, ...(action ? { action } : {}) })
    }
  }
  return out.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'error' ? -1 : 1))
}

/** "just now" / "5 min ago" / "3 h ago" / "2 d ago". */
export function adminCardAge(at: number | null | undefined, now = Date.now()): string {
  if (!at) return ''
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return `${Math.round(s / 86400)} d ago`
}

const CSS = `
.slc-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:var(--slc-gap,16px)}
.slc-grid>*{grid-column:span 12}
@media (min-width:768px){.slc-grid>.slc-size-small{grid-column:span 6}.slc-grid>.slc-size-medium,.slc-grid>.slc-size-wide{grid-column:span 12}}
@media (min-width:1100px){.slc-grid>.slc-size-small{grid-column:span 3}.slc-grid>.slc-size-medium{grid-column:span 6}.slc-grid>.slc-size-wide{grid-column:span 8}}
.slc-card{--_bg:var(--slc-bg,var(--sl-color-surface,#fff));--_fg:var(--slc-fg,var(--sl-color-fg,#0f172a));--_muted:var(--slc-muted,var(--sl-color-muted,#64748b));--_border:var(--slc-border,var(--sl-color-border,#e2e8f0));--_accent:var(--slc-accent,var(--sl-color-accent,#2563eb));--_ok:var(--slc-ok,var(--sl-color-success,#059669));--_warn:var(--slc-attention,#b45309);--_err:var(--slc-error,var(--sl-color-danger,#dc2626));
 box-sizing:border-box;display:flex;flex-direction:column;gap:12px;min-height:148px;padding:16px 18px;border:1px solid var(--_border);border-radius:var(--slc-radius,var(--sl-radius-lg,14px));background:var(--_bg);color:var(--_fg);font:inherit;position:relative}
.slc-head{display:flex;align-items:center;gap:8px;min-width:0}
.slc-title{margin:0;font-size:.95rem;font-weight:600;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slc-age{font-size:.75rem;color:var(--_muted);white-space:nowrap}
.slc-refresh{all:unset;cursor:pointer;width:24px;height:24px;display:grid;place-items:center;border-radius:6px;color:var(--_muted)}
.slc-refresh:hover{background:color-mix(in srgb,var(--_muted) 12%,transparent);color:var(--_fg)}
.slc-refresh:focus-visible{outline:2px solid var(--_accent)}
.slc-spin{animation:slc-spin 1s linear infinite}
@keyframes slc-spin{to{transform:rotate(360deg)}}
.slc-valuerow{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px 10px}
.slc-value{font-size:2rem;line-height:1.1;font-weight:700;letter-spacing:-.02em;min-width:0;overflow-wrap:anywhere}
.slc-value.slc-text{font-size:1.375rem;letter-spacing:-.01em}
.slc-unit{font-size:1rem;font-weight:600;margin-left:2px;color:var(--_muted)}
.slc-label{font-size:.875rem;color:var(--_muted)}
.slc-trend{font-size:.75rem;font-weight:600;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--_muted) 12%,transparent);color:var(--_muted)}
.slc-trend.slc-good{background:color-mix(in srgb,var(--_ok) 14%,transparent);color:var(--_ok)}
.slc-trend.slc-bad{background:color-mix(in srgb,var(--_err) 12%,transparent);color:var(--_err)}
.slc-status{display:flex;align-items:flex-start;gap:8px;font-size:.875rem}
.slc-dot{flex:none;width:8px;height:8px;border-radius:50%;margin-top:6px;background:var(--_muted)}
.slc-tone-ok .slc-dot{background:var(--_ok)}.slc-tone-attention .slc-dot{background:var(--_warn)}.slc-tone-error .slc-dot{background:var(--_err)}
.slc-progress{display:flex;flex-direction:column;gap:4px;font-size:.75rem;color:var(--_muted)}
.slc-bar{height:6px;border-radius:999px;background:color-mix(in srgb,var(--_muted) 18%,transparent);overflow:hidden}
.slc-bar>span{display:block;height:100%;background:var(--_accent);border-radius:inherit}
.slc-items{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.slc-item{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--_border);font-size:.875rem;min-width:0}
.slc-item:first-child{border-top:0}
.slc-item-main{flex:1;min-width:0}
.slc-item-img{width:36px;height:36px;flex:none;border-radius:8px;object-fit:cover;background:color-mix(in srgb,var(--_muted) 12%,transparent)}
.slc-item-title,.slc-item-sub{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slc-item-sub,.slc-item-meta{color:var(--_muted);font-size:.75rem}
.slc-link{all:unset;cursor:pointer}
.slc-link:hover .slc-item-title{text-decoration:underline}
.slc-link:focus-visible{outline:2px solid var(--_accent);border-radius:4px}
.slc-empty{font-size:.875rem;color:var(--_muted)}
.slc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto}
.slc-btn{all:unset;cursor:pointer;font-size:.8125rem;font-weight:600;padding:6px 12px;border-radius:8px;border:1px solid var(--_border);color:var(--_fg)}
.slc-btn:hover{background:color-mix(in srgb,var(--_muted) 10%,transparent)}
.slc-btn.slc-primary{background:var(--_accent);border-color:var(--_accent);color:var(--slc-on-accent,var(--sl-color-on-accent,#fff))}
.slc-btn:focus-visible{outline:2px solid var(--_accent);outline-offset:2px}
.slc-btn:disabled{opacity:.6;cursor:default}
.slc-btn.slc-danger{color:var(--_err);border-color:color-mix(in srgb,var(--_err) 40%,transparent)}
.slc-btn.slc-primary.slc-danger{background:var(--_err);border-color:var(--_err);color:#fff}
.slc-item-end{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:none;max-width:45%}
.slc-amount{font-weight:600;white-space:nowrap}
.slc-badge{display:inline-flex;align-items:center;gap:5px;font-size:.75rem;font-weight:600;padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--_muted) 12%,transparent);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}
.slc-badge .slc-dot{width:6px;height:6px;margin-top:0}
.slc-day{flex:none;width:42px;padding:4px 0;border-radius:8px;text-align:center;line-height:1.15;background:color-mix(in srgb,var(--_accent) 10%,transparent)}
.slc-day b{display:block;font-size:1.05rem}
.slc-day span{display:block;font-size:.6875rem;color:var(--_muted)}
.slc-pics{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px}
.slc-pic{position:relative;min-width:0;font-size:.8125rem}
.slc-pic .slc-link{display:block;width:100%}
.slc-pic-img{display:grid;place-items:center;width:100%;aspect-ratio:1;border-radius:10px;object-fit:cover;margin-bottom:6px;background:color-mix(in srgb,var(--_muted) 12%,transparent);color:var(--_muted);font-size:1.5rem;font-weight:600}
.slc-pic .slc-badge{margin-top:3px}
.slc-pic .slc-menu{position:absolute;top:4px;right:4px}
.slc-pic .slc-dots{background:var(--_bg);box-shadow:0 1px 3px rgb(0 0 0/.18)}
.slc-strip{list-style:none;margin:0;padding:0;display:flex;gap:8px;height:52px;overflow:hidden;flex-wrap:wrap}
.slc-strip .slc-link{display:block}
.slc-strip .slc-pic-img{width:52px;height:52px;margin:0;border-radius:8px;font-size:1.125rem}
.slc-summary{min-height:0;gap:8px;padding:14px 16px}
.slc-summary .slc-item{padding:4px 0}
.slc-summary .slc-item-img{width:32px;height:32px}
.slc-summary .slc-day{padding:2px 0}
.slc-summary .slc-day b{font-size:.95rem}
.slc-summary .slc-value{font-size:1.5rem}
.slc-summary .slc-value.slc-text{font-size:1.25rem}
.slc-menu{position:relative;flex:none}
.slc-dots{all:unset;cursor:pointer;width:28px;height:28px;display:grid;place-items:center;border-radius:6px;color:var(--_muted)}
.slc-dots:hover,.slc-dots[aria-expanded=true]{background:color-mix(in srgb,var(--_muted) 14%,var(--_bg));color:var(--_fg)}
.slc-dots:focus-visible,.slc-menu-list button:focus-visible,.slc-more:focus-visible{outline:2px solid var(--_accent)}
.slc-menu-list{position:absolute;right:0;top:100%;z-index:20;margin-top:4px;min-width:160px;padding:4px;border:1px solid var(--_border);border-radius:10px;background:var(--_bg);box-shadow:0 8px 24px rgb(0 0 0/.14)}
.slc-menu-list button{all:unset;cursor:pointer;display:block;box-sizing:border-box;width:100%;padding:8px 10px;border-radius:6px;font-size:.8125rem;white-space:nowrap}
.slc-menu-list button:hover{background:color-mix(in srgb,var(--_muted) 12%,transparent)}
.slc-menu-list button.slc-danger{color:var(--_err)}
.slc-more{all:unset;cursor:pointer;align-self:flex-start;font-size:.8125rem;font-weight:600;color:var(--_accent)}
.slc-more:hover{text-decoration:underline}
.slc-ask{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--_muted) 10%,transparent);font-size:.875rem}
.slc-ask p{margin:0;flex:1 1 140px;min-width:0;overflow-wrap:anywhere}
.slc-details{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 16px;margin:0;font-size:.875rem}
.slc-details dt{color:var(--_muted)}
.slc-details dd{margin:0;overflow-wrap:anywhere}
.slc-chart{display:flex;flex-direction:column;gap:6px;font-size:.75rem;color:var(--_muted)}
.slc-chart-read b{color:var(--_fg);font-size:.875rem;margin-right:6px}
.slc-plot{position:relative;display:flex;height:88px}
.slc-plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.slc-plot polyline{fill:none;stroke:var(--_accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.slc-col{position:relative;flex:1 1 0;min-width:0;outline:none}
.slc-col i{position:absolute;left:50%;transform:translateX(-50%);width:calc(100% - 2px);max-width:24px;border-radius:4px 4px 0 0;background:var(--_accent)}
.slc-col i.slc-neg{border-radius:0 0 4px 4px}
.slc-col em{position:absolute;left:50%;width:8px;height:8px;border-radius:50%;transform:translate(-50%,50%);background:var(--_accent);box-shadow:0 0 0 2px var(--_bg)}
.slc-plot.slc-live .slc-col:not(.slc-on) i{opacity:.45}
.slc-col:focus-visible{background:color-mix(in srgb,var(--_accent) 12%,transparent);border-radius:4px}
.slc-zero{position:absolute;left:0;right:0;height:1px;background:var(--_border)}
.slc-axis{display:flex;justify-content:space-between;gap:8px}
.slc-note{font-size:.75rem;color:var(--_muted)}
.slc-note.slc-err{color:var(--_err)}
.slc-skel{height:12px;border-radius:6px;background:color-mix(in srgb,var(--_muted) 16%,transparent);animation:slc-pulse 1.4s ease-in-out infinite}
@keyframes slc-pulse{50%{opacity:.5}}
.slc-todo{display:flex;flex-direction:column;gap:6px;padding:12px 16px;border-radius:var(--slc-radius,var(--sl-radius-lg,14px));border:1px solid color-mix(in srgb,var(--slc-attention,#b45309) 35%,transparent);background:color-mix(in srgb,var(--slc-attention,#b45309) 7%,var(--slc-bg,var(--sl-color-surface,#fff)));color:var(--slc-fg,var(--sl-color-fg,#0f172a))}
.slc-todo-title{margin:0 0 2px;font-size:.875rem;font-weight:600}
.slc-todo-row{display:flex;align-items:center;gap:10px;font-size:.875rem}
.slc-todo-row .slc-dot{margin-top:0;background:var(--slc-attention,#b45309)}
.slc-todo-row.slc-tone-error .slc-dot{background:var(--slc-error,var(--sl-color-danger,#dc2626))}
.slc-todo-text{flex:1;min-width:0}
`

let injected = false
/** Add the card styles to the page once (the views call it; hosts rendering on the server can too). */
export function injectAdminCardStyles(doc: Document | undefined = typeof document !== 'undefined' ? document : undefined): void {
  if (injected || !doc) return
  injected = true
  const style = doc.createElement('style')
  style.setAttribute('data-smartlinks', 'admin-cards')
  style.textContent = CSS
  doc.head.appendChild(style)
}

/** The card stylesheet, for hosts that prefer to ship it themselves. */
export const ADMIN_CARD_CSS = CSS

const ITEMS_FOR_SIZE: Record<string, number> = { small: 0, medium: 3, wide: 5, full: 5 }

/** Picture tiles show more than rows do, where the card is wide enough for them. */
const PICTURES_FOR_SIZE: Record<string, number> = { small: 0, medium: 6, wide: 12, full: 12 }

const SUMMARY_ROWS = 3
const SUMMARY_PICTURES = 8

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/
const MONTH_RE = /^\d{4}-\d{2}$/
const MOMENT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

/** An ISO moment, day or month in the reader's language; anything else as given. A whole day never moves with the time zone. */
function formatDate(v: string, options: Intl.DateTimeFormatOptions, lang?: string): string {
  const whole = DAY_RE.test(v) || MONTH_RE.test(v)
  if (!whole && !MOMENT_RE.test(v)) return v
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return v
  try { return new Intl.DateTimeFormat(lang, whole ? { ...options, timeZone: 'UTC' } : options).format(d) } catch { return v }
}

/** Why an action failed, in words for a person: the server's own (without "Error 422:"), or the host's. Not a browser fault's. */
function reasonOf(e: any): string {
  const told = e && e.errorResponse && e.errorResponse.message
  return typeof told === 'string' && told ? told : e && e.name === 'Error' && typeof e.message === 'string' ? e.message : ''
}

/** The card views, bound to the host's React. Call once per app (module scope). */
export function createAdminCardViews(React: ReactLike) {
  const h = React.createElement

  function useStyles() {
    React.useEffect(() => injectAdminCardStyles(), [])
  }

  /** A row's meta: an ISO timestamp reads as a short date ("12 Nov"); anything else as given. */
  function formatMeta(meta: string, lang?: string): string {
    return MOMENT_RE.test(meta) ? formatDate(meta, { day: 'numeric', month: 'short' }, lang) : meta
  }

  function formatValue(v: AdminCardPayload['value'], lang?: string): string {
    if (typeof v === 'number') {
      try { return new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(v) } catch { return String(v) }
    }
    return v == null ? '' : String(v)
  }

  function ActionButton({ action, primary, disabled, onClick }: { action: AdminCardAction; primary: boolean; disabled?: boolean; onClick: () => void }) {
    return h('button', { type: 'button', className: `slc-btn${primary ? ' slc-primary' : ''}${action.danger ? ' slc-danger' : ''}`, disabled, onClick }, action.label)
  }

  function Badge({ status }: { status: AdminCardStatus }) {
    return h('span', { className: `slc-badge slc-tone-${status.tone}` }, h('span', { className: 'slc-dot', 'aria-hidden': true }), status.text)
  }

  /** A row's "…" menu. Closes on a choice, a click elsewhere or Escape. */
  function RowMenu({ of, menu, name, act }: { of: string; menu: AdminCardAction[]; name: string; act: (a: AdminCardAction) => void }) {
    const [open, setOpen] = React.useState(false)
    React.useEffect(() => {
      if (!open || typeof document === 'undefined') return
      const close = () => setOpen(false)
      const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
      // Not until the click that opened it has finished: React runs this while that click is still on its way up.
      const wait = setTimeout(() => document.addEventListener('click', close), 0)
      document.addEventListener('keydown', key)
      return () => { clearTimeout(wait); document.removeEventListener('click', close); document.removeEventListener('keydown', key) }
    }, [open])
    return h('div', { className: 'slc-menu' },
      h('button', { type: 'button', className: 'slc-dots', 'aria-label': `${name}: ${of}`, title: name, 'aria-expanded': !!open, onClick: () => setOpen(!open) },
        h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true },
          ...[5, 12, 19].map((x) => h('circle', { key: x, cx: x, cy: 12, r: 2 })))),
      open
        ? h('div', { className: 'slc-menu-list' }, ...menu.map((a, i) =>
            h('button', { key: i, type: 'button', className: a.danger ? 'slc-danger' : undefined, onClick: () => { setOpen(false); act(a) } }, a.label)))
        : null)
  }

  /** One thing over time or across groups. The point you are on is read out above it; until then, the last one. */
  function Chart({ chart, title, lang }: { chart: NonNullable<AdminCardPayload['chart']>; title: string; lang?: string }) {
    const [on, setOn] = React.useState(null)
    const { points, unit } = chart
    const top = Math.max(0, ...points.map((p) => p.value))
    const low = Math.min(0, ...points.map((p) => p.value))
    const range = top - low || 1
    const at = (v: number) => ((v - low) / range) * 100
    const name = (l: string) => (DAY_RE.test(l) ? formatDate(l, { day: 'numeric', month: 'short' }, lang) : MONTH_RE.test(l) ? formatDate(l, { month: 'short', year: 'numeric' }, lang) : formatMeta(l, lang))
    const amount = (v: number) => `${formatValue(v, lang)}${unit ? ` ${unit}` : ''}`
    const read = points[on ?? points.length - 1] || points[points.length - 1]
    const line = chart.type === 'line'
    return h('div', { className: 'slc-chart', role: 'group', 'aria-label': title },
      h('div', { className: 'slc-chart-read' }, h('b', null, amount(read.value)), name(read.label)),
      h('div', { className: `slc-plot${on != null ? ' slc-live' : ''}`, onMouseLeave: () => setOn(null) },
        h('div', { className: 'slc-zero', style: { bottom: `${at(0)}%` } }),
        line ? h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true },
          h('polyline', { points: points.map((p, i) => `${((i + 0.5) / points.length) * 100},${100 - at(p.value)}`).join(' ') })) : null,
        ...points.map((p, i) => h('div', {
          key: i, className: `slc-col${on === i ? ' slc-on' : ''}`, role: 'img', tabIndex: 0, 'aria-label': `${name(p.label)}: ${amount(p.value)}`,
          onMouseEnter: () => setOn(i), onFocus: () => setOn(i), onBlur: () => setOn(null),
        }, line
          ? (i === (on ?? points.length - 1) ? h('em', { style: { bottom: `${at(p.value)}%` } }) : null)
          : h('i', { className: p.value < 0 ? 'slc-neg' : undefined, style: { bottom: `${at(Math.min(0, p.value))}%`, height: `${(Math.abs(p.value) / range) * 100}%` } })))),
      points.length > 1 ? h('div', { className: 'slc-axis', 'aria-hidden': true }, h('span', null, name(points[0].label)), h('span', null, name(points[points.length - 1].label))) : null)
  }

  /** The rows, as a list, as picture tiles or led by a calendar day. */
  function Items({ items, layout, lang, act, canOpen, options, strip }: { strip?: boolean; items: AdminCardItem[]; layout: AdminCardPayload['layout']; lang?: string; act: (a: AdminCardAction) => void; canOpen: boolean; options: string }) {
    const target = (it: AdminCardItem): AdminCardAction | null =>
      !canOpen ? null : it.path ? { label: it.title, path: it.path } : it.url ? { label: it.title, url: it.url } : null
    const menuOf = (it: AdminCardItem) => (it.menu && it.menu.length ? h(RowMenu, { of: it.title, menu: it.menu, name: options, act }) : null)

    // One line of small pictures: as many as fit, each named for a screen reader and on hover.
    if (layout === 'pictures' && strip) {
      return h('ul', { className: 'slc-strip' }, ...items.map((it, i) => {
        const go = target(it)
        const name = [it.title, it.subtitle, it.status && it.status.text].filter(Boolean).join(', ')
        const inner = it.image
          ? h('img', { className: 'slc-pic-img', src: it.image, alt: go ? '' : name, title: name, loading: 'lazy' })
          : h('span', { className: 'slc-pic-img', title: name, 'aria-hidden': go ? true : undefined }, it.title.trim().slice(0, 1).toUpperCase())
        return h('li', { key: i }, go ? h('button', { type: 'button', className: 'slc-link', 'aria-label': name, onClick: () => act(go) }, inner) : inner)
      }))
    }

    if (layout === 'pictures') {
      return h('ul', { className: 'slc-pics' }, ...items.map((it, i) => {
        const go = target(it)
        const inner = h(React.Fragment, null,
          it.image ? h('img', { className: 'slc-pic-img', src: it.image, alt: '', loading: 'lazy' }) : h('span', { className: 'slc-pic-img', 'aria-hidden': true }, it.title.trim().slice(0, 1).toUpperCase()),
          h('span', { className: 'slc-item-title' }, it.title),
          it.subtitle ? h('span', { className: 'slc-item-sub' }, it.subtitle) : null,
          it.amount ? h('span', { className: 'slc-amount' }, it.amount) : null,
          it.date || it.meta ? h('span', { className: 'slc-item-sub' }, it.date ? formatDate(it.date, { day: 'numeric', month: 'short', year: 'numeric' }, lang) : formatMeta(it.meta!, lang)) : null,
          it.status ? h(Badge, { status: it.status }) : null)
        return h('li', { key: i, className: 'slc-pic' }, go ? h('button', { type: 'button', className: 'slc-link', onClick: () => act(go) }, inner) : inner, menuOf(it))
      }))
    }

    return h('ul', { className: 'slc-items' }, ...items.map((it, i) => {
      const go = target(it)
      const day = layout === 'dates' && it.date
      const time = day && MOMENT_RE.test(it.date!) ? formatDate(it.date!, { hour: 'numeric', minute: '2-digit' }, lang) : ''
      const meta = day ? it.meta && formatMeta(it.meta, lang) : it.date ? formatDate(it.date, { day: 'numeric', month: 'short' }, lang) : it.meta && formatMeta(it.meta, lang)
      const sub = [time, it.subtitle].filter(Boolean).join(' · ')
      const inner = h(React.Fragment, null,
        day ? h('span', { className: 'slc-day' }, h('b', null, formatDate(it.date!, { day: 'numeric' }, lang)), h('span', null, formatDate(it.date!, { month: 'short' }, lang))) : null,
        it.image ? h('img', { className: 'slc-item-img', src: it.image, alt: '', loading: 'lazy' }) : null,
        h('span', { className: 'slc-item-main' },
          h('span', { className: 'slc-item-title' }, it.title),
          sub ? h('span', { className: 'slc-item-sub' }, sub) : null),
        it.amount || it.status || meta
          ? h('span', { className: 'slc-item-end' },
              it.amount ? h('span', { className: 'slc-amount' }, it.amount) : null,
              it.status ? h(Badge, { status: it.status }) : null,
              meta ? h('span', { className: 'slc-item-meta' }, meta) : null)
          : null)
      return h('li', { key: i, className: 'slc-item' },
        go ? h('button', { type: 'button', className: 'slc-link', style: { display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }, onClick: () => act(go) }, inner) : inner,
        menuOf(it))
    }))
  }

  function RefreshIcon({ spinning }: { spinning: boolean }) {
    return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: spinning ? 'slc-spin' : undefined, 'aria-hidden': true },
      h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }), h('path', { d: 'M21 3v6h-6' }))
  }

  /** One card: header (title, age, refresh) and a body drawn from its payload. */
  function AdminCardView(props: AdminCardViewProps) {
    useStyles()
    const { card, onAction, onRun, onRefresh, refreshing = false, renderComponent, lang, now } = props
    const words = { ...WORDS, ...props.words }
    // What the last action answered with, until the host gives the card something newer.
    const [own, setOwn] = React.useState(null)
    const [asking, setAsking] = React.useState(null)
    const [busy, setBusy] = React.useState(false)
    const [said, setSaid] = React.useState(null)
    const p: AdminCardPayload | null = own && own.from === card.payload ? own.payload : card.payload
    const size = card.size || 'medium'
    const act = (a: AdminCardAction) => {
      if (!a.run) { if (onAction) onAction(a, card); return }
      setSaid(null)
      setAsking(a)
    }
    const run = async (a: AdminCardAction) => {
      if (!onRun || busy) return
      setBusy(true)
      try {
        const out = (await onRun(a, card)) || {}
        if (out.payload) setOwn({ from: card.payload, payload: out.payload })
        setSaid(out.message ? { text: out.message } : null)
      } catch (e) {
        setSaid({ text: reasonOf(e) || words.failed, bad: true })
      } finally {
        setBusy(false)
        setAsking(null)
      }
    }
    // A button this host can't follow isn't drawn.
    const usable = (list?: AdminCardAction[]) => (list || []).filter((a) => (a.run ? !!onRun : true))
    const title = (p && p.title) || card.title
    const age = card.state === 'pending' ? 'loading…' : card.state === 'stale' ? 'updating…' : adminCardAge(card.computedAt, now)

    const summary = props.view === 'summary'
    const more = p && p.more && onAction ? h('button', { type: 'button', className: 'slc-more', onClick: () => act(p.more!) }, p.more.label) : null

    const header = h('header', { className: 'slc-head' },
      h('h3', { className: 'slc-title', title }, title),
      summary ? more : null, // beside the title, and the status beside the number: short
      age ? h('span', { className: 'slc-age' }, age) : null,
      onRefresh ? h('button', { type: 'button', className: 'slc-refresh', 'aria-label': `Refresh ${title}`, title: 'Refresh', disabled: refreshing, onClick: () => onRefresh(card) }, h(RefreshIcon, { spinning: refreshing || card.state === 'stale' })) : null,
    )

    let body: Node
    if (card.kind === 'component' && renderComponent) {
      body = renderComponent(card)
    } else if (!p) {
      body = card.state === 'error'
        ? h('p', { className: 'slc-note slc-err' }, card.error || "This card couldn't load.")
        : h('div', { 'aria-busy': true, style: { display: 'flex', flexDirection: 'column', gap: 8 } },
            h('div', { className: 'slc-skel', style: { width: '40%', height: 28 } }), h('div', { className: 'slc-skel', style: { width: '70%' } }))
    } else {
      const showEmpty = !!p.empty && (p.value == null || p.value === 0) && !(p.items || []).length && !p.details && !p.chart
      const maxItems = props.view === 'full' ? Infinity : summary ? (p.layout === 'pictures' ? SUMMARY_PICTURES : SUMMARY_ROWS) : (p.layout === 'pictures' ? PICTURES_FOR_SIZE : ITEMS_FOR_SIZE)[size] ?? 3
      const items = (p.items || []).slice(0, maxItems).map((it) => ({ ...it, menu: usable(it.menu) }))
      const actions = usable(p.actions).slice(0, size === 'small' ? 1 : 2)
      const emptyAction = p.empty && usable(p.empty.action ? [p.empty.action] : [])[0]
      const trendClass = p.trend && p.trend.good != null ? (p.trend.good ? ' slc-good' : ' slc-bad') : ''
      const arrow = p.trend ? (p.trend.direction === 'up' ? '▲ ' : p.trend.direction === 'down' ? '▼ ' : '') : ''
      body = h(React.Fragment, null,
        p.value != null && !showEmpty
          ? h('div', { className: 'slc-valuerow' },
              h('span', { className: `slc-value${typeof p.value === 'string' && p.value.length > 8 ? ' slc-text' : ''}` }, formatValue(p.value, lang), p.unit ? h('span', { className: 'slc-unit' }, p.unit) : null),
              p.label ? h('span', { className: 'slc-label' }, p.label) : null,
              p.trend ? h('span', { className: `slc-trend${trendClass}` }, arrow + (p.trend.label || '')) : null,
              summary && p.status ? h(Badge, { status: p.status }) : null)
          : null,
        showEmpty
          ? h('div', { className: 'slc-empty' }, p.empty!.text,
              emptyAction ? h('div', { className: 'slc-actions', style: { marginTop: 10 } }, h(ActionButton, { action: emptyAction, primary: true, disabled: busy, onClick: () => act(emptyAction) })) : null)
          : null,
        p.status && !(summary && p.value != null && !showEmpty) ? h('div', { className: `slc-status slc-tone-${p.status.tone}` }, h('span', { className: 'slc-dot', 'aria-hidden': true }), h('span', null, p.status.text)) : null,
        p.progress
          ? h('div', { className: 'slc-progress' },
              h('div', { className: 'slc-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': p.progress.total, 'aria-valuenow': p.progress.done },
                h('span', { style: { width: `${Math.min(100, Math.round((p.progress.done / p.progress.total) * 100))}%` } })),
              h('span', null, p.progress.label || `${p.progress.done} of ${p.progress.total}`))
          : null,
        p.chart && size !== 'small' ? h(Chart, { chart: p.chart, title, lang }) : null,
        p.details && size !== 'small'
          ? h('dl', { className: 'slc-details' }, ...p.details.map((d, i) => h(React.Fragment, { key: i }, h('dt', null, d.label), h('dd', null, formatDate(d.value, { day: 'numeric', month: 'short', year: 'numeric' }, lang)))))
          : null,
        items.length && !showEmpty ? h(Items, { items, layout: p.layout, lang, act, canOpen: !!onAction, options: words.options, strip: summary }) : null,
        summary ? null : more,
        said ? h('p', { className: `slc-note${said.bad ? ' slc-err' : ''}`, role: 'status', style: { margin: 0 } }, said.text) : null,
        asking
          ? h('div', { className: 'slc-ask', role: 'group', 'aria-label': asking.label },
              h('p', null, busy ? words.working : asking.confirm || `${asking.label}?`),
              h(ActionButton, { action: { label: asking.label, danger: asking.danger }, primary: true, disabled: busy, onClick: () => { void run(asking) } }),
              h(ActionButton, { action: { label: words.cancel }, primary: false, disabled: busy, onClick: () => setAsking(null) }))
          : null,
        actions.length && !showEmpty && !asking
          ? h('div', { className: 'slc-actions' }, ...actions.map((a, i) => h(ActionButton, { key: i, action: a, primary: i === 0 && !a.danger, onClick: () => act(a) })))
          : null,
        card.state === 'error' && card.error ? h('p', { className: 'slc-note slc-err' }, `Couldn't refresh: ${card.error}`) : null,
      )
    }

    return h('article', {
      className: `slc-card slc-size-${size} slc-state-${card.state}${summary ? ' slc-summary' : ''}${props.className ? ` ${props.className}` : ''}`,
      'aria-busy': card.state === 'pending' || card.state === 'stale' || refreshing ? true : undefined,
      'data-card': card.key,
    }, header, body)
  }

  /** The 12-column dashboard grid (one column on phones); each card spans by its size. */
  function AdminCardGrid({ children, className }: { children?: any; className?: string }) {
    useStyles()
    return h('div', { className: `slc-grid${className ? ` ${className}` : ''}` }, children)
  }

  /** The To do strip: what the cards say needs doing. Renders nothing when there's nothing to do. */
  function AdminCardTodo({ cards, onAction, title = 'To do' }: { cards: Array<AdminCardViewProps['card']>; onAction?: AdminCardViewProps['onAction']; title?: string }) {
    useStyles()
    const todo = collectAdminCardTodo(cards)
    if (!todo.length) return null
    return h('section', { className: 'slc-todo', 'aria-label': title },
      h('h2', { className: 'slc-todo-title' }, title),
      ...todo.slice(0, 6).map((t, i) => h('div', { key: i, className: `slc-todo-row slc-tone-${t.tone}` },
        h('span', { className: 'slc-dot', 'aria-hidden': true }),
        h('span', { className: 'slc-todo-text' }, t.text),
        t.action && onAction ? h('button', { type: 'button', className: 'slc-btn', onClick: () => onAction(t.action!, t.card) }, t.action.label) : null)))
  }

  return { AdminCardView, AdminCardGrid, AdminCardTodo }
}
