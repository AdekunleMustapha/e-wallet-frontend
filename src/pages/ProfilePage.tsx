import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { Avatar, Badge, Card, SectionTitle } from '../components/ui';
import { usePerson } from '../context/session';
import { useToast } from '../context/toast';
import { formatDate, fullName, initials, prettyPhone } from '../lib/format';

export function ProfilePage() {
    const { person, profile, signOut } = usePerson();
    const navigate = useNavigate();
    const toast = useToast();

    const copyId = async () => {
        try {
            await navigator.clipboard.writeText(person.id);
            toast('Account ID copied');
        } catch {
            toast("Couldn't copy to clipboard", 'error');
        }
    };

    const rows: [string, string][] = [
        ['Email', person.email],
        ['Phone', prettyPhone(person.phoneNumber)],
        ['Date of birth', formatDate(person.dob)],
        ['Gender', person.gender === 'male' ? 'Male' : 'Female'],
        ['Address', [person.addressLine1, person.city, person.state].filter(Boolean).join(', ')],
        ['Postal code', person.postalCode || '—'],
        ['Member since', formatDate(person.createdAt)],
    ];

    return (
        <div className="stack-lg">
            <Card className="fade-in">
                <div className="profile-hero">
                    <Avatar text={initials(person)} size={76} />
                    <div>
                        <h1 style={{ fontSize: 22 }}>{fullName(person)}</h1>
                        <p className="small muted">{person.email}</p>
                    </div>
                    <div className="row gap-8 wrap" style={{ justifyContent: 'center' }}>
                        <Badge tone="dark">Tier {person.tier}</Badge>
                        <Badge tone={profile.ninLinked ? 'success' : 'neutral'}>NIN {profile.ninLinked ? 'linked' : 'not linked'}</Badge>
                        <Badge tone={profile.bvnLinked ? 'success' : 'neutral'}>BVN {profile.bvnLinked ? 'linked' : 'not linked'}</Badge>
                    </div>
                    <button className="chip-dark" style={{ background: 'var(--grey-100)', color: 'var(--grey-700)' }} onClick={copyId}>
                        <Icon name="copy" size={13} /> ID ···{person.id.slice(-8)}
                    </button>
                </div>
            </Card>

            <Card className="fade-in">
                <SectionTitle title="Personal details" />
                <dl className="kv">
                    {rows.map(([k, v]) => (
                        <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                        </div>
                    ))}
                </dl>
            </Card>

            <Card className="fade-in" padded={false}>
                <div className="list" style={{ padding: '4px 16px' }}>
                    <Link to="/verify" className="list-item">
                        <span className="list-icon"><Icon name="shield" size={18} /></span>
                        <span className="grow strong">Verification & limits</span>
                        <Icon name="chevron" size={18} />
                    </Link>
                    <Link to="/documents" className="list-item">
                        <span className="list-icon"><Icon name="doc" size={18} /></span>
                        <span className="grow strong">My documents</span>
                        <Icon name="chevron" size={18} />
                    </Link>
                    <Link to="/admin" className="list-item">
                        <span className="list-icon"><Icon name="grid" size={18} /></span>
                        <span className="grow strong">Admin console</span>
                        <Icon name="chevron" size={18} />
                    </Link>
                    <button
                        className="list-item"
                        onClick={() => {
                            signOut();
                            navigate('/welcome', { replace: true });
                        }}
                    >
                        <span className="list-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
                            <Icon name="logout" size={18} />
                        </span>
                        <span className="grow strong" style={{ color: 'var(--danger)' }}>Sign out</span>
                    </button>
                </div>
            </Card>
        </div>
    );
}
