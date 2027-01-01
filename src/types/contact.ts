import type { ListResult, ListOptions, DateRange } from "./list"
import type { BotCheckOptions, PublicCreateRateLimit } from "./appObjects"

export type ContactCustomFields = Record<string, any>

// Unified Contact domain model
export interface Contact {
  /** The contact's own id. Other records name it `contactId`. */
  id: string
  /**
   * The organisation that holds this customer. The same as the collection's id unless the business is part of
   * a group whose collections share their customers, so never use it as a collection id.
   */
  orgId: string

  /** The person's sign-in, when they have one; null for a contact who has never signed in. */
  userId: string | null

  firstName: string | null
  lastName: string | null
  /** The name to show. With only one name string for a person, put it here. */
  displayName: string | null
  /** Their primary company's name when they are linked to one (see `companyId`); otherwise the name they typed. */
  company: string | null
  /** Their primary company's id (`companies.admin.get`), or null when they are not linked to one. Read only: link people with `companies.contacts.admin.add`. */
  companyId?: string | null

  /** Their main email address, lower-cased. All of them are in `emails`. */
  email: string | null
  /** Their main phone number. All of them are in `phones`. */
  phone: string | null

  // optional advanced fields (only returned if requested)
  emails?: string[]
  phones?: string[]

  // optional enriched fields
  tags?: string[]
  source?: string | null
  notes?: string | null
  avatarUrl?: string | null
  locale?: string | null
  timezone?: string | null
  externalIds?: Record<string, any>

  /** First-party communications state (preferred). If absent, may exist under customFields.comms */
  comms?: CommsState

  customFields: ContactCustomFields

  createdAt: string
  updatedAt: string
  /**
   * When the person last did something: an interaction, a message from them, a paid order. Null when
   * nothing has been seen. Not the same as `updatedAt`, which is when the contact was last edited.
   */
  lastActivityAt?: string | null
  deletedAt: string | null
  erasedAt: string | null
}

/**
 * What you send to create a contact. Every field is optional: send the ones you have (normally an email
 * or a phone, and a name) and leave the rest out.
 */
export type ContactInput = Partial<Omit<
  Contact,
  "id" | "orgId" | "companyId" | "createdAt" | "updatedAt" | "deletedAt" | "erasedAt"
>>

/**
 * Two contacts that look like one person (`contacts.admin.listDuplicates`): `keep` has a sign-in but no email
 * (or phone); `merge` has no sign-in and holds that sign-in's verified email (or phone).
 */
export interface ContactDuplicatePair {
  /** The contact with the sign-in — the one `contacts.admin.merge` should keep. */
  keep: Contact
  /** The contact holding the address — the one to fold into `keep`. */
  merge: Contact
  /** What ties them together. */
  matchedOn: "email" | "phone"
}

/** What `contacts.admin.listDuplicates` returns: the pairs found in this call (`items`), and how far it looked. */
export interface ContactDuplicatesResult extends ListResult<ContactDuplicatePair> {
  /** How many contacts with a sign-in were checked in this call. */
  scanned: number
}

/** What `contacts.admin.merge` did. */
export interface ContactMergeResult {
  /** The contact that was kept. */
  contactId: string
  /** The contact that was retired (soft-deleted, marked `customFields.mergedInto`). */
  mergedFrom: string
  moved: {
    /** The sign-in moved onto the kept contact. */
    login: boolean
    /** Emails and phones moved across. */
    identities: number
    records?: number
    cases?: number
    threads?: number
    bookings?: number
    loyaltyMembers?: number
    assets?: number
    uploadTokens?: number
    aiSessions?: number
    /** One-to-one messages and Inbox conversations with them. */
    messages?: number
    conversations?: number
  }
  /** The kept contact after the merge. */
  contact: Contact
}

/** What `contacts.admin.linkLogin` found. */
export interface ContactLinkLoginResult {
  /** The contact that carries the sign-in. */
  contactId: string
  /** True when this call attached the sign-in to that contact (or merged a duplicate into it). */
  linked: boolean
  contact: Contact
}

/** `error` codes `contacts.admin.merge` can refuse with. */
export type ContactMergeErrorCode =
  | "INVALID_CONTACT"
  | "SAME_CONTACT"
  | "NOT_FOUND"
  | "KEEP_DELETED"
  | "LOGIN_CONFLICT"
  | "LOYALTY_CONFLICT"

