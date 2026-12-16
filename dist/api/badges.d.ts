import type { Badge, BadgeIssueInput, BadgeIssued, BadgeListOptions, OperativeCreateInput, Operative, StepInInput, StepIn, StepInChallenge } from "../types/badges.js";
import type { ListResult } from "../types/list.js";
/**
 * Badges: a person's key for stepping in on a shared device. Badges are their own tool, not tags.
 *
 * - **Stepping in** (on a paired device): the device reads a badge and gets a step-in. The person then
 *   acts as themselves for one action or a few minutes, never with more than the device may do. A
 *   step-in is never a sign-in: send its token with a function call (`functions.call(…, { stepIn })`),
 *   and only functions that declare `signIn: 'named' | 'tap' | 'present'` accept it.
 * - **The business's own calls** (`list`, `issue`, `revoke`, `operatives.*`) need an admin sign-in.
 *
 * Only for a site with its own logins. See docs/badges.md.
 */
export declare namespace badges {
    /**
     * Step in on this device with what it read. The device must be paired here, or signed in by someone
     * in one of the site's device user groups.
     *
     * @example
     * ```typescript
     * // A printed QR badge, where the site allows `named`:
     * const s = await badges.stepIn({ collectionId, level: 'named', code: scanned })
     * await functions.call('clockIn', { collectionId, stepIn: s.token })
     * // A signed NFC tap (the d and c from the badge's URL):
     * const t = await badges.stepIn({ collectionId, level: 'tap', badgeId, d, c })
     * ```
     * @throws `STEP_IN_OFF`, `NOT_A_DEVICE`, `DEVICE_NOT_PAIRED`, `BADGE_NOT_ACCEPTED`, `PERSON_NOT_ACTIVE`, `TOO_MANY_TRIES`, `STEP_IN_UNAVAILABLE`
     */
    function stepIn(params: {
        collectionId: string;
    } & StepInInput): Promise<StepIn>;
    /**
     * The first half of the strongest level, `present` (our native app talks to the chip): send the
     * chip's first answer, get the command to send back to it. Then `stepIn({ collectionId, level: 'present', challengeId, block })`
     * with the chip's second answer. Good for 60 seconds.
     */
    function challenge(params: {
        collectionId: string;
        chipUid: string;
        block: string;
    }): Promise<StepInChallenge>;
    /** Step out: end a step-in now. */
    function stepOut(params: {
        collectionId: string;
        token: string;
    }): Promise<{
        ended: boolean;
    }>;
    /** People who only step in with a badge: no password, no sign-in anywhere (admin). */
    namespace operatives {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * Add someone who only steps in (admin): a user with no way to sign in, their contact, their user groups.
             * @example
             * ```typescript
             * const jane = await badges.operatives.admin.create({ collectionId, firstName: 'Jane', lastName: 'Smith', userGroups: ['pickers'] })
             * await badges.admin.issue({ collectionId, userId: jane.userId, kind: 'qr' })
             * ```
             */
            function create(params: {
                collectionId: string;
            } & OperativeCreateInput): Promise<Operative>;
            /** Switch someone off (admin): their step-ins end and no badge of theirs works. */
            function disable(userId: string, params: {
                collectionId: string;
            }): Promise<{
                userId: string;
                disabled: boolean;
            }>;
            /** Switch someone back on (admin). */
            function enable(userId: string, params: {
                collectionId: string;
            }): Promise<{
                userId: string;
                disabled: boolean;
            }>;
        }
    }
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** The business's badges (admin), a page at a time. `userId` for one person's. */
        function list(params: {
            collectionId: string;
        } & BadgeListOptions): Promise<ListResult<Badge>>;
        /** One badge (admin). */
        function get(badgeId: string, params: {
            collectionId: string;
        }): Promise<Badge>;
        /**
         * Give someone a badge (admin). A `qr` badge's code comes back this once, to print.
         * @throws `DUPLICATE` when the chip or code is already someone's active badge; `OWN_LOGINS_REQUIRED`
         */
        function issue(params: {
            collectionId: string;
        } & BadgeIssueInput): Promise<BadgeIssued>;
        /** End a badge (admin): lost, returned or revoked. The person's step-ins end with it. */
        function revoke(badgeId: string, params: {
            collectionId: string;
            reason?: 'lost' | 'returned' | 'revoked';
        }): Promise<Badge>;
    }
}
