import { useEffect, useState, type FormEvent } from 'react';
import {
  Heart,
  Copy,
  Check,
  LogOut,
  Users,
  RefreshCw,
  Loader2,
  UserMinus,
  DoorOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatDateTime } from '../utils/date';

export function SettingsPage() {
  const {
    user,
    profile,
    workspace,
    partnerProfile,
    memberCount,
    updateProfileName,
    removePartner,
    regenerateInviteCode,
    leaveWorkspace,
    refreshWorkspace,
    signOut,
  } = useAuth();
  const { showToast } = useWorkspace();

  const currentDisplayName =
    profile?.display_name ?? user?.email?.split('@')[0] ?? 'Partner';

  const [displayName, setDisplayName] = useState(currentDisplayName);
  const [savingName, setSavingName] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [removingPartner, setRemovingPartner] = useState(false);
  const [regeneratingCode, setRegeneratingCode] = useState(false);
  const [leavingWorkspace, setLeavingWorkspace] = useState(false);
  const [copied, setCopied] = useState(false);

  const [removePartnerConfirmOpen, setRemovePartnerConfirmOpen] =
    useState(false);
  const [regenCodeConfirmOpen, setRegenCodeConfirmOpen] = useState(false);
  const [leaveWorkspaceConfirmOpen, setLeaveWorkspaceConfirmOpen] =
    useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    setDisplayName(currentDisplayName);
  }, [currentDisplayName]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      showToast('Display name cannot be empty', 'error');
      return;
    }

    setSavingName(true);
    const { error } = await updateProfileName(displayName);
    setSavingName(false);

    if (error) {
      showToast(error, 'error');
      return;
    }
    showToast('Display name updated');
  };

  const handleCopyInvite = async () => {
    if (!workspace) return;
    try {
      await navigator.clipboard.writeText(workspace.invite_code);
      setCopied(true);
      showToast('Invite code copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(`Invite code: ${workspace.invite_code}`);
    }
  };

  const handleRefreshPartner = async () => {
    setRefreshing(true);
    await refreshWorkspace();
    setRefreshing(false);
    showToast('Workspace status refreshed');
  };

  const handleRemovePartner = async () => {
    setRemovingPartner(true);
    const { error } = await removePartner();
    setRemovingPartner(false);
    if (error) {
      showToast(error, 'error');
      return;
    }
    showToast('Partner removed from workspace');
  };

  const handleRegenerateCode = async () => {
    setRegeneratingCode(true);
    const { inviteCode, error } = await regenerateInviteCode();
    setRegeneratingCode(false);
    if (error || !inviteCode) {
      showToast(error ?? 'Failed to regenerate invite code', 'error');
      return;
    }
    showToast(`New invite code generated: ${inviteCode}`);
  };

  const handleLeaveWorkspace = async () => {
    setLeavingWorkspace(true);
    const { error } = await leaveWorkspace();
    setLeavingWorkspace(false);
    if (error) {
      showToast(error, 'error');
      return;
    }
    showToast('You have left the workspace');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
          Workspace{' '}
          <span className="italic font-normal text-blush">Settings</span> ♡
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Manage your profile, partner connection, and shared workspace.
        </p>
      </div>

      {/* Your Profile */}
      <Card>
        <div className="flex items-center gap-3.5 mb-5">
          <Avatar name={currentDisplayName} tone="blush" size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-medium text-ink">
                {currentDisplayName}
              </h2>
              <Badge tone="blush">You</Badge>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{user?.email}</p>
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
                disabled={savingName}
                className="flex-1 px-3.5 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={
                  savingName ||
                  displayName.trim() === '' ||
                  displayName.trim() === currentDisplayName
                }
              >
                {savingName ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  'Update Name'
                )}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Partner Information */}
      <Card>
        <div className="notion-header">
          <div className="flex items-center gap-2">
            <Heart className="w-3.5 h-3.5 text-blush fill-sakura" />
            <h2 className="notion-header-title">Your Partner</h2>
          </div>
          <Badge tone={partnerProfile ? 'sage' : 'amber'}>
            {partnerProfile ? 'Connected' : 'Waiting to join'}
          </Badge>
        </div>

        {partnerProfile ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-cream border border-border-soft/80">
            <div className="flex items-center gap-3">
              <Avatar
                name={partnerProfile.display_name}
                tone="lavender"
                size="md"
              />
              <div>
                <p className="text-sm font-medium text-ink">
                  {partnerProfile.display_name}
                </p>
                <p className="text-[11px] text-ink-subtle mt-0.5">
                  Joined {formatDateTime(partnerProfile.created_at)}
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              disabled={removingPartner}
              onClick={() => setRemovePartnerConfirmOpen(true)}
              className="text-danger border-danger-soft hover:bg-danger-soft self-start sm:self-auto shrink-0"
            >
              {removingPartner ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UserMinus className="w-3.5 h-3.5" />
              )}
              Remove Partner
            </Button>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-cream border border-border-soft/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-ink">
                Waiting for your partner ♡
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                Share the invite code below so your partner can join your Little
                Space.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefreshPartner}
              disabled={refreshing}
              className="self-start sm:self-auto shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
          </div>
        )}
      </Card>

      {/* Shared Workspace Info */}
      {workspace && (
        <Card>
          <div className="notion-header">
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-lavender" />
              <h2 className="notion-header-title">Shared Workspace</h2>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2 border-b border-border-soft/70">
              <span className="text-ink-muted">Workspace Name</span>
              <span className="font-medium text-ink">{workspace.name} ♡</span>
            </div>
            <div className="flex items-center justify-between py-2 border-b border-border-soft/70">
              <span className="text-ink-muted">Members</span>
              <span className="font-medium text-ink">
                {memberCount} / 2 partners
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between py-2 gap-3">
              <div>
                <p className="text-ink-muted">Invite Code</p>
                <p className="text-[11px] text-ink-subtle">
                  {memberCount >= 2
                    ? 'Workspace is full (2/2 members)'
                    : 'Share with your partner to join'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={regeneratingCode}
                  onClick={() => setRegenCodeConfirmOpen(true)}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${regeneratingCode ? 'animate-spin' : ''}`}
                  />
                  Regenerate Code
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Workspace & Account Actions */}
      <Card>
        <div className="notion-header">
          <h2 className="notion-header-title">Session &amp; Membership</h2>
        </div>

        <div className="divide-y divide-border-soft/70">
          {workspace && (
            <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Leave Workspace
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  Leave this shared workspace and return to Create / Join
                  Workspace onboarding.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={leavingWorkspace}
                onClick={() => setLeaveWorkspaceConfirmOpen(true)}
                className="text-danger border-danger-soft hover:bg-danger-soft self-start sm:self-auto shrink-0"
              >
                {leavingWorkspace ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DoorOpen className="w-3.5 h-3.5" />
                )}
                Leave Workspace
              </Button>
            </div>
          )}

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-ink">Sign Out</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Sign out of your Little Space account on this device.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setLogoutConfirmOpen(true)}
              className="text-danger border-danger-soft hover:bg-danger-soft self-start sm:self-auto shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </Button>
          </div>
        </div>
      </Card>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={removePartnerConfirmOpen}
        onClose={() => setRemovePartnerConfirmOpen(false)}
        onConfirm={() => void handleRemovePartner()}
        title="Remove partner from workspace?"
        message={`${partnerProfile?.display_name ?? 'Your partner'} will lose access to this shared workspace until they rejoin with an invite code.`}
        confirmLabel="Remove Partner"
      />

      <ConfirmDialog
        open={regenCodeConfirmOpen}
        onClose={() => setRegenCodeConfirmOpen(false)}
        onConfirm={() => void handleRegenerateCode()}
        title="Regenerate invite code?"
        message="A new random invite code will be generated immediately, and the old code will no longer work."
        confirmLabel="Regenerate Code"
        destructive={false}
      />

      <ConfirmDialog
        open={leaveWorkspaceConfirmOpen}
        onClose={() => setLeaveWorkspaceConfirmOpen(false)}
        onConfirm={() => void handleLeaveWorkspace()}
        title="Leave this workspace?"
        message="You will be removed from this workspace and taken back to the onboarding screen to create a new workspace or join another one."
        confirmLabel="Leave Workspace"
      />

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => void signOut()}
        title="Log out of Little Space?"
        message="You will need to sign in again to access your shared workspace."
        confirmLabel="Log Out"
      />
    </div>
  );
}
