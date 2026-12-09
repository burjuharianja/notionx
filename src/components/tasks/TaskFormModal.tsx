import { useEffect, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { useWorkspace, type TaskInput } from '../../context/WorkspaceContext';
import type { Task, TaskPriority, TaskStatus } from '../../types';
import { getTodayISO } from '../../utils/date';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultStatus?: TaskStatus;
}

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
  const [assignedTo, setAssignedTo] = useState<string>(currentUser?.id ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setSaving(false);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setDueDate(editingTask.due_date ?? '');
      setAssignedTo(editingTask.assigned_to ?? '');
    } else {
      setTitle('');
      setDescription('');
      setStatus(defaultStatus);
      setPriority('medium');
      setDueDate(getTodayISO());
      setAssignedTo(currentUser?.id ?? '');
    }
  }, [open, editingTask, defaultStatus, currentUser?.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please add a task title.');
      return;
    }

    const payload: TaskInput = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      due_date: dueDate ? dueDate : null,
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
            Description <span className="text-ink-subtle font-normal">(optional)</span>
          </label>
          <textarea
            id="task-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={saving}
            placeholder="Add any helpful notes or details..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors resize-none disabled:opacity-60"
          />
        </div>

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="task-due"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Due Date
            </label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={saving}
              className="w-full px-3 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush transition-colors disabled:opacity-60"
            />
          </div>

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
