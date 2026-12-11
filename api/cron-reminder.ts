import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

interface ReminderTaskRow {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  due_date: string;
  due_time: string | null;
  created_by: string;
}

interface CreatorProfileRow {
  id: string;
  display_name: string;
  whatsapp_number: string | null;
}

interface FonnteResponse {
  status?: boolean;
  reason?: string;
  detail?: string;
}

const PRIORITY_LABELS: Record<ReminderTaskRow['priority'], string> = {
  low: 'Low 🌿',
  medium: 'Medium ✨',
  high: 'High 🌸',
};

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * Returns tomorrow's date (H+1) in WIB (Asia/Jakarta, UTC+7) formatted as YYYY-MM-DD.
 * Uses fixed UTC+7 offset (Indonesia WIB does not observe DST) for timezone-safe reliability.
 */
function getTomorrowWIB(): string {
  const wibTomorrow = new Date(Date.now() + (7 + 24) * 60 * 60 * 1000);
  const year = wibTomorrow.getUTCFullYear();
  const month = String(wibTomorrow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibTomorrow.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateID(isoDate: string): string {
  const [year, monthStr, dayStr] = isoDate.split('-');
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  const monthName = INDONESIAN_MONTHS[monthIdx] ?? monthStr;
  return `${day} ${monthName} ${year}`;
}

function buildReminderMessage(
  displayName: string,
  task: ReminderTaskRow
): string {
  const priorityLabel = PRIORITY_LABELS[task.priority] ?? task.priority;
  const formattedDue = formatDateID(task.due_date);
  const dueTime = task.due_time?.trim();
  const deadlineText = dueTime
    ? `Besok, ${formattedDue} pukul ${dueTime} WIB`
    : `Besok, ${formattedDue}`;

  return [
    `Hai ${displayName} ♡`,
    ``,
    `Pengingat lembut dari *Little Space* ✨`,
    `Ada tugas yang deadline-nya *besok*:`,
    ``,
    `📌 *Tugas:* ${task.title}`,
    `🏷️ *Prioritas:* ${priorityLabel}`,
    `📅 *Deadline:* ${deadlineText}`,
    ``,
    `Semangat menyelesaikannya pelan-pelan ya! 🌷`,
  ].join('\n');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 1. Verify Bearer CRON_SECRET
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.authorization?.trim();

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // 2. Validate required server environment variables
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL
  )?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const fonnteToken = process.env.FONNTE_TOKEN?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(500).json({
      error:
        'Missing server configuration: VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.',
    });
  }

  if (!fonnteToken) {
    return res.status(500).json({
      error: 'Missing server configuration: FONNTE_TOKEN.',
    });
  }

  // 3. Initialize server-side Supabase admin client (bypasses RLS strictly on server)
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const tomorrowWIB = getTomorrowWIB();

  // 4. Query all unfinished tasks due tomorrow (WIB) that haven't been reminded yet
  const { data: tasksData, error: tasksError } = await supabaseAdmin
    .from('tasks')
    .select('id, title, priority, due_date, due_time, created_by')
    .eq('due_date', tomorrowWIB)
    .neq('status', 'done')
    .is('reminder_sent_at', null);

  if (tasksError) {
    return res.status(500).json({
      error: 'Failed to query upcoming tasks.',
      details: tasksError.message,
    });
  }

  const tasks = (tasksData ?? []) as ReminderTaskRow[];
  if (tasks.length === 0) {
    return res.status(200).json({
      ok: true,
      targetDateWIB: tomorrowWIB,
      totalMatched: 0,
      sent: 0,
      skippedNoWhatsapp: 0,
      failed: 0,
    });
  }

  // 5. Fetch creator profiles (display_name & whatsapp_number)
  const creatorIds = Array.from(new Set(tasks.map((t) => t.created_by)));
  const { data: profilesData, error: profilesError } = await supabaseAdmin
    .from('profiles')
    .select('id, display_name, whatsapp_number')
    .in('id', creatorIds);

  if (profilesError) {
    return res.status(500).json({
      error: 'Failed to query creator profiles.',
      details: profilesError.message,
    });
  }

  const profileMap = new Map<string, CreatorProfileRow>(
    ((profilesData ?? []) as CreatorProfileRow[]).map((p) => [p.id, p])
  );

  let sent = 0;
  let skippedNoWhatsapp = 0;
  let failed = 0;
  const errors: Array<{ taskId: string; reason: string }> = [];

  // 6. Send WhatsApp reminder via Fonnte and mark reminder_sent_at on success
  for (const task of tasks) {
    const creator = profileMap.get(task.created_by);
    const targetNumber = creator?.whatsapp_number?.trim();

    if (!creator || !targetNumber) {
      skippedNoWhatsapp += 1;
      continue;
    }

    const message = buildReminderMessage(creator.display_name, task);

    try {
      const fonnteRes = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          Authorization: fonnteToken,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target: targetNumber,
          message,
        }),
      });

      const fonnteBody = (await fonnteRes
        .json()
        .catch(() => ({}))) as FonnteResponse;

      if (!fonnteRes.ok || fonnteBody.status === false) {
        failed += 1;
        errors.push({
          taskId: task.id,
          reason:
            fonnteBody.reason ||
            fonnteBody.detail ||
            `Fonnte HTTP ${fonnteRes.status}`,
        });
        continue;
      }

      const { error: updateErr } = await supabaseAdmin
        .from('tasks')
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq('id', task.id);

      if (updateErr) {
        failed += 1;
        errors.push({
          taskId: task.id,
          reason: `Sent via Fonnte, but failed updating reminder_sent_at: ${updateErr.message}`,
        });
        continue;
      }

      sent += 1;
    } catch (err) {
      failed += 1;
      errors.push({
        taskId: task.id,
        reason: err instanceof Error ? err.message : 'Unknown fetch error',
      });
    }
  }

  return res.status(200).json({
    ok: true,
    targetDateWIB: tomorrowWIB,
    totalMatched: tasks.length,
    sent,
    skippedNoWhatsapp,
    failed,
    ...(errors.length > 0 ? { errors } : {}),
  });
}
