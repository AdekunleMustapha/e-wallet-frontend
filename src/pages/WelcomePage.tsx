import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../components/Icon';

const FEATURES: [IconName, string][] = [
    ['bolt', 'Open an account in under 3 minutes'],
    ['shield', 'Bank-grade KYC with NIN & BVN'],
    ['doc', 'Your documents, verified and in one place'],
];

export function WelcomePage() {
    return (
        <div className="hero-welcome">
            <div className="hero-art fade-in" aria-hidden="true">
                <div className="float-card solid" style={{ left: 20, top: 28, width: 210 }}>
                    <p className="tiny muted strong">BALANCE</p>
                    <p style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>₦86,240.50</p>
                </div>
                <div className="float-card" style={{ right: 18, bottom: 26, width: 170, color: '#fff', animationDelay: '-3s' }}>
                    <div className="row gap-8">
                        <Icon name="check" />
                        <span className="small strong">Tier 3 unlocked</span>
                    </div>
                </div>
            </div>

            <div className="stack fade-in">
                <h1>
                    Your money,
                    <br />
                    beautifully simple.
                </h1>
                <p className="muted">A wallet built for everyday Nigeria. Sign up, verify once, and you're good to go.</p>
            </div>

            <div className="feature-list fade-in">
                {FEATURES.map(([icon, text]) => (
                    <div className="feature" key={text}>
                        <span className="list-icon">
                            <Icon name={icon} size={18} />
                        </span>
                        {text}
                    </div>
                ))}
            </div>

            <div className="stack-sm fade-in">
                <Link to="/register" className="btn btn-primary btn-md btn-block" style={{ textDecoration: 'none' }}>
                    Create free account
                </Link>
                <Link to="/sign-in" className="btn btn-secondary btn-md btn-block" style={{ textDecoration: 'none' }}>
                    I already have an account
                </Link>
            </div>
        </div>
    );
}
