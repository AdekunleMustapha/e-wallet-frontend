import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { searchDocuments } from '../api/documents';
import { getWallet } from '../api/wallet';
import { Icon, type IconName } from '../components/Icon';
import { Alert, Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, SectionTitle, Skeleton } from '../components/ui';
import { usePerson } from '../context/session';
import { useToast } from '../context/toast';
import { formatDate, formatMoney, greeting, initials } from '../lib/format';
import { kycProgress } from '../lib/kyc';

type Action = { label: string; icon: IconName; to?: string; soon?: boolean; primary?: boolean };

const ACTIONS: Action[] = [
    { label: 'Verify NIN', icon: 'shield', to: '/verify#nin', primary: true },
    { label: 'Link BVN', icon: 'lock', to: '/verify#bvn' },
    { label: 'Upgrade', icon: 'star', to: '/verify#tiers' },
    { label: 'Documents', icon: 'doc', to: '/documents' },
    { label: 'Airtime', icon: 'phone', soon: true },
    { label: 'Data', icon: 'wifi', soon: true },
    { label: 'Electricity', icon: 'bolt', soon: true },
    { label: 'TV', icon: 'tv', soon: true },
];

export function HomePage() {
    const { person, profile } = usePerson();
    const toast = useToast();
    const kyc = kycProgress(person, profile);

    const docs = useQuery({
        queryKey: ['documents', person.id, 1],
        queryFn: () => searchDocuments({ personId: person.id, limit: 5, page: 1 }),
    });

    return (
        <div className="stack-lg">
            <header className="topbar fade-in">
                <Link to="/me" aria-label="Profile">
                    <Avatar text={initials(person)} size={44} />
                </Link>
                <div className="grow">
                    <p className="small muted">{greeting()},</p>
                    <h2 className="truncate">{person.firstName} 👋</h2>
                </div>
                <Link to="/verify#tiers" style={{ textDecoration: 'none' }}>
                    <Badge tone="dark">
                        <Icon name="star" size={12} /> Tier {person.tier}
                    </Badge>
                </Link>
            </header>

            <div className="home-grid">
                <div className="stack-lg">
                    <BalanceCard />

                    <Card className="fade-in">
                        <div className="actions-grid">
                            {ACTIONS.map((a) =>
                                a.soon ? (
                                    <button key={a.label} className="action disabled" onClick={() => toast(`${a.label} is coming soon`, 'info')}>
                                        <span className="action-tag">Soon</span>
                                        <span className="action-icon">
                                            <Icon name={a.icon} />
                                        </span>
                                        {a.label}
                                    </button>
                                ) : (
                                    <Link key={a.label} to={a.to!} className={`action ${a.primary ? 'primary' : ''}`}>
                                        <span className="action-icon">
                                            <Icon name={a.icon} />
                                        </span>
                                        {a.label}
                                    </Link>
                                ),
                            )}
                        </div>
                    </Card>
                </div>

                <div className="stack-lg">
                    <Card className="fade-in">
                        <div className="row between" style={{ marginBottom: 12 }}>
                            <div>
                                <h2>Account verification</h2>
                                <p className="small muted">
                                    {kyc.done} of {kyc.total} complete
                                </p>
                            </div>
                            <span className="stat-value" style={{ fontSize: 22 }}>
                                {kyc.percent}%
                            </span>
                        </div>
                        <div className="progress">
                            <span style={{ width: `${kyc.percent}%` }} />
                        </div>
                        {kyc.next ? (
                            <Link to={kyc.next.to} className="list-item" style={{ marginTop: 12, padding: '12px 0 0' }}>
                                <span className="list-icon">
                                    <Icon name="sparkle" size={18} />
                                </span>
                                <div className="grow">
                                    <p className="strong">Next: {kyc.next.label}</p>
                                    <p className="small muted">Unlock higher limits in a minute</p>
                                </div>
                                <Icon name="chevron" size={18} />
                            </Link>
                        ) : (
                            <p className="small muted" style={{ marginTop: 12 }}>
                                You're fully verified. Nice work!
                            </p>
                        )}
                    </Card>

                    <Card className="fade-in">
                        <SectionTitle title="Recent documents" action={<Link to="/documents">See all</Link>} />
                        {docs.isPending ? (
                            <div className="stack-sm">
                                <Skeleton h={44} />
                                <Skeleton h={44} />
                            </div>
                        ) : docs.isError ? (
                            <Alert error={docs.error} />
                        ) : docs.data.data.length === 0 ? (
                            <EmptyState
                                icon="doc"
                                title="No documents yet"
                                text="Add your ID or a utility bill to speed up verification."
                                action={
                                    <Link to="/documents" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
                                        Add document
                                    </Link>
                                }
                            />
                        ) : (
                            <div className="list">
                                {docs.data.data.slice(0, 3).map((d) => (
                                    <Link key={d.id} to="/documents" className="list-item">
                                        <span className="list-icon">
                                            <Icon name="doc" size={18} />
                                        </span>
                                        <div className="grow">
                                            <p className="strong truncate">{d.name}</p>
                                            <p className="small muted">
                                                {d.documentType.documentName} · {formatDate(d.createdAt)}
                                            </p>
                                        </div>
                                        <Badge tone={d.verified ? 'success' : 'warn'}>{d.verified ? 'Verified' : 'Pending'}</Badge>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            </div>
        </div>
    );
}

function BalanceCard() {
    const { profile, updateProfile } = usePerson();
    const toast = useToast();
    const [linkOpen, setLinkOpen] = useState(false);
    const hidden = !!profile.hideBalance;

    const wallet = useQuery({
        queryKey: ['wallet', profile.walletId],
        queryFn: () => getWallet(profile.walletId!),
        enabled: !!profile.walletId,
        retry: false,
    });

    const amount = wallet.data ? formatMoney(wallet.data.balance, wallet.data.currency) : undefined;
    const [whole, cents] = amount ? amount.split('.') : [];

    return (
        <section className="balance-card fade-in" aria-label="Wallet balance">
            <div className="row between" style={{ position: 'relative' }}>
                <span className="balance-label">
                    <Icon name="lock" size={14} /> Available balance
                    <button className="eye-btn" onClick={() => updateProfile({ hideBalance: !hidden })} aria-label={hidden ? 'Show balance' : 'Hide balance'}>
                        <Icon name={hidden ? 'eyeOff' : 'eye'} size={14} />
                    </button>
                </span>
                {wallet.data && (
                    <span className="chip-dark" style={{ cursor: 'default' }}>
                        <span className={`dot ${wallet.data.status === 'ACTIVE' ? 'up' : 'down'}`} /> {wallet.data.status.toLowerCase()}
                    </span>
                )}
            </div>

            <div style={{ position: 'relative' }}>
                {!profile.walletId ? (
                    <>
                        <p className="balance-amount">{hidden ? '₦ ••••' : '₦0.00'}</p>
                        <button className="chip-dark" onClick={() => setLinkOpen(true)}>
                            <Icon name="link" size={13} /> Link your wallet
                        </button>
                    </>
                ) : wallet.isPending ? (
                    <div style={{ margin: '10px 0 6px', opacity: 0.25 }}>
                        <Skeleton h={38} w={200} />
                    </div>
                ) : wallet.isError ? (
                    <>
                        <p className="balance-amount">₦ —</p>
                        <p className="small" style={{ opacity: 0.7 }}>
                            {wallet.error instanceof ApiError && wallet.error.status === 404
                                ? "We couldn't find that wallet."
                                : "Couldn't load your balance right now."}{' '}
                            <button className="link-btn" style={{ color: '#fff' }} onClick={() => setLinkOpen(true)}>
                                Change wallet
                            </button>
                        </p>
                    </>
                ) : (
                    <>
                        <p className="balance-amount">
                            {hidden ? '₦ ••••••' : (
                                <>
                                    {whole}
                                    <small>.{cents}</small>
                                </>
                            )}
                        </p>
                        <p className="tiny" style={{ opacity: 0.55 }}>
                            Wallet ···{wallet.data.id.slice(-6)} · opened {formatDate(wallet.data.createdAt)}
                        </p>
                    </>
                )}
            </div>

            <div className="balance-actions">
                <button className="balance-btn light" onClick={() => toast('Add money is coming soon', 'info')}>
                    <Icon name="plus" size={18} /> Add money
                </button>
                <button className="balance-btn" onClick={() => toast('Transfers are coming soon', 'info')}>
                    <Icon name="send" size={18} /> Send
                </button>
            </div>

            <LinkWalletModal open={linkOpen} onClose={() => setLinkOpen(false)} />
        </section>
    );
}

function LinkWalletModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { profile, updateProfile } = usePerson();
    const [value, setValue] = useState(profile.walletId ?? '');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        updateProfile({ walletId: value.trim() || undefined });
        onClose();
    };

    return (
        <Modal open={open} onClose={onClose} title="Link your wallet">
            <form className="stack" onSubmit={submit}>
                <p className="small muted">
                    Wallets are looked up by their ID (<code>GET /wallets/:id</code>). Paste the wallet ID issued for your account.
                </p>
                <Field label="Wallet ID" htmlFor="walletId">
                    <Input id="walletId" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 7c9e6679-7425-40de-944b-e07fc1f90ae7" autoFocus />
                </Field>
                <div className="row gap-8">
                    {profile.walletId && (
                        <Button type="button" variant="secondary" onClick={() => { updateProfile({ walletId: undefined }); onClose(); }}>
                            Unlink
                        </Button>
                    )}
                    <Button type="submit" block>
                        Save
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
