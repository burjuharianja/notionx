import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Loader2, Plus, Check, X, Repeat, Clock, ListChecks } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useWorkspace, type TaskInput } from '../../context/WorkspaceContext';
import type {
  SubtaskItem,
  Task,
  TaskPriority,
  TaskRepeatRule,
  TaskStatus,
} from '../../types';
import { getOffsetDate, getTodayISO } from '../../utils/date';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultStatus?: TaskStatus;
}

const TIME_PRESETS = ['12:00', '17:00', '23:59'];

export function TaskFormModal({
  open,
  onClose,
  editingTask = null,
  defaultStatus = 'todo',
}: TaskFormModalProps) {
  const { profiles, currentUser, addTask, updateTask } = useWorkspace();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<string>(getTodayISO());
  const [dueTime, setDueTime] = useState<string>('');
  const [repeatRule, setRepeatRule] = useState<TaskRepeatRule>('none');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [assignedTo, setAssignedTo] = useState<string>(currentUser?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    setNewSubtask('');
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDueDate(editingTask.due_date ?? '');
      setDueTime(editingTask.due_time ?? '');
      setRepeatRule(editingTask.repeat_rule ?? 'none');
      setSubtasks(
        Array.isArray(editingTask.subtasks) ? [...editingTask.subtasks] : []
      );
      setAssignedTo(editingTask.assigned_to ?? '');
    } else {
      setTitle('');
      setDescription('');
      setStatus(defaultStatus);
      setPriority('medium');
      setDueDate(getTodayISO());
      setDueTime('');
      setRepeatRule('none');
      setSubtasks([]);
      setAssignedTo(currentUser?.id ?? '');
    }
  }, [open, editingTask, defaultStatus, currentUser?.id]);

  const handleAddSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    const item: SubtaskItem = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      is_completed: false,
    };
    setSubtasks((prev) => [...prev, item]);
    setNewSubtask('');
  };

  const handleSubtaskKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSubtask();
    }
  };

  const toggleSubtask = (id: string) => {
    setSubtasks((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, is_completed: !s.is_completed } : s
      )
    );
  };

  const removeSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please add a task title.');
      return;
    }

    // If user typed a subtask in the input and forgot to press +, include it cleanly
    const finalSubtasks = newSubtask.trim()
      ? [
          ...subtasks,
          {
            id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: newSubtask.trim(),
            is_completed: false,
          },
        ]
      : subtasks;

    const payload: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      due_date: dueDate ? dueDate : null,
      due_time: dueDate && dueTime ? dueTime : null,
      subtasks: finalSubtasks,
      repeat_rule: repeatRule,
      assigned_to: assignedTo ? assignedTo : null,
    };

    setSaving(true);
    const ok = editingTask
      ? await updateTask(editingTask.id, payload)
      : await addTask(payload);
    setSaving(false);

    if (ok) {
      onClose();
    }
  };

  const todayISO = getTodayISO();
  const tomorrowISO = getOffsetDate(1);

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={editingTask ? 'Edit Task' : 'New Shared Task'}
      description={
        editingTask
          ? 'Update details for this shared task.'
          : 'Plan something together or assign it to a partner.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="task-title"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Title
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            disabled={saving}
            placeholder="e.g., Pick up flowers for Sunday dinner"
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            autoFocus
          />
          {error && <p className="text-xs text-danger mt-1">{error}</p>}
        </div>

        <div>
          <label
            htmlFor="task-description"
            className="block text-xs font-medium text-ink-muted mb-1.5"
          >
            Description{' '}
            <span className="text-ink-subtle font-normal">(optional)</span>
          </label>
          <textarea
            id="task-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={saving}
            placeholder="Add any helpful notes or details..."
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors resize-none disabled:opacity-60"
          />
        </div>

        {/* Status & Priority */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-status"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="task-priority"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {/* Due Date & Due Time with Quick Presets */}
        <div className="p-3.5 rounded-2xl bg-cream/70 border border-border-soft/90 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-due"
                className="block text-xs font-medium text-ink-muted mb-1.5"
              >
                Tanggal Deadline
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  if (!e.target.value) setDueTime('');
                }}
                disabled={saving}
                className="w-full px-3 py-2 text-sm rounded-xl bg-surface border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDueDate(todayISO)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    dueDate === todayISO
                      ? 'bg-blush-soft text-mauve border-blush-border'
                      : 'bg-surface text-ink-muted border-border-soft hover:text-ink'
                  }`}
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDueDate(tomorrowISO)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                    dueDate === tomorrowISO
                      ? 'bg-blush-soft text-mauve border-blush-border'
                      : 'bg-surface text-ink-muted border-border-soft hover:text-ink'
                  }`}
                >
                  Besok
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="task-time"
                className="flex items-center gap-1 text-xs font-medium text-ink-muted mb-1.5"
              >
                <Clock className="w-3 h-3 text-blush" />
                <span>
                  Jam Deadline{' '}
                  <span className="text-ink-subtle font-normal">(opsional)</span>
                </span>
              </label>
              <input
                id="task-time"
                type="time"
                value={dueTime}
                onChange={(e) => {
                  setDueTime(e.target.value);
                  if (e.target.value && !dueDate) {
                    setDueDate(todayISO);
                  }
                }}
                disabled={saving}
                className="w-full px-3 py-2 text-sm rounded-xl bg-surface border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
              />
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      if (!dueDate) setDueDate(todayISO);
                      setDueTime(preset);
                    }}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      dueTime === preset
                        ? 'bg-blush-soft text-mauve border-blush-border'
                        : 'bg-surface text-ink-muted border-border-soft hover:text-ink'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
                {dueTime && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setDueTime('')}
                    className="px-2 py-0.5 rounded-full text-[11px] font-medium text-danger bg-danger-soft border border-danger/20 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Hapus Jam
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Assign To & Repeat Rule */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-assignee"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Assign To
            </label>
            <select
              id="task-assignee"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            >
              <option value="">Unassigned</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                  {p.id === currentUser?.id ? ' (You)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-repeat"
              className="flex items-center gap-1 text-xs font-medium text-ink-muted mb-1.5"
            >
              <Repeat className="w-3 h-3 text-lavender" />
              <span>Pengulangan</span>
            </label>
            <select
              id="task-repeat"
              value={repeatRule}
              onChange={(e) => setRepeatRule(e.target.value as TaskRepeatRule)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            >
              <option value="none">Tidak Berulang</option>
              <option value="daily">Setiap Hari</option>
              <option value="weekly">Setiap Minggu</option>
            </select>
          </div>
        </div>

        {/* Checklist / Subtasks */}
        <div className="space-y-2">
          <label
            htmlFor="new-subtask"
            className="flex items-center justify-between text-xs font-medium text-ink-muted"
          >
            <span className="inline-flex items-center gap-1.5">
              <ListChecks className="w-3.5 h-3.5 text-blush" />
              <span>
                Checklist / Subtasks{' '}
                <span className="text-ink-subtle font-normal">(opsional)</span>
              </span>
            </span>
            {subtasks.length > 0 && (
              <span className="text-[11px] text-mauve">
                {subtasks.filter((s) => s.is_completed).length}/{subtasks.length}
              </span>
            )}
          </label>

          <div className="flex gap-2">
            <input
              id="new-subtask"
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={handleSubtaskKeyDown}
              disabled={saving}
              placeholder="Tambah item checklist lalu tekan Enter..."
              className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddSubtask}
              disabled={saving || !newSubtask.trim()}
              aria-label="Add checklist item"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {subtasks.length > 0 && (
            <ul className="space-y-1.5 pt-1 max-h-36 overflow-y-auto pr-0.5">
              {subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-cream/80 border border-border-soft/80"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(sub.id)}
                    aria-label={
                      sub.is_completed ? 'Uncheck item' : 'Check item'
                    }
                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      sub.is_completed
                        ? 'bg-blush border-blush text-white'
                        : 'bg-surface border-border-soft hover:border-blush'
                    }`}
                  >
                    {sub.is_completed && (
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    )}
                  </button>
                  <span
                    className={`flex-1 text-xs truncate ${
                      sub.is_completed
                        ? 'line-through text-ink-subtle'
                        : 'text-ink'
                    }`}
                  >
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSubtask(sub.id)}
                    aria-label="Remove checklist item"
                    className="p-0.5 rounded text-ink-subtle hover:text-danger transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Saving...
              </>
            ) : editingTask ? (
              'Save Changes'
            ) : (
              'Add Task'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
