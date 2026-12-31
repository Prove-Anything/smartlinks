export interface BookingsMemory {
    slots: any[];
    bookings: any[];
    allocations: any[];
    /** Ticket codes and what happened at the door, by booking id. */
    door?: Record<string, {
        codes: string[];
        marks: any[];
    }>;
}
export declare function createBookingsMemory(): BookingsMemory;
export declare function bookingsMemoryImpl(mem: BookingsMemory, caller?: {
    contactId?: string | null;
    userId?: string | null;
}): {
    freebusy(q?: any): Promise<{
        from: string;
        to: string;
        resources: any;
    }>;
    slots: {
        create(input?: any): Promise<any>;
        createMany(inputs: any[], opts?: any): Promise<any[]>;
        get(slotId: string): Promise<any>;
        query(params?: any): Promise<{
            data: any[];
            pagination: {
                total: number;
                limit: number;
                offset: number;
                hasMore: boolean;
            };
        }>;
        update(slotId: string, fields?: any): Promise<any>;
        delete(slotId: string): Promise<{
            success: boolean;
        }>;
    };
    blocks: {
        create(input?: any): Promise<any>;
        query(params?: any): Promise<{
            data: any[];
            pagination: {
                total: number;
                limit: number;
                offset: number;
                hasMore: boolean;
            };
        }>;
        delete(blockId: string): Promise<{
            success: boolean;
        }>;
    };
    tickets(bookingId: string): Promise<{
        items: {
            label?: string | undefined;
            id: string;
            number: number;
            code: string;
        }[];
        nextCursor: null;
    }>;
    arrivals(input?: any): Promise<{
        items: any[];
        now: string;
    }>;
    door(q?: any): Promise<{
        slots: any[];
        items: any[];
        gone: any[];
        nextCursor: string | null;
        since: string;
    }>;
    create(input?: any): Promise<any>;
    get(bookingId: string): Promise<any>;
    query(params?: any): Promise<{
        data: any[];
        pagination: {
            total: number;
            limit: number;
            offset: number;
            hasMore: boolean;
        };
    }>;
    mine(params?: any): Promise<{
        data: any[];
        pagination: {
            total: number;
            limit: number;
            offset: number;
            hasMore: boolean;
        };
    }>;
    update(bookingId: string, fields?: any): Promise<any>;
    confirm(bookingId: string, opts?: any): Promise<any>;
    cancel(bookingId: string, opts?: any): Promise<any>;
    move(bookingId: string, input?: any): Promise<any>;
    /**
     * Paid bookings, in memory: prices from the slot's `data.prices` (ticket `lines`) or `input.prices`
     * (pass the app's price list for appointments). No Stripe: `checkoutUrl` is pretend; call
     * `payWith(bookingId)` to act as the payment arriving.
     */
    checkout(input?: any): Promise<{
        booking: any;
        replayed: any;
        checkoutUrl: null;
        expiresAt: null;
        total: number;
        currency: null;
    } | {
        request?: boolean | undefined;
        booking: any;
        replayed: any;
        checkoutUrl: string | null;
        expiresAt: string | null;
        total: number;
        currency: string;
    }>;
    /** In memory only: the payment for a booking arrives (as Stripe's webhook would). */
    payWith(bookingId: string): Promise<any>;
    refund(bookingId: string, opts?: any): Promise<{
        booking: any;
        refunded: number;
        pending: boolean;
    }>;
    extendHold(bookingId: string, holdMinutes: number): Promise<any>;
    /** Counts who would be messaged (no sends in memory); inject `sl.bookings.message` to assert sends. */
    message(input?: any): Promise<{
        matched: number;
        sent: number;
        skipped: {
            noContact: number;
            duplicate: number;
            failed: number;
        };
        failures: any[];
    }>;
    complete(bookingId: string): Promise<any>;
    noShow(bookingId: string): Promise<any>;
    reopen(bookingId: string): Promise<any>;
};
