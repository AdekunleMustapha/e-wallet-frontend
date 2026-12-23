import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { searchPeople } from '../../api/people';
import type { Gender } from '../../api/types';
import { Icon } from '../../components/Icon';
import { Pagination } from '../../components/Pagination';
import { StateCityPicker } from '../../components/StateCityPicker';
import { Alert, Avatar, Badge, Card, EmptyState, Field, Input, Select, Skeleton } from '../../components/ui';
import { useDebounce } from '../../hooks/useDebounce';
import { fullName, initials, prettyPhone } from '../../lib/format';

const SORTS = [
    ['createdAt:DESC', 'Newest first'],
    ['createdAt:ASC', 'Oldest first'],
    ['firstName:ASC', 'First name A–Z'],
    ['lastName:ASC', 'Last name A–Z'],
    ['tier:DESC', 'Highest tier'],
] as const;

export function CustomersPage() {
    // Filters live in the URL so a filtered view can be shared or refreshed.
    const [params, setParams] = useSearchParams();
    const [q, setQ] = useState(params.get('q') ?? '');
    const debouncedQ = useDebounce(q.trim());

    const page = Number(params.get('page') ?? 1);
    const state = params.get('state') ?? '';
    const city = params.get('city') ?? '';
    const gender = (params.get('gender') ?? '') as Gender | '';
    const sort = params.get('sort') ?? 'createdAt:DESC';
    const [sortBy, sortOrder] = sort.split(':') as [string, 'ASC' | 'DESC'];

    const set = (patch: Record<string, string>) => {
        const next = new URLSearchParams(params);
        for (const [k, v] of Object.entries(patch)) {
            if (v) next.set(k, v);
            else next.delete(k);
        }
        if (!('page' in patch)) next.delete('page');
        setParams(next, { replace: true });
    };

    const query = useQuery({
        queryKey: ['people', { debouncedQ, page, state, city, gender, sortBy, sortOrder }],
        queryFn: () => searchPeople({ searchQuery: debouncedQ, page, limit: 15, state, city, gender: gender || undefined, sortBy, sortOrder }),
        placeholderData: (prev) => prev,
    });

    return (
        <div className="stack">
            <Card className="fade-in">
                <div className="filters">
                    <Field label="Search" htmlFor="q">
                        <div className="search-box">
                            <Icon name="search" size={18} />
                            <Input
                                id="q"
                                placeholder="Name, email or phone"
                                value={q}
                                onChange={(e) => {
                                    setQ(e.target.value);
                                    set({ q: e.target.value.trim() });
                                }}
                            />
                        </div>
                    </Field>
                    <Field label="Gender" htmlFor="gender">
                        <Select id="gender" value={gender} onChange={(e) => set({ gender: e.target.value })}>
                            <option value="">Any</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </Select>
                    </Field>
                    <Field label="Sort by" htmlFor="sort">
                        <Select id="sort" value={sort} onChange={(e) => set({ sort: e.target.value })}>
                            {SORTS.map(([v, l]) => (
                                <option key={v} value={v}>
                                    {l}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <div />
                </div>
                <div style={{ marginTop: 12 }}>
                    <StateCityPicker
                        allowAny
                        state={state}
                        city={city}
                        onStateChange={(v) => set({ state: v, city: '' })}
                        onCityChange={(v) => set({ city: v })}
                    />
                </div>
            </Card>

            <Card className="fade-in" padded={false}>
                <div style={{ padding: '8px 16px 16px', opacity: query.isFetching && !query.isPending ? 0.6 : 1, transition: 'opacity 0.15s' }}>
                    {query.isPending ? (
                        <div className="stack-sm" style={{ paddingTop: 8 }}>
                            {[0, 1, 2, 3].map((i) => (
                                <Skeleton key={i} h={52} />
                            ))}
                        </div>
                    ) : query.isError ? (
                        <div style={{ paddingTop: 8 }}>
                            <Alert error={query.error} />
                        </div>
                    ) : query.data.data.length === 0 ? (
                        <EmptyState icon="users" title="No customers match" text="Try a different name or clear some filters." />
                    ) : (
                        <>
                            <div className="list">
                                {query.data.data.map((p) => (
                                    <Link key={p.id} to={`/admin/customers/${p.id}`} className="list-item">
                                        <Avatar text={initials(p)} size={40} />
                                        <div className="grow">
                                            <p className="strong truncate">{fullName(p)}</p>
                                            <p className="small muted truncate">
                                                {p.email} · {prettyPhone(p.phoneNumber)}
                                            </p>
                                        </div>
                                        <span className="small muted truncate" style={{ maxWidth: 140 }}>
                                            {p.city}, {p.state}
                                        </span>
                                        <Badge tone={p.tier === 3 ? 'dark' : 'neutral'}>Tier {p.tier}</Badge>
                                    </Link>
                                ))}
                            </div>
                            <Pagination
                                page={query.data.page}
                                totalPages={query.data.totalPages}
                                total={query.data.total}
                                onChange={(p) => set({ page: String(p) })}
                            />
                        </>
                    )}
                </div>
            </Card>
        </div>
    );
}
