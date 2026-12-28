import { useState } from 'react';
import { Brain, Fingerprint, Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { DEFAULT_DNA } from '../lib/storage';
import { analyzeWritingSamples } from '../shared/intelligence';
import type { PersonalBrand, WritingDNA } from '../shared/schema';

interface BrandViewProps {
  brand: PersonalBrand;
  dna: WritingDNA;
  onSaveBrand: (next: PersonalBrand) => void;
  onSaveDNA: (next: WritingDNA) => void;
  onNotify: (msg: string) => void;
}

export function BrandView({ brand, dna, onSaveBrand, onSaveDNA, onNotify }: BrandViewProps) {
  const [tab, setTab] = useState<'brand' | 'dna'>('brand');
  const [draftBrand, setDraftBrand] = useState<PersonalBrand>(brand);
  const [skillsText, setSkillsText] = useState(brand.skills.join(', '));
  const [certsText, setCertsText] = useState(brand.certifications.join('\n'));
  const [newProjName, setNewProjName] = useState('');
  const [newProjSummary, setNewProjSummary] = useState('');
  const [newProjStack, setNewProjStack] = useState('');

  const [draftDna, setDraftDna] = useState<WritingDNA>(dna);
  const [sampleInput, setSampleInput] = useState('');

  const saveBrandNow = () => {
    const updated: PersonalBrand = {
      ...draftBrand,
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 40),
      certifications: certsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30),
    };
    setDraftBrand(updated);
    onSaveBrand(updated);
    onNotify('Personal Branding Brain saved locally.');
  };

  const addProject = () => {
    if (!newProjName.trim()) return;
    setDraftBrand((b) => ({
      ...b,
      projects: [
        ...b.projects,
        {
          name: newProjName.trim(),
          summary: newProjSummary.trim(),
          stack: newProjStack.trim(),
          url: '',
        },
      ],
    }));
    setNewProjName('');
    setNewProjSummary('');
    setNewProjStack('');
  };

  const handleAddSample = () => {
    if (sampleInput.trim().length < 20) return;
    const samples = [...draftDna.samples, sampleInput.trim()].slice(-5);
    const analyzedSummary = analyzeWritingSamples(samples);
    const updated = { ...draftDna, samples, analyzedSummary };
    setDraftDna(updated);
    onSaveDNA(updated);
    setSampleInput('');
    onNotify('Analyzed writing sample and updated Writing DNA.');
  };

  const handleResetDna = () => {
    setDraftDna(DEFAULT_DNA);
    onSaveDNA(DEFAULT_DNA);
    onNotify('Writing DNA reset to defaults.');
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white flex items-center gap-2">
          <Brain className="h-6 w-6 text-violet-400" />
          Personal Brand & Writing DNA
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Optional local profile so the studio connects your real skills, projects, and voice without asking repeatedly. Everything stays in your browser.
        </p>
      </div>

      <div className="inline-flex rounded-xl bg-slate-900/90 p-1 border border-slate-800">
        <button
          type="button"
          onClick={() => setTab('brand')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
            tab === 'brand' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Brain className="h-3.5 w-3.5" />
          Brand Brain
        </button>
        <button
          type="button"
          onClick={() => setTab('dna')}
          className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
            tab === 'dna' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Fingerprint className="h-3.5 w-3.5" />
          Writing DNA
        </button>
      </div>

      {tab === 'brand' && (
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="br-name" className="block text-xs text-slate-300 mb-1">Full Name</label>
              <input
                id="br-name"
                type="text"
                value={draftBrand.name}
                onChange={(e) => setDraftBrand({ ...draftBrand, name: e.target.value })}
                placeholder="e.g. Kolla Yaswanth Kumar"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="br-head" className="block text-xs text-slate-300 mb-1">Short Headline</label>
              <input
                id="br-head"
                type="text"
                value={draftBrand.headline}
                onChange={(e) => setDraftBrand({ ...draftBrand, headline: e.target.value })}
                placeholder="e.g. CS Student · Building Full-Stack & AI Tools"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="br-edu" className="block text-xs text-slate-300 mb-1">Education</label>
              <input
                id="br-edu"
                type="text"
                value={draftBrand.education}
                onChange={(e) => setDraftBrand({ ...draftBrand, education: e.target.value })}
                placeholder="e.g. B.Tech Computer Science, 2027"
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="br-aud" className="block text-xs text-slate-300 mb-1">Target Audience</label>
              <input
                id="br-aud"
                type="text"
                value={draftBrand.targetAudience}
                onChange={(e) => setDraftBrand({ ...draftBrand, targetAudience: e.target.value })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="br-goals" className="block text-xs text-slate-300 mb-1">Career Goals</label>
            <input
              id="br-goals"
              type="text"
              value={draftBrand.careerGoals}
              onChange={(e) => setDraftBrand({ ...draftBrand, careerGoals: e.target.value })}
              placeholder="e.g. Preparing for full-stack / cloud engineering internships"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="br-skills" className="block text-xs text-slate-300 mb-1">
              Skills <span className="text-slate-500">(comma-separated)</span>
            </label>
            <input
              id="br-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Python, React, TypeScript, SQL, Cloud"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label htmlFor="br-certs" className="block text-xs text-slate-300 mb-1">
              Completed Certifications <span className="text-slate-500">(one per line)</span>
            </label>
            <textarea
              id="br-certs"
              rows={2}
              value={certsText}
              onChange={(e) => setCertsText(e.target.value)}
              placeholder="AWS Cloud Foundations&#10;Python for Everybody (Coursera)"
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            />
          </div>

          {/* Projects list */}
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Saved Projects ({draftBrand.projects.length})
            </h2>
            {draftBrand.projects.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 text-xs">
                <div>
                  <p className="font-semibold text-white">{p.name}</p>
                  <p className="text-slate-400">{p.summary} {p.stack && `· ${p.stack}`}</p>
                </div>
                <button
                  type="button"
                  aria-label="Remove project"
                  onClick={() =>
                    setDraftBrand((b) => ({
                      ...b,
                      projects: b.projects.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Project name"
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Short summary"
                value={newProjSummary}
                onChange={(e) => setNewProjSummary(e.target.value)}
                className="rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Stack"
                  value={newProjStack}
                  onChange={(e) => setNewProjStack(e.target.value)}
                  className="flex-1 rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={addProject}
                  className="inline-flex items-center rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={saveBrandNow}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <Save className="h-4 w-4" />
            Save Brand Brain
          </button>
        </div>
      )}

      {tab === 'dna' && (
        <div className="glass-panel rounded-2xl p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label htmlFor="dna-form" className="block text-slate-300 mb-1">
                Formality: {draftDna.formality}/100
              </label>
              <input
                id="dna-form"
                type="range"
                min={0}
                max={100}
                value={draftDna.formality}
                onChange={(e) => setDraftDna({ ...draftDna, formality: Number(e.target.value) })}
                className="w-full accent-violet-500"
              />
            </div>
            <div>
              <label htmlFor="dna-sent" className="block text-slate-300 mb-1">Sentence Pacing</label>
              <select
                id="dna-sent"
                value={draftDna.sentenceLength}
                onChange={(e) => setDraftDna({ ...draftDna, sentenceLength: e.target.value as WritingDNA['sentenceLength'] })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-white"
              >
                <option value="short">Short & crisp</option>
                <option value="balanced">Balanced</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-close" className="block text-slate-300 mb-1">Closing Style</label>
              <select
                id="dna-close"
                value={draftDna.closingStyle}
                onChange={(e) => setDraftDna({ ...draftDna, closingStyle: e.target.value as WritingDNA['closingStyle'] })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-white"
              >
                <option value="question">Natural Question</option>
                <option value="reflection">Calm Reflection</option>
                <option value="resource_share">Offer to Compare Notes</option>
                <option value="quiet_end">Quiet End</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-emoji" className="block text-slate-300 mb-1">Emoji Usage</label>
              <select
                id="dna-emoji"
                value={draftDna.emojiUsage}
                onChange={(e) => setDraftDna({ ...draftDna, emojiUsage: e.target.value as WritingDNA['emojiUsage'] })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-white"
              >
                <option value="none">None</option>
                <option value="minimal">Minimal</option>
                <option value="expressive">Expressive</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-tech" className="block text-slate-300 mb-1">Technical Depth</label>
              <select
                id="dna-tech"
                value={draftDna.technicalDepth}
                onChange={(e) => setDraftDna({ ...draftDna, technicalDepth: e.target.value as WritingDNA['technicalDepth'] })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-white"
              >
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="deep">Deep</option>
              </select>
            </div>
            <div>
              <label htmlFor="dna-len" className="block text-slate-300 mb-1">Preferred Length</label>
              <select
                id="dna-len"
                value={draftDna.preferredLength}
                onChange={(e) => setDraftDna({ ...draftDna, preferredLength: e.target.value as WritingDNA['preferredLength'] })}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-white"
              >
                <option value="concise">Concise</option>
                <option value="medium">Medium</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onSaveDNA(draftDna);
                onNotify('Saved Writing DNA preferences.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
            <button
              type="button"
              onClick={handleResetDna}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs text-slate-200 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset DNA
            </button>
          </div>

          {/* Writing sample analyzer */}
          <div className="border-t border-slate-800 pt-4 space-y-3">
            <h2 className="text-sm font-semibold text-white">Learn from your own past posts</h2>
            <textarea
              rows={3}
              value={sampleInput}
              onChange={(e) => setSampleInput(e.target.value)}
              placeholder="Paste a paragraph or post YOU wrote so we can analyze your pacing, emoji habits, and question frequency..."
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              disabled={sampleInput.trim().length < 20}
              onClick={handleAddSample}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-2 text-xs font-medium text-white disabled:opacity-40 cursor-pointer"
            >
              Analyze & Add Sample ({draftDna.samples.length}/5)
            </button>

            {draftDna.analyzedSummary && (
              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-violet-300">Detected Writing Habits</p>
                <p className="text-slate-300">
                  Avg {draftDna.analyzedSummary.avgWordsPerSentence} words/sentence ·{' '}
                  {draftDna.analyzedSummary.avgParagraphs} paragraphs/post ·{' '}
                  {draftDna.analyzedSummary.emojiRate} emojis per 1,000 words
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {draftDna.analyzedSummary.detectedHabits.map((h) => (
                    <span key={h} className="rounded-full bg-violet-500/15 border border-violet-400/25 px-2.5 py-0.5 text-[11px] text-violet-200">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
