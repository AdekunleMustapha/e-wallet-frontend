import type { Person, Tier } from '../api/types';
import type { DeviceProfile } from './storage';

export type KycStep = { key: 'account' | 'nin' | 'bvn' | 'tier'; label: string; done: boolean; to: string };

/**
 * Tier rules used by the UI: Tier 2 needs a linked NIN, Tier 3 needs NIN and BVN.
 * The backend's upgrade-tier endpoint does not enforce these yet, so the app does.
 */
export function maxEligibleTier(profile: DeviceProfile): Tier {
    if (profile.ninLinked && profile.bvnLinked) return 3;
    if (profile.ninLinked) return 2;
    return 1;
}

export function kycSteps(person: Person, profile: DeviceProfile): KycStep[] {
    return [
        { key: 'account', label: 'Create account', done: true, to: '/me' },
        { key: 'nin', label: 'Link your NIN', done: !!profile.ninLinked, to: '/verify#nin' },
        { key: 'bvn', label: 'Link your BVN', done: !!profile.bvnLinked, to: '/verify#bvn' },
        { key: 'tier', label: 'Reach Tier 3', done: person.tier === 3, to: '/verify#tiers' },
    ];
}

export function kycProgress(person: Person, profile: DeviceProfile) {
    const steps = kycSteps(person, profile);
    const done = steps.filter((s) => s.done).length;
    return { steps, done, total: steps.length, percent: Math.round((done / steps.length) * 100), next: steps.find((s) => !s.done) };
}
