import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';
import { Alert, Button, Spinner } from '../components/ui';
import { useSession } from '../context/session';

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/verify', label: 'Verify', icon: 'shield' },
    { to: '/documents', label: 'Docs', icon: 'doc' },
    { to: '/me', label: 'Me', icon: 'user' },
];

export function Brand() {
    return (
        <div className="brand">
            <span className="brand-mark">
                <Icon name="wallet" size={20} />
            </span>
            Grey Wallet
        </div>
    );
}

export function AppLayout() {
    const { personId, person, loading, error, retry, signOut } = useSession();
    const location = useLocation();

    if (!personId) return <Navigate to="/welcome" replace state={{ from: location.pathname }} />;
    if (loading) return <Spinner label="Loading your account" />;
    if (!person) {
        return (
            <div className="auth-main stack" style={{ paddingTop: '20vh' }}>
                <h1>We couldn't load your account</h1>
                <Alert error={error} />
                <div className="row gap-8">
                    <Button onClick={retry}>Try again</Button>
                    <Button variant="secondary" onClick={signOut}>
                        Sign out
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="shell">
            <aside className="sidebar">
                <Brand />
                {NAV.map((n) => (
                    <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
                        <Icon name={n.icon} />
                        {n.label === 'Docs' ? 'Documents' : n.label === 'Me' ? 'Profile' : n.label}
                    </NavLink>
                ))}
                <div className="grow" />
                <NavLink to="/admin" className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
                    <Icon name="grid" />
                    Admin console
                </NavLink>
            </aside>

            <main className="shell-main">
                <Outlet />
            </main>

            <nav className="tabbar" aria-label="Main">
                {NAV.map((n) => (
                    <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `tab ${isActive ? 'active' : ''}`}>
                        <span className="tab-icon">
                            <Icon name={n.icon} size={19} />
                        </span>
                        {n.label}
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}
