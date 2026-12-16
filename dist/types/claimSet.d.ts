/**
 * Reference to a specific claim attached to a code/tag.
 */
export interface ClaimCodeRef {
    /** Identifier of the code (e.g., tag or QR code) */
    codeId: string;
    /** The claim set the code belongs to (the claim set's id) */
    claimId: string;
}
/**
 * Request body for updating claim data on a claim set.
 * Contains arbitrary key/value pairs and a list of code+claim references to update.
 */
export interface UpdateClaimDataRequest {
    /** Arbitrary key/value pairs for the claim data update */
    data: Record<string, any>;
    /** Array of code+claim references affected by this update */
    codes: ClaimCodeRef[];
}
/**
 * Request body for assigning claims to codes or ranges within a collection.
 */
export interface AssignClaimsRequest {
    /** The claim set ID (required) */
    id: string;
    /** Not read: the collection is the one in the call */
    collectionId?: string;
    /** The product to assign the codes to */
    productId?: string;
    /** Optional batch identifier */
    batchId?: string;
    /** One code only: the item (proof) to bind it to */
    proofId?: string;
    /** Unassign instead of assigning (a code bound to a proof is never cleared) */
    clearClaim?: boolean;
    /** Optional start index for bulk assignment */
    start?: number;
    /** Optional end index for bulk assignment */
    end?: number;
    /** Optional single code identifier for single assignment */
    codeId?: string;
    /** Optional key/value pairs to set on the claim */
    data?: Record<string, any>;
}
/**
 * Request body for creating a single tag/code inside an existing claim set.
 */
export interface CreateClaimSetTagRequest {
    /** Optional explicit ID; a random 12-char hex ID is generated server-side if omitted */
    id?: string;
    /** Matching tag/NFC identifier */
    tagId?: string;
    /** Product to associate with this code */
    productId?: string;
    /** Collection scope */
    collectionId?: string;
    /** Batch identifier */
    batchId?: string;
    /** Optional password/secret for secure claim */
    password?: string;
    /** Arbitrary extra fields */
    data?: Record<string, unknown>;
}
/**
 * Request body for creating a new claim set.
 */
export interface CreateClaimSetRequest {
    /** Display name for the claim set */
    name: string;
    /** How tags are claimed (e.g. "nfc", "qr") */
    claimMode: string;
    /** How tags are allocated (e.g. "specific", "random") */
    allocationMode: string;
    /** Code ids to write into the set */
    codes?: string[];
    /** Code id to key, for a secure set; writes the codes */
    codeMap?: Record<string, string>;
    /** A QR set: number the codes from 1 as they are written */
    qrCode?: boolean;
    /** Any other key is saved on the set as it is */
    [key: string]: any;
}
/**
 * What to change on a claim set. Every key is saved on the set as it is, apart from the ones the server
 * owns (collectionId, owner, userId, global). Send `written` back unchanged when you are not adding
 * codes: the server works the new count out from the one you send.
 */
export interface UpdateClaimSetRequest {
    name?: string;
    claimMode?: string;
    allocationMode?: string;
    /** Code ids to add to the set */
    codes?: string[];
    /** Code id to key, for a secure set; adds the codes */
    codeMap?: Record<string, string>;
    /** Number the codes written by this call from 1 */
    qrCode?: boolean;
    /** Any other key is saved on the set as it is */
    [key: string]: any;
}
/**
 * A claim set as stored. The fields named here are the ones the server writes or reads; anything else
 * saved on the set comes back too.
 */
