import type { ListOptions, ListResult, OrderBy } from './list.js';
/** How a price is delivered: shipped, or delivered when paid. */
export type ShopDelivery = 'physical' | 'digital';
/**
 * How a digital price is delivered:
 * - `proof`     a proof of ownership minted for the buyer (needs a signed-in buyer)
 * - `download`  files the buyer gets: the selling app's own private files, uploaded for it
 *               (`asset.upload({ scope: { type: 'collection', collectionId }, admin: true, appId: 'shop', private: true, file })`).
 *               A picture on the product can't be sold (NOT_A_SHOP_FILE). A buyer gets a link that works for 15 minutes.
 * - `access`    membership of a user group (needs a signed-in buyer)
 * - `app`       an app delivers it on `order.paid` and marks the line delivered
 */
export type ShopDigitalKind = 'proof' | 'download' | 'access' | 'app';
export type ShopDeliveryConfig = {
    kind: 'proof';
    productId?: string;
} | {
    kind: 'download';
    assetIds: string[];
    maxDownloads?: number;
} | {
    kind: 'access';
    userGroupId: string;
} | {
    kind: 'app';
    appId: string;
};
/** Posted goods' deliveryConfig: the weight in grams, for delivery charged by weight (`ShopShippingRate.bands`). */
export interface ShopPostedConfig {
    weight?: number;
}
/** One price: a product (or variant) for sale in one currency. For sale = has an active price. */
export interface ShopPrice {
    id: string;
    collectionId: string;
    productId: string;
    variantId: string | null;
    /** The app that put it on sale ('shop' unless another app did). SmartLinks' fee follows it. */
    appId: string;
    currency: string;
    /** Minor units, VAT included. */
    amount: number;
    /** A "was" price to show crossed out. */
    compareAtAmount: number | null;
    delivery: ShopDelivery;
    /** Digital: how it's delivered. Posted: `{}`, or `{ weight }` (read it as `ShopPostedConfig`). */
    deliveryConfig: ShopDeliveryConfig | Record<string, never>;
    /** Sell only what stock says is available; it's held while the buyer pays. */
    trackStock: boolean;
    active: boolean;
    sort: number;
    /** `options` (a product sold in options), `lowStockAt` (its own low-stock level), and anything else you keep. */
    metadata: ShopPriceMetadata;
    createdAt: string;
    updatedAt: string;
}
export interface ShopPriceInput {
    productId: string;
    variantId?: string | null;
    /** The app putting it on sale. Must be installed in the collection; 'shop' by default. */
    appId?: string;
    /** Defaults to the shop's currency. */
    currency?: string;
    amount: number;
    compareAtAmount?: number | null;
    delivery?: ShopDelivery;
    /** Digital: how it's delivered (required). Posted: optional `{ weight }` in grams; `{}` takes it off. */
    deliveryConfig?: ShopDeliveryConfig | ShopPostedConfig;
    trackStock?: boolean;
    active?: boolean;
    sort?: number;
    metadata?: ShopPriceMetadata;
}
export type ShopPriceUpdate = Partial<Omit<ShopPriceInput, 'productId' | 'variantId' | 'currency'>>;
/** `shop.admin.listPrices` options: the filters, plus `limit` and `cursor`. */
export interface ShopPriceListOptions extends ListOptions {
    productId?: string;
    currency?: string;
    active?: boolean;
    appId?: string;
}
export interface ShopShippingRate {
    id: string;
    label: string;
    /** Minor units: the charge (for the first item, with `perItem`). Not used with `bands`. */
    amount: number;
    /** "2-3 working days" */
    days?: string;
    /** Added for each posted item after the first ("£3.95, then £1 for each extra item"). */
    perItem?: number;
    /**
     * Charged by the parcel's weight instead: the first band it fits (`upTo` grams). Heavier than the last band and
     * the option isn't offered (`TOO_HEAVY`). Weight = each posted item's `weight` × how many; none counts as 0.
     */
    bands?: ShopWeightBand[];
}
export interface ShopWeightBand {
    /** Grams. */
    upTo: number;
    /** Minor units. */
    amount: number;
}
/**
 * Delivery outside the UK: a zone's countries (two-letter codes, or `['*']` for everywhere else) with its own
 * options and free delivery. The UK's options are `shipping.rates`.
 */
