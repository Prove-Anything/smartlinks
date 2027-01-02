// src/types/functionCalls.ts
//
// What a server function can do for people and conversations, through `ctx.sl`: contacts, user groups, what
// people agreed to receive, messages to staff, the app's own cases and threads, the business's Messages, and
// the replies to what the app sent. docs/server-functions.md, "People and conversations".
//
// "Needs collection authority" means the function is declared with `authority: 'collection'` (or runs on a
// schedule or an event). Without it the call throws `NEEDS_COLLECTION_AUTHORITY`; without the permission it
// throws `CAPABILITY_DENIED`. An id that is not this business's answers `null` (or `false`), never an error.

import type { Contact } from './contact'
import type { UserGroupChange, UserGroupHistoryOptions, UserGroupRef } from './userGroups'
import type { AdminAppCase, AdminAppThread, CaseInput, CaseUpdateInput, CaseEntryInput, CaseEntryListOptions, EraseCaseInput, CaseSummaryInput, CaseSummaryResult, ThreadInput, ThreadUpdateInput, ReplyInput, AggregateInput, AggregateResult } from './appObjects'
import type { CompanySuggestion } from './companies'
import type { StandardQuery, QueryResult, QueryDescription } from './query'
import type { ServerFunctionReply } from './appManifest'
import type { AssetShare, AssetShareInput, AssetShareListOptions, AssetShareSummary, AssetShareView } from './asset'

/** One page of a list: pass `nextCursor` back as `cursor` for the next. `null` means that was the last. */
export interface ServerFunctionPage<T> {
  items: T[]
  nextCursor: string | null
}

// ---- contacts ----------------------------------------------------------------------------------------

/**
 * A contact as a function sees it. What they agreed to receive is not here: ask `ctx.sl.comms.preferences`.
 * `contactId` is the same as `id`. A row from `contacts.query` has `id` and the fields you selected.
 */
export type ServerFunctionContact = Omit<Contact, 'comms'> & { id: string; contactId: string }

/**
 * What a function may write on a contact. Never their sign-in (`userId`), nor what they agreed to receive.
 * A value of the wrong kind is refused (`BAD_REQUEST`); `null` clears a text field.
 */
export interface ServerFunctionContactInput {
  email?: string
  phone?: string
  firstName?: string | null
  lastName?: string | null
  displayName?: string | null
  company?: string | null
  locale?: string | null
  timezone?: string | null
  avatarUrl?: string | null
  notes?: string | null
  /** The whole list: it replaces the tags they have. At most 200. */
  tags?: string[]
  /** Merged key by key into what is there. */
  customFields?: Record<string, unknown>
  /** Merged key by key into what is there. */
  externalIds?: Record<string, unknown>
}

/** `ctx.sl.contacts.search`: all optional. `q` finds a few letters of a name, an email or a phone. */
export interface ServerFunctionContactSearch {
  q?: string
  email?: string
  phone?: string
  userId?: string
  /** Any of these tags. */
  tags?: string[]
  /** All of these tags. */
  tagsAll?: string[]
  source?: string
  /** At most 100. Default 50. */
  limit?: number
  cursor?: string
}

/**
 * Any contact of the business: `sl:allcontacts:read` / `:write`, and collection authority. A permission of
 * its own, which the business approves apart from `sl:contacts:write`. There is no erase, merge, bulk delete
 * or export here: those stay with a person in an admin screen.
 */