export interface ClaimSet {
    /** Base-36 set id, without leading zeros (the printed code pads it to 3) */
    id: string;
    name: string;
    claimMode: string;
    allocationMode: string;
    /** The collection that owns the set. Absent on your own (user) set. */
    collectionId?: string | null;
    /** The user that owns the set (your own sets) */
    userId?: string;
    /** Not tied to one collection: each code carries its own collectionId */
    global?: boolean;
    /** NTAG 424 set: every code has a key */
    secure?: boolean;
    /** QR set: codes are numbered from 1 when written */
    qrCode?: boolean;
    tagType?: ClaimSetTagType;
    tapDomain?: string;
    owner?: {
        type: 'platform' | 'partner' | 'collection' | 'user';
        id: string | null;
    };
    /** How many codes have been written into the set */
    written?: number;
    nextCodeIndex?: number;
    /** ISO 8601 */
    createdAt?: string;
    /** A removed set is still returned by `get`, marked like this */
    deleted?: boolean;
    /** When it was removed: an ISO 8601 string, or a `{ _seconds, _nanoseconds }` timestamp on older sets */
    deletedAt?: string | {
        _seconds: number;
        _nanoseconds: number;
    };
    [key: string]: any;
}
/** One code (tag) of a claim set as stored. For a secure set this includes the tag's key. */
export interface ClaimSetCode {
    /** The code in the tag's address */
    id: string;
    /** Its number in the set */
    index?: number;
    /** The chip's UID */
    tagId?: string;
    /** The chip's key. Secure sets only. */
    key?: string;
    /** How many times it has been tapped */
    count?: number;
    /** null after the assignment was cleared */
    collectionId?: string | null;
    productId?: string | null;
    batchId?: string | null;
    proofId?: string | null;
    rangeId?: string;
    groupId?: string;
    /** Values saved on the tag by whoever assigned it; null after a clear */
    data?: Record<string, any> | null;
    /** ISO 8601; only on codes made with createTag */
    createdAt?: string;
    /** The set it belongs to. Absent on codes read as a run of indexes. */
    claimSetId?: string;
    [key: string]: any;
}
/** `claimSets.admin.getReport`: code id to the number of taps counted on it. Codes never tapped are left out. */
export type ClaimSetReport = Record<string, number>;
/** How many of a claim set's codes are assigned to the collection, and to what. */
export interface ClaimSetSummary {
    collectionId: string;
    /** Codes of the set assigned to this collection */
    count: number;
    /** Batch id to the number of codes assigned to it. Absent when no code has a batch. */
    batchIds?: Record<string, number>;
    /** Product id to the number of codes assigned to it. Absent when no code has a product. */
    productIds?: Record<string, number>;
    /** For each key saved on the codes' data: each value seen, and how many codes carry it */
    data?: Record<string, Record<string, number>>;
    /** Only from `getTagSummaryForProduct`: the set's codes assigned to the product asked for */
    tags?: ClaimSetCode[];
}
/** `claimSets.admin.getTagSummary` and `claimSets.admin.getTagSummaryForProduct`. */
export interface ClaimSetTagSummary {
    /** The collection's "claimSets" settings group (which sets it uses), or null when it has none */
    claimSets: {
        id: 'claimSets';
        claimSets: Array<{
            id: string;
            [key: string]: any;
        }>;
        [key: string]: any;
    } | null;
    /** The collection's "assignmentData" settings group (what is asked when assigning), or null */
    assignmentData: {
        id: 'assignmentData';
        [key: string]: any;
    } | null;
    /** Claim set id to its summary; null when none of the set's codes are assigned here */
    summaries: Record<string, ClaimSetSummary | null>;
}
/**
 * `claimSets.admin.assignClaims`: the codes as they are after the call. A run (start to end): each code in it.
 * One code: a single item, null when there is no such code.
 */
export type AssignClaimsResponse = Array<ClaimSetCode | null>;
/** `claimSets.admin.updateClaimData`: one per code asked for, in the same order; null where there is no such code. */
export type UpdateClaimDataResponse = Array<ClaimSetCode | null>;
/**
 * A single tag entry within an importTags request.
 */
export interface ImportClaimSetTagItem {
    /** Tag identifier (required) */
    id: string;
    /** Optional matching tag/NFC identifier */
    tagId?: string;
    /** Optional position index */
    index?: number;
}
/**
 * Request body for bulk-importing tags into a claim set.
 */
export interface ImportClaimSetTagsRequest {
    /** Array of tag objects to import */
    tags: ImportClaimSetTagItem[];
    /**
     * Import mode:
     * - "upsert" (default) merges with existing tags
     * - "replace" wipes all existing tags first then writes the new set
     */
    mode?: 'upsert' | 'replace';
}
/**
 * Response returned by the importTags endpoint.
 */
export interface ImportClaimSetTagsResponse {
    /** Number of tags written */
    written: number;
}
/**
 * Response body returned after a tag/code is created inside a claim set.
 */
