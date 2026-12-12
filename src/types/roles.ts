/**
 * Roles: jobs an app can do for other apps, so they can use it without naming it.
 *
 * An app says in its manifest which roles it provides (`"provides": ["membership.join", …]`), and marks
 * the widget component that fills each one (`widgets.components[].role`). Another app then embeds by
 * role: `<EmbeddedWidget role="membership.join" />`. The host finds the app that provides it on this
 * collection (the one the business picked in Studio, else the only one installed) and shows that app's
 * widget. With none, it renders `fallback`. So a business can install our Memberships app, or its own,
 * and every app that shows a "join" button keeps working.
 *
 * The names are a fixed list the platform publishes: an app can't make up its own. Hosts ignore a role
 * they don't know. See docs/widgets.md → "Embedding by role".
 */

/** What each role's widget shows, and the props it takes (passed in `EmbeddedWidget`'s `props`). */
export const APP_ROLE_INFO = {
  'membership.status': {
    shows: 'The visitor\'s membership: plan, level, "until" or "renews on"; a failing payment asks them to update their card; not a member: a Join button.',
    props: { size: "'badge' | 'card'", showJoin: 'boolean: show Join to a non-member (default true)' },
  },
  'membership.join': {
    shows: 'The plans and their prices (monthly, yearly, trial); signs the visitor in if needed; then checkout; back to where they were.',
    props: { planIds: 'string[]: only these plans', returnTo: 'string: where to come back to after paying', highlight: 'string: a plan id to feature' },
  },
  'membership.gate': {
    shows: 'Its children to members (or to a tier and up); a short "Members only" and a way to join to everyone else. For showing and hiding only: anything that matters is still checked on the server.',
    props: { requires: "string: an Entitlements predicate ('member', 'tier>=gold')", children: 'what members see', teaser: 'what non-members see above the join prompt' },
  },
  'membership.manage': {
    shows: 'The visitor\'s membership to manage: change plan or period, cancel or undo, card and invoices, pay a failed payment.',
    props: { size: "'compact' | 'standard' | 'large'" },
  },
} as const satisfies Record<string, { shows: string; props: Record<string, string> }>

/** A role an app can provide (the fixed, published list). */
export type AppRole = keyof typeof APP_ROLE_INFO

/** Every role, in a stable order. */
export const APP_ROLES = Object.keys(APP_ROLE_INFO) as AppRole[]

/** Is this one of the published role names? */
export function isAppRole(value: unknown): value is AppRole {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(APP_ROLE_INFO, value)
}

/**
 * The family a role belongs to (`membership.join` → `membership`). A business picks one app per family
 * ("which app runs your memberships"), and that app provides every role of the family it declares.
 */
export function appRoleFamily(role: string): string {
  const i = role.indexOf('.')
  return i > 0 ? role.slice(0, i) : role
}
