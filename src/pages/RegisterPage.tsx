import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  User,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function RegisterPage() {
  const { signUp, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!displayName.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const { error: signUpError, needsEmailConfirmation } = await signUp(
      email,
      password,
      displayName
    );
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError);
      return;
    }

    if (needsEmailConfirmation) {
      setConfirmationSent(true);
      return;
    }

    navigate('/onboarding', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FDF8F9] via-[#FDF4F7] to-[#F9EEF4] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-surface border border-blush-border text-blush flex items-center justify-center mx-auto mb-3.5 shadow-[var(--shadow-card)]">
            <Heart className="w-5 h-5 fill-sakura text-blush" />
          </div>
          <h1 className="font-display text-3xl font-medium text-ink">
            Little <span className="italic font-normal text-blush">Space</span>{' '}
            ♡
          </h1>
          <p className="text-xs tracking-wide text-ink-muted mt-1.5">
            ✧ start a cozy shared space with your partner ✧
          </p>
        </div>

        <Card padding="lg" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sakura via-blush to-lavender-border"
          />
          {confirmationSent ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-sage-soft text-sage flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h2 className="font-display text-lg font-medium text-ink">
                Check your inbox
              </h2>
              <p className="text-xs text-ink-muted leading-relaxed">
                We sent a confirmation link to{' '}
                <span className="font-medium text-ink">{email}</span>. Once
                confirmed, sign in to create or join your couple workspace.
              </p>
              <div className="pt-2">
                <Link to="/login">
                  <Button variant="primary" size="md" className="w-full">
                    Go to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-5 pt-1">
                <h2 className="font-display text-xl font-medium text-ink">
                  Create your{' '}
                  <span className="italic font-normal text-blush">account</span>
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  After signing up, you can create a workspace or join with an
                  invite code.
                </p>
              </div>

              {!isConfigured && (
                <div className="mb-4 p-3.5 rounded-xl bg-amber-soft text-amber-ink text-xs leading-relaxed">
                  <p className="font-semibold">
                    Supabase environment not configured
                  </p>
                  <p className="mt-1">
                    Copy <code className="font-mono">.env.example</code> to{' '}
                    <code className="font-mono">.env</code> and fill in your
                    Supabase project URL and anon key.
                  </p>
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-danger-soft text-danger text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    Display Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g., Maya"
                      disabled={submitting}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      disabled={submitting}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      disabled={submitting}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm"
                    className="block text-xs font-medium text-ink-muted mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat your password"
                      disabled={submitting}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={submitting || !isConfigured}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    'Create Account'
                  )}
                </Button>
              </form>

              <p className="text-xs text-ink-muted text-center mt-5">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-medium text-blush hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
