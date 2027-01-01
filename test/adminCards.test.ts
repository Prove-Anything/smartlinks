import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { normaliseAdminCardPayload } from '../src/adminCardPayload'
import { createAdminCardViews, collectAdminCardTodo, adminCardAge } from '../src/adminCardsView'

// Admin cards: the payload trimmer matches the server's rules, the To do strip collects what cards
// report, and the renderer draws a payload into one consistent structure (with a minimal fake React).

describe('normaliseAdminCardPayload', () => {
  test('keeps what a card shows, drops the rest, caps lists, only safe links', () => {
    const p = normaliseAdminCardPayload({
      value: 3, label: 'waiting', extra: 'x',
      items: Array.from({ length: 9 }, (_, i) => ({ title: `q${i}`, path: '/q' })),
      actions: [{ label: 'a', path: '/a' }, { label: 'bad', url: 'javascript:alert(1)' }, { label: 'b', url: 'https://x.test' }, { label: 'c', path: '/c' }],
      status: { tone: 'shouting', text: 'nope' },
    })
    assert.equal((p as any).extra, undefined)
    assert.equal(p.items!.length, 9)
    assert.deepEqual(p.actions, [{ label: 'a', path: '/a' }, { label: 'b', url: 'https://x.test' }])
    assert.equal(p.status, undefined)
  })
  test('the same answer as the server for rows, menus, details and charts', () => {
    const p = normaliseAdminCardPayload({
      layout: 'pictures',
      items: [{ title: 'Kettle', image: 'https://x.test/k.jpg', date: new Date('2027-01-31T10:00:00Z'), amount: 25, status: { tone: 'attention', text: 'Unpaid' }, menu: [
        { label: 'Open', path: '/k' }, { label: 'Resend', run: 'resend', input: { id: 1 }, confirm: 'Again?' }, { label: 'Bad', run: 'a b' }, { label: 'Nothing' },
      ] }, ...Array(14).fill({ title: 'x' })],
      more: { label: 'See all', path: '/all' },
      details: [{ label: 'Level', value: 'Gold' }, { label: 'None', value: '' }],
      chart: { type: 'pie', points: [{ label: '2027-01', value: 3 }, { label: 'x', value: 'NaN' }] },
      todo: [{ text: 'Pay', action: { label: 'Pay', run: 'pay' } }],
    })
    assert.equal(p.items!.length, 12)
    assert.deepEqual(p.items![0], {
      title: 'Kettle', image: 'https://x.test/k.jpg', date: '2027-01-31T10:00:00.000Z', amount: '25', status: { tone: 'attention', text: 'Unpaid' },
      menu: [{ label: 'Open', path: '/k' }, { label: 'Resend', run: 'resend', input: { id: 1 }, confirm: 'Again?' }],
    })
    assert.equal(p.layout, 'pictures')
    assert.deepEqual(p.more, { label: 'See all', path: '/all' })
    assert.deepEqual(p.details, [{ label: 'Level', value: 'Gold' }])
    assert.deepEqual(p.chart, { type: 'bar', points: [{ label: '2027-01', value: 3 }] })
    assert.deepEqual(p.todo, [{ text: 'Pay' }])
  })
  test('rejects anything but an object', () => {
    assert.throws(() => normaliseAdminCardPayload([1]))
    assert.throws(() => normaliseAdminCardPayload('3 questions'))
    assert.throws(() => normaliseAdminCardPayload(null))
  })
})

