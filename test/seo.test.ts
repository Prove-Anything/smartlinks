import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import * as seo from '../src/seo'
import * as site from '../src/site'

// A tiny DOM: enough of document.head for seo.head / seo.jsonLd.
function fakeDocument() {
  const nodes: any[] = []
  const el = (tag: string) => {
    const attrs: Record<string, string> = {}
    const node: any = {
      tag, attrs, textContent: '',
      setAttribute: (k: string, v: string) => { attrs[k] = v },
      getAttribute: (k: string) => (k in attrs ? attrs[k] : null),
      remove: () => { const i = nodes.indexOf(node); if (i >= 0) nodes.splice(i, 1) },
    }
    return node
  }
  // Selectors used: tag[attr="v"] and tag[attr="v"][attr2="v2"]
  const match = (sel: string, n: any) => {
    const m = sel.match(/^(\w+)((?:\[[^\]]+\])+)$/)
    if (!m || m[1] !== n.tag) return false
    return [...m[2].matchAll(/\[([\w:-]+)="([^"]*)"\]/g)].every(([, k, v]) => n.attrs[k] === v)
  }
  return {
    title: '',
    nodes,
    createElement: el,
    head: { appendChild: (n: any) => nodes.push(n), querySelector: (sel: string) => nodes.find((n) => match(sel, n)) || null },
  }
}

let d: any
beforeEach(() => { d = fakeDocument(); (globalThis as any).document = d })

const meta = (k: string) => d.nodes.find((n: any) => n.tag === 'meta' && (n.attrs.name === k || n.attrs.property === k))?.attrs.content

test('seo.head sets title, description, social tags and canonical; a later route removes what it no longer sets', () => {
  seo.head({ title: 'Roses — Bloom', description: 'Fresh roses', image: 'https://cdn/x.jpg', canonical: 'https://bloom.example/roses', type: 'product' })
  assert.equal(d.title, 'Roses — Bloom')
  assert.equal(meta('description'), 'Fresh roses')
  assert.equal(meta('og:image'), 'https://cdn/x.jpg')
  assert.equal(meta('og:type'), 'product')
  assert.equal(meta('twitter:card'), 'summary_large_image')
  assert.equal(d.nodes.find((n: any) => n.tag === 'link').attrs.href, 'https://bloom.example/roses')
  seo.head({ title: 'About — Bloom' })
  assert.equal(meta('description'), undefined)
  assert.equal(meta('og:image'), undefined)
  assert.equal(meta('twitter:card'), 'summary')
  assert.equal(d.nodes.find((n: any) => n.tag === 'link'), undefined)
  seo.head({ noindex: true })
  assert.equal(meta('robots'), 'noindex, nofollow')
})

test('seo.jsonLd places one block per id, replaces it, escapes <, and removes on null', () => {
  seo.jsonLd('faq', { a: '</script><b>' })
  seo.jsonLd('faq', { a: 'second' })
  const blocks = d.nodes.filter((n: any) => n.tag === 'script')
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].textContent, '{"a":"second"}')
  seo.jsonLd('x', { a: '<' })
  assert.ok(!d.nodes.find((n: any) => n.attrs['data-sl-seo'] === 'x').textContent.includes('<'))
  seo.jsonLd('faq', null)
  assert.equal(d.nodes.filter((n: any) => n.attrs['data-sl-seo'] === 'faq').length, 0)
})

test('no document (SSR): head and jsonLd are no-ops', () => {
  delete (globalThis as any).document
  assert.doesNotThrow(() => { seo.head({ title: 'x' }); seo.jsonLd('a', {}) })
})