/**
 * `contacts.admin.search` options: the collection, the filters, plus `limit` and `cursor`. Free text is `q`;
 * the creation date is a range, `createdAt: { gte, lte }`.
 */
export interface ContactSearchOptions extends ListOptions {
  collectionId: string
  // Free-text
  q?: string
  typeahead?: boolean
  // Identity filters
  email?: string
  phone?: string
  // Exact lookups
  id?: string
  userId?: string
  // Structured filters
  tags?: string | string[]
  tagsAll?: string | string[]
  source?: string
  locale?: string
  /** When the contact was created: on or after `gte`, on or before `lte`. */
  createdAt?: DateRange
  // JSONB field filters
  externalIdKey?: string
  externalIdValue?: string
  customFieldKey?: string
  customFieldValue?: string
}

/**
 * The collection's `contacts` settings group: `collections.getSettings<ContactsSettings>(collectionId,
 * { settingGroup: 'contacts' })`. The field lists replace what's stored: read them, add to them, and write
 * back the whole list.
 */
export interface ContactsSettings {
  /** Paths a member sees on their own contact (`contacts.getMine`), such as `customFields.level`. */
  publicVisibleFields?: string[]
  /** Paths a member or a public form may write (`contacts.updateMine`, `contacts.upsert`). */
  publicEditableFields?: string[]
  /**
   * The contact step's guards (`contacts.upsert`). Limited by default to 100 per address in 10 minutes and
   * 10 per email in an hour; set your own here. `botCheck: true` asks for a bot check
   * (`botCheckToken` on `contacts.upsert`).
   */
  publicCreate?: { rateLimit?: PublicCreateRateLimit; botCheck?: boolean }
  [key: string]: unknown
}

/**
 * The contact step (public): what a visitor typed. The contact it makes or finds is for filing only and
 * gives no authority; a user id comes only from a sign-in, so there is none to send. It only fills fields
 * the contact doesn't have yet. `customFields` keys count only where the contacts settings let the public
 * edit them. Limited by address and email; a bot check when the contacts settings ask for one.
 */
/**
 * Which contacts a call on many of them means. One of three, never two:
 * a view (`where` and `q`, as `contacts.admin.query` takes them; neither means everyone), the ones
 * ticked (`ids`), or a saved segment (`segmentId`).
 */
export interface ContactSet {
  where?: import('./query').QueryWhere
  /** Free text, as in `contacts.admin.query`. */
  q?: string
  /** Contact ids, 1 to 5,000. */
  ids?: string[]
  segmentId?: string
}

/** A column of an export: a field, or a field under the header your screen calls it. */
export type ContactExportColumn = string | { field: string; header?: string }

export interface ContactExportOptions extends ContactSet {
  /**
   * firstName, lastName, displayName, email, phone, company, source, tags, notes, locale, timezone,
   * createdAt, updatedAt, lastActivityAt, or `customFields.<id>`. Left out: first name, last name,
   * email, phone, company and the date added.
   */
  columns?: ContactExportColumn[]
  /** The order of the rows, for a view: as `contacts.admin.query` takes it. */
  orderBy?: import('./query').StandardQuery['orderBy']
}

/** What `contacts.admin.exportCsv` answers: the file as text, ready to save. */
export interface ContactExportResult {
  filename: string
  contentType: string
  /** UTF-8, starting with a byte order mark so a spreadsheet reads accents. */
  csv: string
  /** How many contacts are in the file. */
  count: number
  /** True when there were more than one export holds (50,000): narrow the view and export in parts. */
  truncated: boolean
}

export interface ContactBulkInput extends ContactSet {
  action: 'delete'
  /**
   * How many contacts the person was told this would change. Needed for a view or a segment: if it
   * holds a different number now, nothing is changed and the call fails with `CHANGED` (409).
   */
  expected?: number
}

export interface ContactBulkResult {
  action: 'delete'
  /** How many contacts the set held. */
  matched: number
  done: number
  failed: number
}

export type PublicContactUpsertInput = Partial<
  Pick<
    Contact,
    | "email"
    | "phone"
    | "firstName"
    | "lastName"
    | "displayName"
    | "company"
    | "locale"
    | "timezone"
  >
> & { customFields?: ContactCustomFields } & BotCheckOptions

export interface PublicContactUpsertResult {
  ok: boolean
  contactId: string
}


