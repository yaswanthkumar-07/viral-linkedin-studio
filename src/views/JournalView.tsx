import { useMemo, useState } from 'react';
import { BookOpen, Plus, Sparkles, Trash2, AlertCircle } from 'lucide-react';
import { classifyContent, findSimilarTopics } from '../shared/intelligence';
import type { ContentCategory, JournalEntry, JournalEntryType } from '../shared/schema';

interface JournalViewProps {
  entries: JournalEntry[];
  onAdd: (entry: JournalEntry) => void;
  onDelete: (id: string) => void;
  onTurnIntoPost: (entry: JournalEntry) => void;
}

const ENTRY_TYPES: Array<{ id: JournalEntryType; label: string }> = [
  { id: 'learned', label: 'Learned' },
  { id: 'built', label: 'Built' },
  { id: 'completed', label: 'Completed' },
  { id: 'event', label: 'Attended Event' },
  { id: 'problem_solved', label: 'Problem Solved' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'skill', label: 'Skill Practiced' },
  { id: 'idea', label: 'Idea' },
];

export function JournalView({ entries, onAdd, onDelete, onTurnIntoPost }: JournalViewProps) {
  const [type, setType] = useState<JournalEntryType>('learned');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');

  const duplicates = useMemo(
    () =>
      title.trim().length > 8
        ? findSimilarTopics(
            title,
            entries.map((e) => ({ id: e.id, title: e.title }))
          )
        : [],
    [title, entries]
  );

  const weeklySummary = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    const recent = entries.filter((e) => new Date(e.date).getTime() >= weekAgo);
    const byType: Record<string, number> = {};
    for (const e of recent) byType[e.type] = (byType[e.type] ?? 0) + 1;
    return { count: recent.length, byType };
  }, [entries]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const category: ContentCategory = classifyContent(title, details).category;
    onAdd({
      id: `j_${Date.now()}`,
      date: new Date().toISOString(),
      type,
      title: title.trim(),
      details: details.trim(),
      tags: tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 6),
      category,
    });
    setTitle('');
    setDetails('');
    setTagsRaw('');
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-cyan-400" />
          Achievement Journal
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Quietly capture small real progress. No pressure to post every day — turn notes into posts whenever one feels worth sharing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Capture Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 glass-panel rounded-2xl p-4 sm:p-5 space-y-3.5">
          <h2 className="text-sm font-semibold text-white">Log a quick win or lesson</h2>
          <div className="flex flex-wrap gap-1.5">
            {ENTRY_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  type === t.id
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="j-title" className="block text-xs text-slate-300 mb-1">
              What happened?
            </label>
            <input
              id="j-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fixed CORS error in my Express + React app"
              className="w-full rounded-xl bg-slate-950/80 border border-slate-700/80 px-3 py-2 text-sm text-slate-100"
            />
            {duplicates.length > 0 && (
              <p className="mt-1.5 text-[11px] text-amber-300 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                Similar entry already logged: "{duplicates[0].title}"
              </p>
            )}
          </div>

          <div>
            <label htmlFor="j-details" className="block text-xs text-slate-300 mb-1">
              Quick details <span className="text-slate-500">(optional)</span>
            </label>
            <textarea
              id="j-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="What surprised you, what you changed, or links worth remembering..."
              className="w-full rounded-xl bg-slate-950/80 border border-slate-700/80 px-3 py-2 text-xs text-slate-100 resize-y"
            />
          </div>

          <div>
            <label htmlFor="j-tags" className="block text-xs text-slate-300 mb-1">
              Tags <span className="text-slate-500">(comma-separated)</span>
            </label>
            <input
              id="j-tags"
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="React, Debugging, APIs"
              className="w-full rounded-lg bg-slate-950/80 border border-slate-700/80 px-3 py-1.5 text-xs text-slate-100"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Save to Journal
          </button>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs">
            <p className="font-semibold text-slate-200">Last 7 Days Summary</p>
            <p className="text-slate-400 mt-1">
              {weeklySummary.count} real moment{weeklySummary.count === 1 ? '' : 's'} captured.
              {weeklySummary.count > 0 &&
                ' ' +
                  Object.entries(weeklySummary.byType)
                    .map(([k, v]) => `${v} ${k.replace('_', ' ')}`)
                    .join(' · ')}
            </p>
          </div>
        </form>

        {/* Entries List */}
        <div className="lg:col-span-7 space-y-3">
          {entries.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              Your journal is empty. Save everyday learning moments so you never stare at a blank box on LinkedIn.
            </div>
          ) : (
            entries.map((entry) => (
              <article key={entry.id} className="glass-card rounded-2xl p-4 space-y-2 border border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center flex-wrap gap-1.5 mb-1">
                      <span className="rounded-full bg-cyan-500/15 border border-cyan-400/25 px-2 py-0.5 text-[10px] font-medium text-cyan-300 capitalize">
                        {entry.type.replace('_', ' ')}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                        {entry.category}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(entry.date).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{entry.title}</h3>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete entry"
                    onClick={() => onDelete(entry.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-slate-800 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {entry.details && <p className="text-xs text-slate-300">{entry.details}</p>}
                {entry.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {entry.tags.map((t) => (
                      <span key={t} className="text-[10px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded">
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onTurnIntoPost(entry)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Turn into Post
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
