import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Plus,
  Sparkles,
  Heart,
  Pencil,
  Trash2,
  Loader2,
  Dices,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Avatar } from '../components/ui/Avatar';
import { DataErrorBanner, PageLoadingState } from '../components/ui/LoadingState';
import { formatDateTime } from '../utils/date';
import type { BucketCategory, BucketListItem } from '../types';

const CATEGORIES: BucketCategory[] = [
  'Travel',
  'Food & Coffee',
  'Movies & Cozy',
  'Outdoors',
  'Together',
];

const categoryTone: Record<
  string,
  'blush' | 'lavender' | 'sage' | 'amber' | 'neutral'
> = {
  Travel: 'lavender',
  'Food & Coffee': 'amber',
  'Movies & Cozy': 'blush',
  Outdoors: 'sage',
  Together: 'blush',
};

export function BucketListPage() {
  const {
    bucketList,
    loadingData,
    dataError,
    refreshData,
    getProfileById,
    addBucketItem,
    updateBucketItem,
    toggleBucketItem,
    deleteBucketItem,
    showToast,
  } = useWorkspace();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BucketListItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<BucketListItem | null>(null);

  // Date Roulette state
  const [rouletteOpen, setRouletteOpen] = useState(false);
  const [rouletteRolling, setRouletteRolling] = useState(false);
  const [roulettePick, setRoulettePick] = useState<BucketListItem | null>(null);
  const rollTimerRef = useRef<number | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Together');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const completedCount = bucketList.filter((i) => i.is_completed).length;
  const totalCount = bucketList.length;
  const progressPct =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const filteredItems = useMemo(() => {
    return bucketList
      .filter((item) =>
        categoryFilter === 'all' ? true : item.category === categoryFilter
      )
      .sort((a, b) => Number(a.is_completed) - Number(b.is_completed));
  }, [bucketList, categoryFilter]);

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setDescription('');
    setCategory('Together');
    setError('');
    setSaving(false);
    setModalOpen(true);
  };

  const incompleteCandidates = useMemo(() => {
    return bucketList.filter(
      (item) =>
        !item.is_completed &&
        (categoryFilter === 'all' ? true : item.category === categoryFilter)
    );
  }, [bucketList, categoryFilter]);

  const spinDateRoulette = (avoidId?: string) => {
    if (incompleteCandidates.length === 0) {
      showToast(
        categoryFilter === 'all'
          ? 'Semua bucket list sudah selesai! Tambahkan ide baru dulu ♡'
          : `Belum ada rencana yang belum selesai di kategori "${categoryFilter}".`,
        'error'
      );
      return;
    }

    if (rollTimerRef.current) {
      window.clearTimeout(rollTimerRef.current);
    }

    setRouletteOpen(true);
    setRouletteRolling(true);

    const pool =
      incompleteCandidates.length > 1 && avoidId
        ? incompleteCandidates.filter((item) => item.id !== avoidId)
        : incompleteCandidates;

    const chosen = pool[Math.floor(Math.random() * pool.length)];

    rollTimerRef.current = window.setTimeout(() => {
      setRoulettePick(chosen);
      setRouletteRolling(false);
    }, 380);
  };

  const openEdit = (item: BucketListItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category);
    setError('');
    setSaving(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter something you want to do together.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
    };

    setSaving(true);
    const ok = editingItem
      ? await updateBucketItem(editingItem.id, payload)
      : await addBucketItem(payload);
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
            Bucket <span className="italic font-normal text-blush">List</span> ♡
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Little dreams, weekend adventures, and memories to check off together.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Button
            variant="lavender"
            size="md"
            onClick={() => spinDateRoulette()}
          >
            <Sparkles className="w-4 h-4" />
            Pick a Date ✨
          </Button>
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Add Dream
          </Button>
        </div>
      </div>

      {dataError && (
        <DataErrorBanner message={dataError} onRetry={() => void refreshData()} />
      )}

      {/* Completion Progress Card */}
      <Card>
        <div className="notion-header !mb-3">
          <span className="notion-header-title">Memories Checked Off</span>
          <Badge tone="blush">
            {totalCount - completedCount} still to go ✧
          </Badge>
        </div>
        <div className="flex items-baseline justify-between gap-3 mb-3">
          <p className="font-display text-2xl font-medium text-ink">
            {completedCount} of {totalCount}{' '}
            <span className="italic font-normal text-blush">completed</span>
          </p>
          <span className="text-xs font-semibold text-mauve">
            {progressPct}%
          </span>
        </div>
        <ProgressBar value={progressPct} tone="sakura" />
      </Card>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-blush-soft text-blush border-blush-border'
              : 'bg-surface text-ink-muted border-border-soft hover:text-ink'
          }`}
        >
          All ({bucketList.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = bucketList.filter((i) => i.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-lavender-soft text-lavender border-lavender-border'
                  : 'bg-surface text-ink-muted border-border-soft hover:text-ink'
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Bucket List Items */}
      {loadingData ? (
        <PageLoadingState label="Loading your bucket list..." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="w-5 h-5" />}
          title={
            categoryFilter === 'all'
              ? 'Your bucket list is empty'
              : 'Nothing in this category yet'
          }
          description="Add a place to visit, a cozy date night, or a tiny goal for the two of you."
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="w-3.5 h-3.5" />
              Add Bucket List Item
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => {
            const creator = getProfileById(item.created_by);
            return (
              <Card
                key={item.id}
                padding="sm"
                hoverable
                className={item.is_completed ? 'bg-surface/75' : ''}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleBucketItem(item.id)}
                    aria-label={
                      item.is_completed
                        ? 'Mark as not done yet'
                        : 'Mark as completed'
                    }
                    className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                      item.is_completed
                        ? 'bg-blush border-blush text-white shadow-[0_2px_6px_rgba(192,108,132,0.28)]'
                        : 'border-border-soft bg-cream hover:border-blush'
                    }`}
                  >
                    {item.is_completed ? (
                      <Heart className="w-3 h-3 fill-white stroke-white" />
                    ) : (
                      <Heart className="w-3 h-3 text-blush/35" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        className={`text-sm font-medium leading-snug ${
                          item.is_completed
                            ? 'line-through text-ink-subtle'
                            : 'text-ink'
                        }`}
                      >
                        {item.title}
                      </h3>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          aria-label="Edit bucket list item"
                          className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-warm cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          aria-label="Delete bucket list item"
                          className="p-1 rounded-lg text-ink-subtle hover:text-danger hover:bg-danger-soft cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {item.description && (
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                      <div className="flex items-center gap-2">
                        {item.category && (
                          <Badge tone={categoryTone[item.category] ?? 'neutral'}>
                            {item.category}
                          </Badge>
                        )}
                        {item.is_completed && item.completed_at && (
                          <span className="text-[11px] text-blush font-medium">
                            ✧ Done {formatDateTime(item.completed_at)}
                          </span>
                        )}
                      </div>

                      {creator && (
                        <div className="flex items-center gap-1.5 text-[11px] text-ink-subtle">
                          <Avatar
                            name={creator.display_name}
                            tone={creator.tone}
                            size="xs"
                          />
                          <span>{creator.display_name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editingItem ? 'Edit Bucket List Item' : 'Add to Bucket List'}
        description="Something lovely for the two of you to do."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="bucket-title"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              What do you want to do?
            </label>
            <input
              id="bucket-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              disabled={saving}
              placeholder="e.g., Visit a new city by train"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors disabled:opacity-60"
              autoFocus
            />
            {error && <p className="text-xs text-danger mt-1">{error}</p>}
          </div>

          <div>
            <label
              htmlFor="bucket-desc"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Little details <span className="text-ink-subtle font-normal">(optional)</span>
            </label>
            <textarea
              id="bucket-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={saving}
              placeholder="When, where, or anything to remember..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-lavender transition-colors resize-none disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="bucket-category"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Category <span className="text-ink-subtle font-normal">(optional)</span>
            </label>
            <select
              id="bucket-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-lavender transition-colors disabled:opacity-60"
            >
              <option value="">No category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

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
              ) : editingItem ? (
                'Save Changes'
              ) : (
                'Add to List'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Date Roulette Surprise Modal */}
      <Modal
        open={rouletteOpen}
        onClose={() => setRouletteOpen(false)}
        title="Date Roulette ✨"
        description={
          categoryFilter === 'all'
            ? 'Takdir kecil memilih rencana kencan kalian berikutnya ♡'
            : `Dipilih acak dari kategori ${categoryFilter} ♡`
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-5 text-center">
          <div
            className={`relative p-6 rounded-2xl border border-blush-border bg-gradient-to-br from-[#FBECEF] via-[#FFF7F9] to-[#F5EEF9] transition-all duration-300 ${
              rouletteRolling ? 'scale-[0.98] opacity-75' : 'scale-100 opacity-100'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-surface border border-blush-border text-blush flex items-center justify-center mx-auto mb-3 shadow-xs">
              {rouletteRolling ? (
                <Dices className="w-5 h-5 animate-spin text-mauve" />
              ) : (
                <Heart className="w-5 h-5 fill-sakura text-blush" />
              )}
            </div>

            {rouletteRolling || !roulettePick ? (
              <div className="py-3 space-y-1">
                <p className="font-display italic text-lg text-mauve">
                  Mengacak ide manis untuk kalian...
                </p>
                <p className="text-xs text-ink-subtle">✧ sebentar ya ✧</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {roulettePick.category && (
                  <Badge tone={categoryTone[roulettePick.category] ?? 'blush'}>
                    {roulettePick.category}
                  </Badge>
                )}
                <h3 className="font-display text-2xl font-medium text-ink leading-snug">
                  {roulettePick.title}
                </h3>
                {roulettePick.description && (
                  <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                    {roulettePick.description}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Button
              variant="secondary"
              size="md"
              className="w-full sm:w-auto"
              disabled={rouletteRolling}
              onClick={() => spinDateRoulette(roulettePick?.id)}
            >
              <Dices className="w-4 h-4" />
              Acak Lagi 🎲
            </Button>

            <Button
              variant="primary"
              size="md"
              className="w-full sm:w-auto"
              disabled={rouletteRolling || !roulettePick}
              onClick={() => {
                if (roulettePick) {
                  showToast(`Yay! Rencana dipilih: "${roulettePick.title}" ♡`);
                }
                setRouletteOpen(false);
              }}
            >
              Let&apos;s Do This! ♡
            </Button>
          </div>

          {!rouletteRolling && roulettePick && (
            <button
              type="button"
              onClick={() => {
                const picked = roulettePick;
                setRouletteOpen(false);
                void toggleBucketItem(picked.id);
              }}
              className="text-xs text-ink-subtle hover:text-blush transition-colors cursor-pointer"
            >
              Sudah dilakukan? Tandai selesai sekarang ✧
            </button>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={() => {
          if (deletingItem) void deleteBucketItem(deletingItem.id);
        }}
        title="Remove from bucket list?"
        message={`"${deletingItem?.title ?? ''}" will be removed from your shared bucket list.`}
        confirmLabel="Remove"
      />
    </div>
  );
}
