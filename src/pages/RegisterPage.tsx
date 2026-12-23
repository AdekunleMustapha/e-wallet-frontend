import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch, type FieldPath } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '../api/client';
import { createPerson } from '../api/people';
import { Icon } from '../components/Icon';
import { StateCityPicker } from '../components/StateCityPicker';
import { Alert, Button, Field, Input } from '../components/ui';
import { useSession } from '../context/session';
import { useToast } from '../context/toast';

// Mirrors the backend value objects so most mistakes are caught before a round trip.
const name = z.string().trim().min(2, 'At least 2 characters').max(255);

const schema = z
    .object({
        firstName: name,
        middleName: z.union([name, z.literal('')]).optional(),
        lastName: name,
        dob: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick your date of birth')
            .refine((v) => new Date(v) <= new Date(), "Date of birth can't be in the future")
            .refine((v) => Number(v.slice(0, 4)) >= 1900, 'Year must be 1900 or later'),
        gender: z.enum(['male', 'female'], { message: 'Choose one' }),
        email: z.email('Enter a valid email').max(255),
        phoneNumber: z
            .string()
            .transform((v) => v.replace(/[\s\-().]/g, ''))
            .refine((v) => /^(?:\+?234|0)?[789]\d{9}$/.test(v), 'Enter a valid Nigerian mobile number'),
        state: z.string().min(1, 'Select your state'),
        city: z.string().min(1, 'Select your city'),
        addressLine1: z.string().trim().min(3, 'Enter your street address').max(255),
        postalCode: z.string().trim().max(10, 'Max 10 characters').optional(),
        password: z
            .string()
            .min(8, '8–64 characters')
            .max(64, '8–64 characters')
            .regex(/[a-z]/, 'Add a lowercase letter')
            .regex(/[A-Z]/, 'Add an uppercase letter')
            .regex(/[^A-Za-z0-9]/, 'Add a special character'),
        confirmPassword: z.string(),
        terms: z.literal(true, { message: 'Please accept to continue' }),
    })
    .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: "Passwords don't match" });

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

const STEPS: { title: string; subtitle: string; fields: FieldPath<FormIn>[] }[] = [
    { title: "Let's get to know you", subtitle: 'Use the name on your NIN so verification goes smoothly.', fields: ['firstName', 'middleName', 'lastName', 'dob', 'gender'] },
    { title: 'How can we reach you?', subtitle: "We'll use these to keep your account secure.", fields: ['email', 'phoneNumber'] },
    { title: 'Where do you live?', subtitle: 'Your residential address, as on your utility bill.', fields: ['state', 'city', 'addressLine1', 'postalCode'] },
    { title: 'Secure your account', subtitle: 'Create a strong password you can remember.', fields: ['password', 'confirmPassword', 'terms'] },
];

// Map backend messages to the step and field they belong to, so a 409 or 400 lands in context.
function fieldForMessage(msg: string): FieldPath<FormIn> | null {
    const m = msg.toLowerCase();
    if (m.includes('email')) return 'email';
    if (m.includes('phone')) return 'phoneNumber';
    if (m.includes('city')) return 'city';
    if (m.includes('state')) return 'state';
    if (m.includes('password')) return 'password';
    if (m.includes('year') || m.includes('month') || m.includes('day') || m.includes('date') || m.includes('dob')) return 'dob';
    return null;
}