export interface ShopShippingZone {
    id: string;
    name: string;
    countries: string[];
    rates: ShopShippingRate[];
    freeOver: number | null;
}
/** The delivery chosen on an order: the option, with where it goes (and the zone's name when abroad). */
export interface ShopShippingChoice extends ShopShippingRate {
    country?: string;
    zone?: string;
    free?: boolean;
}
/** The shop's settings (admin). Nothing here is secret; SmartLinks' own Stripe keys are server-side. */
export interface ShopSettings {
    currency: string;
    /** The app whose flows run on order events (emails, staff alerts). */
    appId: string;
    /** Shown to buyers before they pay (UK law: name, address, a way to get in touch). */
    seller: {
        name?: string;
        address?: string;
        email?: string;
        phone?: string;
        vatNumber?: string;
    };
    vat: {
        registered: boolean;
        rate: number;
    };
    shipping: {
        rates: ShopShippingRate[];
        /** Free delivery from this subtotal (minor units). */
        freeOver: number | null;
        /** Offer collection in person. */
        collection: {
            label: string;
        } | null;
        /** Delivery abroad, zone by zone (none: the UK only). Saved with the rest of `shipping`. */
        zones?: ShopShippingZone[];
    };
    policies: {
        returns?: string;
        terms?: string;
        privacy?: string;
    };
    /** Set by connecting Stripe (`shop.admin.connect`), never directly. */
    stripe: {
        accountId: string | null;
    };
    /** Where shop stock is held (any container with stock when not set). */
    stockContainerId: string | null;
    /**
     * Low-stock alerts: when a sale leaves `at` or fewer of a product, the team is told (a `stock.low` event; the
     * Shop's email pack emails them). A price's `metadata.lowStockAt` overrides it. `at: null` = no alerts.
     */
    stockAlerts: {
        at: number | null;
    };
    /**
     * Buyers can ask to return posted goods from their order page for `days` after they were sent (default 30);
     * 0 = not from the page (the shop takes returns another way).
     */
    returns: {
        days: number;
    };
    checkout: {
        /** Where Stripe sends the buyer after paying; `?session_id=` is added. */
        successUrl: string | null;
        cancelUrl: string | null;
        /** How long stock is held for an unpaid checkout: 30 to 1440 minutes. */
        expiresMinutes: number;
        /** Other hosts the checkout may return to (beyond smartlinks.app, smartlinks.host and the pages above). */
        allowedHosts: string[];
    };
    digital: {
        euBuyers: boolean;
    };
    /** The product facet whose values are the shop's categories ('category' unless changed; null = none). */
    browse: {
        categories: string | null;
    };
    /**
     * `checkout`: one "Finish your order" email (an `order.checkout_reminder` event; the Shop's email pack sends it)
     * to a buyer who ticked the box (`ShopCheckoutInput.remind`) and didn't finish, an hour after the checkout ran
     * out. Off by default.
     */
    reminders: {
        checkout: boolean;
    };
    /**
     * The product feed's links (`shop.feedUrl`): `productUrl`, an https pattern with `{id}` where the product goes,
     * when the shop's product pages are on its own website; null = each product's own SmartLinks page (on the
     * business's address, the page its QR code opens).
     */
    feed: {
        productUrl: string | null;
    };
    /** Record a purchase interaction when an order is paid. */
    interaction: {
        interactionId: string | null;
    };
}
/** What's still needed before the shop can take money. */
export interface ShopReadiness {
    ready: boolean;
    missing: {
        key: string;
        text: string;
    }[];
}
/** GET /shop/settings: the settings, what's missing, and what SmartLinks takes (read-only). */
export interface ShopSettingsView extends ShopSettings {
    readiness: ShopReadiness;
    fee: {
        appId: string;
        bps: number;
        percent: number;
    };
    /**
     * Which marketplaces the plan includes (read-only). Google is part of the Shop; Facebook/Instagram (`meta`) and
     * Pinterest are a paid extra (the `marketplaces` feature), and their feed is empty without it.
     */
    marketplaces: {
        google: boolean;
        meta: boolean;
        pinterest: boolean;
    };
}
/** A settings change: merged into what's stored; shipping rates are replaced as a whole. */
export type ShopSettingsPatch = Partial<Omit<ShopSettings, 'stripe' | 'shipping' | 'checkout' | 'vat' | 'seller' | 'digital' | 'interaction'>> & {
    seller?: Partial<ShopSettings['seller']>;
    vat?: Partial<ShopSettings['vat']>;
    shipping?: Partial<ShopSettings['shipping']>;
    checkout?: Partial<ShopSettings['checkout']>;
    digital?: Partial<ShopSettings['digital']>;
    interaction?: Partial<ShopSettings['interaction']>;
};
export interface ShopConnectStatus {
    connected: boolean;
    chargesEnabled?: boolean;
    detailsSubmitted?: boolean;
    payoutsEnabled?: boolean;
    id?: string;
}
/** What a shop front reads: nothing private. */
export interface ShopPublicConfig {
    currency: string;
    seller: {
        name: string | null;
        address: string | null;
        email: string | null;
        vatNumber?: string;
    };
    vat: {
        registered: boolean;
        rate: number;
    };
    shipping: ShopSettings['shipping'];
    policies: ShopSettings['policies'];
    returns: ShopSettings['returns'];
    digital: {
        euBuyers: boolean;
    };
    browse: ShopSettings['browse'];
    /** Show the basket's "Email me once if I don't finish" box when `checkout` is on. */
    reminders: ShopSettings['reminders'];
    /** false until the shop can take payments. */
    ready: boolean;
}
/** One thing for sale, as a shop front shows it. */
/**
 * One thing a buyer can put in the basket: a product, or one of its options (a size, a colour: one of the
 * product's variants the seller offers, `variantId` + `variantName`). A product sold in options appears once per
 * option, all with the same `productId`; group them by it for a shop front.
 */
