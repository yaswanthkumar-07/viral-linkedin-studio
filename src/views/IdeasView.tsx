import { useMemo, useState } from 'react';
import { Copy, Lightbulb, MessageSquareHeart, Rocket, Sparkles } from 'lucide-react';
import { LINKEDIN_LIMITS } from '../shared/constants';
import type { JournalEntry, PersonalBrand } from '../shared/schema';

interface IdeasViewProps {
  brand: PersonalBrand;
  journal: JournalEntry[];
  onUseIdea: (topic: string, notes?: string) => void;
  onNotify: (msg: string) => void;
}

const CAMPAIGN_ANGLES = [
  { id: 'announce', label: 'Project Announcement', prompt: 'What problem it solves, who it is for, and honest current status.' },
  { id: 'problem', label: 'Problem & Solution', prompt: 'The exact friction you noticed before writing code.' },
  { id: 'arch', label: 'Architecture Walkthrough', prompt: 'Simple explanation of the stack and why you chose it.' },
  { id: 'challenge', label: 'Hardest Technical Bug', prompt: 'One bug that slowed you down and how you diagnosed it.' },
  { id: 'learning', label: 'Key Lesson Learned', prompt: 'What you would do differently if starting over today.' },
  { id: 'feature', label: 'Single Feature Spotlight', prompt: 'Walk through one practical user flow.' },
  { id: 'reflection', label: 'Build Reflection', prompt: 'What surprised you moving from tutorials to a real repo.' },
  { id: 'retro', label: 'Retrospective & Next Step', prompt: 'Honest limitations and what you plan to explore next.' },
];

type OutreachKind =
  | 'connection'
  | 'comment'
  | 'event_followup'
  | 'mentor'
  | 'recruiter'
  | 'collab';

