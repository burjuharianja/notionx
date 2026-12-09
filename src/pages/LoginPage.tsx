import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Mail, Lock, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function LoginPage() {
  const { signIn, isConfigured } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    setSubmitting(false);

    if (signInError) {
      setError(signInError);
      return;
    }

    navigate('/', { replace: true });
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
            ✧ a little space for the two of us ✧
          </p>
        </div>

        <Card padding="lg" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sakura via-blush to-lavender-border"
          />
          <div className="mb-5 pt-1">
            <h2 className="font-display text-xl font-medium text-ink">
              Welcome <span className="italic font-normal text-blush">back</span>
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Sign in to enter your shared couple workspace.
            </p>
          </div>

          {!isConfigured && (
            <div className="mb-4 p-3.5 rounded-xl bg-amber-soft text-amber-ink text-xs leading-relaxed">
              <p className="font-semibold">Supabase environment not configured</p>
              <p className="mt-1">
                Copy <code className="font-mono">.env.example</code> to{' '}
                <code className="font-mono">.env</code> and add your{' '}
                <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, then
                restart the dev server.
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
                htmlFor="login-email"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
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
                htmlFor="login-password"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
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
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <p className="text-xs text-ink-muted text-center mt-5">
            New to Little Space?{' '}
            <Link
              to="/register"
              className="font-medium text-blush hover:underline"
            >
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
