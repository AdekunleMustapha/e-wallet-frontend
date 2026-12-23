/**
 * Small, typed wrapper around localStorage.
 *
 * The backend has no login endpoint yet and its person response does not say whether a
 * NIN or BVN is linked, so the app remembers a few things on this device:
 *  - which person is "signed in"
 *  - whether this person's NIN/BVN were linked (also learned from a 409 "already linked")
 *  - the wallet id they attached to their account, if any
 */
const PREFIX = 'greywallet:';

export type DeviceProfile = {
    ninLinked?: boolean;
    bvnLinked?: boolean;
    walletId?: string;
    hideBalance?: boolean;
};

export const storage = {
    getSession(): string | null {
        return localStorage.getItem(`${PREFIX}session`);
    },
    setSession(personId: string | null) {
        if (personId) localStorage.setItem(`${PREFIX}session`, personId);
        else localStorage.removeItem(`${PREFIX}session`);
    },
    getProfile(personId: string): DeviceProfile {
        try {
            return JSON.parse(localStorage.getItem(`${PREFIX}profile:${personId}`) ?? '{}') as DeviceProfile;
        } catch {
            return {};
        }
    },
    setProfile(personId: string, profile: DeviceProfile) {
        localStorage.setItem(`${PREFIX}profile:${personId}`, JSON.stringify(profile));
    },
};