describe('collectAdminCardTodo', () => {
  test('todo items first-class; attention/error statuses without todo also count; errors first', () => {
    const cards = [
      { title: 'FAQ', size: 'small', state: 'fresh', computedAt: 1, payload: { todo: [{ text: 'Answer 2 questions', action: { label: 'Answer', path: '/q' } }] } },
      { title: 'Site', size: 'medium', state: 'fresh', computedAt: 1, payload: { status: { tone: 'error', text: 'Domain not working' }, actions: [{ label: 'Fix', path: '/domain' }] } },
      { title: 'Products', size: 'small', state: 'fresh', computedAt: 1, payload: { status: { tone: 'ok', text: 'All good' } } },
    ] as any
    const todo = collectAdminCardTodo(cards)
    assert.deepEqual(todo.map((t) => t.text), ['Site: Domain not working', 'Answer 2 questions'])
    assert.deepEqual(todo[0].action, { label: 'Fix', path: '/domain' })
  })
  test('age labels', () => {
    assert.equal(adminCardAge(1000, 1000 + 30_000), 'just now')
    assert.equal(adminCardAge(0, 1000), '')
    assert.equal(adminCardAge(1, 1 + 5 * 60_000), '5 min ago')
  })
})

describe('createAdminCardViews', () => {
  // A minimal React: createElement builds a tree; function components are called eagerly.
  const React = {
    Fragment: 'fragment',
    useEffect: () => {},
    useState: (initial: any) => [initial, () => {}] as [any, (next: any) => void],
    createElement(type: any, props: any, ...children: any[]): any {
      if (typeof type === 'function') return type({ ...(props || {}), children })
      return { type, props: props || {}, children: children.flat().filter((c) => c != null && c !== false) }
    },
  }
  const text = (n: any): string => (n == null ? '' : typeof n === 'string' || typeof n === 'number' ? String(n) : (n.children || []).map(text).join(' '))
  const find = (n: any, cls: string): any[] => {
    if (!n || typeof n !== 'object') return []
    const own = String(n.props?.className || '').split(' ').includes(cls) ? [n] : []
    return own.concat(...(n.children || []).map((c: any) => find(c, cls)))
  }
  const { AdminCardView, AdminCardTodo } = createAdminCardViews(React)

  test('draws value, label, trend, status, items and actions; actions call back', () => {
    const clicked: any[] = []
    const card = {
      key: 'faq:open', title: 'FAQ', size: 'medium', state: 'fresh', computedAt: Date.now(),
      payload: {
        value: 1234, label: 'questions', trend: { direction: 'up', label: '+3', good: true },
        status: { tone: 'attention', text: 'Answer them' },
        items: [{ title: 'How big?', path: '/q/1' }, { title: 'Colour?' }, { title: 'Size?' }, { title: 'Hidden at medium' }],
        actions: [{ label: 'Open FAQ', path: '/' }],
      },
    } as any
    const tree = AdminCardView({ card, onAction: (a) => clicked.push(a), lang: 'en-GB' }) as any
    assert.equal(tree.type, 'article')
    assert.match(tree.props.className, /slc-size-medium/)
    assert.match(text(tree), /1,234/)
    assert.match(text(tree), /Answer them/)
    assert.equal(find(tree, 'slc-item').length, 3) // medium shows 3 rows
    find(tree, 'slc-btn')[0].props.onClick()
    find(tree, 'slc-link')[0].props.onClick()
    assert.deepEqual(clicked, [{ label: 'Open FAQ', path: '/' }, { label: 'How big?', path: '/q/1' }])
  })

  test('small cards drop the list; pending shows a skeleton; empty shows its message', () => {
    const small = AdminCardView({ card: { title: 'FAQ', size: 'small', state: 'fresh', computedAt: 1, payload: { value: 2, items: [{ title: 'x' }] } } as any }) as any
    assert.equal(find(small, 'slc-item').length, 0)
    const pending = AdminCardView({ card: { title: 'FAQ', size: 'small', state: 'pending', computedAt: null, payload: null } as any }) as any
    assert.ok(find(pending, 'slc-skel').length)
    const empty = AdminCardView({ card: { title: 'Products', size: 'small', state: 'fresh', computedAt: 1, payload: { value: 0, empty: { text: 'No products yet' } } } as any }) as any
    assert.match(text(empty), /No products yet/)
    assert.equal(find(empty, 'slc-value').length, 0)
  })

  // State kept between renders, so a press can be followed through to what the card then shows.
  const stateful = () => {
    const slots: any[] = []
    let n = 0
    const R = { ...React, useState: (initial: any) => { const i = n++; if (!(i in slots)) slots[i] = initial; return [slots[i], (v: any) => { slots[i] = v }] as [any, any] } }
    const views = createAdminCardViews(R)
    return (props: any) => { n = 0; return views.AdminCardView(props) as any }
  }
  const press = (tree: any, label: string) => find(tree, 'slc-btn').find((b) => text(b) === label).props.onClick()

  test('a summary is always short, and a full view draws every row', () => {
    const draw = (payload: any, view?: string) => AdminCardView({ card: { title: 'T', size: 'wide', state: 'fresh', computedAt: 1, payload } as any, view: view as any, onAction: () => {}, lang: 'en-GB' }) as any
    const many = Array.from({ length: 40 }, (_, i) => ({ title: `Item ${i}`, path: '/i', ...(i ? {} : { status: { tone: 'attention', text: 'Waiting' } }) }))
    assert.equal(find(draw({ items: many }, 'summary'), 'slc-item').length, 3)
    assert.equal(find(draw({ items: many }, 'full'), 'slc-item').length, 40)
    const said = draw({ value: 2, status: { tone: 'attention', text: '1 unpaid' }, more: { label: 'See all', path: '/all' } }, 'summary')
    assert.equal(text(said).split('1 unpaid').length, 2)
    assert.equal(find(said, 'slc-more').length, 1)
    assert.equal(find(draw({ items: many }), 'slc-item').length, 5)
    const strip = draw({ layout: 'pictures', items: many }, 'summary')
    assert.equal(find(strip, 'slc-pic').length, 0)
    assert.equal(find(strip, 'slc-link').length, 8)
    assert.equal(find(strip, 'slc-link')[0].props['aria-label'], 'Item 0, Waiting')
    assert.equal(find(draw({ layout: 'pictures', items: many }, 'full'), 'slc-pic').length, 40)
  })

  test('pictures, dates, details, a chart and "See all" each draw their own way', () => {
    const draw = (payload: any, size = 'wide') => AdminCardView({ card: { title: 'T', size, state: 'fresh', computedAt: 1, payload } as any, onAction: () => {}, lang: 'en-GB' }) as any
    const pics = draw({ layout: 'pictures', items: Array.from({ length: 9 }, (_, i) => ({ title: `Item ${i}`, path: '/i' })), more: { label: 'See all', path: '/all' } })
    assert.equal(find(pics, 'slc-pic').length, 9)
    assert.match(text(pics), /See all/)
    assert.equal(find(draw({ layout: 'pictures', items: Array(9).fill({ title: 'x' }) }, 'medium'), 'slc-pic').length, 6)
    const dates = draw({ layout: 'dates', items: [{ title: 'Pottery', subtitle: 'Studio 2', date: '2027-01-31', amount: '£25', status: { tone: 'attention', text: 'Unpaid' } }] })
    assert.match(text(find(dates, 'slc-day')[0]), /31 Jan/)
    assert.match(text(dates), /Studio 2.*£25.*Unpaid/)
    assert.match(text(draw({ details: [{ label: 'Renews', value: '2027-03-01' }] })), /Renews 1 Mar 2027/)
    const chart = draw({ chart: { points: [{ label: '2026-12', value: 4 }, { label: '2027-01', value: 9 }], unit: 'visits' } })
    assert.equal(find(chart, 'slc-col').length, 2)
    assert.match(text(find(chart, 'slc-chart-read')[0]), /9 visits Jan 2027/)
  })

  test('an action asks first, runs once, then shows the new card and what the app said', async () => {
    const draw = stateful()
    const ran: any[] = []
    const payload = { value: 2, label: 'bookings', actions: [{ label: 'Resend ticket', run: 'resend', input: { id: 'b1' }, confirm: 'Send it again?' }] }
    const card = { title: 'Bookings', size: 'wide', state: 'fresh', computedAt: 1, payload }
    const props = { card, lang: 'en-GB', onRun: async (a: any) => { ran.push(a); return { payload: { value: 1 }, message: 'Sent' } } }
    press(draw(props), 'Resend ticket')
    assert.match(text(draw(props)), /Send it again\?/)
    assert.equal(ran.length, 0)
    press(draw(props), 'Cancel')
    assert.doesNotMatch(text(draw(props)), /Send it again\?/)
    press(draw(props), 'Resend ticket')
    press(draw(props), 'Resend ticket') // the button in the question
    await new Promise((r) => setTimeout(r, 0))
    assert.deepEqual(ran, [payload.actions[0]])
    assert.match(text(draw(props)), /Sent/)
    assert.equal(text(find(draw(props), 'slc-value')[0]), '1')
    assert.equal(text(find(draw({ ...props, card: { ...card, payload: { value: 5 } } }), 'slc-value')[0]), '5') // newer from the host
  })

  test('an app that says no is quoted and the card stays; without onRun there is no such button', async () => {
    const draw = stateful()
    const payload = { value: 2, actions: [{ label: 'Cancel it', run: 'cancel', danger: true }], items: [{ title: 'x', menu: [{ label: 'Go', run: 'go' }] }] }
    const props: any = { card: { title: 'B', size: 'wide', state: 'fresh', computedAt: 1, payload }, onRun: async () => { throw Object.assign(new Error('Error 422: The class has started.'), { name: 'SmartlinksApiError', errorResponse: { code: 422, message: 'The class has started.' } }) } }
    press(draw(props), 'Cancel it')
    assert.match(text(draw(props)), /Cancel it\?/)
    press(draw(props), 'Cancel it')
    await new Promise((r) => setTimeout(r, 0))
    assert.match(text(draw(props)), /The class has started\./)
    assert.doesNotMatch(text(draw(props)), /Error 422/)
    assert.equal(text(find(draw(props), 'slc-value')[0]), '2')
    const plain = AdminCardView({ card: props.card, onAction: () => {} }) as any
    assert.equal(find(plain, 'slc-btn').length, 0)
    assert.equal(find(plain, 'slc-dots').length, 0)
  })

  test('the To do strip renders nothing when there is nothing to do', () => {
    assert.equal(AdminCardTodo({ cards: [] }), null)
  })
})

