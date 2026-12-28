import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Brain,
  Calendar,
  History,
  Lightbulb,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { storage, type AppSettings } from './lib/storage';
import { fetchProviderHealth } from './lib/viral.functions';
import type {
  CalendarSlot,
  ContentCategory,
  ContentGoal,
  HistoryItem,
  JournalEntry,
  PersonalBrand,
  ProviderHealth,
  ViralOutput,
  WritingDNA,
  WritingTone,
} from './shared/schema';
import { BrandView } from './views/BrandView';
import { CalendarView } from './views/CalendarView';
import { IdeasView } from './views/IdeasView';
import { JournalView } from './views/JournalView';
import { MyContentView } from './views/MyContentView';
import { SettingsView } from './views/SettingsView';
import { StudioView } from './views/StudioView';

type NavTab =
  | 'studio'
  | 'content'
  | 'journal'
  | 'ideas'
  | 'calendar'
  | 'brand'
  | 'settings';

const NAV_ITEMS: Array<{ id: NavTab; label: string; short: string; icon: typeof Sparkles }> = [
  { id: 'studio', label: 'Studio', short: 'Studio', icon: Sparkles },
  { id: 'content', label: 'My Content', short: 'Content', icon: History },
  { id: 'journal', label: 'Journal', short: 'Journal', icon: BookOpen },
  { id: 'ideas', label: 'Ideas & Net', short: 'Ideas', icon: Lightbulb },
  { id: 'calendar', label: 'Calendar', short: 'Cal', icon: Calendar },
  { id: 'brand', label: 'Brand Brain', short: 'Brand', icon: Brain },
  { id: 'settings', label: 'Settings', short: 'Set', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('studio');
  const [history, setHistory] = useState<HistoryItem[]>(() => storage.getHistory());
  const [brand, setBrand] = useState<PersonalBrand>(() => storage.getBrand());
  const [dna, setDna] = useState<WritingDNA>(() => storage.getDNA());
  const [journal, setJournal] = useState<JournalEntry[]>(() => storage.getJournal());
  const [calendar, setCalendar] = useState<CalendarSlot[]>(() => storage.getCalendar());
  const [settings, setSettings] = useState<AppSettings>(() => storage.getSettings());
  const [health, setHealth] = useState<ProviderHealth | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' | 'warn' } | null>(null);

  const [initialDraft, setInitialDraft] = useState<{
    topic?: string;
    notes?: string;
    goal?: ContentGoal;
    tone?: WritingTone;
    category?: ContentCategory;
    output?: ViralOutput;
    editedPost?: string;
    historyId?: string;
  } | null>(null);

  const notify = useCallback((msg: string, tone: 'ok' | 'err' | 'warn' = 'ok') => {
    setToast({ msg, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshHealth = useCallback(() => {
    fetchProviderHealth()
      .then((h) => setHealth(h))
      .catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  const handleSaveHistory = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const next = [item, ...prev.filter((h) => h.id !== item.id)].slice(0, 50);
      storage.saveHistory(next, 50);
      return next;
    });
  }, []);

  const handleAddCalendarSlot = useCallback((slot: CalendarSlot) => {
    setCalendar((prev) => {
      const next = [slot, ...prev];
      storage.saveCalendar(next);
      return next;
    });
  }, []);

  const reloadAllFromStorage = () => {
    setHistory(storage.getHistory());
    setBrand(storage.getBrand());
    setDna(storage.getDNA());
    setJournal(storage.getJournal());
    setCalendar(storage.getCalendar());
    setSettings(storage.getSettings());
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-800/80 bg-[#070b14]/90 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 pb-5 mb-3 border-b border-slate-800/70">
          <div className="h-9 w-9 shrink-0 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-900/40">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-extrabold text-sm text-white truncate">
              Viral LinkedIn Studio
            </p>
            <p className="text-[10px] text-slate-400">
              Achievements → Opportunities
            </p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1 flex-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer ${
                activeTab === id
                  ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/70 border border-transparent'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
              {id === 'content' && history.length > 0 && (
                <span className="ml-auto text-[10px] font-mono bg-slate-800 text-slate-300 rounded-full px-2 py-0.5">
                  {history.length}
                </span>
              )}
              {id === 'journal' && journal.length > 0 && (
                <span className="ml-auto text-[10px] font-mono bg-slate-800 text-slate-300 rounded-full px-2 py-0.5">
                  {journal.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto pt-3 border-t border-slate-800/80 text-[11px] text-slate-500 px-2 space-y-1">
          <p className="text-slate-400 font-medium">Built for Students</p>
          <p>Zero-budget first · Local storage</p>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-[#070b14]/95 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-display font-bold text-sm text-white">
            Viral LinkedIn Studio
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-400">
          {health?.liveAiConfigured ? health.activeProvider : 'Local $0'}
        </span>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 max-w-[1400px] mx-auto w-full">
        {!settings.onboardingDismissed && activeTab === 'studio' && (
          <div className="mb-4 rounded-xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-3 flex items-start justify-between gap-3 text-xs text-indigo-100">
            <p>
              <strong>Welcome!</strong> No setup needed — type one real achievement below to generate a grounded LinkedIn post, carousel PDF, and cover graphics. Optionally save your skills in <em>Brand Brain</em> so future posts reflect your voice.
            </p>
            <button
              type="button"
              aria-label="Dismiss welcome banner"
              onClick={() => {
                const next = { ...settings, onboardingDismissed: true };
                setSettings(next);
                storage.saveSettings(next);
              }}
              className="text-indigo-300 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'studio' && (
          <StudioView
            brand={brand}
            dna={dna}
            health={health}
            defaultTimezone={settings.defaultTimezone}
            defaultLanguage={settings.defaultLanguage}
            initialDraft={initialDraft}
            onClearInitialDraft={() => setInitialDraft(null)}
            onSaveHistory={handleSaveHistory}
            onAddCalendarSlot={handleAddCalendarSlot}
            onNotify={notify}
          />
        )}

        {activeTab === 'content' && (
          <MyContentView
            items={history}
            onRestore={(item) => {
              setInitialDraft({
                topic: item.topic,
                goal: item.goal,
                tone: item.tone,
                category: item.category,
                output: item.output,
                editedPost: item.editedPost,
                historyId: item.id,
              });
              setActiveTab('studio');
              notify('Restored draft into Studio.');
            }}
            onDelete={(id) => {
              setHistory((prev) => {
                const next = prev.filter((i) => i.id !== id);
                storage.saveHistory(next, 50);
                return next;
              });
              notify('Deleted saved draft.');
            }}
            onToggleStatus={(id) => {
              setHistory((prev) => {
                const order: HistoryItem['status'][] = ['draft', 'ready', 'posted'];
                const next = prev.map((i) =>
                  i.id === id
                    ? { ...i, status: order[(order.indexOf(i.status) + 1) % order.length] }
                    : i
                );
                storage.saveHistory(next, 50);
                return next;
              });
            }}
            onClearAll={() => {
              storage.clearHistory();
              setHistory([]);
              notify('Cleared saved post history.');
            }}
            onNotify={(msg) => notify(msg)}
          />
        )}

        {activeTab === 'journal' && (
          <JournalView
            entries={journal}
            onAdd={(entry) => {
              setJournal((prev) => {
                const next = [entry, ...prev];
                storage.saveJournal(next);
                return next;
              });
              notify('Saved moment to Achievement Journal.');
            }}
            onDelete={(id) => {
              setJournal((prev) => {
                const next = prev.filter((e) => e.id !== id);
                storage.saveJournal(next);
                return next;
              });
            }}
            onTurnIntoPost={(entry) => {
              setInitialDraft({
                topic: entry.title,
                notes: entry.details,
                category: entry.category,
              });
              setActiveTab('studio');
              notify('Loaded journal entry into Studio.');
            }}
          />
        )}

        {activeTab === 'ideas' && (
          <IdeasView
            brand={brand}
            journal={journal}
            onUseIdea={(topic, notes) => {
              setInitialDraft({ topic, notes });
              setActiveTab('studio');
              notify('Loaded idea into Studio.');
            }}
            onNotify={(msg) => notify(msg)}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            slots={calendar}
            defaultTimezone={settings.defaultTimezone}
            onAddSlot={handleAddCalendarSlot}
            onCycleStatus={(id) => {
              setCalendar((prev) => {
                const order: CalendarSlot['status'][] = ['draft', 'ready', 'posted'];
                const next = prev.map((s) =>
                  s.id === id
                    ? { ...s, status: order[(order.indexOf(s.status) + 1) % order.length] }
                    : s
                );
                storage.saveCalendar(next);
                return next;
              });
            }}
            onDelete={(id) => {
              setCalendar((prev) => {
                const next = prev.filter((s) => s.id !== id);
                storage.saveCalendar(next);
                return next;
              });
            }}
            onNotify={(msg) => notify(msg)}
          />
        )}

        {activeTab === 'brand' && (
          <BrandView
            brand={brand}
            dna={dna}
            onSaveBrand={(next) => {
              setBrand(next);
              storage.saveBrand(next);
            }}
            onSaveDNA={(next) => {
              setDna(next);
              storage.saveDNA(next);
            }}
            onNotify={(msg) => notify(msg)}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            health={health}
            settings={settings}
            onRefreshHealth={refreshHealth}
            onSaveSettings={(next) => {
              setSettings(next);
              storage.saveSettings(next);
              notify('Settings saved.');
            }}
            onImportComplete={reloadAllFromStorage}
            onWipeAll={() => {
              storage.clearAll();
              reloadAllFromStorage();
              notify('Deleted all local browser data.');
            }}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-[#070b14]/95 backdrop-blur grid grid-cols-7 px-1 py-1.5"
      >
        {NAV_ITEMS.map(({ id, short, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center gap-0.5 py-1 rounded-lg text-[10px] font-medium ${
              activeTab === id ? 'text-indigo-400' : 'text-slate-500'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{short}</span>
          </button>
        ))}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-4 right-4 z-50 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-2xl backdrop-blur ${
            toast.tone === 'err'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
              : toast.tone === 'warn'
              ? 'bg-amber-950/90 border-amber-500/40 text-amber-100'
              : 'bg-slate-900/95 border-indigo-400/40 text-slate-100'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
