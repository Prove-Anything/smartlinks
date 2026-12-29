import { JsonValue, ScopedFieldDef } from './product.js';
import type { ListOptions } from './list.js';
/**
 * `proof.values` — the owner + business-writable bag.
 * Public keys sit at the root (business + current owner can write, everyone
 * can read); `owner` and `personal` are reserved sub-keys with their own
 * read/write rules. See docs/proof-product-data-scoping.md.
 */
export interface ProofValues {
    [key: string]: JsonValue | Record<string, JsonValue> | Record<string, Record<string, JsonValue>> | undefined;
    /**
     * Owner-scoped: read/write by business + current owner; transfers with ownership.
     * Read exception: while the proof is `claimable`, this bag is also readable by everyone
     * (so a prospective claimer sees pre-set owner data); it reverts to owner-only once claimed.
     */
    owner?: Record<string, JsonValue>;
    /** Per-user: read/write only by the matching userId; not visible to the next owner, not even business admins. */
    personal?: Record<string, Record<string, JsonValue>>;
}
/**
 * Represents a Proof object.
 *
 * A tag or serial code that nobody has claimed yet reads as a proof too (`virtual`, `transient` and
 * `claimable` all true): it has an `id`, `collectionId` and `productId`, and no owner, values, token or
 * creation time until it is claimed. So those four are optional.
 */
export interface Proof {
    /** Unique identifier for the collection */
    collectionId: string;
    /** Creation timestamp. Absent on a tag or serial code not claimed yet. */
    createdAt?: string;
    /** Unique identifier for the proof */
    id: string;
    /**
     * The item's global id (`itm_` + 14 characters): never changes, unique everywhere. Identity only, not an
     * address: links, QR codes and tags keep using `productId` + `id`. Accepted wherever a proof id goes in a path.
     */
    uid?: string | null;
    /** Unique identifier for the product */
    productId: string;
    /** Unique identifier for the token. Absent on a tag or serial code not claimed yet. */
    tokenId?: string;
    /** The owner's login id. Absent while nobody owns it (a tag or serial code not claimed yet). */
    userId?: string;
    /** Batch (single production run of this product) this item belongs to, if any. */
    batchId?: string | null;
    /** Variant (product definition) this item belongs to, if any. */
    variantId?: string | null;
    /** Lot (cross-product production grouping) this item belongs to, if any. Separate from `batchId`. */
    lotId?: string | null;
    /** `true` while the proof is open to claim: nobody owns it yet. Anything else means it has an owner. */
    claimable?: boolean;
    /** Is this proof virtual */
    virtual?: boolean;
    /** True on a tag or serial code read before anyone has claimed it: nothing is stored for it yet. */
    transient?: boolean;
    /** Public, business-writable spec data — readable by everyone. */
    data?: Record<string, JsonValue>;
    /** Owner + business-writable consumer data. See ProofValues. Absent on a tag or serial code not claimed yet. */
    values?: ProofValues;
}
/** An item as the business sees it (`proofs.admin.*`): the public item, plus its business-only data. */
export interface AdminProof extends Proof {
    /** Business-only spec data, never in public reads. */
    admin?: Record<string, JsonValue>;
}
/**
 * The proof's writable content, addressed by zone. Its keys mirror the proof
 * document, so what you pass is what the proof looks like. Each zone has its own
 * read/write visibility:
 *
 * | Zone     | Stored at      | Readable by            | Writable by   |
 * |----------|----------------|------------------------|---------------|
 * | `values` | `proof.values` | public + owner + admin | owner + admin |
 * | `data`   | `proof.data`   | public + owner + admin | admin only    |
 * | `admin`  | `proofs.admin`  | admin only             | admin only    |
 * | `owner`  | `proof.owner`  | admin only             | admin only    |
 *
 * Use `data` for business fields everyone should *see* but only the business
 * should *set* (e.g. a serial number). Use `admin` for fields only the business
 * should see at all. On update, object zones deep-merge.
 */
