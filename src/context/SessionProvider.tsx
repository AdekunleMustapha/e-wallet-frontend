import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError } from '../api/client';
import { getPerson } from '../api/people';
import type { Person } from '../api/types';
import { storage, type DeviceProfile } from '../lib/storage';
import { SessionContext } from './session';

export function SessionProvider({ children }: { children: ReactNode }) {
    const qc = useQueryClient();
    const [storedId, setStoredId] = useState<string | null>(() => storage.getSession());
    const [profile, setProfile] = useState<DeviceProfile>(() =>
        storedId ? storage.getProfile(storedId) : {},
    );

    const query = useQuery({
        queryKey: ['person', storedId],
        queryFn: () => getPerson(storedId!),
        enabled: !!storedId,
        retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 1,
    });

    // A stored id the backend rejects (bad uuid, deleted person) should not trap the user.
    const rejected = query.error instanceof ApiError && [400, 404].includes(query.error.status);
    const personId = rejected ? null : storedId;

    useEffect(() => {
        if (rejected) storage.setSession(null);
    }, [rejected]);

    const signIn = useCallback(
        (person: Person) => {
            qc.setQueryData(['person', person.id], person);
            storage.setSession(person.id);
            setStoredId(person.id);
            setProfile(storage.getProfile(person.id));
        },
        [qc],
    );

    const signOut = useCallback(() => {
        storage.setSession(null);
        setStoredId(null);
        setProfile({});
        qc.clear();
    }, [qc]);

    const updateProfile = useCallback(
        (patch: Partial<DeviceProfile>) => {
            if (!personId) return;
            setProfile((prev) => {
                const next = { ...prev, ...patch };
                storage.setProfile(personId, next);
                return next;
            });
        },
        [personId],
    );

    const value = useMemo(
        () => ({
            personId,
            person: personId ? query.data : undefined,
            loading: !!personId && query.isPending,
            error: personId ? query.error : null,
            retry: () => void query.refetch(),
            profile,
            signIn,
            signOut,
            updateProfile,
        }),
        [personId, query, profile, signIn, signOut, updateProfile],
    );

    return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
