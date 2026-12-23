import { NavLink, Outlet } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { Alert } from '../../components/ui';

export function AdminLayout() {
    return (
        <div className="stack-lg">
            <header className="stack-sm fade-in">
                <h1>Admin console</h1>
                <p className="muted">Customers, document review and platform health.</p>
            </header>
            <Alert tone="info">The backend has no roles or auth guards yet, so this console is open to every signed-in user.</Alert>
            <nav className="admin-tabs" aria-label="Admin sections">
                <NavLink to="/admin" end>
                    <Icon name="pulse" size={16} /> Overview
                </NavLink>
                <NavLink to="/admin/customers">
                    <Icon name="users" size={16} /> Customers
                </NavLink>
                <NavLink to="/admin/document-types">
                    <Icon name="doc" size={16} /> Document types
                </NavLink>
            </nav>
            <Outlet />
        </div>
    );
}
