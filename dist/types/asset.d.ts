/**
 * Slim reference to an asset embedded inside product and collection documents.
 * Use `asset.get()` with the `id` to retrieve the full `Asset` record.
 */
export interface AssetRef {
    /** Postgres UUID — use to fetch the full Asset */
    id: string;
    /** CDN URL of the original file */
    url: string;
    /** WebP thumbnail URL (max 512px longest edge), or null if not yet generated */
    thumbnail: string | null;
}
/**
 * A previous file version recorded when `replace` is called on an asset.
 */
export interface AssetVersion {
    url: string;
    mimeType: string | null;
    fileType: string | null;
    size: number | null;
    hash: string | null;
    thumbnail: string | null;
    replacedAt: string;
    replacedBy: string | null;
}
/**
 * Full Asset object as returned by the platform.
 */
export interface Asset {
    /** Postgres UUID — stable permanent identifier */
    id: string;
    /** Owning collection */
    collectionId: string;
    /** Alias for collectionId (compat) */
    site: string;
    /** Set when scoped to a product */
    productId: string | null;
    /** Set when scoped to a proof (ledger entry) */
    proofId: string | null;
    /** App that owns this asset, e.g. 'homepage' */
    appId: string | null;
    /**
     * `public` (the default): on the CDN, with a lasting address. `private`: no address of its own (`url` and
     * `assetUrl` are null); read only through links that expire. An app's own private files (with `appId`, no
     * proof) are opened only by the business's admins ({@link asset.linkAdmin}, logged) and by that app's server
     * side; no list shows a private asset unless asked.
     */
    access?: 'public' | 'private';
    /**
     * Address of the asset's current **file**. Versioned: it changes when the file is replaced (the old one moves
     * to `versions[]`). For static content, use `assetUrl` instead.
     */
    url: string;
    /**
     * The **asset's** own address: `https://cdn.smartlinks.app/sites/{collectionId}/a/{assetId}`.
     *
     * It's the address of the asset (the named thing, e.g. "Hero image"), not of one file. It always serves the
     * asset's current file: replace the file and everything using `assetUrl` shows the new one, with no redeploy
     * and no extra API call (the CDN copy is cleared; browsers re-check within a minute). Deleting the asset takes
     * the address down; restoring it brings it back.
     *
     * Use it in static content: a built site's HTML and CSS, emails, banners. Product and collection images are
     * different: they are references in the record (`AssetRef`), and a new image is a record change.
     *
     * `null` for an outside link, and for an asset made before asset addresses existed until it's given one
     * ({@link asset.ensureAssetUrl}).
     */
    assetUrl: string | null;
    /**
     * CDN URL of the WebP thumbnail (max 512px longest edge, no crop).
     * Always .webp — null until thumbnail generation has run.
     */
    thumbnail: string | null;
    /** Original filename */
    name: string;
    /** Filename without extension */
    cleanName: string | null;
    /** Broad asset classification */
    assetType: 'Image' | 'Video' | 'Audio' | 'Document';
    /** File extension, e.g. 'jpg' */
    fileType: string | null;
    /** Alias for fileType (compat) */
    type: string | null;
    /** MIME type, e.g. 'image/jpeg' */
    mimeType: string | null;
    /** Alias for mimeType (compat) */
    contentType: string | null;
    /** File size in bytes */
    size: number | null;
    /** Width in pixels (images only) */
    width: number | null;
    /** Height in pixels (images only) */
    height: number | null;
    /** SHA-256 of file content */
    hash: string | null;
    /** Arbitrary string labels for filtering */
    labels: string[];
    /**
     * One line that says what the file shows, written or accepted by a person: the default alt text for a
     * picture. `null` when it has none. Set it with {@link asset.updateAdmin}; accept a suggested one with
     * {@link asset.decideSuggestions}. Left out by an API that does not have descriptions yet.
     */
    description?: string | null;
    /**
     * Tags and a description an AI model suggested and nobody has accepted or dismissed yet; `null` when nothing
     * waits. **Admin answers only**: a public answer never has it. Suggested tags are not in `labels` until
     * accepted, so tag filters and share rules ignore them; the library search (`q`) does find them.
     */
    suggested?: AssetSuggestions | null;
    metadata: Record<string, any>;
    /** Previous file versions, populated by replace */
    versions: AssetVersion[];
    /** Firebase UID of admin uploader */
    uploadedBy: string | null;
    /** Contact ID for public/token uploads */
    uploaderContactId: string | null;
    /** Upload token used for public uploads */
    uploadTokenId: string | null;
    uploaderIp: string | null;
    /** `temporary` files are removed at `expiresAt` and stay out of asset lists. Default `permanent`. */
    retention?: 'permanent' | 'temporary';
    /** When a temporary file goes. */
    expiresAt?: string | null;
    /** Where it came from: uploaded, fetched from an address, extracted from another file, or made by something. */
    origin?: 'upload' | 'fetched' | 'derived' | 'generated';
    /** What it is a copy or extract of (an address key, or `<fileId>:<variant>:<version>`). */
    sourceKey?: string | null;
    /** The file this was extracted from. */
    derivedFromId?: string | null;
    /** How it was extracted: `text`, `markdown`, `ocr`, `json`. */
    variant?: string | null;
    status: 'active' | 'pending_review' | 'deleted';
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    /**
     * @deprecated Use `thumbnail` instead. Legacy multi-size thumbnail map.
     */
    thumbnails?: {
        x100?: string;
        x200?: string;
        x512?: string;
        [key: string]: string | undefined;
    };
}
export type AssetResponse = Asset;
export interface UploadAssetOptions {
    /** The file to upload (from input[type="file"] or drag-drop) */
    file: File;
    /** Where to attach the asset */
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
    /** Optional: Custom filename (defaults to file.name) */
    name?: string;
    /** Optional: Custom metadata to store with the asset */
    metadata?: Record<string, any>;
    /** Optional: Progress callback (0-100) */
    onProgress?: (percent: number) => void;
    /** Optional: App ID for scoping to a specific microapp */
    appId?: string;
    /** Optional: Upload via admin route instead of public */
    admin?: boolean;
    /**
     * Keep the file private: no lasting address, never in a list, read only through links that expire. With
     * `admin` and `appId` on a collection scope it's one of that app's own files, e.g. what the Shop sells as a
     * download. Answered with `access: 'private'` and `url: null`.
     */
    private?: boolean;
    /** Optional: Abort the in-flight upload (browser fetch/XHR only) */
    signal?: AbortSignal;
}
/**
 * Options for uploading an asset from a URL.
 * The server will fetch the file from the URL and store it in your CDN.
 */