export function RegisterPage() {
    const [step, setStep] = useState(0);
    const navigate = useNavigate();
    const toast = useToast();
    const { signIn } = useSession();

    const form = useForm<FormIn, unknown, FormOut>({
        resolver: zodResolver(schema),
        defaultValues: { state: '', city: '', middleName: '', postalCode: '' },
        mode: 'onTouched',
    });
    const { register, handleSubmit, trigger, control, setValue, setError, formState: { errors } } = form;
    const [gender, state, city] = useWatch({ control, name: ['gender', 'state', 'city'] });

    const mutation = useMutation({
        mutationFn: (v: FormOut) =>
            createPerson({
                firstName: v.firstName,
                lastName: v.lastName,
                middleName: v.middleName || undefined,
                dob: v.dob,
                email: v.email,
                phoneNumber: v.phoneNumber,
                gender: v.gender,
                country: 'Nigeria',
                state: v.state,
                city: v.city,
                addressLine1: v.addressLine1,
                postalCode: v.postalCode || undefined,
                password: v.password,
            }),
        onSuccess: (person) => {
            signIn(person);
            toast(`Account created. Welcome, ${person.firstName}! 🎉`);
            navigate('/verify', { replace: true });
        },
        onError: (err) => {
            if (!(err instanceof ApiError)) return;
            for (const msg of err.messages) {
                const field = fieldForMessage(msg);
                if (!field) continue;
                setError(field, { message: msg });
                const target = STEPS.findIndex((s) => s.fields.includes(field));
                if (target >= 0 && target < step) setStep(target);
                break;
            }
        },
    });

    const next = async () => {
        const ok = await trigger(STEPS[step].fields, { shouldFocus: true });
        if (ok) setStep((s) => s + 1);
    };

    const current = STEPS[step];
    const isLast = step === STEPS.length - 1;

    return (
        <div className="fade-in">
            <div className="row between">
                {step === 0 ? (
                    <Link to="/welcome" className="icon-btn icon-btn-outline" aria-label="Back">
                        <Icon name="back" size={18} />
                    </Link>
                ) : (
                    <button type="button" className="icon-btn icon-btn-outline" aria-label="Previous step" onClick={() => setStep((s) => s - 1)}>
                        <Icon name="back" size={18} />
                    </button>
                )}
                <span className="small muted strong">
                    Step {step + 1} of {STEPS.length}
                </span>
            </div>

            <div className="stepper" aria-hidden="true">
                {STEPS.map((s, i) => (
                    <span key={s.title} className={i <= step ? 'on' : ''} />
                ))}
            </div>

            <div className="stack-sm" style={{ marginBottom: 24 }}>
                <h1>{current.title}</h1>
                <p className="muted">{current.subtitle}</p>
            </div>

            <form
                className="stack"
                noValidate
                onSubmit={(e) => {
                    // Earlier steps validate only their own fields; the last step submits everything.
                    if (!isLast) {
                        e.preventDefault();
                        void next();
                        return;
                    }
                    void handleSubmit((v) => mutation.mutate(v))(e);
                }}
            >
                {step === 0 && (
                    <>
                        <div className="grid-2">
                            <Field label="First name" error={errors.firstName?.message} htmlFor="firstName">
                                <Input id="firstName" autoComplete="given-name" {...register('firstName')} />
                            </Field>
                            <Field label="Last name" error={errors.lastName?.message} htmlFor="lastName">
                                <Input id="lastName" autoComplete="family-name" {...register('lastName')} />
                            </Field>
                        </div>
                        <Field label="Middle name (optional)" error={errors.middleName?.message} htmlFor="middleName">
                            <Input id="middleName" autoComplete="additional-name" {...register('middleName')} />
                        </Field>
                        <Field label="Date of birth" error={errors.dob?.message} htmlFor="dob">
                            <Input id="dob" type="date" max={new Date().toISOString().slice(0, 10)} autoComplete="bday" {...register('dob')} />
                        </Field>
                        <Field label="Gender" error={errors.gender?.message}>
                            <div className="segmented" role="group" aria-label="Gender">
                                {(['male', 'female'] as const).map((g) => (
                                    <button
                                        key={g}
                                        type="button"
                                        aria-pressed={gender === g}
                                        onClick={() => setValue('gender', g, { shouldValidate: true })}
                                    >
                                        {g === 'male' ? 'Male' : 'Female'}
                                    </button>
                                ))}
                            </div>
                        </Field>
                    </>
                )}

                {step === 1 && (
                    <>
                        <Field label="Email address" error={errors.email?.message} htmlFor="email">
                            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
                        </Field>
                        <Field label="Phone number" error={errors.phoneNumber?.message} hint="Nigerian mobile, e.g. 0801 234 5678" htmlFor="phoneNumber">
                            <Input id="phoneNumber" type="tel" inputMode="tel" autoComplete="tel" placeholder="0801 234 5678" {...register('phoneNumber')} />
                        </Field>
                    </>
                )}

                {step === 2 && (
                    <>
                        <StateCityPicker
                            state={state ?? ''}
                            city={city ?? ''}
                            onStateChange={(v) => {
                                setValue('state', v, { shouldValidate: true });
                                setValue('city', '');
                            }}
                            onCityChange={(v) => setValue('city', v, { shouldValidate: !!v })}
                            stateError={errors.state?.message}
                            cityError={errors.city?.message}
                        />
                        <Field label="Street address" error={errors.addressLine1?.message} htmlFor="addressLine1">
                            <Input id="addressLine1" autoComplete="address-line1" placeholder="12 Admiralty Way" {...register('addressLine1')} />
                        </Field>
                        <Field label="Postal code (optional)" error={errors.postalCode?.message} htmlFor="postalCode">
                            <Input id="postalCode" inputMode="numeric" autoComplete="postal-code" placeholder="101233" {...register('postalCode')} />
                        </Field>
                    </>
                )}

                {step === 3 && (
                    <>
                        <Field label="Password" error={errors.password?.message} hint="8+ characters with upper, lower and a symbol" htmlFor="password">
                            <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
                        </Field>
                        <Field label="Confirm password" error={errors.confirmPassword?.message} htmlFor="confirmPassword">
                            <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
                        </Field>
                        <label className="check-row">
                            <input type="checkbox" {...register('terms')} />
                            <span>I agree to the Terms of Service and Privacy Policy, and confirm the details above are mine.</span>
                        </label>
                        {errors.terms && <p className="field-error">{errors.terms.message}</p>}
                    </>
                )}

                {mutation.isError && !Object.keys(errors).length && <Alert error={mutation.error} />}

                <Button type="submit" block loading={mutation.isPending} style={{ marginTop: 24 }}>
                    {isLast ? 'Create account' : 'Continue'}
                </Button>
            </form>

            <p className="small muted" style={{ textAlign: 'center', marginTop: 20 }}>
                Already have an account?{' '}
                <Link to="/sign-in" className="strong" style={{ color: 'var(--ink)' }}>
                    Sign in
                </Link>
            </p>
        </div>
    );
}