export function IdeasView({ brand, journal, onUseIdea, onNotify }: IdeasViewProps) {
  const [tab, setTab] = useState<'ideas' | 'campaign' | 'networking'>('ideas');

  // Campaign planner
  const [projectName, setProjectName] = useState(brand.projects[0]?.name ?? '');
  const [projectStack, setProjectStack] = useState(brand.projects[0]?.stack ?? '');

  // Networking assistant
  const [outreachKind, setOutreachKind] = useState<OutreachKind>('connection');
  const [personName, setPersonName] = useState('');
  const [contextNote, setContextNote] = useState('');

  const personalizedIdeas = useMemo(() => {
    const list: Array<{ title: string; pillar: string; notes: string }> = [];

    for (const j of journal.slice(0, 4)) {
      list.push({
        title: j.title,
        pillar: `From Journal · ${j.type.replace('_', ' ')}`,
        notes: j.details,
      });
    }
    for (const cert of brand.certifications.slice(0, 2)) {
      list.push({
        title: `What actually clicked while completing ${cert}`,
        pillar: 'Credible Learning',
        notes: 'Share 2 honest takeaways without claiming instant expertise.',
      });
    }
    for (const p of brand.projects.slice(0, 2)) {
      list.push({
        title: `One design decision I made while building ${p.name}`,
        pillar: 'Project Visibility',
        notes: p.summary,
      });
    }
    if (brand.skills.length > 0) {
      list.push({
        title: `A beginner mistake I stopped making in ${brand.skills[0]}`,
        pillar: 'Technical Discovery',
        notes: 'Explain the mistake plainly and what fixed it.',
      });
    }

    // Universal grounded starter prompts for students with empty Brand Brain
    if (list.length < 6) {
      list.push(
        {
          title: 'One concept from class or docs that finally clicked this week',
          pillar: 'Learning in Public',
          notes: 'Explain it as if talking to a friend one semester behind you.',
        },
        {
          title: 'A small bug that cost me an hour (and what it taught me)',
          pillar: 'Failures & Lessons',
          notes: 'Honest debugging stories build more trust than polished wins.',
        },
        {
          title: 'Why I chose my current learning roadmap instead of chasing every tool',
          pillar: 'Career Reflection',
          notes: 'Keep it personal to your own stage.',
        },
        {
          title: 'Comparing two tutorials/tools I actually tried side by side',
          pillar: 'Practical Notes',
          notes: 'Stick strictly to what you personally tested.',
        }
      );
    }

    return list.slice(0, 8);
  }, [brand, journal]);

  const outreachDraft = useMemo(() => {
    const name = personName.trim() || 'there';
    const ctx = contextNote.trim() || 'your recent work';
    const me = brand.name.trim() ? `I'm ${brand.name.trim()}` : 'I am a student/early-career developer';
    const focus = brand.skills.slice(0, 2).join(' and ') || 'software development';

    switch (outreachKind) {
      case 'connection':
        return `Hi ${name}, I noticed ${ctx}. ${me} learning ${focus} and would value staying connected to follow your updates.`.slice(
          0,
          LINKEDIN_LIMITS.CONNECTION_NOTE_MAX_CHARS
        );
      case 'comment':
        return `Appreciated your note on ${ctx}. One thing that resonated with me while working with ${focus} is how much clearer concepts become once you apply them on a small real problem. Thanks for sharing this honestly.`.slice(
          0,
          LINKEDIN_LIMITS.COMMENT_MAX_CHARS
        );
      case 'event_followup':
        return `Hi ${name},\n\nGreat crossing paths around ${ctx}. I appreciated what you shared and took notes to apply in my own ${focus} projects.\n\nWould be glad to stay in touch here.\n\nBest,\n${brand.name || 'Your Name'}`;
      case 'mentor':
        return `Hi ${name},\n\nI’ve been following your insights on ${ctx}. ${me} building foundations in ${focus}. If you ever have 10 minutes for a quick question on how to prioritize real projects early in a career, I’d genuinely appreciate your perspective. Totally understand if you’re busy!\n\nThanks,\n${brand.name || 'Your Name'}`;
      case 'recruiter':
        return `Hi ${name},\n\nI saw your post regarding ${ctx}. ${me} focused on ${focus}${brand.education ? ` (${brand.education})` : ''}. If my background aligns with any early-career or internship openings on your team, I’d be glad to share my projects and resume.\n\nBest,\n${brand.name || 'Your Name'}`;
      case 'collab':
        return `Hi ${name},\n\nI came across ${ctx} and liked the approach. ${me} practicing ${focus} and looking to collaborate on a focused student/open-source project. If you ever need an extra pair of hands on docs, testing, or small features, let me know.\n\nBest,\n${brand.name || 'Your Name'}`;
    }
  }, [outreachKind, personName, contextNote, brand]);

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
          <Lightbulb className="h-6 w-6 text-amber-400" />
          Ideas, Campaigns & Networking
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Grounded suggestions from your own Journal and Brand Brain — never fabricated achievements or spam outreach.
        </p>
      </div>

      <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800">
        {(
          [
            { id: 'ideas', label: 'Content Ideas', icon: Lightbulb },
            { id: 'campaign', label: 'Project Campaign', icon: Rocket },
            { id: 'networking', label: 'Networking Assistant', icon: MessageSquareHeart },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
              tab === id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'ideas' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {personalizedIdeas.map((idea, i) => (
            <div key={i} className="glass-card rounded-2xl p-4 flex flex-col gap-2.5 border border-slate-800">
              <span className="self-start rounded-full bg-amber-500/15 border border-amber-400/25 px-2.5 py-0.5 text-[10px] font-medium text-amber-300">
                {idea.pillar}
              </span>
              <h2 className="text-sm font-semibold text-white">{idea.title}</h2>
              <p className="text-xs text-slate-400 flex-1">{idea.notes}</p>
              <button
                type="button"
                onClick={() => onUseIdea(idea.title, idea.notes)}
                className="self-start inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Draft in Studio
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'campaign' && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="camp-name" className="block text-xs text-slate-300 mb-1">
                Project Name
              </label>
              <input
                id="camp-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Campus Study Tracker"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="camp-stack" className="block text-xs text-slate-300 mb-1">
                Verified Stack / Notes
              </label>
              <input
                id="camp-stack"
                type="text"
                value={projectStack}
                onChange={(e) => setProjectStack(e.target.value)}
                placeholder="e.g. React, FastAPI, PostgreSQL"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CAMPAIGN_ANGLES.map((angle, i) => {
              const pName = projectName.trim() || 'my project';
              const topic = `${angle.label}: ${pName}${projectStack ? ` (${projectStack})` : ''}`;
              return (
                <div key={angle.id} className="glass-card rounded-xl p-4 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono text-indigo-400">POST {i + 1} / 8</span>
                    <span className="text-xs font-semibold text-white">{angle.label}</span>
                  </div>
                  <p className="text-xs text-slate-400">{angle.prompt}</p>
                  <button
                    type="button"
                    onClick={() => onUseIdea(topic, angle.prompt)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 text-indigo-400" />
                    Open in Studio
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'networking' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['connection', 'Connection Note (≤300)'],
                ['comment', 'Thoughtful Comment'],
                ['event_followup', 'Event Follow-Up'],
                ['mentor', 'Mentor Outreach'],
                ['recruiter', 'Recruiter Intro'],
                ['collab', 'Project Collab'],
              ] as Array<[OutreachKind, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setOutreachKind(k)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  outreachKind === k
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="net-name" className="block text-xs text-slate-300 mb-1">
                Recipient First Name
              </label>
              <input
                id="net-name"
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="e.g. Priya"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label htmlFor="net-ctx" className="block text-xs text-slate-300 mb-1">
                Genuine Context (post, session, or role)
              </label>
              <input
                id="net-ctx"
                type="text"
                value={contextNote}
                onChange={(e) => setContextNote(e.target.value)}
                placeholder="e.g. your talk on REST APIs at DevFest"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Draft Message (review & personalize — never automated)</span>
              <span className="font-mono">
                {outreachDraft.length}
                {outreachKind === 'connection'
                  ? ` / ${LINKEDIN_LIMITS.CONNECTION_NOTE_MAX_CHARS}`
                  : outreachKind === 'comment'
                  ? ` / ${LINKEDIN_LIMITS.COMMENT_MAX_CHARS}`
                  : ' chars'}
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-slate-950 border border-slate-800 p-4 text-xs text-slate-100 font-sans leading-relaxed">
              {outreachDraft}
            </pre>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(outreachDraft).catch(() => {});
                onNotify('Copied networking draft.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Draft
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