export interface UploadFromUrlOptions {
    /** The URL of the file to fetch and upload */
    url: string;
    /** Where to attach the asset */
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
    /** Optional: Storage folder ('images', 'videos', 'documents') */
    folder?: 'images' | 'videos' | 'documents';
    /** Optional: Custom metadata to store with the asset */
    metadata?: Record<string, any>;
    /** Optional: App ID for scoping to a specific microapp */
    appId?: string;
    /** Optional: Upload via admin route instead of public */
    admin?: boolean;
}
export interface ListAssetsOptions {
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
    /** Filter by app ID */
    appId?: string;
    /** Filter by MIME type prefix (e.g., 'image/', 'video/') */
    mimeTypePrefix?: string;
    /** Pagination */
    limit?: number;
    offset?: number;
}
export interface GetAssetOptions {
    assetId: string;
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
}
export interface RemoveAssetOptions {
    assetId: string;
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
}
export interface AdminListAssetsOptions {
    collectionId: string;
    productId?: string;
    proofId?: string;
    appId?: string;
    assetType?: 'Image' | 'Video' | 'Audio' | 'Document';
    /** Comma-separated label filter (any match) */
    labels?: string;
    /**
     * Free text, searched on the server over the whole library: every word must be in the file's name, a tag,
     * its description, or a suggested tag or description. An API that does not search yet ignores it.
     */
    q?: string;
    sort?: 'createdAt' | 'name' | 'size' | 'assetType';
    order?: 'asc' | 'desc';
    limit?: number;
    offset?: number;
    /**
     * Also list files that are normally left out: `temporary` (not kept yet) and `derived` (text, Markdown or fields
     * extracted from another file). Lists show only what people put there unless asked.
     */
    include?: Array<'temporary' | 'derived'>;
}
export interface AdminListAssetsResponse {
    data: Asset[];
    total: number;
    limit: number;
    offset: number;
}
export interface UpdateAssetOptions {
    collectionId: string;
    assetId: string;
    name?: string;
    appId?: string;
    labels?: string[];
    /**
     * The file's description (a picture's default alt text), in a person's own words: one line, at most 500
     * characters. `''` clears it. Saving one deals with a suggested description: it is no longer offered.
     */
    description?: string;
    metadata?: Record<string, any>;
    /** Manually override the thumbnail URL */
    thumbnail?: string;
}
export interface ReplaceAssetFileOptions {
    collectionId: string;
    assetId: string;
    file: File;
    onProgress?: (percent: number) => void;
}
export interface DeleteAssetOptions {
    collectionId: string;
    assetId: string;
    /** Days before the file is purged from CDN (default 30) */
    graceDays?: number;
}
export interface BulkDeleteAssetsOptions {
    collectionId: string;
    assetIds: string[];
    graceDays?: number;
}
/**
 * Collection-scoped app config policy used by `requestUploadToken`.
 *
 * Important: this policy is read from `sites/{collectionId}/apps/{appId}`
 * (collection app config), not from global `apps/{appId}` config.
 */