export interface ProofWrite {
    /**
     * Choose the proof's ID (serial, NFC id, etc.). Honoured **on create only** —
     * the ledger doc becomes `{productId}-{id}`. Omit to auto-generate. Ignored on
     * update (a proof's ID is immutable).
     */
    id?: string;
    /** Owner + business-writable consumer data. Public + owner readable. → `proof.values` */
    values?: ProofValues;
    /** Business spec data (e.g. serialNo). Public + owner readable, admin-only writable. → `proof.data` */
    data?: Record<string, JsonValue>;
    /** Business-only spec data — admin-only read & write (stripped from public + owner). → `proofs.admin` */
    admin?: Record<string, JsonValue>;
    /** Business-only root data — admin-only. → `proof.owner` */
    owner?: Record<string, JsonValue>;
    /** Is this proof available to be claimed. */
    claimable?: boolean;
    /** Any other named root field. */
    [key: string]: JsonValue | Record<string, JsonValue> | ProofValues | undefined;
}
export interface ProofInput {
    /**
     * The proof to create, by zone (mirrors the proof document). This is the clear,
     * recommended shape — `proofs.create({ collectionId, productId, proof: {...} })`.
     */
    proof?: ProofWrite;
    /** Owner + business-writable consumer data (→ `proof.values`). Same as `proof.values`. */
    values?: ProofValues;
    /** Canonical root `claimable` flag (also accepted as `proof.claimable`). */
    claimable?: boolean;
    /** Issue the proof to an email or phone: see {@link ProofAssign}. */
    assign?: ProofAssign;
    /** With `assign`: the message to the person, role `recipient`. */
    comms?: CommsTriggerMap;
    /** With `assign`: `false` sends nothing. */
    notify?: boolean;
    /** @deprecated Legacy alias for `proof`. Use `proof`. */
    core?: ProofWrite;
    /**
     * @deprecated On the request body this is folded into the **values bag**
     * (public + owner-writable) — NOT `proof.data`. Use `proof.data`.
     */
    data?: Record<string, JsonValue>;
    /** @deprecated Not routed to `proofs.admin` on create — use `proofs.admin`. */
    admin?: Record<string, JsonValue>;
}
/**
 * Update passes the proof's fields **at the root** — `update(c, p, id, { data: {...} })`
 * sets `proof.data`, `{ values: {...} }` sets `proof.values`, etc. (A `proof` block is
 * also accepted and routed the same way.) Object zones deep-merge.
 */
export type ProofUpdateInput = Partial<ProofWrite> & {
    proof?: ProofWrite;
};
/**
 * Body for proofs.admin.listForProduct(): the newest proofs of a product, `limit` at a time (default 100), or the
 * proofs matching `filterBy`. Pass a page's `nextCursor` back as `cursor` for the next one.
 */
export interface ProofFindOptions extends ListOptions {
    /** Only proofs where each field (a dot-path, e.g. 'values.colour') equals its value. */
    filterBy?: Array<{
        field: string;
        value: JsonValue;
    }>;
    /** Related things to attach to each proof: 'assets'. */
    expand?: Array<'assets'>;
    [key: string]: any;
}
/**
 * Body for the owner self-service values write (`proofs.updateValues`), the
 * public counterpart to the admin `update`. The caller must be the current
 * owner (or a collection admin). Only owner-writable zones are honoured:
 *
 * - flat keys        → `proof.values.<key>` (public data)
 * - `owner`          → merged into `proof.values.owner` (owner-scoped)
 * - `personal`       → merged into `proof.values.personal[callerUid]` — the
 *                      caller's OWN private slot only, never another user's
 *                      (owner-only, non-transferring; not even admins can
 *                      write someone else's slot)
 *
 * `private` / `proof` sub-keys are business-only and are ignored here.
 */
export interface ProofValuesUpdateInput {
    [key: string]: JsonValue | Record<string, JsonValue> | undefined;
    /** Owner-scoped data, merged into `proof.values.owner`. */
    owner?: Record<string, JsonValue>;
    /** The caller's own private slot, merged into `proof.values.personal[callerUid]`. */
    personal?: Record<string, JsonValue>;
}
/**
 * Claim payload. The claim endpoints read two keys and nothing else:
 * - `data`  — claim values written to the proof
 * - `comms` — comms to send once the proof is committed to the ledger. Role:
 *   `claimer` (the claiming user). See {@link CommsTrigger}.
 *
 * A field passed beside them is not stored, so the type does not take one: put it in `data`.
 */
export interface ProofClaimInput {
    /**
     * Claim values written to the proof's `values`, when the claim is what creates the proof (a tag, a
     * serial code, or `proofs.claimProduct`). Claiming a proof that is stored already (one the business
     * made `claimable`) only changes its owner: `data` is not written then.
     */
    data?: Record<string, any>;
    /** Comms to send on claim; role `claimer`. Fired only after the ledger write. */
    comms?: CommsTriggerMap;
}
/**
 * `'public'` (default, omitted) reads/writes `proof.values[key]`.
 * `'owner'` reads/writes `proof.values.owner[key]`.
 * `'personal'` reads/writes `proof.values.personal[userId][key]`.
 * `'admin'` reads/writes `proofs.admin[key]` (admin only).
 */
