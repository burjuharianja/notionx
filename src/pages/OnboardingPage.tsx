import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Heart,
  Sparkles,
  KeyRound,
  Copy,
  Check,
  ArrowRight,
  AlertCircle,
  Loader2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import type { Workspace } from '../types';

type OnboardingMode = 'create' | 'join';

export function OnboardingPage() {
  const {
    profile,
    user,
    workspace,
    workspaceLoading,
    createWorkspace,
    joinWorkspace,
    signOut,
  } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<OnboardingMode>('create');
  const [workspaceName, setWorkspaceName] = useState('Little Space');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Hold newly created workspace here so the user can copy & share their invite code
  // before entering the dashboard.
  const [createdWorkspace, setCreatedWorkspace] = useState<Workspace | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!workspaceLoading && workspace && !createdWorkspace) {
      navigate('/', { replace: true });
    }
  }, [workspace, workspaceLoading, createdWorkspace, navigate]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!workspaceName.trim()) {
      setError('Please give your shared workspace a name.');
      return;
    }

    setSubmitting(true);
    const { workspace: created, error: createErr } =
      await createWorkspace(workspaceName);
    setSubmitting(false);

    if (createErr || !created) {
      setError(createErr ?? 'Could not create workspace.');
      return;
    }

    setCreatedWorkspace(created);
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!inviteCode.trim()) {
      setError('Please enter your partner’s invite code.');
      return;
    }

    setSubmitting(true);
    const { workspace: joined, error: joinErr } =
      await joinWorkspace(inviteCode);
    setSubmitting(false);

    if (joinErr || !joined) {
      setError(joinErr ?? 'Could not join workspace.');
      return;
    }

    navigate('/', { replace: true });
  };

  const handleCopyCode = async () => {
    if (!createdWorkspace) return;
    try {
      await navigator.clipboard.writeText(createdWorkspace.invite_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored; code is clearly visible on screen.
    }
  };

  const greetingName =
    profile?.display_name ?? user?.email?.split('@')[0] ?? 'there';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FDF8F9] via-[#FDF4F7] to-[#F9EEF4] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        {/* Header */}
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-surface border border-blush-border text-blush flex items-center justify-center mx-auto mb-3.5 shadow-[var(--shadow-card)]">
            <Heart className="w-5 h-5 fill-sakura text-blush" />
          </div>
          <h1 className="font-display text-3xl font-medium text-ink">
            Hello,{' '}
            <span className="italic font-normal text-blush">
              {greetingName}!
            </span>{' '}
            ♡
          </h1>
          <p className="text-xs tracking-wide text-ink-muted mt-1.5">
            ✧ set up your private space for two ✧
          </p>
        </div>

        <Card padding="lg" className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sakura via-blush to-lavender-border"
          />
          {createdWorkspace ? (
            /* Step 2 after creating a workspace: show invite code */
            <div className="text-center space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-sage-soft text-sage flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5" />
              </div>

              <div>
                <h2 className="font-display text-xl font-medium text-ink">
                  {createdWorkspace.name} is ready!
                </h2>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  Share this invite code with your partner so they can join your
                  workspace. Each workspace is private and limited to 2 people.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-cream border border-border-soft space-y-2.5">
                <p className="text-[11px] uppercase tracking-wider text-ink-subtle font-medium">
                  Partner Invite Code
                </p>
                <p className="font-mono text-2xl font-semibold tracking-widest text-ink">
                  {createdWorkspace.invite_code}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopyCode}
                  className="mx-auto"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-sage" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Invite Code
                    </>
                  )}
                </Button>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => navigate('/', { replace: true })}
              >
                Enter {createdWorkspace.name}
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            /* Step 1: Choose Create or Join */
            <div className="space-y-5">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-cream border border-border-soft">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'create'
                      ? 'bg-surface text-blush shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Create New
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'join'
                      ? 'bg-surface text-lavender shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Join with Code
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-danger-soft text-danger text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'create' ? (
                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <h2 className="font-display text-base font-medium text-ink">
                      Create a new couple workspace
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      You&apos;ll receive a unique invite code to share with
                      your partner.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="ws-name"
                      className="block text-xs font-medium text-ink-muted mb-1.5"
                    >
                      Workspace Name
                    </label>
                    <input
                      id="ws-name"
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="e.g., Maya & Arka's Little Space"
                      disabled={submitting}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
                      autoFocus
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating workspace...
                      </>
                    ) : (
                      'Create Workspace'
                    )}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleJoin} className="space-y-4">
                  <div>
                    <h2 className="font-display text-base font-medium text-ink">
                      Join your partner&apos;s workspace
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Enter the invite code your partner received after creating
                      the workspace.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="invite-code"
                      className="block text-xs font-medium text-ink-muted mb-1.5"
                    >
                      Invite Code
                    </label>
                    <input
                      id="invite-code"
                      type="text"
                      value={inviteCode}
                      onChange={(e) =>
                        setInviteCode(e.target.value.toUpperCase())
                      }
                      placeholder="e.g., LS-7K9M2P"
                      disabled={submitting}
                      className="w-full px-3.5 py-2.5 text-sm font-mono tracking-wider uppercase rounded-xl bg-cream border border-border-soft text-ink placeholder:font-sans placeholder:tracking-normal placeholder:normal-case placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors disabled:opacity-60"
                      autoFocus
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Joining workspace...
                      </>
                    ) : (
                      'Join Workspace'
                    )}
                  </Button>
                </form>
              )}
            </div>
          )}
        </Card>

        {!createdWorkspace && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 text-xs text-ink-subtle hover:text-ink transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out ({user?.email})
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
