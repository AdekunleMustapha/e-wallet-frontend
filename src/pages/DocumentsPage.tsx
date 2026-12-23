import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { getDocumentTypes } from '../api/document-types';
import { createDocument, deleteDocument, editDocument, searchDocuments } from '../api/documents';
import type { PersonDocument } from '../api/types';
import { Icon } from '../components/Icon';
import { Pagination } from '../components/Pagination';
import { Alert, Badge, Button, Card, EmptyState, Field, Input, Modal, Select, Skeleton } from '../components/ui';
import { usePerson } from '../context/session';
import { useToast } from '../context/toast';
import { formatDate, safeHref } from '../lib/format';

type Filter = 'all' | 'verified' | 'pending';
const PAGE_SIZE = 10;

export function DocumentsPage() {
    const { person } = usePerson();
    const [page, setPage] = useState(1);
    const [filter, setFilter] = useState<Filter>('all');
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<PersonDocument | null>(null);

    const docs = useQuery({
        queryKey: ['documents', person.id, page],
        queryFn: () => searchDocuments({ personId: person.id, page, limit: PAGE_SIZE }),
        placeholderData: (prev) => prev,
    });

    const visible = docs.data?.data.filter((d) => (filter === 'all' ? true : filter === 'verified' ? d.verified : !d.verified)) ?? [];

    return (
        <div className="stack-lg">
            <header className="row between gap-12 fade-in">
                <div className="stack-sm">
                    <h1>Documents</h1>
                    <p className="muted">IDs, utility bills and anything we need to verify you.</p>
                </div>
                <Button icon="plus" onClick={() => setAdding(true)}>
                    Add
                </Button>
            </header>

            <div className="segmented fade-in" role="group" aria-label="Filter documents" style={{ maxWidth: 360 }}>
                {(['all', 'verified', 'pending'] as Filter[]).map((f) => (
                    <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                        {f[0].toUpperCase() + f.slice(1)}
                    </button>
                ))}
            </div>

            <Card className="fade-in">
                {docs.isPending ? (
                    <div className="stack-sm">
                        {[0, 1, 2].map((i) => (
                            <Skeleton key={i} h={52} />
                        ))}
                    </div>
                ) : docs.isError ? (
                    <Alert error={docs.error} />
                ) : visible.length === 0 ? (
                    <EmptyState
                        icon="doc"
                        title={filter === 'all' ? 'No documents yet' : `No ${filter} documents`}
                        text={filter === 'all' ? 'Add a link to your ID card, passport or utility bill.' : undefined}
                        action={filter === 'all' && <Button variant="secondary" size="sm" icon="plus" onClick={() => setAdding(true)}>Add document</Button>}
                    />
                ) : (
                    <div className="list">
                        {visible.map((d) => (
                            <DocumentRow key={d.id} doc={d} onEdit={() => setEditing(d)} />
                        ))}
                    </div>
                )}
                {docs.data && <Pagination page={docs.data.page} totalPages={docs.data.totalPages} total={docs.data.total} onChange={setPage} />}
            </Card>

            <AddDocumentModal open={adding} onClose={() => setAdding(false)} />
            {editing && <EditDocumentModal doc={editing} onClose={() => setEditing(null)} />}
        </div>
    );
}

function DocumentRow({ doc, onEdit }: { doc: PersonDocument; onEdit: () => void }) {
    return (
        <div className="list-item">
            <span className="list-icon">
                <Icon name="doc" size={18} />
            </span>
            <div className="grow">
                <p className="strong truncate">{doc.name}</p>
                <p className="small muted truncate">
                    {doc.documentType.documentName} · Added {formatDate(doc.createdAt)}
                </p>
            </div>
            <Badge tone={doc.verified ? 'success' : 'warn'}>{doc.verified ? 'Verified' : 'Pending'}</Badge>
            {safeHref(doc.documentLink) && (
                <a className="icon-btn" href={safeHref(doc.documentLink)} target="_blank" rel="noreferrer noopener" aria-label={`Open ${doc.name}`}>
                    <Icon name="link" size={18} />
                </a>
            )}
            <button className="icon-btn" onClick={onEdit} aria-label={`Edit ${doc.name}`}>
                <Icon name="edit" size={18} />
            </button>
        </div>
    );
}