export type ProofFieldScope = 'public' | 'owner' | 'personal' | 'admin';
export type ProofFieldDef = ScopedFieldDef & {
    scope?: ProofFieldScope;
};
/** Shape of the `proofFields` collection settings group. */
export interface ProofFieldsConfig {
    fields: ProofFieldDef[];
}
/**
 * What a grant authorises the bearer to do on the proof.
 * - `read` — see owner-tier data
 * - `comment` — post app threads/comments
 * - `contribute` — add records / attestations (temporary contribute access); pair
 *   with `moderate` on {@link GrantCreateOptions} to hold contributions for review
 * - `admin` — owner-tier read across the proof
 * - `verify_owner` — redeem an ownership assertion (never the account)
 */
export type GrantScope = 'read' | 'comment' | 'contribute' | 'admin' | 'verify_owner';
/** Who may redeem a grant. */
export interface GrantAudience {
    kind: 'public_link' | 'named';
    email?: string;
    userId?: string;
}
/** A share grant issued on a proof. */
export interface ProofGrant {
    grantId: string;
    proofId: string;
    productId?: string | null;
    scope: GrantScope[];
    /**
     * `contribute` grants only: when true, records/attestations added under this
     * grant land `pending` (owner-only) until the owner approves them.
     */
    moderate?: boolean;
    audience: GrantAudience;
    createdBy: string;
    expiresAt?: string | null;
    revokedAt?: string | null;
    redeemedBy?: {
        userId?: string;
        guestName?: string;
        redeemedAt: string;
    };
    redeemCount: number;
    createdAt: string;
    updatedAt: string;
    /** The opaque bearer token — present ONLY on the `createGrant` response, never on `listGrants`. */
    token?: string;
}
export interface GrantCreateOptions {
    /** At least one scope is required. */
    scope: GrantScope[];
    /** Defaults to `{ kind: 'public_link' }`. */
    audience?: GrantAudience;
    /** Optional expiry — a `Date` or ISO string. */
    expiresAt?: Date | string;
    /**
     * Only meaningful with the `contribute` scope: hold contributions made under
     * this grant for owner review (they start `pending` and are owner-only until
     * approved). Ignored for other scopes. Defaults to `false` (contributions live
     * on write).
     */
    moderate?: boolean;
}
export interface RedeemGrantOptions {
    /** Display name to stamp on guest activity when the redeemer is not signed in. */
    guestName?: string;
}
/**
 * Result of redeeming a grant. For read/comment/admin grants this is the granted
 * scope; for a `verify_owner` grant it is an ownership assertion (never the account).
 */
export type RedeemGrantResult = {
    scope: GrantScope[];
    redeemedAt: string;
} | {
    proofId: string;
    assertsOwnership: true;
    ownerDisplayName?: string;
    issuedAt?: string;
    expiresAt?: string;
};
/**
 * How a transfer was initiated.
 * - `directed`     — the owner pushed it to a named recipient, who must accept.
 * - `open_release` — the owner released it; the proof is `claimable` by anyone.
 * - `contested`    — a holder claimed ownership the owner did not release (Phase 2).
 */
export type ProofTransferType = 'directed' | 'open_release' | 'contested';
/**
 * Where a transfer is in its lifecycle. `pending` is in-flight; `completed`
 * means ownership moved. `disputed`/`escalated` are Phase 2 (contested claims).
 */
export type ProofTransferState = 'pending' | 'completed' | 'cancelled' | 'declined' | 'expired' | 'disputed' | 'escalated' | 'rejected';
/** An ownership-transfer record on a proof. */
export interface ProofTransfer {
    id: string;
    proofId: string;
    productId?: string | null;
    type: ProofTransferType;
    state: ProofTransferState;
    /** Owner at the time the transfer was initiated. */
    fromUserId?: string | null;
    /** Intended recipient (directed) / claimant (contested). */
    toUserId?: string | null;
    toEmail?: string | null;
    /**
     * `true` when the transfer waits for an email or phone rather than a named user: nothing was made
     * for that person, and whoever signs in with that address verified may accept. `toUserId` is then
     * empty until it is accepted.
     */
    waitingForAddress?: boolean;
    /** The kind of address it waits for. */
    toAddressType?: 'email' | 'phone' | null;
    /** The business's contact for that address, unless the transfer was made with `keepAddress: false`. */
    toContactId?: string | null;
    /** When a waiting transfer lapses (90 days). The proof then stays where it was. */
    expiresAt?: string | null;
    initiatedByUserId?: string | null;
    initiatedByRole?: 'owner' | 'claimant' | 'admin' | null;
    disputeReason?: string | null;
    disputeDeadline?: string | null;
    completedAt?: string | null;
    createdAt: string;
    updatedAt: string;
}
/**
 * A comms trigger — the standard way to have an action send a transactional
 * message as a side-effect of doing its work. You name a template (authored in
 * the template editor) and optionally supply merge props; the server owns who
 * receives it and injects the authoritative context ({{ proof }}, {{ product }},
 * the target contact). This is a 1:1 transactional send — it does not touch the
 * interactions → segments → broadcasts (marketing) pipeline.
 */
