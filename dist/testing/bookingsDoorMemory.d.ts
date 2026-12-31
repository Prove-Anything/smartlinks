interface Engine {
    mem: {
        slots: any[];
        bookings: any[];
        allocations: any[];
        door?: Record<string, {
            codes: string[];
            marks: any[];
        }>;
    };
    copy: <T>(v: T) => T;
    withAllocations: (b: any) => any;
    slotView: (s: any) => any;
    fail: (code: string, message: string, status?: number, details?: any) => never;
    callerUserId?: string | null;
}
export declare function bookingsDoorMemory({ mem, copy, withAllocations, slotView, fail, callerUserId }: Engine): {
    clearForMove: (b: any, from: {
        startsAt: any;
        endsAt: any;
    }) => void;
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
};
export {};