export interface CreateClaimSetTagResponse {
    /** ID of the newly created tag */
    id: string;
    /** The claim set this tag belongs to */
    claimSetId: string;
    /** ISO 8601 creation timestamp */
    createdAt: string;
    /** Matching tag/NFC identifier */
    tagId?: string;
    /** Associated product ID */
    productId?: string;
    /** Collection scope */
    collectionId?: string;
    /** Batch identifier */
    batchId?: string;
    /** Password/secret for secure claim */
    password?: string;
    /** Arbitrary extra fields */
    data?: Record<string, unknown>;
}
/** Who a range call acts as: a collection on its own sets, or a partner on the partner's sets. */
export type ClaimSetScope = {
    collectionId: string;
} | {
    partnerId: string;
};
/** Which claim set a `claimSets.ranges` call is about: whose it is (`collectionId` or `partnerId`) and the set. */
export type ClaimSetRangeScope = ClaimSetScope & {
    claimSetId: string;
};
export type ClaimSetTagType = 'ntag424' | 'ntag21x' | 'qr';
/**
 * range: a contiguous block of indexes minted up front. open: grows one index per tag programmed on a phone
 * (count unknown in advance), closed into a range later. group: existing tags added by tapping, assigned by
 * hand and moved together; no indexes.
 */
