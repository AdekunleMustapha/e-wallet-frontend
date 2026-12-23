import { Icon } from './Icon';

type Props = { page: number; totalPages: number; total: number; onChange: (page: number) => void };

export function Pagination({ page, totalPages, total, onChange }: Props) {
    if (totalPages <= 1) return null;
    return (
        <nav className="pagination" aria-label="Pagination">
            <span className="muted small">
                Page {page} of {totalPages} · {total} total
            </span>
            <div className="row gap-8">
                <button className="icon-btn icon-btn-outline" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
                    <Icon name="back" size={18} />
                </button>
                <button className="icon-btn icon-btn-outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
                    <Icon name="chevron" size={18} />
                </button>
            </div>
        </nav>
    );
}