import { appConfiguration } from '@proveanything/smartlinks'
import { appConfiguration as fromSource } from '../src/api'

describe('appConfiguration.resolveEnabled (what a collection has switched on)', () => {
  test('a missing map or key is on; only an explicit false is off', () => {
    assert.equal(appConfiguration.resolveEnabled(undefined, 'products'), true)
    assert.equal(appConfiguration.resolveEnabled({}, 'products'), true)
    assert.equal(appConfiguration.resolveEnabled({ enabled: { crm: false } }, 'products'), true)
    assert.equal(appConfiguration.resolveEnabled({ enabled: { products: false } }, 'products'), false)
    // workforce is off until switched on: a missing key is off for it
    assert.equal(appConfiguration.resolveEnabled({}, 'workforce'), false)
    assert.equal(appConfiguration.resolveEnabled({ enabled: { workforce: true } }, 'workforce'), true)
    assert.equal(appConfiguration.resolveEnabled({ enabled: { products: true } }, 'products'), true)
  })
  test('GS1: off until asked for, whatever the account; the plan can switch it on or rule it out', () => {
    const on = (cfg: any) => fromSource.resolveEnabled(cfg, 'gs1')
    assert.equal(on(undefined), false)
    assert.equal(on({ system: { accountType: 'enterprise', features: {} } }), false)
    assert.equal(on({ enabled: { gs1: true } }), true)
    assert.equal(on({ system: { features: { gs1: true } } }), true)
    assert.equal(on({ enabled: { gs1: false }, system: { features: { gs1: true } } }), false)
    assert.equal(on({ enabled: { gs1: true }, system: { features: { gs1: false } } }), false)
  })
})
