import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { createDocumentType, deleteDocumentType, editDocumentType, getDocumentTypes } from '../../api/document-types';
import type { DocumentType } from '../../api/types';
import { Icon } from '../../components/Icon';
import { Alert, Button, Card, EmptyState, Input, SectionTitle, Skeleton } from '../../components/ui';
import { useToast } from '../../context/toast';

const KEY = ['document-types'];

export function DocumentTypesPage() {
    const qc = useQueryClient();
    const toast = useToast();
    const [name, setName] = useState('');
    const types = useQuery({ queryKey: KEY, queryFn: getDocumentTypes });

    const create = useMutation({
        mutationFn: (n: string) => createDocumentType(n),
        onSuccess: (t) => {
            void qc.invalidateQueries({ queryKey: KEY });
            setName('');
            toast(`“${t.documentName}” added`);
        },
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (name.trim()) create.mutate(name.trim());
    };

    return (
        <div className="grid-2" style={{ alignItems: 'start' }}>
            <Card className="fade-in">
                <SectionTitle title="New document type" />
                <form className="stack" onSubmit={submit}>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. International passport" maxLength={100} aria-label="Document type name" />
                    <Alert error={create.error} />
                    <Button type="submit" icon="plus" block loading={create.isPending} disabled={!name.trim()}>
                        Add type
                    </Button>
                </form>
            </Card>

            <Card className="fade-in">
                <SectionTitle title={`All types${types.data ? ` (${types.data.length})` : ''}`} />
                {types.isPending ? (
                    <div className="stack-sm">
                        <Skeleton h={48} />
                        <Skeleton h={48} />
                    </div>
                ) : types.isError ? (
                    <Alert error={types.error} />
                ) : types.data.length === 0 ? (
                    <EmptyState icon="doc" title="No document types" text="Customers need at least one type before they can upload documents." />
                ) : (
                    <div className="list">
                        {types.data.map((t) => (
                            <TypeRow key={t.id} type={t} />
                        ))}
                    </div>
                )}
            </Card>
        </div>
    );
}

function TypeRow({ type }: { type: DocumentType }) {
    const qc = useQueryClient();
    const toast = useToast();
    const [editing, setEditing] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [name, setName] = useState(type.documentName);
    const refresh = () => void qc.invalidateQueries({ queryKey: KEY });

    const save = useMutation({
        mutationFn: () => editDocumentType(type.id, name.trim()),
        onSuccess: () => {
            refresh();
            setEditing(false);
            toast('Renamed');
        },
        onError: (e) => toast(e.message, 'error'),
    });
    const remove = useMutation({
        mutationFn: () => deleteDocumentType(type.id),
        onSuccess: () => {
            refresh();
            toast(`“${type.documentName}” deleted`);
        },
        onError: (e) => {
            setConfirming(false);
            toast(e.message, 'error');
        },
    });

    if (editing) {
        return (
            <form
                className="list-item"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) save.mutate();
                }}
            >
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoFocus aria-label="New name" style={{ height: 42 }} />
                <Button size="sm" type="submit" loading={save.isPending} disabled={!name.trim()}>
                    Save
                </Button>
                <button type="button" className="icon-btn" aria-label="Cancel" onClick={() => { setEditing(false); setName(type.documentName); }}>
                    <Icon name="close" size={18} />
                </button>
            </form>
        );
    }

    return (
        <div className="list-item">
            <span className="list-icon">
                <Icon name="doc" size={18} />
            </span>
            <span className="grow strong truncate">{type.documentName}</span>
            {confirming ? (
                <>
                    <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                        Cancel
                    </Button>
                    <Button size="sm" variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
                        Delete
                    </Button>
                </>
            ) : (
                <>
                    <button className="icon-btn" aria-label={`Rename ${type.documentName}`} onClick={() => setEditing(true)}>
                        <Icon name="edit" size={18} />
                    </button>
                    <button className="icon-btn" aria-label={`Delete ${type.documentName}`} onClick={() => setConfirming(true)}>
                        <Icon name="trash" size={18} />
                    </button>
                </>
            )}
        </div>
    );
}