export type ClaimSetRangeKind = 'range' | 'open' | 'group';
export type ClaimSetRangeStatus = 'minting' | 'minted' | 'sent' | 'received' | 'assigned' | 'open' | 'group';
export interface ClaimSetRange {
    id: string;
    claimSetId: string;
    namespace: string;
    kind: ClaimSetRangeKind;
    name: string;
    notes: string | null;
    /** null for a group */
    startIndex: number | null;
    /** open: the highest index minted so far (null until the first); group: null */
    endIndex: number | null;
    /** range: the block; open: minted so far; group: its members */
    quantity: number;
    tagType: ClaimSetTagType;
    /** open ranges and groups are always 'sidekick' */
    fulfilment: 'printer' | 'sidekick';
    /** The stored step: minting | minted | sent | received (always 'minted' for open ranges and groups) */
    stage: 'minting' | 'minted' | 'sent' | 'received';
    /** What to show: the stage, 'open', 'group', or 'assigned' once every tag is assigned */
    status: ClaimSetRangeStatus;
    intendedCollectionId: string | null;
    intendedProductId: string | null;
    intendedBatchId: string | null;
    manufacturer: string | null;
    orderRef: string | null;
    counts: {
        programmed: number;
        assigned: number;
        claimed: number;
    };
    sentAt: string | null;
    receivedAt: string | null;
    createdBy: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface CreateClaimSetRangeRequest {
    /** Default 'range'. Owners and admins make ranges and open ranges; assigners may make groups too. */
    kind?: ClaimSetRangeKind;
    name: string;
    /** 1 to 10,000 (a range), or up to 1,000,000 in a computed set; ignored for open ranges and groups */
    quantity?: number;
    /** Pre-assign every tag at mint time (you must administer the collection) */
    intendedCollectionId?: string;
    intendedProductId?: string;
    intendedBatchId?: string;
    fulfilment?: 'printer' | 'sidekick';
    notes?: string;
    manufacturer?: string;
    orderRef?: string;
}
export interface UpdateClaimSetRangeRequest {
    name?: string;
    notes?: string | null;
    manufacturer?: string | null;
    orderRef?: string | null;
    fulfilment?: 'printer' | 'sidekick';
    stage?: 'minted' | 'sent' | 'received';
}
export interface ClaimSetRangeTag {
    code: string;
    /** The printed code: 3-character set id + code */
    printed: string;
    index: number;
    uid: string | null;
    /** Only for owners/admins, and only when asked for */
    key?: string;
    collectionId: string | null;
    productId: string | null;
    batchId: string | null;
    proofId: string | null;
    /** The range it was minted into, if any */
    rangeId: string | null;
    /** The group it was added to, if any */
    groupId: string | null;
    programmedAt: string | null;
    scans: number;
}
/** The next tag to program on a phone, with what to write. */
export interface ClaimSetRangeNextTag extends ClaimSetRangeTag {
    url: string;
    piccOffset?: number;
    mirrorOffset?: number;
    /** Tags still without a chip; null for an open range (it grows as you go) */
    remaining: number | null;
}
/** Add an existing tag of the set to a group, and (with a collection, or clear) assign it as you go. */
export interface AddClaimSetRangeMemberRequest {
    /** The tag's code, printed or bare… */
    code?: string;
    /** …or its chip UID (14 hex) */
    uid?: string;
    collectionId?: string;
    productId?: string;
    batchId?: string;
    data?: Record<string, unknown>;
    clear?: boolean;
}
export interface AddClaimSetRangeMemberResponse {
    tag: ClaimSetRangeTag;
    range: ClaimSetRange;
    /** The assignment, with the same skips as assign (has_proof, assigned_elsewhere) */
    assigned: {
        changed: number;
        skipped: Array<{
            code: string;
            index: number | null;
            reason: 'other_range' | 'has_proof' | 'assigned_elsewhere';
            collectionId?: string;
        }>;
    };
    /** The group the tag was taken from, if it was in another one */
    movedFrom: string | null;
}
/** Closing an open range: the range it became, or that it was removed because nothing was minted. */
export type CloseClaimSetRangeResponse = ClaimSetRange | {
    id: string;
    deleted: true;
};
export type ClaimSetImportResult = 'ok' | 'unchanged' | 'unknown_code' | 'duplicate_row' | 'index_mismatch' | 'no_uid' | 'bad_uid' | 'duplicate_uid' | 'uid_in_use' | 'uid_conflict';
export interface ImportClaimSetRangeUidsRequest {
    /** The manufacturer's file as CSV text (the file we sent, with UID filled in) */
    csv?: string;
    /** …or already-parsed rows: [{ Code, Index?, UID }] */
    rows?: Array<Record<string, string | number>>;
    /** false (default) only checks; true writes the UIDs that matched */
    commit?: boolean;
}
export interface ImportClaimSetRangeUidsResponse {
    summary: {
        rows: number;
        ok: number;
        unchanged: number;
        problems: number;
        notInFile: number;
        committed: boolean;
    };
    rows: Array<{
        line: number;
        code: string;
        index: number | null;
        uid: string;
        result: ClaimSetImportResult;
        message?: string;
    }>;
    range: ClaimSetRange;
}
export interface AssignClaimSetRangeRequest {
    /** Required unless clear */
    collectionId?: string;
    productId?: string;
    batchId?: string;
    /** Default: the whole range */
    start?: number;
    end?: number;
    /** Unassign instead (tags bound to a proof are never cleared) */
    clear?: boolean;
    data?: Record<string, unknown>;
}
export interface AssignClaimSetRangeResponse {
    changed: number;
    /** A whole computed run, assigned on the range itself (one write, however many tags) */
    wholeRange?: boolean;
    skipped: Array<{
        code: string;
        index: number;
        reason: 'other_range' | 'has_proof' | 'assigned_elsewhere';
        collectionId?: string;
    }>;
    range: ClaimSetRange;
}
export interface ClaimSetRangeFile {
    filename: string;
    contentType: string;
    /** export: the printer file */
    csv?: string;
    /** instructions as PDF: the file, base64 */
    base64?: string;
    /** instructions as Markdown */
    markdown?: string;
}
export interface Partner {
    id: string;
    name: string;
    status: 'active' | 'suspended';
    tapDomains: string[];
    features: Record<string, boolean>;
    /** Your role (from partners.admin.list / partners.admin.get) */
    role?: 'owner' | 'admin' | 'assigner';
    /** Owners only */
    members?: Array<{
        userId: string;
        role: 'owner' | 'admin' | 'assigner';
        grantedBy: string | null;
        grantedAt: string;
    }>;
    createdAt: string;
    updatedAt: string;
}
export interface PartnerClaimSet {
    id: string;
    namespace: string;
    name: string | null;
    tagType: ClaimSetTagType;
    tapDomain: string;
    owner: {
        type: 'platform' | 'partner' | 'collection' | 'user';
        id: string | null;
    };
    codes: number;
    /** 'computed': codes are worked out from their index, nothing stored until one is claimed (QR only) */
    codeSource?: 'stored' | 'computed';
    /** computed sets: the signature size, 16 to 32 bits (default 24) */
    sigBits?: number;
    /** computed sets: this set answers bare codes on its domain, https://{tapDomain}/{code} */
    bareCodes?: boolean;
    /** computed sets: where an unused code's scan goes; {set} and {code} are filled in */
    unassignedUrl?: string | null;
    deleted: boolean;
    createdAt: string | null;
}
/** One hit from partners.admin.resolveTags */
export interface PartnerTagHit {
    namespace: string;
    claimSetId: string;
    set: PartnerClaimSet | null;
    tag: ClaimSetRangeTag & {
        url: string | null;
    };
    range: ClaimSetRange | null;
    /** The group the tag was added to, if any */
    group: ClaimSetRange | null;
}
export interface CreatePartnerClaimSetRequest {
    name: string;
    tagType: ClaimSetTagType;
    /** One of the partner's tap domains; default smartlinks.app */
    tapDomain?: string;
    /**
     * 'computed' (QR only): codes are worked out from their index and nothing is stored per code until one is
     * claimed, so a run can hold up to 1,000,000 tags. Default 'stored'.
     */
    codeSource?: 'stored' | 'computed';
    /** computed sets: signature size, 16 to 32 bits; default 24 (about 1 in 16.7 million guesses passes) */
    sigBits?: number;
    /** computed sets: answer bare codes on the tap domain (https://{domain}/{code}); one set per domain */
    bareCodes?: boolean;
    /** computed sets: a full https:// address for an unused code's scan, with {set} and {code} placeholders */
    unassignedUrl?: string;
}
/**
 * A scanned tag. Any one of: what a scanner read (`scan`: an address is a claim code, anything else a chip id), the
 * address (`url`), a claim set and code, or a chip's id in the tags table (`tagId`: an RFID EPC or NFC UID).
 */
export interface TagCodeRef {
    scan?: string;
    /** https://{domain}/{code} or https://{domain}/t/{set}/{code} */
    url?: string;
    claimSetId?: string;
    code?: string;
    /** An RFID EPC or NFC UID */
    tagId?: string;
}
/** Attach a tag to an item (productId + proofId), an existing container (containerId), or a new box (container). */
export interface TagCodeAttachRequest extends TagCodeRef {
    /** The item's type (a product) */
    productId?: string;
    /** The item (a proof) */
    proofId?: string;
    /** An existing container this tag is the label on */
    containerId?: string;
    /** A new box (or bag, shelf…) labelled by this tag */
    container?: {
        name: string;
        containerType?: string;
        parentContainerId?: string;
    };
}
/** What a tag is on: an item, a container it labels, or (older RFID) just a product. */
export type TagCodeOn = {
    type: 'item';
    productId: string | null;
    proofId: string;
} | {
    type: 'container';
    containerId: string;
    name?: string | null;
    containerType?: string;
} | {
    type: 'product';
    productId: string;
};
export interface TagCodeState {
    /** claim: a claim-set code (QR, or an NFC claim code); chip: a tags-table chip (RFID EPC, NFC UID) */
    kind: 'claim' | 'chip';
    /** claim codes */
    claimSetId?: string;
    code?: string;
    /** The address a claim code carries */
    url?: string;
    /** A computed set's code (printed QR, nothing stored until attached) */
    computed?: boolean;
    /** chips */
    tagId?: string;
    tagType: ClaimSetTagType | 'chip';
    /** free: may be attached here; attached: on one of this collection's things; elsewhere: another organisation's */
    status: 'free' | 'attached' | 'elsewhere';
    /** Only for this collection's own tags */
    on?: TagCodeOn | null;
    productId?: string | null;
    proofId?: string | null;
}
/** places.admin.move: one thing to move. */
export type PlaceMoveItem = {
    productId: string;
    proofId: string;
} | {
    tagId: string;
} | {
    containerId: string;
};
export interface PlaceMoveResult {
    moved: Array<{
        item: PlaceMoveItem;
        from: string | null;
        to: string | null;
    }>;
    unchanged: PlaceMoveItem[];
    refused: Array<{
        item: PlaceMoveItem;
        errorCode: string;
        errorText: string;
    }>;
}
