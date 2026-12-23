import { Navigate, Outlet } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { useSession } from '../context/session';
import { Brand } from './AppLayout';

/** Two-panel layout for welcome, sign-in and registration. Phones see the form only. */
export function AuthLayout() {
    const { personId } = useSession();
    if (personId) return <Navigate to="/" replace />;

    return (
        <div className="auth">
            <aside className="auth-panel">
                <div className="row gap-8 strong">
                    <span className="brand-mark" style={{ background: '#fff', color: 'var(--ink)' }}>
                        <Icon name="wallet" size={20} />
                    </span>
                    Grey Wallet
                </div>

                <div className="float-stack" aria-hidden="true">
                    <div className="float-card solid" style={{ left: 0, top: 30, width: 260, ['--tilt' as string]: '-2deg' }}>
                        <p className="tiny muted strong">AVAILABLE BALANCE</p>
                        <p style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em' }}>₦248,500.00</p>
                        <div className="progress" style={{ marginTop: 12 }}>
                            <span style={{ width: '66%' }} />
                        </div>
                        <p className="tiny muted" style={{ marginTop: 6 }}>Tier 2 · 66% verified</p>
                    </div>
                    <div className="float-card" style={{ left: 200, top: 170, width: 230, animationDelay: '-2s', ['--tilt' as string]: '2deg' }}>
                        <div className="row gap-12">
                            <span className="list-icon" style={{ background: 'rgb(255 255 255 / 0.12)' }}>
                                <Icon name="shield" />
                            </span>
                            <div>
                                <p className="strong">NIN verified</p>
                                <p className="small" style={{ opacity: 0.6 }}>Limits raised to ₦200k/day</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div>
                    <h2>Money moves, minus the noise.</h2>
                    <p>Open an account in minutes, verify once with your NIN and BVN, and keep your documents in one place.</p>
                </div>
            </aside>

            <main className="auth-main">
                <div className="sidebar-brand-mobile">
                    <Brand />
                </div>
                <Outlet />
            </main>
        </div>
    );
}
