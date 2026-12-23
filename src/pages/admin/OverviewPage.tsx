import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getDocumentTypes } from '../../api/document-types';
import { searchPeople } from '../../api/people';
import { getHealth } from '../../api/wallet';
import { Icon } from '../../components/Icon';
import { Alert, Avatar, Badge, Card, SectionTitle, Skeleton } from '../../components/ui';
import { formatDate, fullName, initials } from '../../lib/format';

function uptime(s: number) {
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export function OverviewPage() {
    const health = useQuery({ queryKey: ['health'], queryFn: getHealth, refetchInterval: 15_000 });
    const recent = useQuery({
        queryKey: ['people', 'recent'],
        queryFn: () => searchPeople({ limit: 5, page: 1, sortBy: 'createdAt', sortOrder: 'DESC' }),
    });
    const types = useQuery({ queryKey: ['document-types'], queryFn: getDocumentTypes });

    return (
        <div className="stack-lg">
            <div className="stat-grid">
                <div className="stat fade-in">
                    <p className="small muted strong">Customers</p>
                    <p className="stat-value">{recent.data ? recent.data.total.toLocaleString() : <Skeleton h={28} w={60} />}</p>
                </div>
                <div className="stat fade-in">
                    <p className="small muted strong">Document types</p>
                    <p className="stat-value">{types.data ? types.data.length : <Skeleton h={28} w={40} />}</p>
                </div>
                <div className="stat fade-in">
                    <p className="small muted strong">API status</p>
                    <p className="stat-value" style={{ fontSize: 20 }}>
                        {health.isError ? (
                            <Badge tone="danger">Unreachable</Badge>
                        ) : health.data ? (
                            <Badge tone={health.data.status === 'ok' ? 'success' : 'warn'}>{health.data.status === 'ok' ? 'All good' : 'Degraded'}</Badge>
                        ) : (
                            <Skeleton h={24} w={80} />
                        )}
                    </p>
                </div>
                <div className="stat fade-in">
                    <p className="small muted strong">Uptime</p>
                    <p className="stat-value">{health.data ? uptime(health.data.uptimeSeconds) : '—'}</p>
                </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
                <Card className="fade-in">
                    <SectionTitle title="Services" />
                    {health.isError ? (
                        <Alert error={health.error} />
                    ) : (
                        <dl className="kv">
                            {(['pgsql', 'redis'] as const).map((k) => (
                                <div key={k}>
                                    <dt className="row gap-8">
                                        <span className={`dot ${health.data?.[k] ?? ''}`} />
                                        {k === 'pgsql' ? 'PostgreSQL' : 'Redis'}
                                    </dt>
                                    <dd>{health.data ? health.data[k] : '…'}</dd>
                                </div>
                            ))}
                        </dl>
                    )}
                    <p className="tiny muted" style={{ marginTop: 8 }}>Refreshes every 15 seconds.</p>
                </Card>

                <Card className="fade-in">
                    <SectionTitle title="Newest customers" action={<Link to="/admin/customers">View all</Link>} />
                    {recent.isError ? (
                        <Alert error={recent.error} />
                    ) : !recent.data ? (
                        <div className="stack-sm">
                            <Skeleton h={44} />
                            <Skeleton h={44} />
                        </div>
                    ) : recent.data.data.length === 0 ? (
                        <p className="small muted">No customers yet.</p>
                    ) : (
                        <div className="list">
                            {recent.data.data.map((p) => (
                                <Link key={p.id} to={`/admin/customers/${p.id}`} className="list-item">
                                    <Avatar text={initials(p)} size={38} />
                                    <div className="grow">
                                        <p className="strong truncate">{fullName(p)}</p>
                                        <p className="small muted">Joined {formatDate(p.createdAt)}</p>
                                    </div>
                                    <Badge>T{p.tier}</Badge>
                                    <Icon name="chevron" size={16} />
                                </Link>
                            ))}
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}