const addSchema = z.object({
    documentTypeId: z.string().min(1, 'Choose a document type'),
    documentName: z.string().trim().min(1, 'Give it a name').max(255),
    documentLink: z.url({ protocol: /^https?$/, message: 'Paste a full link, starting with https://' }).max(255),
});
type AddForm = z.infer<typeof addSchema>;

function AddDocumentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { person } = usePerson();
    const qc = useQueryClient();
    const toast = useToast();
    const types = useQuery({ queryKey: ['document-types'], queryFn: getDocumentTypes, enabled: open });
    const { register, handleSubmit, reset, formState: { errors } } = useForm<AddForm>({
        resolver: zodResolver(addSchema),
        defaultValues: { documentTypeId: '' },
    });

    const mutation = useMutation({
        mutationFn: (v: AddForm) => createDocument({ personId: person.id, ...v }),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ['documents', person.id] });
            toast('Document added. We’ll review it shortly.');
            reset();
            onClose();
        },
    });

    return (
        <Modal open={open} onClose={onClose} title="Add a document">
            <form className="stack" onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
                <Field label="Document type" error={errors.documentTypeId?.message ?? (types.isError ? 'Could not load document types' : undefined)} htmlFor="docType">
                    <Select id="docType" disabled={types.isPending} {...register('documentTypeId')}>
                        <option value="">{types.isPending ? 'Loading…' : types.data?.length === 0 ? 'No types set up yet' : 'Select type'}</option>
                        {types.data?.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.documentName}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Name" error={errors.documentName?.message} htmlFor="docName">
                    <Input id="docName" placeholder="e.g. Voter's card (front)" {...register('documentName')} />
                </Field>
                <Field label="Link to file" error={errors.documentLink?.message} hint="A shareable link to the image or PDF." htmlFor="docLink">
                    <Input id="docLink" type="url" placeholder="https://" {...register('documentLink')} />
                </Field>
                <Alert error={mutation.error} />
                <Button type="submit" block loading={mutation.isPending}>
                    Add document
                </Button>
            </form>
        </Modal>
    );
}

function EditDocumentModal({ doc, onClose }: { doc: PersonDocument; onClose: () => void }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [name, setName] = useState(doc.name);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const refresh = () => void qc.invalidateQueries({ queryKey: ['documents', doc.personId] });

    const save = useMutation({
        mutationFn: () => editDocument(doc.id, { documentName: name.trim() }),
        onSuccess: () => {
            refresh();
            toast('Document renamed');
            onClose();
        },
    });
    const remove = useMutation({
        mutationFn: () => deleteDocument(doc.id),
        onSuccess: () => {
            refresh();
            toast('Document deleted');
            onClose();
        },
    });

    return (
        <Modal open onClose={onClose} title="Edit document">
            <div className="stack">
                <Field label="Name" htmlFor="editName">
                    <Input id="editName" value={name} onChange={(e) => setName(e.target.value)} maxLength={255} />
                </Field>
                <dl className="kv">
                    <div>
                        <dt>Type</dt>
                        <dd>{doc.documentType.documentName}</dd>
                    </div>
                    <div>
                        <dt>Status</dt>
                        <dd>{doc.verified ? 'Verified' : 'Pending review'}</dd>
                    </div>
                </dl>
                <Alert error={save.error ?? remove.error} />
                <Button block loading={save.isPending} disabled={!name.trim() || name.trim() === doc.name} onClick={() => save.mutate()}>
                    Save changes
                </Button>
                {confirmDelete ? (
                    <div className="row gap-8">
                        <Button variant="secondary" block onClick={() => setConfirmDelete(false)}>
                            Keep it
                        </Button>
                        <Button variant="danger" block loading={remove.isPending} onClick={() => remove.mutate()}>
                            Yes, delete
                        </Button>
                    </div>
                ) : (
                    <Button variant="ghost" block icon="trash" onClick={() => setConfirmDelete(true)}>
                        Delete document
                    </Button>
                )}
            </div>
        </Modal>
    );
}
