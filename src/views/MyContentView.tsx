import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  History,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { HistoryItem } from '../shared/schema';

interface MyContentViewProps {
  items: HistoryItem[];
  onRestore: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}

export function MyContentView({
  items,
  onRestore,
  onDelete,
  onToggleStatus,
  onClearAll,
  onNotify,
}: MyContentViewProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'ready' | 'posted'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.topic.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.editedPost ?? item.output.mainPost).toLowerCase().includes(q)
      );
    });
  }, [items, query, statusFilter]);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'viral-linkedin-studio-posts.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify('Exported saved posts to JSON.');
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
            <History className="h-6 w-6 text-indigo-400" />
            My Content
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Stored locally in this browser ({items.length} saved). Restore any draft, edit, or export a backup.
          </p>
        </div>
        <div className="flex gap-2">
          {items.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete all locally saved post history? This cannot be undone.')) {
                    onClearAll();
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/30 hover:bg-rose-900/40 px-3 py-2 text-xs font-medium text-rose-200 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search saved posts, categories, or notes..."
            className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 pl-9 pr-3 py-2 text-sm text-slate-100"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'draft', 'ready', 'posted'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-2 text-xs font-medium capitalize transition cursor-pointer ${
                statusFilter === s
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
          {items.length === 0
            ? 'No saved generations yet. Create your first post in Studio and it will automatically appear here.'
            : 'No saved posts match your current search or filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const text = item.editedPost ?? item.output.mainPost;
            return (
              <article
                key={item.id}
                className="glass-card rounded-2xl p-4 flex flex-col gap-3 border border-slate-800"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5 mb-1">
                      <span className="rounded-full bg-indigo-500/15 border border-indigo-400/25 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        {item.category}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-300">
                        {item.output.viralScore}/100
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] capitalize ${
                          item.status === 'posted'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : item.status === 'ready'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-slate-700/70 text-slate-300'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <h2 className="text-sm font-semibold text-white line-clamp-1">{item.topic}</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {new Date(item.createdAt).toLocaleString()} · {item.tone}
                    </p>
                  </div>
                </div>

                <div className="flex-1 bg-slate-950/50 rounded-lg p-2.5 border border-slate-800/80">
                  <p className="text-xs leading-relaxed text-slate-300 whitespace-pre-line line-clamp-4">
                    {text}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onRestore(item)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(text).catch(() => {});
                      onNotify('Copied saved post.');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleStatus(item.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                    Cycle Status
                  </button>
                  <button
                    type="button"
                    aria-label="Delete saved post"
                    onClick={() => onDelete(item.id)}
                    className="ml-auto inline-flex items-center rounded-lg border border-slate-800 hover:border-rose-500/40 px-2 py-1.5 text-xs text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
