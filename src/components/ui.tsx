import { forwardRef, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { errorText } from '../api/client';
import { Icon, type IconName } from './Icon';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'md' | 'sm';
    loading?: boolean;
    block?: boolean;
    icon?: IconName;
};

export function Button({ variant = 'primary', size = 'md', loading, block, icon, children, className = '', disabled, ...rest }: ButtonProps) {
    return (
        <button
            className={`btn btn-${variant} btn-${size} ${block ? 'btn-block' : ''} ${className}`}
            disabled={disabled || loading}
            {...rest}
        >
            {loading ? <span className="spinner" aria-hidden="true" /> : icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
            <span>{children}</span>
        </button>
    );
}

type FieldProps = { label: string; error?: string; hint?: ReactNode; children: ReactNode; htmlFor?: string };

export function Field({ label, error, hint, children, htmlFor }: FieldProps) {
    return (
        <div className={`field ${error ? 'field-invalid' : ''}`}>
            <label className="field-label" htmlFor={htmlFor}>
                {label}
            </label>
            {children}
            {error ? <p className="field-error">{error}</p> : hint && <p className="field-hint">{hint}</p>}
        </div>
    );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
    { className = '', ...rest },
    ref,
) {
    return <input ref={ref} className={`input ${className}`} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
    { className = '', children, ...rest },
    ref,
) {
    return (
        <select ref={ref} className={`input select ${className}`} {...rest}>
            {children}
        </select>
    );
});

export function Card({ children, className = '', padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
    return <section className={`card ${padded ? 'card-pad' : ''} ${className}`}>{children}</section>;
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
    return (
        <div className="section-title">
            <h2>{title}</h2>
            {action}
        </div>
    );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'dark' | 'success' | 'warn' | 'danger'; children: ReactNode }) {
    return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Alert({ error, children, tone = 'danger' }: { error?: unknown; children?: ReactNode; tone?: 'danger' | 'info' | 'success' }) {
    if (!error && !children) return null;
    return (
        <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
            <Icon name={tone === 'success' ? 'check' : tone === 'info' ? 'sparkle' : 'close'} size={16} />
            <span>{children ?? errorText(error)}</span>
        </div>
    );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
    return (
        <div className="center-pad" role="status">
            <span className="spinner spinner-dark" aria-hidden="true" />
            <span className="sr-only">{label}</span>
        </div>
    );
}

export function Skeleton({ h = 16, w = '100%', r = 8 }: { h?: number; w?: number | string; r?: number }) {
    return <span className="skeleton" style={{ height: h, width: w, borderRadius: r }} />;
}

export function EmptyState({ icon, title, text, action }: { icon: IconName; title: string; text?: string; action?: ReactNode }) {
    return (
        <div className="empty">
            <div className="empty-icon">
                <Icon name={icon} size={26} />
            </div>
            <h3>{title}</h3>
            {text && <p>{text}</p>}
            {action}
        </div>
    );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
                <div className="modal-head">
                    <h3>{title}</h3>
                    <button className="icon-btn" onClick={onClose} aria-label="Close">
                        <Icon name="close" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}

export function Avatar({ text, size = 40 }: { text: string; size?: number }) {
    return (
        <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38 }}>
            {text}
        </span>
    );
}
