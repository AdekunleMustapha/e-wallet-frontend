import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { searchPeople } from '../api/people';
import { Icon } from '../components/Icon';
import { Alert, Button, Field, Input } from '../components/ui';
import { useSession } from '../context/session';
import { useToast } from '../context/toast';

const schema = z.object({
    identifier: z.string().trim().min(3, 'Enter your email or phone number'),
    password: z.string().min(1, 'Enter your password'),
});
type Form = z.infer<typeof schema>;

/** 0801 234 5678 / 2348012345678 / +2348012345678 -> 8012345678, the part stored after +234 */
function phoneTail(raw: string): string | null {
    const d = raw.replace(/[^\d]/g, '');
    const m = /^(?:234|0)?([789]\d{9})$/.exec(d);
    return m ? m[1] : null;
}

/**
 * The backend has no login endpoint yet, so this screen finds the account with
 * GET /person?searchQuery=… and matches the email or phone exactly. The password is
 * collected for the real flow but cannot be checked until /auth/login exists.
 */
export function SignInPage() {
    const navigate = useNavigate();
    const toast = useToast();
    const { signIn } = useSession();
    const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });

    const mutation = useMutation({
        mutationFn: async ({ identifier }: Form) => {
            const tail = phoneTail(identifier);
            const query = tail ?? identifier.trim();
            const result = await searchPeople({ searchQuery: query, limit: 20 });
            const match = result.data.find((p) =>
                tail ? p.phoneNumber.endsWith(tail) : p.email.toLowerCase() === identifier.trim().toLowerCase(),
            );
            if (!match) throw new Error("We couldn't find an account with those details.");
            return match;
        },
        onSuccess: (person) => {
            signIn(person);
            toast(`Welcome back, ${person.firstName} 👋`);
            navigate('/', { replace: true });
        },
    });

    return (
        <div className="stack-lg fade-in">
            <Link to="/welcome" className="icon-btn icon-btn-outline" aria-label="Back">
                <Icon name="back" size={18} />
            </Link>
            <div className="stack-sm">
                <h1>Welcome back</h1>
                <p className="muted">Sign in with the email or phone number on your account.</p>
            </div>

            <form className="stack" onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate>
                <Field label="Email or phone number" error={errors.identifier?.message} htmlFor="identifier">
                    <Input id="identifier" autoComplete="username" placeholder="you@example.com or 0801 234 5678" {...register('identifier')} />
                </Field>
                <Field label="Password" error={errors.password?.message} htmlFor="password">
                    <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••" {...register('password')} />
                </Field>

                <Alert error={mutation.error} />
                <Alert tone="info">
                    Preview sign-in: the backend has no login endpoint yet, so your password isn't checked.
                </Alert>

                <Button type="submit" block loading={mutation.isPending}>
                    Sign in
                </Button>
            </form>

            <p className="small muted" style={{ textAlign: 'center' }}>
                New here?{' '}
                <Link to="/register" className="strong" style={{ color: 'var(--ink)' }}>
                    Create an account
                </Link>
            </p>
        </div>
    );
}
