import { useEffect, useState, type FormEvent } from 'react';
import {
  Heart,
  Copy,
  Check,
  LogOut,
  Users,
  RefreshCw,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDateTime } from '../utils/date';

export function SettingsPage() {
  const {
    workspace,
    currentUser,
    partner,
    updateDisplayName,
    switchActivePartner,
    signOutMock,
    showToast,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(currentUser.display_name);
  const [copied, setCopied] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    setDisplayName(currentUser.display_name);
  }, [currentUser.display_name]);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name cannot be empty', 'error');
      return;
    }
    updateDisplayName(displayName);
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(workspace.invite_code);
      setCopied(true);
      showToast('Invite code copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Invite code: ${workspace.invite_code}`);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
          Settings
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Manage your profile and view your shared workspace details.
        </p>
      </div>

      {/* Your Profile */}
      <Card>
        <div className="flex items-center gap-3.5 mb-5">
          <Avatar
            name={currentUser.display_name}
            tone={currentUser.tone}
            size="lg"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-medium text-ink">
                {currentUser.display_name}
              </h2>
              <Badge tone="blush">You</Badge>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{currentUser.email}</p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div>
            <label
              htmlFor="display-name"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Display Name
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={
                  displayName.trim() === '' ||
                  displayName.trim() === currentUser.display_name
                }
              >
                Update Name
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Partner Information */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-blush" />
            <h2 className="font-display text-base font-medium text-ink">
              Your Partner
            </h2>
          </div>
          <Badge tone="sage">Connected</Badge>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-cream border border-border-soft/80">
          <div className="flex items-center gap-3">
            <Avatar name={partner.display_name} tone={partner.tone} size="md" />
            <div>
              <p className="text-sm font-medium text-ink">
                {partner.display_name}
              </p>
              <p className="text-xs text-ink-muted">{partner.email}</p>
              <p className="text-[11px] text-ink-subtle mt-0.5">
                Joined {formatDateTime(partner.created_at)}
              </p>
            </div>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={switchActivePartner}
            title="Phase 1 mock preview helper"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Preview as {partner.display_name}
          </Button>
        </div>
      </Card>

      {/* Shared Workspace Info */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-lavender" />
          <h2 className="font-display text-base font-medium text-ink">
            Shared Workspace
          </h2>
        </div>

        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between py-2 border-b border-border-soft/70">
            <span className="text-ink-muted">Workspace Name</span>
            <span className="font-medium text-ink">{workspace.name} ♡</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border-soft/70">
            <span className="text-ink-muted">Members</span>
            <span className="font-medium text-ink">2 / 2 partners</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-ink-muted">Invite Code</p>
              <p className="text-[11px] text-ink-subtle">
                Used to pair two partners in Phase 2
              </p>
            </div>
            <div className="flex items-center gap-2">
              <code className="px-2.5 py-1 rounded-lg bg-cream border border-border-soft text-xs font-semibold tracking-wider text-ink">
                {workspace.invite_code}
              </code>
              <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-sage" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Account Actions */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-ink">Sign Out</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Sign out of your Little Space session on this device.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLogoutConfirmOpen(true)}
            className="text-danger border-danger-soft hover:bg-danger-soft self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log Out
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={signOutMock}
        title="Log out of Little Space?"
        message="You can sign right back into the Phase 1 preview anytime."
        confirmLabel="Log Out"
      />
    </div>
  );
}
