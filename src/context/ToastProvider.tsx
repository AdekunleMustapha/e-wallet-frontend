import { useCallback, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { ToastContext, type ToastTone } from './toast';

type Toast = { id: number; message: string; tone: ToastTone };

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const push = useCallback((message: string, tone: ToastTone = 'success') => {
        const id = nextId++;
        setToasts((t) => [...t, { id, message, tone }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
    }, []);

    return (
        <ToastContext.Provider value={push}>
            {children}
            <div className="toasts" aria-live="polite">
                {toasts.map((t) => (
                    <div key={t.id} className={`toast toast-${t.tone}`}>
                        <span className="toast-icon">
                            <Icon name={t.tone === 'error' ? 'close' : t.tone === 'info' ? 'sparkle' : 'check'} size={14} />
                        </span>
                        {t.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}
