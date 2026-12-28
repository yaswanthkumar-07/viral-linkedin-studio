import { buildIcsCalendar } from '../shared/security';

export function downloadSingleIcs(params: {
  title: string;
  description: string;
  startUtc: Date;
  filename?: string;
}): void {
  const ics = buildIcsCalendar([
    {
      uid: `${Date.now()}@viral-linkedin-studio`,
      title: `LinkedIn Post: ${params.title}`,
      description: params.description,
      startUtc: params.startUtc,
      durationMinutes: 30,
    },
  ]);
  triggerIcsDownload(ics, params.filename ?? 'linkedin-post.ics');
}

export function downloadBatchIcs(
  events: Array<{
    id: string;
    title: string;
    description: string;
    startUtc: Date;
  }>,
  filename = 'linkedin-content-calendar.ics'
): void {
  const ics = buildIcsCalendar(
    events.map((e) => ({
      uid: `${e.id}@viral-linkedin-studio`,
      title: `LinkedIn Post: ${e.title}`,
      description: e.description,
      startUtc: e.startUtc,
      durationMinutes: 30,
    }))
  );
  triggerIcsDownload(ics, filename);
}

function triggerIcsDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Compute next upcoming occurrence of a weekday + HH:mm in a simple UTC offset friendly way.
 */
export function nextSuggestedDate(dayName: string, time24: string): Date {
  const dayMap: Record<string, number> = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };
  const target = dayMap[dayName] ?? 2;
  const now = new Date();
  const result = new Date(now);
  let diff = (target - now.getDay() + 7) % 7;
  if (diff === 0) diff = 7;
  result.setDate(now.getDate() + diff);
  const [hh, mm] = time24.split(':').map(Number);
  result.setHours(hh || 9, mm || 30, 0, 0);
  return result;
}