export interface ShopProduct {
    priceId: string;
    productId: string;
    variantId: string | null;
    /** The option's name ("Medium"), or null for a product without options. */
    variantName: string | null;
    name: string;
    description: string | null;
    heroImage: any;
    amount: number;
    compareAtAmount: number | null;
    currency: string;
    delivery: ShopDelivery;
    deliveryKind: ShopDigitalKind | null;
    /** A proof or access goes to an account: the buyer must sign in before checking out. */
    needsSignIn: boolean;
    /** How many can be bought now (tracked stock), or null when stock isn't tracked. */
    available: number | null;
    inStock: boolean;
    /** Its categories (keys of `ShopProductList.categories`). */
    categories?: string[];
    /** Posted goods with a weight set: grams, to work out a delivery charged by weight (`shippingCharge`). */
    weight?: number;
}
/** A category in use in the shop (a value of the categories facet), with how many products it has. */
export interface ShopCategory {
    key: string;
    name: string;
    count: number;
}
/** `shop.products` options: the filters, `orderBy`, and `limit` / `cursor`. */
export interface ShopProductsOptions extends ListOptions {
    /** Only these products (a basket's, say). */
    productIds?: string[];
    /** Only products in this category (a `ShopCategory.key`). */
    category?: string;
    /** Words to look for in the name, description, option name or SKU (case and accents ignored). */
    q?: string;
    /**
     * Price (`amount`), newest on sale first (`createdAt: 'desc'`) or `name`, by the first field given. Left out:
     * the seller's own order.
     */
    orderBy?: OrderBy<'amount' | 'createdAt' | 'name'>;
}
/** What `shop.products` answers: a page of products, with the shop's currency and its categories beside it. */
export interface ShopProductList extends ListResult<ShopProduct> {
    currency: string;
    /** The categories in use, in the seller's order; the same whatever the filters. Empty when there are none. */
    categories: ShopCategory[];
}
/** A picture of a product: `thumbnail` for a grid, `url` full size. */
export interface ShopImage {
    url: string;
    thumbnail: string;
    width?: number;
    height?: number;
}
/** `shop.product`: a product's own page. */
export interface ShopProductPage {
    currency: string;
    product: {
        id: string;
        name: string;
        /** Plain text; keep its line breaks. */
        description: string | null;
        /** The main picture first, then the product's other pictures (never a file the shop sells). */
        images: ShopImage[];
    };
    /**
     * What the buyer chooses from: one entry for a product without options; one per option otherwise (the
     * buyer must choose one: checkout refuses the product without it, `OPTION_REQUIRED`).
     */
    options: ShopProduct[];
}
/**
 * What a product's price may say in `metadata` (`shop.admin.setPrice` / `updatePrice`): `options`, the product's
 * variants buyers choose from, in order. An option sells at its own price when it has one (a price set for that
 * variant), else at the product's price; stock is counted per option. `lowStockAt`: its own low-stock level.
 */