export interface UploadPolicyConfig {
    enabled: boolean;
    requireLevel?: 'anonymous' | 'contact' | 'owner';
    allowedMimeTypes?: string[];
    maxFileSizeBytes?: number;
    reviewRequired?: boolean;
    tokenTtlSeconds?: number;
    maxUsesPerToken?: number;
}
export interface RequestUploadTokenOptions {
    collectionId: string;
    /**
     * App ID whose collection-scoped config provides `uploadPolicy`.
     * Resolved from `sites/{collectionId}/apps/{appId}`.
     */
    appId: string;
    /** Required when the app policy requireLevel is 'contact' */
    contactId?: string;
    productId?: string;
    proofId?: string;
}
export interface UploadTokenPolicy {
    requireLevel: 'anonymous' | 'contact' | 'owner';
    allowedMimeTypes: string[];
    maxFileSizeBytes: number;
    /** When true, asset is created with status 'pending_review' */
    reviewRequired: boolean;
    productId: string | null;
    proofId: string | null;
}
export interface UploadTokenResponse {
    /** Pass as the X-Upload-Token header when uploading */
    tokenId: string;
    expiresAt: string;
    policy: UploadTokenPolicy;
}
export interface PublicTokenUploadOptions {
    collectionId: string;
    /** Token ID returned by requestUploadToken */
    tokenId: string;
    file: File;
    name?: string;
    metadata?: Record<string, any>;
    onProgress?: (percent: number) => void;
}
/**
 * Options for opening a resumable upload. Mirrors {@link UploadAssetOptions}
 * but the transfer is chunked directly to storage and can be paused/resumed,
 * including after a page reload or app restart.
 */
export interface CreateResumableUploadOptions {
    file: File;
    scope: {
        type: 'collection';
        collectionId: string;
    } | {
        type: 'product';
        collectionId: string;
        productId: string;
    } | {
        type: 'proof';
        collectionId: string;
        productId: string;
        proofId: string;
    };
    name?: string;
    metadata?: Record<string, any>;
    appId?: string;
    /** Upload via admin route (default) or, when set, the public token route. */
    admin?: boolean;
    /** Keep the file private (see {@link UploadAssetOptions.private}). Not with `replaceAssetId`. */
    private?: boolean;
    /**
     * Upload token id (from {@link requestUploadToken}) for public/unauthenticated
     * uploads. When provided, the public resumable route is used.
     */
    token?: string;
    /**
     * Replace this asset's file instead of creating a new asset (admin). The id and `assetUrl` stay the same,
     * so everything using `assetUrl` shows the new file; the previous file goes into `versions[]`. Any size —
     * use this to replace a large video.
     */
    replaceAssetId?: string;
}
export interface ResumableStartOptions {
    /** Progress callback (0-100), driven by bytes confirmed by storage. */
    onProgress?: (percent: number) => void;
    /** Abort the in-flight transfer. */
    signal?: AbortSignal;
}
/**
 * A handle to a resumable upload. `id` is durable — persist it (e.g. in
 * IndexedDB) alongside a reference to the file and pass it to
 * {@link asset.resumeUpload} after a reload to continue mid-file.
 */
