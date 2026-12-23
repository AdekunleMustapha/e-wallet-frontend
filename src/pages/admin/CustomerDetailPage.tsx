import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { editDocument, searchDocuments } from '../../api/documents';
import { getPerson, upgradeTier } from '../../api/people';
import type { PersonDocument, Tier } from '../../api/types';
import { Icon } from '../../components/Icon';
import { Pagination } from '../../components/Pagination';
import { Alert, Avatar, Badge, Button, Card, EmptyState, SectionTitle, Skeleton, Spinner } from '../../components/ui';
import { useToast } from '../../context/toast';
import { formatDate, fullName, initials, prettyPhone, safeHref } from '../../lib/format';

export function CustomerDetailPage() {
    const { id = '' } = useParams();
    const qc = useQueryClient();
    const toast = useToast();
    const [page, setPage] = useState(1);

    const person = useQuery({ queryKey: ['person', id], queryFn: () => getPerson(id) });
    const docs = useQuery({
        queryKey: ['documents', id, 'admin', page],
        queryFn: () => searchDocuments({ personId: id, page, limit: 10 }),
        placeholderData: (prev) => prev,
    });

    const tier = useMutation({
        mutationFn: (t: Tier) => upgradeTier(id, t),
        onSuccess: (p) => {
            qc.setQueryData(['person', id], p);
            void qc.invalidateQueries({ queryKey: ['people'] });
            toast(`Moved to Tier ${p.tier}`);
        },
    });

    if (person.isPending) return <Spinner />;
    if (person.isError) return <Alert error={person.error} />;
    const p = person.data;

    const rows: [string, string][] = [
        ['Email', p.email],
        ['Phone', prettyPhone(p.phoneNumber)],
        ['Date of birth', formatDate(p.dob)],
        ['Gender', p.gender],
        ['Address', `${p.addressLine1}, ${p.city}, ${p.state}`],
        ['Joined', formatDate(p.createdAt)],
        ['Last updated', formatDate(p.updatedAt)],
    ];

    return (
        <div className="stack-lg">
            <Link to="/admin/customers" className="row gap-4 small strong muted" style={{ textDecoration: 'none' }}>
                <Icon name="back" size={16} /> All customers
            </Link>

            <div className="grid-2" style={{ alignItems: 'start' }}>
                <Card className="fade-in">
                    <div className="row gap-12" style={{ marginBottom: 12 }}>
                        <Avatar text={initials(p)} size={52} />
                        <div className="grow">
                            <h2 className="truncate">{fullName(p)}</h2>
                            <p className="tiny muted mono truncate">{p.id}</p>
                        </div>
                    </div>
                    <dl className="kv">
                        {rows.map(([k, v]) => (
                            <div key={k}>
                                <dt>{k}</dt>
                                <dd style={{ textTransform: k === 'Gender' ? 'capitalize' : undefined }}>{v}</dd>
                            </div>
                        ))}
                    </dl>
                </Card>

                <Card className="fade-in">
                    <SectionTitle title="Account tier" />
                    <div className="segmented" role="group" aria-label="Tier">
                        {([1, 2, 3] as Tier[]).map((t) => (
                            <button
                                key={t}
                                aria-pressed={p.tier === t}
                                disabled={t < p.tier || tier.isPending}
                                title={t < p.tier ? 'Tiers cannot be downgraded' : undefined}
                                onClick={() => t !== p.tier && tier.mutate(t)}
                            >
                                Tier {t}
                            </button>
                        ))}
                    </div>
                    <p className="tiny muted" style={{ marginTop: 10 }}>
                        Tiers can only move up. Admin upgrades skip the NIN/BVN checks the customer app applies.
                    </p>
                    {tier.isError && (
                        <div style={{ marginTop: 12 }}>
                            <Alert error={tier.error} />
                        </div>
                    )}
                </Card>
            </div>

            <Card className="fade-in">
                <SectionTitle title="Documents for review" />
                {docs.isPending ? (
                    <div className="stack-sm">
                        <Skeleton h={52} />
                        <Skeleton h={52} />
                    </div>
                ) : docs.isError ? (
                    <Alert error={docs.error} />
                ) : docs.data.data.length === 0 ? (
                    <EmptyState icon="doc" title="No documents" text="This customer hasn't added any documents yet." />
                ) : (
                    <>
                        <div className="list">
                            {docs.data.data.map((d) => (
                                <ReviewRow key={d.id} doc={d} />
                            ))}
                        </div>
                        <Pagination page={docs.data.page} totalPages={docs.data.totalPages} total={docs.data.total} onChange={setPage} />
                    </>
                )}
            </Card>
        </div>
    );
}

function ReviewRow({ doc }: { doc: PersonDocument }) {
    const qc = useQueryClient();
    const toast = useToast();
    const href = safeHref(doc.documentLink);
    const mutation = useMutation({
        mutationFn: (verified: boolean) => editDocument(doc.id, { verified }),
        onSuccess: (d) => {
            void qc.invalidateQueries({ queryKey: ['documents', doc.personId] });
            toast(d.verified ? `${d.name} approved` : `${d.name} moved back to pending`);
        },
        onError: (e) => toast(e.message, 'error'),
    });

    return (
        <div className="list-item wrap">
            <span className="list-icon">
                <Icon name="doc" size={18} />
            </span>
            <div className="grow">
                <p className="strong truncate">{doc.name}</p>
                <p className="small muted truncate">
                    {doc.documentType.documentName} · {formatDate(doc.createdAt)}
                </p>
            </div>
            {href ? (
                <a href={href} target="_blank" rel="noreferrer noopener" className="btn btn-ghost btn-sm" style={{ textDecoration: 'none' }}>
                    <Icon name="link" size={16} /> Open
                </a>
            ) : (
                <Badge tone="danger">Unsafe link</Badge>
            )}
            {doc.verified ? (
                <Button size="sm" variant="secondary" icon="close" loading={mutation.isPending} onClick={() => mutation.mutate(false)}>
                    Unverify
                </Button>
            ) : (
                <Button size="sm" icon="check" loading={mutation.isPending} onClick={() => mutation.mutate(true)}>
                    Approve
                </Button>
            )}
        </div>
    );
}
