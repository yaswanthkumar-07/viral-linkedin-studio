import { useState } from 'react';
import { Calendar as CalendarIcon, CalendarPlus, CheckCircle2, Download, Plus, Trash2 } from 'lucide-react';
import { downloadBatchIcs, downloadSingleIcs } from '../lib/ics';
import { SUGGESTED_POSTING_WINDOWS, TIMEZONES } from '../shared/constants';
import type { CalendarSlot } from '../shared/schema';

interface CalendarViewProps {
  slots: CalendarSlot[];
  defaultTimezone: string;
  onAddSlot: (slot: CalendarSlot) => void;
  onCycleStatus: (id: string) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function CalendarView({
  slots,
  defaultTimezone,
  onAddSlot,
  onCycleStatus,
  onDelete,
  onNotify,
}: CalendarViewProps) {
  const [title, setTitle] = useState('');
  const [dateISO, setDateISO] = useState(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [time24, setTime24] = useState('09:30');
  const [timezone, setTimezone] = useState(defaultTimezone);
  const [postText, setPostText] = useState('');

  const sorted = [...slots].sort((a, b) =>
    `${a.dateISO} ${a.time24}`.localeCompare(`${b.dateISO} ${b.time24}`)
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddSlot({
      id: `cal_${Date.now()}`,
      dateISO,
      time24,
      timezone,
      title: title.trim(),
      postText: postText.trim() || title.trim(),
      hashtags: [],
      status: 'draft',
    });
    setTitle('');
    setPostText('');
    onNotify('Added slot to Publishing Prep Calendar.');
  };

  const handleBatchExport = () => {
    if (sorted.length === 0) return;
    downloadBatchIcs(
      sorted.map((s) => ({
        id: s.id,
        title: s.title,
        description: s.postText,
        startUtc: new Date(`${s.dateISO}T${s.time24}:00`),
      }))
    );
    onNotify(`Exported ${sorted.length} calendar events (.ics).`);
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
            <CalendarIcon className="h-6 w-6 text-indigo-400" />
            Publishing Prep Calendar
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Plan manually and export `.ics` reminders. This does not auto-publish or schedule directly on LinkedIn.
          </p>
        </div>
        {sorted.length > 0 && (
          <button
            type="button"
            onClick={handleBatchExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer self-start"
          >
            <Download className="h-3.5 w-3.5" />
            Export All (.ICS)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleAdd} className="lg:col-span-5 glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">Plan a publishing slot</h2>
          <div>
            <label htmlFor="cal-title" className="block text-xs text-slate-300 mb-1">Topic / Title</label>
            <input
              id="cal-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Share Python certification takeaways"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cal-date" className="block text-xs text-slate-300 mb-1">Date</label>
              <input
                id="cal-date"
                type="date"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="cal-time" className="block text-xs text-slate-300 mb-1">Time</label>
              <input
                id="cal-time"
                type="time"
                value={time24}
                onChange={(e) => setTime24(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cal-tz" className="block text-xs text-slate-300 mb-1">Timezone</label>
            <select
              id="cal-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-2 text-xs text-white"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cal-text" className="block text-xs text-slate-300 mb-1">Notes / Draft</label>
            <textarea
              id="cal-text"
              rows={3}
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              placeholder="Paste your draft or checklist reminder..."
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white resize-y"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Reminder Slot
          </button>

          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-300">
              General Suggested Windows (not personalized analytics)
            </p>
            {SUGGESTED_POSTING_WINDOWS.map((w) => (
              <div key={w.label} className="text-[11px] text-slate-400 flex justify-between">
                <span className="font-mono text-indigo-300">{w.label}</span>
                <span>{w.day}</span>
              </div>
            ))}
          </div>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {sorted.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              No planned posts yet. Click "Add to Calendar" on any generated post in Studio, or create a reminder on the left.
            </div>
          ) : (
            sorted.map((slot) => (
              <div key={slot.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center flex-wrap gap-1.5 mb-1">
                      <span className="font-mono text-xs text-indigo-300">
                        {slot.dateISO} · {slot.time24} ({slot.timezone === 'Asia/Kolkata' ? 'IST' : slot.timezone})
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] capitalize ${
                          slot.status === 'posted'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : slot.status === 'ready'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-700/70 text-slate-300'
                        }`}
                      >
                        {slot.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{slot.title}</h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete slot"
                    onClick={() => onDelete(slot.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-slate-400 line-clamp-3 whitespace-pre-line">{slot.postText}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      downloadSingleIcs({
                        title: slot.title,
                        description: slot.postText,
                        startUtc: new Date(`${slot.dateISO}T${slot.time24}:00`),
                      });
                      onNotify('Downloaded .ics invite.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-indigo-400" />
                    .ICS
                  </button>
                  <button
                    type="button"
                    onClick={() => onCycleStatus(slot.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Cycle Status
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
