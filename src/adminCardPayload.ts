// src/adminCardPayload.ts
/**
 * Trim a card function's return value to what a card shows — the same rules SmartLinks applies
 * before caching it (prove services/adminCards/payload.js), so a preview shows exactly what the
 * dashboard will. Unknown fields are dropped, text is shortened, lists are capped, and only `/paths`,
 * `https:` links and named actions survive. Throws when the input isn't an object or the result is over 16KB.
 */
import type { AdminCardAction, AdminCardItem, AdminCardPayload, AdminCardStatus } from './types/adminCards'

export const ADMIN_CARD_MAX_BYTES = 16 * 1024
const MAX_ITEMS = 12
const MAX_MENU = 4
const MAX_DETAILS = 8
const MAX_POINTS = 31
const MAX_INPUT_CHARS = 1000

const TONES = ['ok', 'attention', 'neutral', 'error']
const DIRECTIONS = ['up', 'down', 'flat']
const ACTION_ID_RE = /^[A-Za-z0-9_-]{1,40}$/

const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v)
const isHttps = (v: unknown, max: number): v is string => typeof v === 'string' && /^https:\/\//i.test(v) && v.length <= max
const list = (v: unknown): any[] => (Array.isArray(v) ? v : [])
/** A Date reads as its ISO timestamp, as it does once the function's answer has crossed the wire. */
const str = (v: unknown, max: number): string =>
  (v instanceof Date ? (Number.isNaN(v.getTime()) ? '' : v.toISOString()) : String(v)).slice(0, max)

/** A button or menu entry: opens `path` or `url`, or (unless `linksOnly`) asks the app to `run` something. */
function action(a: any, linksOnly = false): AdminCardAction | undefined {
  if (!a || typeof a !== 'object' || !a.label) return undefined
  const out: AdminCardAction = { label: str(a.label, 40) }
  if (typeof a.path === 'string' && a.path.startsWith('/')) out.path = a.path.slice(0, 300)
  else if (isHttps(a.url, 500)) out.url = a.url
  else if (!linksOnly && typeof a.run === 'string' && ACTION_ID_RE.test(a.run)) {
    if (a.input != null && (!isObject(a.input) || JSON.stringify(a.input).length > MAX_INPUT_CHARS)) return undefined
    out.run = a.run
    if (a.input != null) out.input = JSON.parse(JSON.stringify(a.input))
    if (a.confirm != null) out.confirm = str(a.confirm, 200)
  } else return undefined
  if (a.danger === true) out.danger = true
  return out
}

const actionsOf = (v: unknown, max: number): AdminCardAction[] => list(v).map((a) => action(a)).filter(Boolean).slice(0, max) as AdminCardAction[]

function status(s: any, max = 140): AdminCardStatus | undefined {
  return s && TONES.includes(s.tone) && s.text ? { tone: s.tone, text: str(s.text, max) } : undefined
}

function item(i: any): AdminCardItem {
  const out: AdminCardItem = { title: str(i.title, 120) }
  if (i.subtitle != null) out.subtitle = str(i.subtitle, 120)
  if (i.meta != null) out.meta = str(i.meta, 60)
  const date = i.date == null ? '' : str(i.date, 40)
  if (date && !Number.isNaN(Date.parse(date))) out.date = date
  if (i.amount != null) out.amount = str(i.amount, 30)
  const s = status(i.status, 40)
  if (s) out.status = s
  if (typeof i.path === 'string' && i.path.startsWith('/')) out.path = i.path.slice(0, 300)
  else if (isHttps(i.url, 500)) out.url = i.url
  if (isHttps(i.image, 600)) out.image = i.image
  const menu = actionsOf(i.menu, MAX_MENU)
  if (menu.length) out.menu = menu
  return out
}

function byteLength(text: string): number {
  return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : text.length
}

/** An admin card payload made safe to show: unknown fields dropped, sizes and counts held to their limits. */
export function normaliseAdminCardPayload(raw: unknown): AdminCardPayload {
  if (!isObject(raw)) throw new Error('The card function must return an object (an AdminCardPayload).')
  const r = raw
  const p: AdminCardPayload = {}
  if (r.title != null) p.title = str(r.title, 80)
  if (typeof r.value === 'number' && Number.isFinite(r.value)) p.value = r.value
  else if (r.value != null) p.value = str(r.value, 40)
  if (r.label != null) p.label = str(r.label, 80)
  if (r.unit != null) p.unit = str(r.unit, 12)
  if (r.trend && DIRECTIONS.includes(r.trend.direction)) {
    p.trend = { direction: r.trend.direction, ...(r.trend.label != null ? { label: str(r.trend.label, 60) } : {}), ...(typeof r.trend.good === 'boolean' ? { good: r.trend.good } : {}) }
  }
  const s = status(r.status)
  if (s) p.status = s
  if (r.progress && Number.isFinite(r.progress.done) && Number.isFinite(r.progress.total) && r.progress.total > 0) {
    p.progress = { done: r.progress.done, total: r.progress.total, ...(r.progress.label != null ? { label: str(r.progress.label, 60) } : {}) }
  }
  if (isObject(r.chart)) {
    const points = list(r.chart.points)
      .filter((x) => x && x.label != null && typeof x.value === 'number' && Number.isFinite(x.value))
      .slice(-MAX_POINTS).map((x) => ({ label: str(x.label, 40), value: x.value as number }))
    if (points.length) p.chart = { type: r.chart.type === 'line' ? 'line' : 'bar', points, ...(r.chart.unit != null ? { unit: str(r.chart.unit, 12) } : {}) }
  }
  const details = list(r.details).filter((d) => d && d.label != null && d.value != null && d.value !== '').slice(0, MAX_DETAILS)
  if (details.length) p.details = details.map((d) => ({ label: str(d.label, 60), value: str(d.value, 200) }))
  if (Array.isArray(r.items)) {
    p.items = r.items.filter((i: any) => i && i.title != null).slice(0, MAX_ITEMS).map(item)
    if (r.layout === 'pictures' || r.layout === 'dates') p.layout = r.layout
  }
  const more = action(r.more, true)
  if (more) p.more = more
  if (Array.isArray(r.todo)) {
    p.todo = r.todo.filter((t: any) => t && t.text).slice(0, 5).map((t: any) => {
      const a = action(t.action, true)
      return { text: str(t.text, 140), ...(a ? { action: a } : {}) }
    })
  }
  if (Array.isArray(r.actions)) p.actions = actionsOf(r.actions, 2)
  if (r.empty && r.empty.text) {
    const a = action(r.empty.action)
    p.empty = { text: str(r.empty.text, 140), ...(a ? { action: a } : {}) }
  }
  if (byteLength(JSON.stringify(p)) > ADMIN_CARD_MAX_BYTES) throw new Error(`The card's payload is over ${ADMIN_CARD_MAX_BYTES / 1024}KB — return fewer or shorter items.`)
  return p
}
