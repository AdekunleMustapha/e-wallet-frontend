import { Link, Route, Routes } from 'react-router-dom';
import { EmptyState } from './components/ui';
import { AppLayout } from './layouts/AppLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { AdminLayout } from './pages/admin/AdminLayout';
import { CustomerDetailPage } from './pages/admin/CustomerDetailPage';
import { CustomersPage } from './pages/admin/CustomersPage';
import { DocumentTypesPage } from './pages/admin/DocumentTypesPage';
import { OverviewPage } from './pages/admin/OverviewPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { SignInPage } from './pages/SignInPage';
import { VerifyPage } from './pages/VerifyPage';
import { WelcomePage } from './pages/WelcomePage';

function NotFound() {
    return (
        <EmptyState
            icon="search"
            title="Page not found"
            text="That page doesn't exist or has moved."
            action={
                <Link to="/" className="btn btn-primary btn-sm" style={{ textDecoration: 'none' }}>
                    Go home
                </Link>
            }
        />
    );
}

export default function App() {
    return (
        <Routes>
            <Route element={<AuthLayout />}>
                <Route path="/welcome" element={<WelcomePage />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<AppLayout />}>
                <Route index element={<HomePage />} />
                <Route path="/verify" element={<VerifyPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/me" element={<ProfilePage />} />
                <Route path="/admin" element={<AdminLayout />}>
                    <Route index element={<OverviewPage />} />
                    <Route path="customers" element={<CustomersPage />} />
                    <Route path="customers/:id" element={<CustomerDetailPage />} />
                    <Route path="document-types" element={<DocumentTypesPage />} />
                </Route>
                <Route path="*" element={<NotFound />} />
            </Route>
        </Routes>
    );
}