test('schema builders: Product, FAQPage, Organization, LocalBusiness, BreadcrumbList, Article', () => {
  const p = seo.schema.product(
    { name: 'Roses', description: null, sku: 'R1', gtin: '0123', heroImage: { url: 'https://cdn/r.jpg' }, additionalImages: [] },
    { url: 'https://bloom.example/roses', brand: 'Bloom', offer: { price: 25, currency: 'GBP', availability: 'InStock' } },
  )
  assert.deepEqual(p, {
    '@context': 'https://schema.org', '@type': 'Product', name: 'Roses', image: 'https://cdn/r.jpg', sku: 'R1', gtin: '0123',
    url: 'https://bloom.example/roses', brand: { '@type': 'Brand', name: 'Bloom' },
    offers: { '@type': 'Offer', price: '25', priceCurrency: 'GBP', availability: 'https://schema.org/InStock', url: 'https://bloom.example/roses' },
  })
  const faq = seo.schema.faqPage([{ question: 'Do you deliver?', answer: 'Yes, daily.' }, { question: '', answer: 'dropped' }])
  assert.equal(faq.mainEntity.length, 1)
  assert.deepEqual(faq.mainEntity[0], { '@type': 'Question', name: 'Do you deliver?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, daily.' } })
  const org = seo.schema.organization({ title: 'Bloom', description: 'Florist', siteHost: 'bloom.smartlinks.host', logoImage: { url: 'https://cdn/l.png' } })
  assert.equal(org.url, 'https://bloom.smartlinks.host')
  assert.equal(org.logo, 'https://cdn/l.png')
  assert.equal(seo.schema.organization({ title: 'Bloom', hubCustomDomain: 'bloom.example' }).url, 'https://bloom.example')
  const lb = seo.schema.localBusiness({ title: 'Bloom' }, { type: 'Florist', address: { locality: 'Leeds', country: 'GB' } })
  assert.equal(lb['@type'], 'Florist')
  assert.deepEqual(lb.address, { '@type': 'PostalAddress', addressLocality: 'Leeds', addressCountry: 'GB' })
  assert.equal(seo.schema.breadcrumbs([{ name: 'Home', url: 'https://b/' }, { name: 'Roses', url: 'https://b/roses' }]).itemListElement[1].position, 2)
  assert.equal(seo.schema.article({ headline: 'Spring', datePublished: '2026-03-01' }).dateModified, '2026-03-01')
})

test('site.ready marks the page rendered', () => {
  delete (globalThis as any).__SL_READY__
  site.ready()
  assert.equal((globalThis as any).__SL_READY__, true)
})

test('site.fromRequest reads the router header; current() reads the page; junk is null', () => {
  const ctx = { host: 'acme.smartlinks.host', collectionId: 'c1', appId: 'acme', channel: 'stable', canonicalHost: 'www.acme.com' }
  const req = new Request('https://acme.smartlinks.host/', { headers: { 'x-sl-site': JSON.stringify(ctx) } })
  assert.deepEqual(site.fromRequest(req), ctx)
  assert.deepEqual(site.fromRequest({ headers: { 'x-sl-site': JSON.stringify({ collectionId: 'c2', host: 'h' }) } }), { host: 'h', collectionId: 'c2', appId: '', channel: 'stable', canonicalHost: 'h' })
  assert.equal(site.fromRequest(new Request('https://x/')), null)
  assert.equal(site.fromRequest({ headers: { 'x-sl-site': '{bad' } }), null)
  ;(globalThis as any).__SMARTLINKS_SITE__ = ctx
  assert.deepEqual(site.current(), ctx)
  delete (globalThis as any).__SMARTLINKS_SITE__
  assert.equal(site.current(), null)
})