export interface ShopPriceMetadata {
    options?: string[];
    lowStockAt?: number;
    [key: string]: any;
}
export interface ShopCheckoutLine {
    productId: string;
    variantId?: string | null;
    quantity?: number;
}
export interface ShopCheckoutInput {
    lines: ShopCheckoutLine[];
    /** Needed for physical items when the shop has several rates (collection is `'collection'`). */
    shippingRateId?: string;
    /**
     * Where it's going: a two-letter country code (the UK when left out). Its zone's options are the ones to pick
     * from, and Stripe only takes an address there. @throws `NOT_DELIVERED_THERE` where the shop doesn't send
     */
    shipTo?: string;
    /** Pre-fills Stripe's form; the order's email comes from the payment. */
    email?: string;
    /** Defaults to the shop's checkout pages. Must be on an allowed host. */
    successUrl?: string;
    cancelUrl?: string;
    /**
     * The buyer's order page on your site (`shop.order`): its link, with the order and its key added, goes in the
     * confirmation email (`{{ order.page }}`). Must be on the site's own addresses, like the return pages.
     */
    orderPageUrl?: string;
    /** Digital items: the buyer agreed to delivery straight away, ending the 14-day right to cancel. Required for them. */
    acceptances?: {
        digitalImmediate?: boolean;
    };
    /** A discount code the buyer typed (one per order; not case-sensitive). Check it first with `shop.checkDiscount`. */
    discountCode?: string;
    /**
     * Only for a free order that is posted (a code left nothing to pay, so Stripe isn't there to ask for the
     * address): `checkDiscount` says `needsAddress`. In the `shipTo` country (the UK by default).
     */
    shippingAddress?: ShopAddress;
    /** A note to the seller ("It's a gift"), up to 500 characters: on the order and in the emails ({{ order.note }}). */
    note?: string;
    /**
     * The buyer ticked "Email me once if I don't finish" (show it when `config.reminders.checkout`). Needs `email`
     * or a signed-in buyer. The email links to `basketUrl` with `restore` and `rkey` added: pass them to
     * `shop.restoreBasket` to fill the basket again.
     */
    remind?: boolean;
    /** Your basket page, for that link. Must be on the site's own addresses, like the return pages. */
    basketUrl?: string;
}
export interface ShopAddress {
    name?: string;
    line1: string;
    line2?: string;
    city: string;
    postal_code: string;
    /** 'GB' (the default) */
    country?: string;
}
export interface ShopCheckoutResult {
    orderId: string;
    /** Send the buyer here (Stripe's hosted checkout). */
    checkoutUrl: string;
    /** The stock is held until then. Null for a free order (already confirmed). */
    expiresAt: string | null;
    total: number;
    /** Taken off the goods by the discount code. */
    discount?: number;
    currency: string;
    /** A code left nothing to pay: the order is already confirmed and `checkoutUrl` is the success page. */
    free?: boolean;
}
/** What `shop.checkDiscount` says a code takes off a basket. Money in minor units. */
export interface ShopDiscountQuote {
    code: string;
    percentOff?: number;
    amountOff?: number;
    freeDelivery: boolean;
    currency: string;
    subtotal: number;
    /** Off the goods. */
    discount: number;
    /** The delivery charge the code waives. */
    delivery: number;
    /** Delivery to pay (with no rate chosen yet: the cheapest rate, as a guide). */
    shipping: number;
    total: number;
    /** Nothing left to pay: the checkout confirms the order without a payment page. */
    free: boolean;
    /** A free order that is posted: send `shippingAddress` with the checkout. */
    needsAddress: boolean;
    lines: {
        productId: string;
        variantId: string | null;
        discount: number;
    }[];
}
/** A discount code, as the seller sees it. Money in minor units. */
export interface ShopDiscountCode {
    id: string;
    /** As the seller wrote it. Buyers can type it in any case. */
    code: string;
    description: string | null;
    /** A percentage off (1–100)… */
    percentOff: number | null;
    /** …or an amount off, in `currency`. */
    amountOff: number | null;
    currency: string | null;
    freeDelivery: boolean;
    /** On the goods the code applies to, before the discount. */
    minSpend: number | null;
    startsAt: string | null;
    endsAt: string | null;
    /** Orders in total. */
    usageLimit: number | null;
    /** One order per buyer (by account, or by email for a guest). */
    oncePerCustomer: boolean;
    /** Only these products; empty = every product. */
    productIds: string[];
    active: boolean;
    /** The seller lets anyone see it: it goes in the product's record, for search engines and AI. */
    showPublicly: boolean;
    createdAt: string;
    updatedAt: string;
    /** Orders that used it (paid, sent, refunded). */
    uses?: number;
    /** Checkouts with it open now (each holds a use until it is paid or runs out). */
    paying?: number;
}
export interface ShopDiscountCodeInput {
    /** 3–40 letters, numbers, - or _. */
    code: string;
    description?: string | null;
    /** Either percentOff or amountOff (or neither, for a free-delivery code). */
    percentOff?: number | null;
    amountOff?: number | null;
    freeDelivery?: boolean;
    minSpend?: number | null;
    startsAt?: string | null;
    endsAt?: string | null;
    usageLimit?: number | null;
    oncePerCustomer?: boolean;
    productIds?: string[];
    active?: boolean;
    /** Let search engines and AI mention it with the products it is for. Off unless set: a code may be meant for one person. */
    showPublicly?: boolean;
}
export type ShopDiscountCodeUpdate = Partial<ShopDiscountCodeInput>;
/** `shop.admin.listDiscounts` options: the filters, plus `limit` and `cursor`. */
export interface ShopDiscountListOptions extends ListOptions {
    active?: boolean;
    /** Part of the code. */
    q?: string;
}
/** The code an order used, as it was when the order was placed. */
export interface ShopOrderDiscount {
    code: string;
    percentOff?: number;
    amountOff?: number;
    freeDelivery: boolean;
    /** Taken off the goods. */
    amount: number;
    /** The delivery charge waived. */
    delivery: number;
}
export type ShopOrderStatus = 'pending-payment' | 'paid' | 'fulfilled' | 'partly-refunded' | 'refunded' | 'expired';
export interface ShopOrderLine {
    id: string;
    productId: string;
    variantId: string | null;
    name: string | null;
    quantity: number;
    unitAmount: number | null;
    lineTotal: number | null;
    /** This line's share of a discount code; the buyer paid `lineTotal - discount`. */
    discount: number;
    delivery: ShopDelivery | null;
    deliveryKind: ShopDigitalKind | null;
    /** Shipped, or delivered. */
    quantityDone: number;
    quantityRefunded: number;
    priceId: string | null;
    appId: string;
    /** Asset ids, for a download line. */
    files?: string[];
    /** Admin only: SmartLinks' fee on this line. */
    fee?: {
        bps: number;
        amount: number;
    };
}
export interface ShopShipment {
    id: string;
    at: string;
    lines: {
        itemId: string;
        quantity: number;
    }[];
    carrier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
}
export interface ShopOrder {
    id: string;
    collectionId: string;
    orderRef: string | null;
    status: ShopOrderStatus;
    source: 'shop';
    contactId: string | null;
    currency: string;
    subtotal: number | null;
    /** Taken off the goods by a discount code (total = subtotal - discount + shipping). */
    discount: number;
    shipping: number | null;
    /** VAT inside the total, for the receipt. */
    tax: number | null;
    total: number | null;
    refunded: number;
    paidAt: string | null;
    expiresAt: string | null;
    createdAt: string;
    updatedAt: string;
    email: string | null;
    shippingChoice: ShopShippingChoice | null;
    shippingAddress: Record<string, any> | null;
    /** The buyer's note to the seller, from the checkout. */
    note?: string | null;
    shipments: ShopShipment[];
    /** The discount code used, if any. */
    discountCode: ShopOrderDiscount | null;
    lines: ShopOrderLine[];
    /** The order page the buyer checked out from (`orderPageUrl`), if one was given. */
    pageUrl: string | null;
    /** The basket page (`basketUrl`), for the checkout reminder. */
    basketUrl?: string | null;
    /** The buyer asked for a reminder if they didn't finish; `remindedAt` once it went. */
    remind?: boolean;
    remindedAt?: string | null;
}
/** What an unfinished checkout held (`shop.restoreBasket`), to put back in the basket. */
export interface ShopRestoredBasket {
    lines: {
        productId: string;
        variantId: string | null;
        quantity: number;
    }[];
    shipTo: string | null;
    discountCode: string | null;
}
/** A note on an order for the team: a buyer's request, a delivery that failed, a payment that didn't match. */
export interface ShopAttention {
    /** CANCEL_REQUESTED, RETURN_REQUESTED, AMOUNT_MISMATCH, STOCK_SHORT, DELIVERY_FAILED, RESTOCK_BY_HAND… */
    code: string;
    text: string;
    at?: string;
    itemId?: string;
    /** A return request: which items and how many. */
    lines?: {
        itemId: string;
        name: string | null;
        quantity: number;
    }[];
    /** The buyer's own words. */
    reason?: string;
    /** Dealt with (`shop.admin.resolveAttention`). */
    resolvedAt?: string;
    resolvedBy?: string;
}
/** What the buyer can ask for on their order page, and what they've asked. */
export interface ShopOrderAftercare {
    /** Nothing has been sent and they haven't already asked. */
    canCancel: boolean;
    /** Something posted can still come back, within the shop's return window. */
    canReturn: boolean;
    /** The last day to ask for a return, or null (nothing sent, or returns not taken from the page). */
    returnUntil: string | null;
    requests: {
        kind: 'cancel' | 'return';
        at: string | null;
        lines?: {
            itemId: string;
            name: string | null;
            quantity: number;
        }[];
        reason?: string;
        resolved: boolean;
    }[];
}
/** The seller's view: payment, refunds, anything that needs a look, and SmartLinks' fee. */
export interface ShopAdminOrder extends ShopOrder {
    /** `provider: 'none'`: a free order (a discount code left nothing to pay). */
    payment: {
        provider: 'stripe';
        sessionId: string;
        paymentIntentId: string | null;
        amount: number;
        currency: string;
    } | {
        provider: 'none';
        reason: 'discount';
        amount: 0;
        currency: string;
    } | null;
    refunds: {
        id: string;
        amount: number;
        at: string;
        lines: {
            itemId: string;
            quantity: number;
        }[];
        shipping?: number;
        restock?: boolean;
        returned?: {
            itemId: string;
            quantity: number;
        }[];
        reason?: string;
        external?: boolean;
    }[];
    /** Notes for the team, oldest first; an index here is what `resolveAttention` takes. */
    attention: ShopAttention[];
    acceptances: {
        digitalImmediate?: boolean;
        at: string;
    } | null;
    paymentRef: string | null;
    fee: {
        amount: number;
    };
    discountCodeId: string | null;
}
/** The buyer's view, with links for bought files once paid. */
export interface ShopBuyerOrder extends ShopOrder {
    downloads: {
        name: string;
        url: string;
    }[];
    /** What they can ask for (cancel, return) and what they've asked. */
    aftercare: ShopOrderAftercare;
    /** The order's key: `shop.order(collectionId, id, key)` opens it without signing in. Keep it in the page's link. */
    key: string;
}
/** `shop.requestChange`: ask the shop to cancel or take something back. */
export interface ShopOrderRequestInput {
    kind: 'cancel' | 'return';
    /** For a return: which sent items and how many (all of them when left out). */
    lines?: {
        itemId: string;
        quantity?: number;
    }[];
    reason?: string;
    /** The order's key, unless the buyer is signed in. */
    key?: string;
}
/**
 * A paid order's receipt (`shop.receipt`, `shop.admin.receipt`). `kind: 'vat'` when the seller is VAT-registered:
 * then it's a VAT invoice (number in sequence, the seller's VAT number, the tax point `paidAt`, the VAT on each line).
 * Money in minor units; amounts include VAT unless named `net`.
 */
