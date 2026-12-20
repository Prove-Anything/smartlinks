/** Paging for a company list: how many, and the `nextCursor` from the page before. */
export interface CompanyPageOptions {
    /** How many to return (50 unless you say). */
    limit?: number;
    /** A `nextCursor` from the previous page. */
    cursor?: string;
}
/** One page of a company list. `nextCursor` is null on the last page. */
export interface CompanyPage<T> {
    items: T[];
    nextCursor: string | null;
    count?: number;
}
/** What you write to make a company; an update takes any part of it. */
export interface CompanyInput {
    /** What the business calls them. Up to 200 characters. */
    name: string;
    /**
     * Their email domains ("acme.com"), 20 at most. A domain belongs to one company (`DOMAIN_TAKEN`
     * otherwise), and a public mail provider (gmail.com) is refused (`FREE_MAIL_DOMAIN`). Contacts with
     * an address at one of these and no company yet are linked to it, unless the collection turned that off.
     * On an update this replaces the whole list.
     */
    domains?: string[];
    /** The member of staff who looks after them: a user id, or null for nobody. */
    assignedTo?: string | null;
    tags?: string[];
    /** Their id in other systems, by system: `{ xero: 'C-1042' }`. Text or numbers. */
    externalIds?: Record<string, string | number>;
    /** Your own fields. */
    customFields?: Record<string, any>;
    notes?: string | null;
}
/** A company: a business, school, club or public body the business deals with. Admin only. */
export interface Company {
    id: string;
    name: string;
    /** Their email domains, in the order they were added. */
    domains: string[];
    assignedTo: string | null;
    tags: string[];
    externalIds: Record<string, string | number>;
    /** A company folded into another by `companies.admin.merge` carries `mergedInto` here. */
    customFields: Record<string, any>;
    notes: string | null;
    /** How many contacts are at the company today. */
    people?: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}
/**
 * What `companies.admin.create` and `companies.admin.update` answer: the company, and how many contacts were linked
 * to it just now because their email is at one of its domains.
 */
export interface CompanySaved extends Company {
    linked: number;
}
/** The filters `companies.admin.list` takes beside `limit` and `cursor`. */
export interface CompanyListOptions extends CompanyPageOptions {
    /** Part of the name, or of one of its domains. */
    q?: string;
    /** Only companies with this tag. */
    tag?: string;
    /** Only companies this member of staff looks after (a user id). */
    assignedTo?: string;
    /** The company that owns this email domain (or the domain of this address): none or one. */
    domain?: string;
}
/**
 * How a link between a person and a company came about: "staff" (someone added them), "domain" (their
 * email is at one of the company's domains), "suggestion" (an accepted suggestion), or `app:<appId>`
 * (an app's server function).
 */
export type CompanyLinkSource = "staff" | "domain" | "suggestion" | (string & {});
/** One person at one company. A person can be at several; one of them is their primary company. */
export interface CompanyContact {
    companyId: string;
    contactId: string;
    /** What they do there, in your words ("Buyer", "Accounts"). */
    role: string | null;
    /** Their primary company: the one their contact shows as `companyId`. One per person. */
    isPrimary: boolean;
    /** May see the company's own orders and records on a trade site, not only their own. Not enforced yet. */
    canSeeCompany: boolean;
    source: CompanyLinkSource;
    createdAt: string;
    updatedAt: string;
    /** When they left. A link that has ended is kept, so the history still reads right. */
    endedAt: string | null;
}
/** A person at a company, with enough of the contact to show them (`companies.contacts.admin.list`). */
export interface CompanyPerson extends CompanyContact {
    contact?: {
        contactId: string;
        name: string | null;
        firstName: string | null;
        lastName: string | null;
        displayName: string | null;
        email: string | null;
        phone: string | null;
    };
}
/** One of a person's companies, with the company's name (`contacts.admin.listCompanies`). */
export interface ContactCompany extends CompanyContact {
    company?: Pick<Company, "id" | "name">;
}
/** What you write to put a person at a company. */
export interface CompanyContactInput {
    contactId: string;
    role?: string | null;
    /** Make this their primary company. Their first company is primary without asking. */
    isPrimary?: boolean;
    canSeeCompany?: boolean;
}
/** What you can change on a link. `ended: true` when they have left; `false` brings them back. */
export interface CompanyContactUpdate {
    role?: string | null;
    isPrimary?: boolean;
    canSeeCompany?: boolean;
    ended?: boolean;
}
/**
 * A group of contacts with no company that look like one company (`companies.suggestions.admin.list`): by
 * work email domain first, then by the company name they typed.
 */