export interface UserSearchResult {
  user: {
    uid: string,
    displayName: string | null,
    email: string | null,
    phoneNumber: string | null,
    photoURL: string | null
  },
  contact: Contact | null
  existsAsContact: boolean
}

// Public visibility shape for "my contact" endpoints
export interface ContactPublic {
  /** The contact's own id. */
  id: string
  firstName?: string | null
  lastName?: string | null
  displayName?: string | null
  company?: string | null
  avatarUrl?: string | null
  locale?: string | null
  timezone?: string | null
  email?: string | null
  phone?: string | null
  externalIds?: Record<string, any>
  customFields?: ContactCustomFields
}

// Patch payload for updating "my contact" (public)
export type ContactPatch = Partial<
  Pick<
    Contact,
    | "firstName"
    | "lastName"
    | "displayName"
    | "company"
    | "avatarUrl"
    | "locale"
    | "timezone"
    | "email"
    | "phone"
    | "externalIds"
  >
> & { customFields?: ContactCustomFields }

// Responses for public "my contact" endpoints
export interface PublicGetMyContactResult { ok: boolean; contact: ContactPublic | null }
export interface PublicUpdateMyContactResult { ok: boolean; contact: ContactPublic }

// Communications state embedded in contact

export type ChannelName = import('./broadcasts').BroadcastChannel
export type SubjectType = 'product' | 'proof' | 'batch'

/** Registered delivery method for a contact */
export interface CommMethodMeta {
  // Push
  pushEndpoint?: string
  p256dh?: string
  auth?: string
  // SMS
  phone?: string
  // Email
  email?: string
  // Optional subject the method is tied to
  subjectType?: SubjectType
  subjectId?: string
  productId?: string
}

export interface CommMethod {
  id?: string
  type: ChannelName
  meta?: CommMethodMeta
  verified?: boolean
  suppressed?: boolean
  createdAt?: string
}

/** Subject-level opt-in linking contact to a subject (audience targeting) */
export interface Subscription {
  id: string // canonical key derived from subject (opaque to clients)
  subjectType: SubjectType
  subjectId: string
  productId?: string | null
  contactId: string
  source?: string // e.g., 'api'
  createdAt?: string
  deletedAt?: string | null
}

/** Per-subject consent (or `_default` when no subject) */
export interface PreferenceEntry {
  subjectType?: SubjectType | null
  subjectId?: string | null
  /** Channel-level toggles for delivery */
  channels?: Partial<Record<ChannelName, boolean>>
  /** Topic-level toggles (apply across channels) */
  topics?: Record<string, boolean>
  /** Optional per-channel topic preferences */
  topicsByChannel?: Partial<Record<ChannelName, Record<string, boolean>>>
  updatedAt?: string
}

/** Communications state embedded in contact customFields or first-party column */
export interface CommsState {
  methods?: CommMethod[]
  subscriptions?: Subscription[]
  /** Keyed by `_default` or `${type}_${id}` */
  preferences?: Record<string, PreferenceEntry>
}

// Public contact schema for update forms

/**
 * Operators for conditional field visibility.
 * Used in ContactSchemaProperty.conditions[].operator.
 */
export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'is_empty'
  | 'is_not_empty'
  | 'is_true'
  | 'is_false'
  | 'greater_than'
  | 'less_than'

/**
 * A single visibility condition on a field.
 * The field renders only when its conditions are satisfied (see `showWhen`).
 */
export interface FieldCondition {
  targetFieldId: string   // The field whose value is tested
  operator: ConditionOperator
  value?: unknown         // Required for equals / not_equals / contains / not_contains / greater_than / less_than
}

/**
 * A single field property as returned by the contact schema endpoint.
 * Follows JSON Schema conventions with rendering hints via `format`.
 *
 * Format values:
 *   (none)        → plain text input
 *   email         → email input
 *   uri           → URL input
 *   tel           → phone input
 *   date          → date picker
 *   textarea      → multi-line text
 *   select        → single-select dropdown (requires `enum`)
 *   multiselect   → multi-select (type will be 'array', requires `enum`)
 *   radio         → radio button group (requires `enum`)
 */
