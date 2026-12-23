import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiError } from '../api/client';
import { linkBvn, linkNin, upgradeTier } from '../api/people';
import type { Person, Tier } from '../api/types';
import { Icon } from '../components/Icon';
import { Alert, Badge, Button, Card, Field, Input, SectionTitle } from '../components/ui';
import { usePerson } from '../context/session';
import { useToast } from '../context/toast';
import { TIER_LIMITS } from '../lib/format';
import { kycProgress, maxEligibleTier } from '../lib/kyc';

export function VerifyPage() {
    const { person, profile } = usePerson();
    const { hash } = useLocation();
    const kyc = kycProgress(person, profile);

    useEffect(() => {
        if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [hash]);

    return (
        <div className="stack-lg">
            <header className="stack-sm fade-in">
                <h1>Verification</h1>
                <p className="muted">Link your identity to raise your limits. It takes about a minute.</p>
            </header>

            <Card className="fade-in">
                <div className="row between" style={{ marginBottom: 10 }}>
                    <span className="strong">{kyc.percent}% verified</span>
                    <span className="small muted">
                        {kyc.done}/{kyc.total} steps
                    </span>
                </div>
                <div className="progress">
                    <span style={{ width: `${kyc.percent}%` }} />
                </div>
            </Card>

            <div className="grid-2" style={{ alignItems: 'start' }}>
                <IdentityCard kind="nin" />
                <IdentityCard kind="bvn" />
            </div>

            <TierSection />
        </div>
    );
}

const COPY = {
    nin: {
        title: 'National Identity Number',
        short: 'NIN',
        hint: 'Dial *346# from your registered line to get your NIN.',
        unlocks: 'Unlocks Tier 2',
        call: linkNin,
    },
    bvn: {
        title: 'Bank Verification Number',
        short: 'BVN',
        hint: 'Dial *565*0# from the number linked to your bank.',
        unlocks: 'Unlocks Tier 3',
        call: linkBvn,
    },
} as const;

function IdentityCard({ kind }: { kind: 'nin' | 'bvn' }) {
    const { person, profile, updateProfile } = usePerson();
    const qc = useQueryClient();
    const toast = useToast();
    const [value, setValue] = useState('');
    const [localError, setLocalError] = useState<string | null>(null);
    const copy = COPY[kind];
    const linked = kind === 'nin' ? profile.ninLinked : profile.bvnLinked;
    const flag = kind === 'nin' ? 'ninLinked' : 'bvnLinked';

    const mutation = useMutation({
        mutationFn: (v: string) => copy.call(person.id, v),
        onSuccess: (updated: Person) => {
            qc.setQueryData(['person', person.id], updated);
            updateProfile({ [flag]: true });
            setValue('');
            toast(`${copy.short} linked successfully`);
        },
        onError: (err) => {
            // 409 means the backend already holds a hash for this person.
            if (err instanceof ApiError && err.status === 409) {
                updateProfile({ [flag]: true });
                toast(`Your ${copy.short} was already linked`, 'info');
            }
        },
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!/^\d{11}$/.test(value)) {
            setLocalError(`Your ${copy.short} is 11 digits`);
            return;
        }
        setLocalError(null);
        mutation.mutate(value);
    };

    return (
        <Card className="fade-in">
            <div id={kind} style={{ scrollMarginTop: 24 }} />
            <div className="row gap-12" style={{ marginBottom: 16 }}>
                <span className="list-icon" style={linked ? { background: 'var(--success-bg)', color: 'var(--success)' } : undefined}>
                    <Icon name={linked ? 'check' : kind === 'nin' ? 'shield' : 'lock'} />
                </span>
                <div className="grow">
                    <h3>{copy.title}</h3>
                    <p className="small muted">{copy.unlocks}</p>
                </div>
                {linked ? <Badge tone="success">Linked</Badge> : <Badge>Required</Badge>}
            </div>

            {linked ? (
                <p className="small muted">Your {copy.short} is linked to this account. We only store a secure hash of it.</p>
            ) : (
                <form className="stack" onSubmit={submit} noValidate>
                    <Field label={`Enter your ${copy.short}`} error={localError ?? undefined} hint={copy.hint} htmlFor={`${kind}-input`}>
                        <Input
                            id={`${kind}-input`}
                            className="input-otp"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={11}
                            placeholder="•••••••••••"
                            value={value}
                            onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
                        />
                    </Field>
                    {mutation.isError && !(mutation.error instanceof ApiError && mutation.error.status === 409) && <Alert error={mutation.error} />}
                    <Button type="submit" block loading={mutation.isPending} disabled={value.length !== 11}>
                        Verify {copy.short}
                    </Button>
                </form>
            )}
        </Card>
    );
}

function TierSection() {
    const { person, profile } = usePerson();
    const qc = useQueryClient();
    const toast = useToast();
    const eligible = maxEligibleTier(profile);

    const mutation = useMutation({
        mutationFn: (tier: Tier) => upgradeTier(person.id, tier),
        onSuccess: (updated) => {
            qc.setQueryData(['person', person.id], updated);
            toast(`You're now on Tier ${updated.tier} 🚀`);
        },
    });

    return (
        <section className="fade-in">
            <div id="tiers" style={{ scrollMarginTop: 24 }} />
            <SectionTitle title="Account tiers" />
            <div className="tier-ladder">
                {([1, 2, 3] as Tier[]).map((t) => {
                    const info = TIER_LIMITS[t];
                    const isCurrent = person.tier === t;
                    const isDone = person.tier > t;
                    const canUpgrade = t > person.tier && t <= eligible;
                    return (
                        <div key={t} className={`tier ${isCurrent ? 'current' : ''} ${isDone ? 'done' : ''}`}>
                            <span className="tier-num">{isDone ? <Icon name="check" size={18} /> : t}</span>
                            <div className="grow">
                                <div className="row between gap-8 wrap">
                                    <h3>{info.title}</h3>
                                    {isCurrent ? (
                                        <Badge tone="dark">Current</Badge>
                                    ) : canUpgrade ? (
                                        <Button size="sm" loading={mutation.isPending && mutation.variables === t} onClick={() => mutation.mutate(t)}>
                                            Upgrade
                                        </Button>
                                    ) : t > person.tier ? (
                                        <Badge>
                                            <Icon name="lock" size={12} /> {info.needs}
                                        </Badge>
                                    ) : null}
                                </div>
                                <div className="tier-meta">
                                    <span>
                                        Daily limit<b>{info.daily}</b>
                                    </span>
                                    <span>
                                        Max balance<b>{info.balance}</b>
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
            {mutation.isError && (
                <div style={{ marginTop: 12 }}>
                    <Alert error={mutation.error} />
                </div>
            )}
            <p className="tiny muted" style={{ marginTop: 12 }}>
                Limits shown are indicative.
            </p>
        </section>
    );
}
