/** How strongly a person proved who they are. Each level includes the ones before it. */
export type SignInLevel = 'named' | 'tap' | 'present' | 'signed-in' | 'second-step';
/** How a badge is read: a signed NFC tap, a card's serial number, a printed QR code, a staff number. */
export type BadgeKind = 'nfc' | 'card' | 'qr' | 'number';
export type BadgeStatus = 'active' | 'lost' | 'returned' | 'revoked';
/** A person's badge. Its chip key and its code are never shown. */
export interface Badge {
    id: string;
    userId: string;
    kind: BadgeKind;
    /** The chip's serial number (nfc, card). */
    chipUid: string | null;
    label: string | null;
    status: BadgeStatus;
    /** The levels this badge can prove: an nfc badge `['named', 'tap', 'present']`, the others `['named']`. */
    proves: SignInLevel[];
    issuedAt: string;
    issuedBy: string | null;
    revokedAt: string | null;
    reason: string | null;
    lastUsedAt: string | null;
}
/** Give someone a badge. `nfc` needs the chip's serial number and its AES key (32 hex); `card` the serial number; `number` the staff number. */
export type BadgeIssueInput = {
    userId: string;
    kind: 'nfc';
    chipUid: string;
    key: string;
    keyNo?: number;
    counter?: number;
    label?: string;
} | {
    userId: string;
    kind: 'card';
    chipUid: string;
    label?: string;
} | {
    userId: string;
    kind: 'qr';
    label?: string;
} | {
    userId: string;
    kind: 'number';
    code: string;
    label?: string;
};
export interface BadgeIssued {
    badge: Badge;
    /** A `qr` badge's code, shown this once, to print. */
    code?: string;
}
export interface BadgeListOptions {
    /** One person's badges. */
    userId?: string;
    /** Lost, returned and revoked badges too. */
    includeEnded?: boolean;
    limit?: number;
    cursor?: string;
}
/** Someone who only steps in with a badge: they have no password and can't sign in anywhere. */
export interface OperativeCreateInput {
    displayName?: string;
    firstName?: string;
    lastName?: string;
    /** User group keys to put them in. */
    userGroups?: string[];
}
export interface Operative {
    userId: string;
    contactId: string | null;
    displayName: string;
    /** Keys given that are not user groups here. */
    userGroupsNotFound: string[];
}
/** What the device read, at the level it was read. */
export type StepInInput = {
    level: 'named';
    code: string;
} | {
    level: 'named';
    chipUid: string;
} | {
    level: 'named';
    userId: string;
} | {
    level: 'tap';
    badgeId: string;
    d: string;
    c: string;
} | {
    level: 'present';
    challengeId: string;
    block: string;
};
export interface StepIn {
    /** Send it with a function call: `functions.call(name, { collectionId, body, stepIn: token })`. Never a sign-in. */
    token: string;
    expiresAt: string;
    proved: 'named' | 'tap' | 'present';
    /** `'one-action'`: one function call; a number: minutes; `'until-changed'`: until the next person steps in. */
    length: 'one-action' | 'until-changed' | number;
    person: {
        userId: string;
        displayName: string | null;
    };
}
export interface StepInChallenge {
    challengeId: string;
    /** The command for the app to send to the chip; send the chip's answer to `stepIn` as `block`. */
    apdu: string;
    expiresIn: number;
}
export type DeviceStatus = 'pairing' | 'paired' | 'unpaired';
/** A shared device paired to the business: a tablet on the floor, a till. */
export interface Device {
    id: string;
    name: string;
    placeId: string | null;
    /** The device's own user: put it in user groups to say what it may be used for. */
    userId: string;
    status: DeviceStatus;
    pairingExpiresAt: string | null;
    pairedAt: string | null;
    unpairedAt: string | null;
    lastSeenAt: string | null;
    createdAt: string;
}
export interface DeviceCreateInput {
    name: string;
    placeId?: string;
    /** User group keys for the device: what may be done on it. */
    userGroups?: string[];
}
export interface DevicePairingCode {
    device: Device;
    /** Six digits, typed on the device within ten minutes. Works once. */
    code: string;
    expiresAt: string;
}
export interface DeviceCreated extends DevicePairingCode {
    userGroupsNotFound: string[];
}
export interface DevicePaired {
    /** The device's own session. Use it as the bearer token on that device. */
    token: string;
    device: Device;
    clientId: string;
}
export interface DeviceListOptions {
    includeUnpaired?: boolean;
    limit?: number;
    cursor?: string;
}