export interface ContactSchemaProperty {
  type: 'string' | 'number' | 'boolean' | 'array'
  title?: string
  description?: string
  format?: string
  /** Stored values for select / radio / multiselect fields */
  enum?: string[]
  /**
   * Display labels for `enum` values — parallel array.
   * `enum[i]` is the stored value; `enumNames[i]` is the display label.
   * When absent, `enum` values are used as labels.
   */
  enumNames?: string[]
  /** Default value pre-populated into the field */
  default?: unknown
  // JSON Schema validation constraints
  /** Minimum string length (type: 'string') */
  minLength?: number
  /** Maximum string length (type: 'string') */
  maxLength?: number
  /** Regex pattern the value must match (type: 'string') */
  pattern?: string
  /** Minimum value (type: 'number') */
  minimum?: number
  /** Maximum value (type: 'number') */
  maximum?: number
  conditions?: FieldCondition[]
  showWhen?: 'all' | 'any'
}

/**
 * UI rendering hints for a single field, keyed by field ID in `uiSchema`.
 */
export interface ContactUiSchemaEntry {
  /** Field is visible but not editable */
  'ui:disabled'?: true
  /** Placeholder text shown inside the input */
  'ui:placeholder'?: string
  /** Help text shown below the field (longer than description) */
  'ui:help'?: string
  /** Override the auto-detected widget (e.g. 'textarea', 'radio', 'checkboxes') */
  'ui:widget'?: string
  /** Widget-specific options */
  'ui:options'?: {
    rows?: number        // textarea: number of visible rows
    accept?: string      // file: accepted MIME types
    label?: boolean      // checkbox: show inline label
    [key: string]: unknown
  }
  [key: string]: unknown
}

/**
 * Response from GET /public/collection/:collectionId/contact/schema
 *
 * Core fields and collection-defined custom fields are merged into a single
 * flat schema. Fields not in `publicVisibleFields` are stripped entirely.
 * Fields visible but not in `publicEditableFields` have `ui:disabled: true`
 * in `uiSchema`.
 */
export interface ContactSchemaResult {
  schema: {
    type: 'object'
    required?: string[]
    properties: Record<string, ContactSchemaProperty>
  }
  uiSchema: Record<string, ContactUiSchemaEntry>
  /** Ordered list of field IDs — core fields first, then custom fields */
  fieldOrder: string[]
  /** Pass-through of the collection's SchemaFormConfig settings block */
  settings: Record<string, unknown>
  /** Pass-through of the collection's SchemaFormConfig styling block */
  styling: Record<string, unknown>
}

/**
 * Evaluate whether a field's conditions are satisfied given the current form values.
 * Returns `true` if the field should be visible.
 *
 * @param conditions  The `conditions` array from a ContactSchemaProperty (may be undefined)
 * @param showWhen    'all' requires every condition to pass; 'any' requires at least one
 * @param fieldValues Current form values keyed by field ID
 *
 * @example
 * ```typescript
 * const property = schema.schema.properties[fieldId]
 * const visible = evaluateConditions(property.conditions, property.showWhen, formValues)
 * ```
 */
export function evaluateConditions(
  conditions: FieldCondition[] | undefined,
  showWhen: 'all' | 'any' | undefined,
  fieldValues: Record<string, unknown>
): boolean {
  if (!conditions || conditions.length === 0) return true

  const results = conditions.map(condition => {
    const value = fieldValues[condition.targetFieldId]

    switch (condition.operator) {
      case 'is_empty':
        return value == null || value === '' || (Array.isArray(value) && value.length === 0)
      case 'is_not_empty':
        return value != null && value !== '' && !(Array.isArray(value) && value.length === 0)
      case 'is_true':
        return value === true
      case 'is_false':
        return value === false
      case 'equals':
        return value === condition.value
      case 'not_equals':
        return value !== condition.value
      case 'contains':
        return Array.isArray(value)
          ? value.includes(condition.value)
          : typeof value === 'string' && value.includes(String(condition.value))
      case 'not_contains':
        return Array.isArray(value)
          ? !value.includes(condition.value)
          : typeof value === 'string' && !value.includes(String(condition.value))
      case 'greater_than':
        return typeof value === 'number' && typeof condition.value === 'number'
          ? value > condition.value
          : String(value) > String(condition.value)
      case 'less_than':
        return typeof value === 'number' && typeof condition.value === 'number'
          ? value < condition.value
          : String(value) < String(condition.value)
      default:
        return true
    }
  })

  return (showWhen ?? 'all') === 'any'
    ? results.some(Boolean)
    : results.every(Boolean)
}