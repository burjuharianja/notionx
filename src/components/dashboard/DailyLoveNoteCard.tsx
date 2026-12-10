import { useEffect, useState, type FormEvent } from 'react';
import { Heart, Pencil, Check, X, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { formatRelativeTime } from '../../utils/date';

export function DailyLoveNoteCard() {
  const { updateLoveNote } = useAuth();
  const { workspace, getProfileById, showToast } = useWorkspace();

  const noteContent = workspace?.love_note_content ?? '';
  const updatedBy = getProfileById(workspace?.love_note_updated_by);
  const updatedAt = workspace?.love_note_updated_at ?? null;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(noteContent);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(noteContent);
    }
  }, [noteContent, editing]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await updateLoveNote(draft);
    setSaving(false);

    if (error) {
      showToast(error, 'error');
      return;
    }

    setEditing(false);
    showToast('Daily Love Note disematkan ♡');
  };

  return (
    <div className="relative rounded-2xl bg-[#FFF5F8] border border-[#F2D7E0] p-5 shadow-[var(--shadow-card)] space-y-3">
      {/* Aesthetic tape pill */}
      <div
        aria-hidden="true"
        className="w-12 h-1.5 rounded-full bg-sakura/80 mx-auto -mt-1.5"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border-soft/90">
        <div className="flex items-center gap-1.5">
          <Heart className="w-3.5 h-3.5 text-blush fill-sakura" />
          <h2 className="notion-header-title">Pinned Love Note</h2>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={() => {
              setDraft(noteContent);
              setEditing(true);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-mauve hover:bg-blush-soft transition-colors cursor-pointer"
          >
            <Pencil className="w-3 h-3" />
            {noteContent ? 'Edit' : 'Tulis'}
          </button>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-3">
          <textarea
            rows={3}
            maxLength={280}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={saving}
            placeholder="Tulis pesan manis untuk pasanganmu hari ini... ♡"
            className="w-full px-3 py-2.5 text-sm font-display italic rounded-xl bg-surface border border-blush-border text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush resize-none disabled:opacity-60"
            autoFocus
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-ink-subtle">
              {draft.length}/280
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraft(noteContent);
                  setEditing(false);
                }}
                disabled={saving}
              >
                <X className="w-3.5 h-3.5" />
                Batal
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                Sematkan
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <>
          {noteContent ? (
            <p className="font-display italic text-[15px] text-mauve leading-relaxed whitespace-pre-line">
              &ldquo;{noteContent}&rdquo;
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="w-full text-left py-2 group cursor-pointer"
            >
              <p className="font-display italic text-sm text-ink-muted group-hover:text-blush transition-colors">
                &ldquo;Semangat hari ini sayang, nanti malam kita jajan enak
                ♡&rdquo;
              </p>
              <p className="text-[11px] text-blush mt-1">
                Klik untuk menulis love note pertamamu ✧
              </p>
            </button>
          )}

          {noteContent && (updatedBy || updatedAt) && (
            <div className="pt-2 border-t border-border-soft/70 flex items-center justify-between gap-2 text-[11px] text-ink-subtle">
              <div className="flex items-center gap-1.5 min-w-0">
                {updatedBy && (
                  <Avatar
                    name={updatedBy.display_name}
                    tone={updatedBy.tone}
                    size="xs"
                  />
                )}
                <span className="truncate text-ink-muted font-medium">
                  — {updatedBy?.display_name ?? 'Partner'}
                </span>
              </div>
              {updatedAt && (
                <span className="shrink-0">
                  {formatRelativeTime(updatedAt)}
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
