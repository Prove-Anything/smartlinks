import type { ListOptions, OrderBy } from "./list.js";
/** Where a short link goes. Things in SmartLinks are kept as what they are, so the link follows them. */
export type ShortLinkTarget = 
/** Any http(s) web address. Checked with Google Web Risk; unsafe addresses are refused. */
{
    kind: "url";
    url: string;
}
/** The business's front page in its portal. */
 | {
    kind: "collection";
}
/** A product's page. The product's own "Where this scans to" still applies. */
 | {
    kind: "product";
    productId: string;
}
/** One item's page. */
 | {
    kind: "item";
    productId: string;
    proofId: string;
}
/** Any page under the business's portal address, e.g. `/p/<collectionId>/apps/shop`. */
 | {
    kind: "page";
    path: string;
};
/** UTM fields added to a web-address target when the link is opened (ones already in the address win). */
export interface ShortLinkUtm {
    source?: string;
    medium?: string;
    campaign?: string;
    term?: string;
    content?: string;
}
export interface ShortLink {
    id: string;
    /** The short domain: `prv.bz`, `gtin.app` or the business's own. */
    host: string;
    /** Case-sensitive. Never changes, and never given out again after the link is deleted. */
    code: string;
    /** The full short address, e.g. `https://prv.bz/Ab3x9Kq`. Add `?q` for a QR code, `?n` for an NFC tag. */
    shortUrl: string;
    name: string | null;
    /** Groups links for reporting ("Spring 2027"). */
    campaign: string | null;
    target: ShortLinkTarget;
    /** The web address, for a `url` target; otherwise null. */
    url: string | null;
    utm: ShortLinkUtm;
    /** For a `url` target: `{p1}` and `{p2}` in it are filled from extra path parts (prv.bz/code/p1/p2). */
    allowParams: boolean;
    /** `blocked`: switched off by SmartLinks (abuse or an unsafe address). Only support can switch it back on. */
    status: "active" | "paused" | "blocked";
    /** After this, the link goes to `afterEndUrl`, or shows "This link has ended". */
    endsAt: string | null;
    afterEndUrl: string | null;
    /** Web Risk's answer for its web address: `unchecked` until Google could be asked. */
    safety: "ok" | "unsafe" | "unchecked";
    /** Opens by people (link previews and bots aren't counted). */
    opensTotal: number;
    lastOpenedAt: string | null;
    /** Moved from the old prv.bz (answers at prv.bz/a/<code>). */
    moved: boolean;
    /** For a moved link, the days whose counts came from the old prv.bz: totals only, no country or device. */
    importedDays?: {
        from: string;
        to: string;
    };
    createdAt: string;
    updatedAt: string;
}
export interface ShortLinkInput {
    target: ShortLinkTarget;
    /** Which short domain (see `shortLinks.admin.domains`). Default: the platform's default, prv.bz. */
    host?: string;
    /** A code of your own: 3–64 letters, numbers, - and _. Left out: 7 random characters. */
    code?: string;
    name?: string;
    campaign?: string;
    utm?: ShortLinkUtm;
    allowParams?: boolean;
    endsAt?: string | null;
    afterEndUrl?: string | null;
}
/** What can change. The code and domain can't: printed codes must keep working. */
export interface ShortLinkUpdateInput {
    target?: ShortLinkTarget;
    name?: string | null;
    campaign?: string | null;
    utm?: ShortLinkUtm;
    allowParams?: boolean;
    status?: "active" | "paused";
    endsAt?: string | null;
    afterEndUrl?: string | null;
}
export interface ShortLinkListOptions extends ListOptions {
    /** Matches name, code, campaign or web address. */
    q?: string;
    host?: string;
    campaign?: string;
    status?: "active" | "paused" | "blocked";
    /**
     * Newest first unless you say: `orderBy: [{ opens: 'desc' }]` is most opened first. One key, and only
     * `desc`: the list has no oldest-first or least-opened order.
     */
    orderBy?: OrderBy<"createdAt" | "opens">;
}
export interface ShortDomain {
    host: string;
    /** `platform`: one of SmartLinks' (prv.bz, gtin.app). `business`: the business's own. */
    kind: "platform" | "business";
    /** New links go here unless you pick another. */
    isDefault: boolean;
    /** Answering requests. A domain being switched on can already take links. */
    active: boolean;
    /** Takes new links (some domains only carry moved ones). */
    takesLinks: boolean;
    /** Whether a link on it can have a code you choose: only on the business's own domains. On the others the code is random. */
    choosesNames: boolean;
}
export interface ShortLinkCodeCheck {
    host: string;
    code: string;
    available: boolean;
    /** Why not: `shape` (letters, numbers, - and _, 3–64), `reserved` (kept for SmartLinks), `taken`. */
    reason: "shape" | "reserved" | "taken" | null;
}
/** How to break opens down. `day` comes with QR / NFC counts and unique visitors. */
export type ShortLinkOpensBy = "day" | "country" | "region" | "city" | "device" | "os" | "browser" | "channel" | "referrer" | "language";
export interface ShortLinkOpensOptions {
    by?: ShortLinkOpensBy;
    /** YYYY-MM-DD. Default: `days` before `to`. */
    from?: string;
    /** YYYY-MM-DD. Default: today. */
    to?: string;
    /** Default 30, at most 730. */
    days?: number;
    /** For a breakdown: how many rows (default 50). */
    limit?: number;
}
export interface ShortLinkOpensDay {
    day: string;
    opens: number;
    qrOpens: number;
    nfcOpens: number;
    /** Filled overnight; null for today and for days moved from the old prv.bz. */
    uniqueVisitors: number | null;
}
export interface ShortLinkOpensRow {
    /** The country code, city, device (`mobile` / `tablet` / `desktop`), channel (`qr` / `nfc` / `link`)… null = unknown. */
    key: string | null;
    opens: number;
    uniqueVisitors: number;
}
export interface ShortLinkOpens<T = ShortLinkOpensDay | ShortLinkOpensRow> {
    by: ShortLinkOpensBy;
    from: string;
    to: string;
    items: T[];
}
