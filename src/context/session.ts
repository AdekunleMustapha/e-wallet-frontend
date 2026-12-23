import { createContext, useContext } from 'react';
import type { Person } from '../api/types';
import type { DeviceProfile } from '../lib/storage';

export type Session = {
    personId: string | null;
    person: Person | undefined;
    loading: boolean;
    error: Error | null;
    retry: () => void;
    profile: DeviceProfile;
    signIn: (person: Person) => void;
    signOut: () => void;
    updateProfile: (patch: Partial<DeviceProfile>) => void;
};

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
    const ctx = useContext(SessionContext);
    if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
    return ctx;
}

/** For pages under the signed-in layout, where a person is guaranteed. */
export function usePerson() {
    const s = useSession();
    if (!s.person) throw new Error('usePerson used without a signed-in person');
    return { ...s, person: s.person };
}