export interface CompanySuggestion {
    /** Pass this back to `companies.suggestions.admin.accept`: "domain:acme.com" or "name:acme ltd". */
    key: string;
    kind: "domain" | "name";
    /** The email domain, when `kind` is "domain". */
    domain?: string;
    /** The name the company would get: the owning company's, the one most of them typed, or one made from the domain. */
    name: string;
    /** How many contacts are in the group. */
    people: number;
    /** Up to three of their names. */
    sample: string[];
    /** Set when the domain already belongs to a company: accepting adds the people to it. */
    company?: Pick<Company, "id" | "name">;
}
/** One suggestion to accept: its `key`, a `name` to call it something else, or the `companyId` to put the group in. */
export interface CompanySuggestionChoice {
    key: string;
    name?: string;
    companyId?: string;
}
/** What became of one accepted suggestion. One that could not be done carries `error`, and the rest still go ahead. */
export interface CompanySuggestionOutcome {
    key: string | null;
    companyId?: string;
    name?: string;
    /** True when a new company was made; false when the people were added to one that existed. */
    created?: boolean;
    /** How many contacts were linked. */
    linked?: number;
    error?: {
        code: string;
        message: string;
        details?: Record<string, any>;
    };
}
/** What `companies.admin.merge` answers. */
export interface CompanyMergeResult {
    /** The company that was kept. */
    companyId: string;
    /** The company that was folded into it, now deleted. */
    mergedFrom: string;
    /**
     * How much moved across to the kept company. `facts`: the orders, conversations, cases, threads,
     * bookings, subscriptions and app records that pointed at the other one.
     */
    moved: {
        domains: number;
        people: number;
        facts: number;
    };
    /** The kept company as it now is. */
    company: Company;
}
/**
 * `ctx.sl.companies` in an app's server function (`sl:companies:read` / `sl:companies:write`, and
 * `authority: 'collection'`). The same companies as `companies.*`, without the collection: the function
 * runs in one. A function can't delete or merge companies: those stay with a person in an admin screen.
 */
export interface CompaniesApi {
    list(params?: Omit<CompanyListOptions, "orderBy">): Promise<{
        items: Company[];
        nextCursor: string | null;
    }>;
    /** One company, or null when there is none. */
    get(companyId: string): Promise<Company | null>;
    /** The company that owns an email domain (or the domain of an address), or null. */
    byDomain(domain: string): Promise<Company | null>;
    /** The companies a person is at, their primary one first. */
    forContact(contactId: string, opts?: {
        includeEnded?: boolean;
    }): Promise<{
        items: ContactCompany[];
        nextCursor: null;
    }>;
    create(input: CompanyInput): Promise<CompanySaved>;
    /** The company as it now is, or null when there is none. */
    update(companyId: string, patch: Partial<CompanyInput>): Promise<CompanySaved | null>;
    contacts: {
        /** The people at a company, or null when there is no such company. */
        list(companyId: string, params?: {
            limit?: number;
            cursor?: string;
            includeEnded?: boolean;
        }): Promise<{
            items: CompanyPerson[];
            nextCursor: string | null;
        } | null>;
        /** Put a contact at a company. The link's `source` is `app:<your app id>`. */
        add(companyId: string, input: CompanyContactInput): Promise<CompanyContact>;
        /** The link as it now is, or null when they were never at this company. */
        update(companyId: string, contactId: string, patch: CompanyContactUpdate): Promise<CompanyContact | null>;
        /** True when a link was taken away. For someone who has left, `update(…, { ended: true })` keeps the history. */
        remove(companyId: string, contactId: string): Promise<boolean>;
    };
}