export interface ServerFunctionAllContacts {
  get(contactId: string): Promise<ServerFunctionContact | null>
  /** Newest first. */
  list(params?: { limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionContact>>
  search(params?: ServerFunctionContactSearch): Promise<ServerFunctionPage<ServerFunctionContact>>
  /** The contact who has this email or phone, or `null`. */
  lookup(by: { email: string } | { phone: string }): Promise<ServerFunctionContact | null>
  /** The standard query. `expand` also needs `sl:companies:read`. */
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  /** Throws `IDENTITY_CONFLICT` when another contact has that email or phone (`details.contactId` says who). */
  create(input: ServerFunctionContactInput): Promise<ServerFunctionContact>
  /** Only the fields you give change; an email or phone is added beside those they have. `null`: no such contact. */
  update(contactId: string, patch: ServerFunctionContactInput): Promise<ServerFunctionContact | null>
  /** Hides one contact; staff can bring them back. `false`: there was none. */
  remove(contactId: string): Promise<boolean>
}

// ---- companies ---------------------------------------------------------------------------------------

/** What `ctx.sl.companies` has beside the calls of `CompaniesApi`. Collection authority. */
export interface ServerFunctionCompanyReads {
  /** The standard query (`sl:companies:read`). */
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  /** Contacts with no company that look like one company. It lists people, so it needs `sl:allcontacts:read`. */
  suggestions(params?: { limit?: number; cursor?: string; minPeople?: number }): Promise<ServerFunctionPage<CompanySuggestion>>
}

// ---- shared files ------------------------------------------------------------------------------------

/**
 * `ctx.sl.assets.shares`: files a business shares with people outside it (docs/asset-management.md,
 * "Sharing"). `sl:assetshares:read` / `:write`, a permission of its own: `sl:assets:write` does not include it.
 */
export interface ServerFunctionAssetShares {
  /** The signed-in shares whoever called the function may open now. Any authority. `SIGN_IN_REQUIRED` when nobody is signed in. */
  mine(): Promise<ServerFunctionPage<AssetShareSummary> & { count: number }>
  /** Open a share as the caller: the share's own rules decide. Any authority. Counted as a view. */
  open(token: string): Promise<AssetShareView>
  /** A link to one of its files. Any authority. Counted as a download. */
  download(token: string, opts: { assetId: string }): Promise<{ url: string; name: string }>
  /** The business's shares, newest first. This and the calls below need collection authority. */
  list(params?: Omit<AssetShareListOptions, 'collectionId'>): Promise<ServerFunctionPage<AssetShare> & { count: number }>
  get(shareId: string): Promise<AssetShare>
  /** Throws `NOT_SHAREABLE` (`details.files` names them) and the refusals of `assets.shares.admin.create`. Asset management must be on. */
  create(input: AssetShareInput): Promise<AssetShare>
  /** Only what you give changes. Asset management must be on. */
  update(shareId: string, patch: Partial<AssetShareInput>): Promise<AssetShare>
  /** End a share now. */
  revoke(shareId: string): Promise<AssetShare>
}

// ---- user groups -------------------------------------------------------------------------------------

/** A user group as a function sees it. `members` are user ids. */
export interface ServerFunctionUserGroup {
  id: string
  key: string | null
  name: string | null
  members: string[]
  createdAt?: string
  updatedAt?: string
}

/**
 * The business's user groups: `sl:usergroups:read` / `:write`, and collection authority. Where a group is
 * asked for, give its key or its id.
 */
export interface ServerFunctionUserGroups {
  /** Who is in the groups named by key (in any group when none is named). At most 500 people, by name. */
  members(keys?: string[]): Promise<Array<{ userId: string; name: string | null; email: string | null; userGroups: string[] }>>
  list(params?: { limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionUserGroup>>
  get(idOrKey: string): Promise<ServerFunctionUserGroup | null>
  /** The groups one person is in. */
  ofUser(userId: string): Promise<UserGroupRef[]>
  /** Who was added and removed, when and by whom, newest first. */
  history(params?: Omit<UserGroupHistoryOptions, 'cursor'>): Promise<UserGroupChange[]>
  /**
   * Put a person in a group, which decides what they can use: the change is recorded against your app. By
   * user id only, and they must already have a sign-in (`USER_NOT_FOUND`). `null`: no such group.
   */
  addMember(idOrKey: string, userId: string): Promise<ServerFunctionUserGroup | null>
  removeMember(idOrKey: string, userId: string): Promise<ServerFunctionUserGroup | null>
}

// ---- what people agreed to receive --------------------------------------------------------------------

/** One way of reaching somebody. `why` says why not, when `ok` is false. */
export interface ServerFunctionChannel {
  channel: 'email' | 'sms' | 'whatsapp'
  to: string | null
  ok: boolean
  why: 'no_address' | 'opted_out' | 'blocked' | 'not_set_up' | 'no_opt_in' | null
  /** WhatsApp: only an approved template can be sent now. */
  templateOnly?: boolean
  /** WhatsApp: is its 24-hour window open, and until when. */
  window?: { open: boolean; until: string | null }
}

/**
 * What a person agreed to receive, and how they can be reached: `sl:consent:read`, and collection authority.
 * Read only: the yes is theirs to give, on their own page, never an app's to set.
 */
export interface ServerFunctionComms {
  /** What they said yes (`true`) and no (`false`) to. One that is missing was never asked. `null`: no such contact. */
  preferences(contactId: string): Promise<{
    channels: Record<string, boolean>
    topics: Record<string, boolean>
    topicsByChannel?: Record<string, Record<string, boolean>>
    updatedAt: string | null
  } | null>
  /** Each way of reaching them, and the one a message would take (`pick`). `null`: no such contact. */
  channels(contactId: string): Promise<{ channels: ServerFunctionChannel[]; pick: 'email' | 'sms' | 'whatsapp' | null } | null>
}

// ---- messages to staff --------------------------------------------------------------------------------

/** `ctx.sl.team.notify`. Give `templateId` (with `props`) or `message`, not both. */
export interface ServerFunctionTeamMessage {
  /**
   * The business's team address (`'team'`, the default), everyone in a user group by its key, or one member
   * of staff. An email address can't be given.
   */
  to?: 'team' | { userGroup: string } | { userId: string }
  message?: { subject: string; body: string }
  templateId?: string
  props?: Record<string, unknown>
  /** A label for the log. */
  ref?: string
}

/** `sent` is how many people it went to. Nobody to send to is an answer, not an error. */
export type ServerFunctionTeamResult =
  | { ok: true; sent: number }
  | { ok: false; reason: 'no_group' | 'not_staff' | 'no_email' | 'too_many' | 'daily_limit' | 'template_not_found' | 'not_sent' }

/** Email the business's own staff: `sl:team:write`, under any authority. An app has a daily limit per business. */
export interface ServerFunctionTeam {
  notify(input: ServerFunctionTeamMessage): Promise<ServerFunctionTeamResult>
}

// ---- cases -------------------------------------------------------------------------------------------

/** A case as a function sees it: every zone, and `rev`, which counts the times it was saved. */
export type ServerFunctionCase = AdminAppCase & {
  rev: number
  /** On the answer to a `create` whose `once` key was used before: this is the case made the first time. */
  existing?: true
}

/** One line of a case's history. `change` is written by the platform; `note` is for the team, `update` for the customer. */
export interface ServerFunctionCaseEntry {
  id: string
  caseId: string
  kind: 'change' | 'note' | 'update'
  visibility: 'staff' | 'customer'
  byType: 'staff' | 'customer' | 'app' | 'system' | null
  by?: string | null
  appId?: string
  key?: string
  createdAt: string
  data: Record<string, unknown>
  /** On the answer to an `addEntry` whose `key` was used before: this is the line added the first time. */
  existing?: true
}

/** A line for a case's history, as a function writes it: it may also say who it was. */
export interface ServerFunctionCaseEntryInput extends CaseEntryInput {
  /** The login id of who it was. Default: the signed-in caller. */
  by?: string
  /**
   * Who it was. Default `'app'` in `addEntry`, and whoever is saving in `update`. An `update` by
   * `'staff'` counts as the first reply.
   */
  byType?: 'staff' | 'customer' | 'app'
}

/** A date range: on or after `gte`, on or before `lte`, each a full date and time. */
type CaseDates = { gte?: string; lte?: string }

/** `ctx.sl.cases.query`. Filters are written as text: `status: 'in:open,waiting'`, `orderBy: 'priority:asc,dueAt:asc'`. */
export interface ServerFunctionCaseFilters {
  status?: string
  category?: string
  /** One priority, or `'gte:2'` / `'lte:2'`. */
  priority?: string | number
  /** A login id, or `'__null__'` for nobody yet. */
  assignedTo?: string
  contactId?: string
  companyId?: string
  productId?: string
  proofId?: string
  ref?: string
  customId?: string
  sourceSystem?: string
  createdAt?: CaseDates
  updatedAt?: CaseDates
  closedAt?: CaseDates
  dueAt?: CaseDates
  /** Only cases that are open and past a response target now. */
  overdue?: boolean | 'true'
  /**
   * Top-level keys of the case's `data` zone: an exact match, an `in:a,b` list, or an array of values. A
   * stored number or true/false matches its text. 10 keys at most.
   */
  dataFilter?: Record<string, string | string[]>
  /** The same on the `owner` zone. */
  ownerFilter?: Record<string, string | string[]>
  /** The same on the `admin` zone: `{ coverStatus: 'in' }`. */
  adminFilter?: Record<string, string | string[]>
  /** Only cases where one of `qFields` contains these words. */
  q?: string
  /** Where `q` looks, 8 at most: `'ref,customId,data.serial,owner.name'`. Default `'ref,customId'`. */
  qFields?: string
  orderBy?: string
  /** 25 unless you say; 100 at most. */
  limit?: number
  cursor?: string
  /** Any other filter of the admin list, as text. */
  [filter: string]: unknown
}

/**
 * This app's own cases: `sl:cases:read` / `:write`, and collection authority, since a case holds a
 * customer's details and the team's notes. There is no delete.
 */
export interface ServerFunctionCases {
  /** `once`: your own key for "open this case once". A repeat answers the first case, with `existing: true`. */
  create(input: CaseInput): Promise<ServerFunctionCase>
  get(caseId: string): Promise<ServerFunctionCase | null>
  /**
   * `ifRev`: save only if the case is still at that `rev`, otherwise `CONDITION_FAILED` with the case as it
   * now is in `details.current`. `entries`: lines for its history, written with the change or not at all.
   * Both go in the third argument, not among the fields.
   */
  update(
    caseId: string,
    patch: Omit<CaseUpdateInput, 'ifRev' | 'entries'> & { ifRev?: never; entries?: never },
    opts?: { ifRev?: number; entries?: ServerFunctionCaseEntryInput[] },
  ): Promise<ServerFunctionCase | null>
  /** The app's cases, by the filters of the admin list, the app's own fields, and words. */
  query(params?: ServerFunctionCaseFilters): Promise<ServerFunctionPage<ServerFunctionCase> & { count: number }>
  /** Its history, oldest first. `null`: no such case. */
  entries(caseId: string, params?: CaseEntryListOptions): Promise<ServerFunctionPage<ServerFunctionCaseEntry> | null>
  addEntry(caseId: string, entry: ServerFunctionCaseEntryInput): Promise<ServerFunctionCaseEntry | null>
  aggregate(params?: AggregateInput): Promise<AggregateResult>
  summary(params?: CaseSummaryInput): Promise<CaseSummaryResult>
  /**
   * Erases the customer from one case for good: their links, the zones (less what you `keep`) and the words
   * of its history. Needs `sl:cases:erase`, which `:write` does not include.
   */
  erase(caseId: string, opts?: EraseCaseInput): Promise<ServerFunctionCase | null>
}

// ---- threads -----------------------------------------------------------------------------------------

/**
 * A thread as the function may see it. With collection authority, all of it. Running as the caller, `admin`
 * is never there, and `owner` and who wrote it only on their own.
 */
export type ServerFunctionThread = Omit<AdminAppThread, 'admin' | 'owner' | 'authorId'> & Partial<Pick<AdminAppThread, 'admin' | 'owner' | 'authorId'>>

/** `ctx.sl.threads.list`. Filters are written as text: `status: 'in:open,closed'`, `sort: 'lastReplyAt:desc'`. */
export interface ServerFunctionThreadFilters {
  /** `'public'`: everybody's public threads. Without it, a function running as the caller gets only that person's own. */
  visibility?: 'public' | 'owner' | 'admin'
  status?: string
  slug?: string
  authorId?: string
  productId?: string
  proofId?: string
  parentType?: string
  parentId?: string
  parentIds?: string[]
  tag?: string
  /** Collection authority only. */
  contactId?: string
  /** Collection authority only. */
  companyId?: string
  /** Collection authority only. */
  includeDeleted?: boolean
  sort?: string
  /** At most 100. Default 50. */
  limit?: number
  cursor?: string
}

/**
 * This app's own threads: posts, comments, questions, and the replies under them. `sl:threads:read` /
 * `:write`, under any authority. Running as the caller (the default), a function sees public threads and
 * that person's own, writes only as them, changes only their own thread (its body, tags, data and owner
 * zone) and removes only a reply they wrote; changing somebody else's throws `FORBIDDEN`. `query`,
 * `queryFields`, `aggregate` and `remove` need collection authority.
 */
export interface ServerFunctionThreads {
  /** `firstReply` is written with the thread or not at all. */
  create(input: ThreadInput): Promise<ServerFunctionThread>
  get(threadId: string): Promise<ServerFunctionThread | null>
  list(params?: ServerFunctionThreadFilters): Promise<ServerFunctionPage<ServerFunctionThread> & { count: number }>
  update(threadId: string, patch: ThreadUpdateInput): Promise<ServerFunctionThread | null>
  /** Adds one reply. The platform gives it its `id` and `at`. → the thread with it, or `null`. */
  reply(threadId: string, reply: ReplyInput): Promise<ServerFunctionThread | null>
  /** → the thread without it, or `null` when there is no such reply. */
  removeReply(threadId: string, replyId: string): Promise<ServerFunctionThread | null>
  /**
   * The standard query. `expand` needs the linked thing's own permission too: `sl:allcontacts:read`,
   * `sl:companies:read` or `sl:products:read`.
   */
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  aggregate(params?: AggregateInput): Promise<AggregateResult>
  /** Takes a thread down: nobody sees it again. `false`: there was none. */
  remove(threadId: string): Promise<boolean>
}

// ---- the business's Messages --------------------------------------------------------------------------

/** One message, as `ctx.sl.conversations.about` lists it. */
export interface ServerFunctionConversationMessage {
  id: string
  conversationId: string | null
  contactId: string | null
  /** `'in'`: the person wrote it. `'out'`: staff or an app did. */
  direction: 'in' | 'out'
  channel: string
  author: { type: string; id: string | null }
  appId: string | null
  subject: string | null
  /** A short piece of it. */
  snippet: string | null
  text: string | null
  /** By name. The files of a reply to your own message are opened with `ctx.sl.replies.file`. */
  attachments: Array<{ filename: string; contentType: string; size: number | null }>
  status: string | null
  createdAt: string | Date
  [field: string]: unknown
}

/**
 * The business's Messages, to read: `sl:conversations:read` (shown to the business as high risk) and
 * collection authority. Staff answer people there; an app writes with `ctx.sl.messages.send`. To read only
 * the answers to your own messages, use `ctx.sl.replies`, which asks for much less.
 */
export interface ServerFunctionConversations {
  /** The standard query, over every conversation. `expand` as for threads. */
  query<T = Record<string, unknown>>(query?: StandardQuery): Promise<QueryResult<T>>
  queryFields(): Promise<QueryDescription>
  /**
   * Everything said about one of YOUR app's records, newest first: what you and staff sent, and what the
   * person wrote. `type` and `id` are those you gave as `about`. Not the team's notes, nor spam.
   */
  about(record: { type: string; id: string; limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionConversationMessage>>
}

// ---- replies to this app's messages -------------------------------------------------------------------

/** What people wrote back to this app's own messages: `sl:replies:read`, and collection authority. */
export interface ServerFunctionReplies {
  /** One reply, as `ctx.inputs.entity` gives it. `null`: not a reply to this app. */
  get(messageId: string): Promise<ServerFunctionReply | null>
  /** The replies about one of your app's records, newest first. */
  list(record: { type: string; id: string; limit?: number; cursor?: string }): Promise<ServerFunctionPage<ServerFunctionReply>>
  /**
   * Saves one file that came with a reply as a private file of your app's; then `ctx.sl.files.read`, `link`
   * or `extract` it. `index` is its place in the reply's `attachments`, from 0. Also needs
   * `sl:files:write`. `ttl` is `1h` to `30d`, 1 day by default. `null`: no such reply, or the file is gone.
   */
  file(messageId: string, index: number, opts?: { ttl?: string | number }): Promise<({ id: string } & Record<string, any>) | null>
}