export interface CommsTrigger {
    /** The comms template to render and send. */
    templateId: string;
    /** Delivery channel; defaults to the contact's preferred channel. */
    channel?: 'preferred' | 'email' | 'sms' | 'push' | 'wallet' | 'whatsapp';
    /** Freeform merge data for the template (note, message, custom fields). */
    props?: Record<string, any>;
    /** Set false to skip this message while still performing the action. */
    notify?: boolean;
    /** Owning app id, recorded in comms history. */
    appId?: string;
}
/**
 * A role → {@link CommsTrigger} map passed into an action. Each action documents
 * the roles it exposes (e.g. a transfer exposes `recipient` and `sender`); only
 * roles the action recognises are sent. The server decides which contact each
 * role resolves to — the caller only names templates, never recipients.
 */
export type CommsTriggerMap = Record<string, CommsTrigger>;
/**
 * Start a push transfer. Provide **one** of:
 * - `toEmail` / `toPhone` / `toUserId` — a directed transfer to a named recipient (they accept).
 * - `release: true`        — an open release (the proof becomes claimable by anyone).
 */
export interface TransferProofOptions {
    /**
     * Comms to send. Roles: `recipient` (the named new owner) and `sender` (the
     * initiator) for a directed transfer; `owner` for an open release. For an
     * SMS recipient, set `comms.recipient.channel = 'sms'`.
     */
    comms?: CommsTriggerMap;
    /**
     * Directed: the recipient's email. No login is made for it: the transfer waits for the address, and
     * whoever signs in to this collection with that email verified may accept ({@link ProofTransfer.waitingForAddress}).
     */
    toEmail?: string;
    /**
     * Directed: recipient phone in E.164 (e.g. `+14155551234`). No login is made for it: the transfer
     * waits for the number, and whoever signs in with it (SMS code) may accept. Pair with an SMS comms
     * trigger to notify them: `comms.recipient.channel = 'sms'`.
     */
    toPhone?: string;
    /**
     * With `toEmail` / `toPhone`: `false` keeps only a hash of the address. No contact is made for it, so
     * no `recipient` message is sent: tell the person yourself. Default `true` (the business gets a
     * contact for the address, marked as coming from a hand-over).
     */
    keepAddress?: boolean;
    /** Directed: recipient user id, if already known. */
    toUserId?: string;
    /** Directed: display name for a newly-created recipient. */
    toName?: string;
    /** Open release: mark the proof claimable instead of directing it. */
    release?: boolean;
    /**
     * @deprecated The legacy fixed transfer email is gone. Put a note in a comms
     * trigger's props instead, e.g. `comms.recipient.props.note`.
     */
    message?: string;
    /** Set `false` to skip ALL comms for this action (per-role: `comms.<role>.notify`). */
    notify?: boolean;
}
/** Result of initiating a push transfer. */
/** A transfer waiting for the signed-in person: accept it with `acceptTransfer`. */
export interface WaitingTransfer {
    /** The transfer's id. */
    id: string;
    productId: string | null;
    proofId: string;
    createdAt: string;
    /** When it lapses, for one that waits for an address. */
    expiresAt: string | null;
}
/**
 * `assign` on an admin create: issue the proof to an email or phone. No login is made for that person.
 * The proof is made in the name of whoever issues it and a transfer waits for the address; the person
 * signs in and accepts. The answer then carries `transfer`.
 */
export interface ProofAssign {
    email?: string;
    /** E.164, e.g. `+14155551234`. */
    phone?: string;
    name?: string;
    /** `false` keeps only a hash of the address: no contact, and no `recipient` message. */
    keepAddress?: boolean;
}
export interface TransferProofResult {
    ok: boolean;
    mode: 'directed' | 'open_release';
    transfer: ProofTransfer;
}
/**
 * Options for accepting a directed transfer. Comms roles: `recipient` (the
 * accepting new owner) and `sender` (the previous owner) — the completion
 * confirmation for each party.
 */
export interface TransferOptions {
    comms?: CommsTriggerMap;
    /** Set false to skip all completion comms. */
    notify?: boolean;
}
