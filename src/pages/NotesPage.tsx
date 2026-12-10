import { useMemo, useState, type FormEvent } from 'react';
import {
  Plus,
  Search,
  StickyNote,
  Pencil,
  Trash2,
  Clock,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Avatar } from '../components/ui/Avatar';
import { DataErrorBanner, PageLoadingState } from '../components/ui/LoadingState';
import { formatDateTime } from '../utils/date';
import type { Note } from '../types';

export function NotesPage() {
  const {
    notes,
    loadingData,
    dataError,
    refreshData,
    getProfileById,
    addNote,
    updateNote,
    deleteNote,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q)
      );
  }, [notes, searchQuery]);

  const openCreate = () => {
    setEditingNote(null);
    setTitle('');
    setContent('');
    setError('');
    setSaving(false);
    setModalOpen(true);
  };

  const openSundayReset = () => {
    const todayLabel = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    setEditingNote(null);
    setTitle(`Sunday Reset — ${todayLabel}`);
    setContent(
      [
        '1. Hal yang paling aku banggakan minggu ini:',
        '- ',
        '',
        '2. Fokus utama kita minggu depan:',
        '- ',
        '',
        '3. Satu hal kecil darimu yang paling aku syukuri minggu ini:',
        '- ',
      ].join('\n')
    );
    setError('');
    setSaving(false);
    setModalOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditingNote(note);
    setTitle(note.title);
    setContent(note.content);
    setError('');
    setSaving(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please give your note a title.');
      return;
    }
    if (!content.trim()) {
      setError('Please write something in your note.');
      return;
    }

    setSaving(true);
    const ok = editingNote
      ? await updateNote(editingNote.id, {
          title: title.trim(),
          content: content.trim(),
        })
      : await addNote({
          title: title.trim(),
          content: content.trim(),
        });
    setSaving(false);

    if (ok) {
      setModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
            Little <span className="italic font-normal text-blush">Notes</span> ♡
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            A cozy spot for favorite places, movie lists, and little reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button variant="lavender" size="md" onClick={openSundayReset}>
            <Sparkles className="w-4 h-4" />
            Sunday Reset ✨
          </Button>
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New Note
          </Button>
        </div>
      </div>

      {dataError && (
        <DataErrorBanner message={dataError} onRetry={() => void refreshData()} />
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search notes..."
          className="w-full pl-9 pr-3.5 py-2.5 text-sm rounded-xl bg-surface border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors"
        />
      </div>

      {/* Notes Grid */}
      {loadingData ? (
        <PageLoadingState label="Loading your little notes..." />
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={<StickyNote className="w-5 h-5" />}
          title={searchQuery ? 'No notes found' : 'No little notes yet'}
          description={
            searchQuery
              ? 'Try searching with a different keyword.'
              : 'Write down your favorite cafes, gift ideas, or cozy weekend plans.'
          }
          action={
            searchQuery ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSearchQuery('')}
              >
                Clear Search
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" />
                Write First Note
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note, idx) => {
            const author = getProfileById(note.created_by);
            const stickyTheme =
              idx % 3 === 0
                ? 'bg-[#FFF5F8] border-[#F3D4DF]'
                : idx % 3 === 1
                  ? 'bg-[#FFFBF3] border-[#F2E2CE]'
                  : 'bg-[#F8F2FC] border-[#E4D3F2]';
            const tapeColor =
              idx % 3 === 0
                ? 'bg-sakura/70'
                : idx % 3 === 1
                  ? 'bg-[#F5E0C5]/75'
                  : 'bg-lavender-border/75';
            return (
              <Card
                key={note.id}
                hoverable
                className={`relative flex flex-col justify-between gap-4 ${stickyTheme}`}
              >
                {/* Delicate aesthetic sticky-note tape accent */}
                <span
                  aria-hidden="true"
                  className={`w-12 h-1.5 rounded-full mx-auto -mt-1 mb-0.5 ${tapeColor}`}
                />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-medium text-ink leading-snug">
                      {note.title}
                    </h2>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(note)}
                        aria-label="Edit note"
                        className="p-1.5 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-warm transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingNote(note)}
                        aria-label="Delete note"
                        className="p-1.5 rounded-lg text-ink-subtle hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-ink-muted mt-2.5 whitespace-pre-line leading-relaxed line-clamp-6">
                    {note.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-border-soft/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <div className="flex items-center gap-1.5">
                      {author && (
                        <Avatar
                          name={author.display_name}
                          tone={author.tone}
                          size="xs"
                        />
                      )}
                      <span>{author?.display_name ?? 'Partner'}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Clock className="w-3 h-3" />
                      Updated {formatDateTime(note.updated_at)}
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-subtle">
                    Created {formatDateTime(note.created_at)}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Note Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editingNote ? 'Edit Note' : 'New Little Note'}
        description="Shared automatically with both partners."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="note-title"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Title
            </label>
            <input
              id="note-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              disabled={saving}
              placeholder="e.g., Cafes we want to try"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors disabled:opacity-60"
              autoFocus
            />
          </div>

          <div>
            <label
              htmlFor="note-content"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Content
            </label>
            <textarea
              id="note-content"
              rows={6}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (error) setError('');
              }}
              disabled={saving}
              placeholder="Write your note here..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors resize-y disabled:opacity-60"
            />
          </div>

          {error && <p className="text-xs text-danger">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving...
                </>
              ) : editingNote ? (
                'Save Changes'
              ) : (
                'Save Note'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingNote)}
        onClose={() => setDeletingNote(null)}
        onConfirm={() => {
          if (deletingNote) void deleteNote(deletingNote.id);
        }}
        title="Delete this note?"
        message={`"${deletingNote?.title ?? ''}" will be permanently removed.`}
        confirmLabel="Delete Note"
      />
    </div>
  );
}