export interface ShopReceipt {
    /** The shop's own sequence, shown as 00042. */
    number: string;
    kind: 'vat' | 'receipt';
    orderId: string;
    /** The order number the buyer knows. */
    reference: string;
    issuedAt: string;
    /** When it was paid: the tax point. */
    paidAt: string | null;
    currency: string;
    seller: {
        name: string | null;
        address: string | null;
        email: string | null;
        phone: string | null;
        vatNumber: string | null;
    };
    /** The delivery name and address, or the business details the buyer added (`business: true`). */
    buyer: {
        name: string | null;
        address: string[];
        email: string | null;
        vatNumber: string | null;
        business: boolean;
    };
    /** The VAT rate it was sold at (percent), or null when there's no VAT. */
    vatRate: number | null;
    lines: {
        name: string;
        quantity: number;
        unitAmount: number;
        discount: number;
        total: number;
        vat: number;
        net: number;
    }[];
    delivery: {
        label: string;
        total: number;
        vat: number;
        net: number;
    } | null;
    discountCode: string | null;
    totals: {
        net: number;
        vat: number;
        total: number;
    };
    /** 'card', or 'nothing to pay' when a discount made it free. */
    paidWith: string;
    refunded: number;
    refunds: {
        at: string | null;
        amount: number;
    }[];
}
/** `shop.setReceiptDetails`: a business buyer's details for a full VAT invoice. */
export interface ShopReceiptDetailsInput {
    name: string;
    /** Lines separated by new lines or commas. */
    address: string;
    vatNumber?: string;
    /** The order's key, unless the buyer is signed in. */
    key?: string;
}
/** `shop.admin.listOrders` options: the filters, plus `limit` and `cursor`. */
export interface ShopOrderListOptions extends ListOptions {
    /** One status or several, comma-separated. Unpaid and expired checkouts are left out unless asked for. */
    status?: string;
    contactId?: string;
    /** Orders that used this discount code. */
    discountCodeId?: string;
    includeExpired?: boolean;
    /**
     * Only orders with something still to post: paid or partly refunded, with a posted line not yet all sent or
     * refunded (the same count as `summary().toSend`).
     */
    toSend?: boolean;
}
/** `shop.admin.exportOrders`: which orders go in the spreadsheet. */
export interface ShopOrderExportOptions {
    /** First day, YYYY-MM-DD (inclusive), on the date paid (UTC). */
    from?: string;
    /** Last day, YYYY-MM-DD (inclusive). */
    to?: string;
    /** One status or several, comma-separated. Default: every paid order (never-paid checkouts left out). */
    status?: string;
}
/** A spreadsheet of shop orders, one row per order (CSV, UTF-8 with a byte order mark for Excel). */
export interface ShopOrderExport {
    /** "shop-orders-2026-12-01-to-2026-12-31.csv" */
    filename: string;
    contentType: 'text/csv';
    csv: string;
    /** Orders in the file. */
    count: number;
    /** More than 20,000 orders: narrow the dates. */
    truncated: boolean;
}
/** One option of an imported product (`shop.admin.importSale`): found by name among the product's variants, else added. */
export interface ShopImportOption {
    /** "Small", "Red / L": the option's name, as the buyer sees it. */
    name: string;
    sku?: string;
    gtin?: string;
    /** Minor units. Left out: the product's price. */
    amount?: number;
    compareAtAmount?: number;
    /** Grams. Left out: the product's weight. */
    weight?: number;
    /** The count to set (not add). Left out: stock not changed. */
    stock?: number;
}
/** One product to put on sale (`shop.admin.importSale`). Give `amount`, or an amount on its options. */
export interface ShopImportItem {
    productId: string;
    /** Minor units. Left out: the cheapest option's. */
    amount?: number;
    /** The "was" price, shown crossed out when it is more than `amount`. */
    compareAtAmount?: number;
    /** Grams, for delivery charged by weight. Left out: kept as it was. */
    weight?: number;
    /** The count to set (not add), when it has no options. Giving any stock turns stock tracking on. */
    stock?: number;
    options?: ShopImportOption[];
}
export interface ShopImportSaleInput {
    /** Left out: the shop's currency. */
    currency?: string;
    /** At most 200. */
    items: ShopImportItem[];
}
export interface ShopImportSaleResult {
    currency: string;
    results: Array<{
        productId: string;
        prices: number;
        optionsAdded: number;
        stock: boolean;
        problems: string[];
    }>;
    counts: {
        products: number;
        prices: number;
        optionsAdded: number;
        failed: number;
    };
}
/** How many of a tracked product are left to sell, and its low-stock level. */
export interface ShopStockLevel {
    priceId: string;
    productId: string;
    variantId: string | null;
    /** Available to sell now (held checkouts excluded), in the shop's stock place when it has one. */
    left: number;
    /** Alert at this many or fewer: the price's own `metadata.lowStockAt`, else the shop's `stockAlerts.at`. */
    level: number | null;
    /** `left <= level`. */
    low: boolean;
    /** Buyers waiting to be told it's back in stock (`shop.notifyWhenBack`). */
    waiting?: number;
}
/** What `shop.notifyWhenBack` says: they'll be told, or it's in stock now (so nothing to wait for). */
export interface ShopNotifyResult {
    waiting?: boolean;
    inStock?: boolean;
}
/** What would make the marketplace listings better (`shop.admin.checkFeed`). */
export interface ShopFeedCheck {
    /** False until the shop can take money: the feed is empty. */
    ready: boolean;
    /** Listings (one per product or option) and the products they come from. */
    count: number;
    products: number;
    /** False when product links are on a SmartLinks address, which the seller can't claim with a marketplace. */
    ownAddress: boolean;
    problems: Array<{
        /**
         * image: no picture · smallImage: under 500 × 500 pixels · wrongBarcode: not a real barcode number · barcode: none ·
         * optionBarcode: the product has one, its option doesn't · description: none · options: no size, colour or material to tell options
         * apart · clothing: lacks a colour, size, who it's for or age group · specs: no highlights or specifications.
         */
        key: 'image' | 'smallImage' | 'wrongBarcode' | 'barcode' | 'optionBarcode' | 'description' | 'options' | 'clothing' | 'specs' | (string & {});
        /** Marketplaces refuse a listing without it. */
        needed: boolean;
        total: number;
        products: Array<{
            id: string;
            name: string;
        }>;
    }>;
}
/** Sales at a glance (`shop.admin.summary`). Money in minor units, in the shop's currency. */
export interface ShopSummary {
    currency: string;
    /** The days counted (both included), by the day paid. */
    from: string;
    to: string;
    /** Paid orders (refunded ones included). */
    orders: number;
    /** What buyers paid: goods and delivery, after discount codes. */
    sales: number;
    refunded: number;
    /** sales - refunded */
    net: number;
    averageOrder: number;
    /** Taken off by discount codes. */
    discounts: number;
    /** Delivery charged. */
    delivery: number;
    /** Items sold, refunded ones taken off. */
    itemsSold: number;
    /** Every day of the range, quiet ones included. */
    byDay: {
        day: string;
        orders: number;
        sales: number;
    }[];
    /** The ten that sold most (by how many, then money); options named "Farm T-shirt (Medium)". */
    bestSellers: {
        productId: string;
        variantId: string | null;
        name: string;
        quantity: number;
        sales: number;
    }[];
    /** Orders with something still to post, whatever the days. */
    toSend: number;
}
export interface ShopShipInput {
    /** Which lines and how many; all that's left when omitted. */
    lines?: {
        itemId: string;
        quantity?: number;
    }[];
    carrier?: string;
    trackingNumber?: string;
    /** https only. */
    trackingUrl?: string;
}
export interface ShopRefundInput {
    /** Lines and quantities at the price sold. With no lines and no amount: everything left, shipping included. */
    lines?: {
        itemId: string;
        quantity?: number;
    }[];
    /** Refund the shipping too (with `lines`). */
    shipping?: boolean;
    /** A goodwill amount instead of lines (minor units). */
    amount?: number;
    /** Unsent held stock goes back to available. Default true. */
    restock?: boolean;
    /**
     * The buyer sent sent goods back: put them back in stock (where they left from, or the shop's stock place).
     * A line whose stock isn't counted gets a `RESTOCK_BY_HAND` note instead.
     */
    returned?: boolean;
    reason?: string;
}
