import type { Person } from '../api/types';

/** Format a decimal string without going through floating point for the integer part. */
export function formatMoney(amount: string | undefined, currency = 'NGN'): string {
    if (amount === undefined) return '—';
    const [whole, frac = ''] = amount.split('.');
    const negative = whole.startsWith('-');
    const digits = whole.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const symbol = currency === 'NGN' ? '₦' : `${currency} `;
    return `${negative ? '-' : ''}${symbol}${digits}.${(frac + '00').slice(0, 2)}`;
}

export function fullName(p: Pick<Person, 'firstName' | 'lastName' | 'middleName'>): string {
    return [p.firstName, p.middleName, p.lastName].filter(Boolean).join(' ');
}

export function initials(p: Pick<Person, 'firstName' | 'lastName'>): string {
    return `${p.firstName[0] ?? ''}${p.lastName[0] ?? ''}`.toUpperCase();
}

export function formatDate(iso: string | undefined): string {
    if (!iso) return '—';
    // "YYYY-MM-DD" would be parsed as UTC midnight; build it as a local date instead.
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    const d = dateOnly ? new Date(+dateOnly[1], +dateOnly[2] - 1, +dateOnly[3]) : new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function greeting(now = new Date()): string {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
}

/** +2348012345678 -> 0801 234 5678 */
export function prettyPhone(phone: string): string {
    const m = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(phone);
    return m ? `0${m[1]} ${m[2]} ${m[3]}` : phone;
}

export const TIER_LIMITS: Record<number, { title: string; daily: string; balance: string; needs: string }> = {
    1: { title: 'Tier 1', daily: '₦50,000', balance: '₦300,000', needs: 'Phone & email' },
    2: { title: 'Tier 2', daily: '₦200,000', balance: '₦500,000', needs: 'Link your NIN' },
    3: { title: 'Tier 3', daily: '₦5,000,000', balance: 'Unlimited', needs: 'Link your BVN' },
};

/** Only http(s) links are rendered as clickable; anything else (e.g. javascript:) is dropped. */
export function safeHref(link: string): string | undefined {
    try {
        const u = new URL(link);
        return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
    } catch {
        return undefined;
    }
}
