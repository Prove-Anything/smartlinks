// src/types/publicAccess.ts
//
// Public access: a business decides who the public API answers, for each kind of its data.
// Guide: docs/public-access.md.

/**
 * Who the public API answers for one kind of data.
 *
 * - `anyone`: everyone, signed in or not.
 * - `link`: anyone can read one thing when they hold its id (a scan, a link). Listing or searching the
 *   whole set is for the team.
 * - `signedIn`: anyone signed in to the business.
 * - `team`: the business's owners and admins, and people in its user groups.
 * - `none`: only owners and admins.
 */
export type PublicAccessLevel = 'anyone' | 'link' | 'signedIn' | 'team' | 'none'

/** The kinds of data a business sets a level for. */
export type PublicAccessGroup =
  | 'products'
  | 'items'
  | 'places'
  | 'facts'
  | 'appData'
  | 'people'
  | 'files'
  | 'commerce'

/** The level of every kind of data. */
export type PublicAccessLevels = Record<PublicAccessGroup, PublicAccessLevel>

/** What anyone may read about a business's public access: the levels, never who is on the team. */
export interface PublicAccessView {
  levels: PublicAccessLevels
}

/**
 * A starting point that sets every kind at once: `publicBrand` (everything `anyone`), `customersOnly`
 * (everything `signedIn`), `internal` (everything `team`). `custom` once any kind differs.
 */
export type PublicAccessPreset = 'publicBrand' | 'customersOnly' | 'internal' | 'custom'

/**
 * A starting set for a NEW business, by the way it was made. The server holds what each name means.
 *
 * - `products`: made to put products and their items in front of the public. Items, places and people are
 *   `link`; the rest `anyone`.
 * - `website`: a business's own site and tools. As `products`, with facts at `link` too.
 * - `internal`: a tool for the team. Every kind is `team`: nothing answers the public.
 */
export type PublicAccessStart = 'products' | 'website' | 'internal'

/**
 * What an admin reads: the levels everyone can read, and with them what only the business sees.
 */
export interface AdminPublicAccessView extends PublicAccessView {
  /** False when the business has never saved a choice: every kind is then `anyone`. */
  saved: boolean
  /** The starting point last saved, or `custom`. */
  preset: PublicAccessPreset
  /** The user groups that count as the team, by key. Empty: anyone in any user group. */
  teamUserGroups: string[]
}

/** The setting as the business saved it. */
export interface PublicAccessSetting {
  preset: PublicAccessPreset
  /** Every kind's level, written out. */
  groups: PublicAccessLevels
  /** The user groups that count as the team, by key. Empty: anyone in any user group. */
  teamUserGroups: string[]
  /** The starting set it was made with, until the business saves a choice of its own. */
  start?: PublicAccessStart | null
}

/** What to save. Kinds left out keep the level they would have from the preset, or `anyone`. */
export interface PublicAccessInput {
  preset?: PublicAccessPreset
  groups?: Partial<PublicAccessLevels>
  teamUserGroups?: string[]
  /**
   * For a business being made, never one that exists: the starting set to begin from. Send it instead of
   * `preset`. A kind in `groups` wins over the set.
   */
  start?: PublicAccessStart
}

/**
 * On a scan answer (`nfc.validate`, `qr.resolveShortCode`, `tags.resolveTag`): present only when the
 * business has closed its items, and says what a visitor needs before the page loads anything.
 * `signedIn` and `team`: sign the visitor in first. `none`: only an admin can see it.
 */
export type ScanAccess = 'signedIn' | 'team' | 'none'