test('schema.discussionForumPosting: the post, the replies on the page and the counts', () => {
  const s = seo.schema.discussionForumPosting({
    headline: 'Which soil for ferns?',
    text: 'Mine keep going brown.',
    author: { name: 'Anna', url: 'https://garden.example/community/m/anna' },
    datePublished: Date.UTC(2026, 11, 1, 9),
    url: 'https://garden.example/community/t/which-soil-ab12',
    likes: 0,
    replyCount: 12,
    partOf: { name: 'Ferns', url: 'https://garden.example/community/c/ferns' },
    replies: [
      { text: 'Try leaf mould.', author: 'Ben', datePublished: '2026-12-01T10:00:00Z', likes: 3 },
      { text: '', author: 'Removed' },
    ],
  })
  assert.equal(s['@context'], 'https://schema.org')
  assert.equal(s['@type'], 'DiscussionForumPosting')
  assert.equal(s.headline, 'Which soil for ferns?')
  assert.deepEqual(s.author, { '@type': 'Person', name: 'Anna', url: 'https://garden.example/community/m/anna' })
  assert.equal(s.datePublished, '2026-12-01T09:00:00.000Z')
  assert.equal(s.commentCount, 12)
  assert.deepEqual(s.interactionStatistic.map((i: any) => [i.interactionType, i.userInteractionCount]), [['https://schema.org/LikeAction', 0], ['https://schema.org/CommentAction', 12]])
  assert.equal(s.isPartOf.name, 'Ferns')
  assert.equal(s.comment.length, 1) // a reply with no words is left out
  assert.deepEqual(s.comment[0], {
    '@type': 'Comment', text: 'Try leaf mould.', author: { '@type': 'Person', name: 'Ben' }, datePublished: '2026-12-01T10:00:00Z',
    interactionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: 3 },
  })
})

test('schema.discussionForumPosting leaves out what it was not given, and a date that is not one', () => {
  assert.deepEqual(seo.schema.discussionForumPosting({ headline: 'Hello', text: 'Hi all', datePublished: 'soon' }), {
    '@context': 'https://schema.org', '@type': 'DiscussionForumPosting', text: 'Hi all', headline: 'Hello',
  })
})

test('schema.qaPage: the question, its accepted answer and the others', () => {
  const s = seo.schema.qaPage({
    name: 'Which soil for ferns?',
    text: 'Mine keep going brown.',
    author: 'Anna',
    datePublished: '2026-12-01T09:00:00Z',
    likes: 2,
    acceptedAnswer: { text: 'Leaf mould.', author: 'Ben', likes: 5, url: 'https://garden.example/community/t/x-ab12#r1' },
    answers: [{ text: 'Peat-free compost.', author: 'Clara' }, { author: 'Nobody' }],
  })
  assert.equal(s['@type'], 'QAPage')
  const q = s.mainEntity
  assert.equal(q['@type'], 'Question')
  assert.equal(q.name, 'Which soil for ferns?')
  assert.equal(q.answerCount, 2)
  assert.equal(q.upvoteCount, 2)
  assert.deepEqual(q.acceptedAnswer, { '@type': 'Answer', text: 'Leaf mould.', author: { '@type': 'Person', name: 'Ben' }, url: 'https://garden.example/community/t/x-ab12#r1', upvoteCount: 5 })
  assert.deepEqual(q.suggestedAnswer, [{ '@type': 'Answer', text: 'Peat-free compost.', author: { '@type': 'Person', name: 'Clara' } }])
  assert.equal(seo.schema.qaPage({ name: 'Q?', answerCount: 9, acceptedAnswer: { text: 'A' } }).mainEntity.answerCount, 9)
  assert.deepEqual(seo.schema.qaPage({ name: 'Q?' }).mainEntity, { '@type': 'Question', name: 'Q?', answerCount: 0 })
})

test('schema.qaPage in a forum: only the accepted reply is an answer, the others are comments', () => {
  const q = seo.schema.qaPage({
    name: 'Which soil for ferns?',
    author: { name: 'Garden Club', organization: true },
    acceptedAnswer: { text: 'Leaf mould.', author: 'Ben' },
    comments: [{ text: 'Thanks!', author: 'Anna', likes: 1 }, { author: 'Nobody' }],
    commentCount: 7,
  }).mainEntity
  assert.deepEqual(q.author, { '@type': 'Organization', name: 'Garden Club' })
  assert.equal(q.answerCount, 1)
  assert.equal(q.commentCount, 7)
  assert.deepEqual(q.comment, [{
    '@type': 'Comment', text: 'Thanks!', author: { '@type': 'Person', name: 'Anna' },
    interactionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/LikeAction', userInteractionCount: 1 },
  }])
  assert.equal(q.suggestedAnswer, undefined)
})