export interface ResumableUploadHandle {
    /** Durable, persistable upload id (survives reload/app restart). */
    readonly id: string;
    /** Total bytes of the file being uploaded. */
    readonly size: number;
    /** Begin (or continue) uploading, resuming from the storage offset. */
    start(options?: ResumableStartOptions): Promise<Asset>;
    /** Pause after the current chunk. */
    pause(): void;
    /** Resume a paused transfer. */
    resume(options?: ResumableStartOptions): Promise<Asset>;
}
/**
 * A link to a private asset's files: `url` (the file), `thumbnail` and `poster` when it has them, working until
 * `expiresAt`. For a public asset: its lasting address and `permanent: true`.
 */
export interface AssetLink {
    url: string;
    thumbnail?: string;
    poster?: string;
    expiresAt?: string;
    permanent?: boolean;
}
/**
 * What an AI model suggested for a file and nobody has dealt with yet. On {@link Asset.suggested}, in admin
 * answers only.
 */
export interface AssetSuggestions {
    /** Suggested tags, not yet in `labels`. */
    tags: string[];
    /** A suggested one-line description. Left out when none waits, or the file has a person's own. */
    description?: string;
    /** When the file was looked at (ISO date). */
    at: string | null;
}
/** Which suggestions a decision is about: some tags by name or `'all'` of them, and the description. */
export interface AssetSuggestionChoice {
    tags?: string[] | 'all';
    description?: true;
}
/**
 * Accept or dismiss a file's suggestions ({@link asset.decideSuggestions}). Accepted tags join `labels`; an
 * accepted description becomes `description`. A dismissed tag is not suggested for that file again.
 */
export interface DecideSuggestionsInput {
    accept?: AssetSuggestionChoice;
    dismiss?: AssetSuggestionChoice;
}
/** The Media library's settings a business may change. */
export interface MediaLibrarySettings {
    /** Whether new library pictures get suggested tags and a description. On unless switched off. */
    suggestions: boolean;
    /** The language suggestions are written in (`'de'`, `'pt-BR'`); `null` = the language of the tags already used. */
    language: string | null;
}
/** A run over the pictures never looked at ({@link asset.library.suggest}). */
export interface MediaLibraryRun {
    state: 'running' | 'done' | 'stopped';
    /** How many pictures the run was asked to look at. */
    asked: number;
    /** Pictures that got suggestions. Looked at so far = `done + failed`. */
    done: number;
    /** Pictures that could not be read. */
    failed: number;
    startedAt: string;
    endedAt?: string;
    /** Why it ended. `allowance`: the business's AI allowance ran out. */
    reason?: 'finished' | 'nothing_left' | 'stopped' | 'switched_off' | 'allowance';
    /** The most the run can cost, in US dollars. */
    maxUsd: number;
}
/** The Media library's suggestion settings, what waits, and the run under way or the last one. */
export interface MediaLibraryStatus {
    settings: MediaLibrarySettings;
    counts: {
        /** Public library pictures. */
        pictures: number;
        /** Never looked at: what a run would cover. */
        waiting: number;
        /** Have suggestions nobody has dealt with. */
        toReview: number;
    };
    run: MediaLibraryRun | null;
    estimate: {
        /** About what one picture costs, in US dollars, from the business's AI allowance. */
        usdPerPicture: number;
        /** The most pictures one run looks at. */
        maxPerRun: number;
    };
}
/** Where the sized addresses point. Without it: the API the SDK was set up with, or the standard one. */
export interface SizedUrlOptions {
    /** The API root, ending `/api/v1`. */
    apiBase?: string | null;
}
