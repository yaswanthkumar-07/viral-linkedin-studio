import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Github,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
  Image as ImageIcon,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LinkedInPreview } from '../components/LinkedInPreview';
import { VisualStudio } from '../components/VisualStudio';
import { downloadSingleIcs, nextSuggestedDate } from '../lib/ics';
import { extractTextFromPdfFile } from '../lib/pdfExtract';
import {
  analyzeGithubUrl,
  generateViralPost,
  refineViralPost,
} from '../lib/viral.functions';
import {
  APP_LIMITS,
  CATEGORY_STRATEGIES,
  CONTENT_CATEGORIES,
  LEGACY_GOALS,
  LEGACY_TONES,
  LINKEDIN_LIMITS,
  STUDENT_GOALS,
  STUDENT_TONES,
  SUGGESTED_POSTING_WINDOWS,
  SUPPORTED_LANGUAGES,
} from '../shared/constants';
import {
  classifyContent,
  detectLanguageScript,
  evaluatePostQuality,
} from '../shared/intelligence';
import type {
  CalendarSlot,
  ContentCategory,
  ContentGoal,
  GithubRepoAnalysis,
  HistoryItem,
  LanguageCode,
  PersonalBrand,
  ProviderHealth,
  RefineAction,
  SourceKind,
  ViralOutput,
  WritingDNA,
  WritingTone,
} from '../shared/schema';

interface StudioViewProps {
  brand: PersonalBrand;
  dna: WritingDNA;
  health: ProviderHealth | null;
  defaultTimezone: string;
  defaultLanguage: LanguageCode;
  initialDraft?: {
    topic?: string;
    notes?: string;
    goal?: ContentGoal;
    tone?: WritingTone;
    category?: ContentCategory;
    output?: ViralOutput;
    editedPost?: string;
    historyId?: string;
  } | null;
  onClearInitialDraft: () => void;
  onSaveHistory: (item: HistoryItem) => void;
  onAddCalendarSlot: (slot: CalendarSlot) => void;
  onNotify: (msg: string, tone?: 'ok' | 'err' | 'warn') => void;
}

const EXAMPLE_PROMPTS = [
  'I completed a Python certification from Coursera.',
  'I attended DevFest Vizag and learned about Cloud & AI APIs.',
  'I built my first full-stack web app using React and Node.js.',
  'I participated in a 24-hour hackathon with my college team.',
  'I started my first software engineering internship.',
];

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function StudioView({
  brand,
  dna,
  health,
  defaultTimezone,
  defaultLanguage,
  initialDraft,
  onClearInitialDraft,
  onSaveHistory,
  onAddCalendarSlot,
  onNotify,
}: StudioViewProps) {
  const [sourceKind, setSourceKind] = useState<SourceKind>('text');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [sourceSummary, setSourceSummary] = useState('');
  const [sourceRefs, setSourceRefs] = useState<string[]>([]);
  const [goal, setGoal] = useState<ContentGoal>('Share an Achievement');
  const [tone, setTone] = useState<WritingTone>('Professional');
  const [categoryOverride, setCategoryOverride] = useState<ContentCategory | ''>('');
  const [inputLanguage, setInputLanguage] = useState<LanguageCode>(defaultLanguage);
  const [outputLanguage, setOutputLanguage] = useState<LanguageCode>('en');
  const [includeCarousel, setIncludeCarousel] = useState(true);
  const [carouselSlideCount, setCarouselSlideCount] = useState(6);
  const [includeImages, setIncludeImages] = useState(true);
  const [postLength, setPostLength] = useState<'concise' | 'medium' | 'detailed'>(dna.preferredLength);
  const [technicalDepth, setTechnicalDepth] = useState<'light' | 'moderate' | 'deep'>(dna.technicalDepth);
  const [emojiUsage, setEmojiUsage] = useState<'none' | 'minimal' | 'expressive'>(dna.emojiUsage);
  const [hashtagCount, setHashtagCount] = useState(dna.hashtagCount);
  const [formality, setFormality] = useState(dna.formality);
  const [useBrandBrain, setUseBrandBrain] = useState(true);
  const [useWritingDNA, setUseWritingDNA] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Special inputs
  const [confirmedAttendance, setConfirmedAttendance] = useState(false);
  const [confirmedContribution, setConfirmedContribution] = useState('');
  const [githubInput, setGithubInput] = useState('');
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubData, setGithubData] = useState<GithubRepoAnalysis | null>(null);
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadWarnings, setUploadWarnings] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Output & editorial state
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState<RefineAction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [output, setOutput] = useState<ViralOutput | null>(null);
  const [editedPost, setEditedPost] = useState('');
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);
  const [activeOutputTab, setActiveOutputTab] = useState<'edit' | 'preview' | 'visuals' | 'quality'>('edit');
  const [copied, setCopied] = useState(false);
  const [selectedWindowIdx, setSelectedWindowIdx] = useState(0);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);

  // Hydrate from restored history or Journal entry
  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.topic !== undefined) setTopic(initialDraft.topic);
    if (initialDraft.notes !== undefined) setNotes(initialDraft.notes);
    if (initialDraft.goal) setGoal(initialDraft.goal);
    if (initialDraft.tone) setTone(initialDraft.tone);
    if (initialDraft.category) setCategoryOverride(initialDraft.category);
    if (initialDraft.output) {
      setOutput(initialDraft.output);
      setEditedPost(initialDraft.editedPost ?? initialDraft.output.mainPost);
      setUndoStack([]);
      setRedoStack([]);
      setActiveHistoryId(initialDraft.historyId ?? null);
      setActiveOutputTab('edit');
    }
    onClearInitialDraft();
  }, [initialDraft, onClearInitialDraft]);

  // Cleanup preview object URL
  useEffect(() => {
    return () => {
      if (uploadedPreviewUrl) URL.revokeObjectURL(uploadedPreviewUrl);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [uploadedPreviewUrl]);

  const liveClassification = useMemo(() => {
    if (categoryOverride) return { category: categoryOverride, confidence: 1, matchedSignals: ['manual'] };
    if (!topic.trim()) return null;
    return classifyContent(topic, notes, sourceKind);
  }, [topic, notes, sourceKind, categoryOverride]);

  const liveScript = useMemo(() => detectLanguageScript(`${topic} ${notes}`), [topic, notes]);

  // Re-evaluate edited post live so user edits immediately reflect in score & char count
  const liveEvaluation = useMemo(() => {
    if (!output) return null;
    return evaluatePostQuality({
      post: editedPost,
      topic: topic || editedPost.slice(0, 120),
      hashtags: output.hashtags,
      facts: output.confirmedFacts,
      category: output.category,
    });
  }, [editedPost, output, topic]);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const pushEdit = (nextText: string) => {
    if (nextText === editedPost) return;
    setUndoStack((prev) => [...prev.slice(-24), editedPost]);
    setRedoStack([]);
    setEditedPost(nextText);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s, editedPost]);
    setEditedPost(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s, editedPost]);
    setEditedPost(next);
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadWarnings([]);
    setErrorMsg(null);
    if (file.size > APP_LIMITS.MAX_UPLOAD_BYTES) {
      setErrorMsg('File exceeds the 5 MB safety limit.');
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
      setErrorMsg('Supported files: PDF documents and PNG/JPG/WebP images.');
      return;
    }

    if (uploadedPreviewUrl) URL.revokeObjectURL(uploadedPreviewUrl);
    setUploadedFileName(file.name);

    if (isPdf) {
      setUploadedPreviewUrl(null);
      try {
        const res = await extractTextFromPdfFile(file);
        setSourceSummary(res.text);
        setSourceRefs([`local-pdf:${file.name}`]);
        setUploadWarnings(res.warnings);
        if (!topic.trim() && res.text) {
          setTopic(res.text.slice(0, 120).trim());
        }
        onNotify(`Extracted text from ${file.name} locally in your browser.`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to extract PDF text.');
      }
      return;
    }

    // Image preview only — honest about not running cloud OCR without API credentials
    const url = URL.createObjectURL(file);
    setUploadedPreviewUrl(url);
    setSourceRefs([`local-image:${file.name}`]);
    setUploadWarnings([
      sourceKind === 'event_poster'
        ? 'Image loaded locally for reference. Confirm attendance and key event details manually — OCR is not run without a vision API.'
        : 'Image loaded locally for reference. Enter the certificate/achievement title and issuer below so every fact stays verified.',
    ]);
  };

  const handleAnalyzeGithub = async () => {
    if (!githubInput.trim()) return;
    setGithubLoading(true);
    setErrorMsg(null);
    try {
      const data = await analyzeGithubUrl(githubInput.trim());
      setGithubData(data);
      setSourceSummary(
        `Repo: ${data.fullName}\nDescription: ${data.description}\nLanguages: ${data.languages.join(', ')}\nTopics: ${data.topics.join(', ')}\nLicense: ${data.license}\nStars: ${data.stars} | Forks: ${data.forks}\nREADME excerpt:\n${data.readmeExcerpt}`
      );
      setSourceRefs([data.url]);
      if (!topic.trim()) {
        setTopic(
          `Built ${data.name}${data.description ? ` — ${data.description}` : ''}`.slice(
            0,
            APP_LIMITS.TOPIC_MAX_CHARS
          )
        );
      }
      onNotify(`Analyzed public repo ${data.fullName}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'GitHub analysis failed.');
    } finally {
      setGithubLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) {
      onNotify('Web Speech API is not supported in this browser. Try Chrome or Edge, or type notes directly.', 'warn');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const w = window as unknown as Record<string, new () => SpeechRecognitionInstance>;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    const rec = new Ctor();
    rec.lang =
      inputLanguage === 'te' ? 'te-IN' : inputLanguage === 'hi' ? 'hi-IN' : 'en-IN';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        parts.push(ev.results[i][0].transcript);
      }
      const transcript = parts.join(' ').trim();
      if (transcript) {
        if (!topic.trim()) {
          setTopic(transcript.slice(0, APP_LIMITS.TOPIC_MAX_CHARS));
        } else {
          setNotes((prev) => `${prev}${prev ? ' ' : ''}${transcript}`.slice(0, APP_LIMITS.NOTES_MAX_CHARS));
        }
      }
    };
    rec.onerror = (ev) => {
      setIsListening(false);
      onNotify(`Voice capture stopped: ${ev.error}`, 'warn');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    onNotify('Listening… speak naturally and review the transcript before generating.');
  };

  const handleGenerate = async () => {
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 3) {
      setErrorMsg('Please tell us what you achieved today (at least 3 characters).');
      return;
    }
    setGenerating(true);
    setErrorMsg(null);
    try {
      const res = await generateViralPost({
        topic: cleanTopic,
        notes: notes.trim(),
        goal,
        tone,
        categoryOverride: categoryOverride || undefined,
        inputLanguage,
        outputLanguage,
        sourceKind,
        sourceSummary: sourceSummary.trim(),
        sourceRefs,
        confirmedAttendance: sourceKind === 'event_poster' ? confirmedAttendance : undefined,
        confirmedContribution: confirmedContribution.trim() || undefined,
        contextAnswers: {},
        includeCarousel,
        carouselSlideCount,
        includeImages,
        postLength,
        technicalDepth,
        emojiUsage,
        hashtagCount,
        formality,
        useBrandBrain,
        useWritingDNA,
        personalBrand: useBrandBrain ? brand : undefined,
        writingDNA: useWritingDNA ? dna : undefined,
      });

      setOutput(res);
      setEditedPost(res.mainPost);
      setUndoStack([]);
      setRedoStack([]);
      setActiveOutputTab('edit');

      const id = `post_${Date.now()}`;
      setActiveHistoryId(id);
      onSaveHistory({
        id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        topic: cleanTopic,
        goal,
        tone,
        category: res.category ?? 'General Milestone',
        output: res,
        editedPost: res.mainPost,
        status: 'draft',
      });
      onNotify(
        res.isFallback
          ? 'Draft created with Local Grounded Engine ($0).'
          : `Draft generated with ${res.provider} (${res.model}).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Generation failed. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRefine = async (action: RefineAction) => {
    if (!editedPost.trim() || refining) return;
    setRefining(action);
    try {
      const res = await refineViralPost({
        post: editedPost,
        action,
        topic,
        outputLanguage,
      });
      if (action === 'new_hooks' && res.alternativeHooks && output) {
        setOutput({ ...output, alternativeHooks: res.alternativeHooks });
      } else {
        pushEdit(res.post);
      }
      onNotify(res.note);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Refinement failed.', 'err');
    } finally {
      setRefining(null);
    }
  };

  const applyHook = (hook: string) => {
    const idx = editedPost.indexOf('\n');
    const rest = idx > -1 ? editedPost.slice(idx) : '';
    pushEdit(`${hook}${rest}`);
    onNotify('Replaced opening hook.');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(editedPost);
      setCopied(true);
      onNotify('Post copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('Clipboard access blocked — select the text manually and copy.', 'warn');
    }
  };

  const handleDownloadIcs = () => {
    const win = SUGGESTED_POSTING_WINDOWS[selectedWindowIdx] ?? SUGGESTED_POSTING_WINDOWS[0];
    const dt = nextSuggestedDate(win.day, win.time24);
    downloadSingleIcs({
      title: topic || 'Achievement Update',
      description: editedPost,
      startUtc: dt,
    });
    onNotify(`Downloaded calendar reminder for ${win.label} (${defaultTimezone}).`);
  };

  const handleScheduleInCalendar = () => {
    if (!output) return;
    const win = SUGGESTED_POSTING_WINDOWS[selectedWindowIdx] ?? SUGGESTED_POSTING_WINDOWS[0];
    const dt = nextSuggestedDate(win.day, win.time24);
    onAddCalendarSlot({
      id: `cal_${Date.now()}`,
      dateISO: dt.toISOString().slice(0, 10),
      time24: win.time24,
      timezone: defaultTimezone,
      title: topic || 'Achievement Update',
      postText: editedPost,
      hashtags: output.hashtags,
      status: 'ready',
      historyId: activeHistoryId ?? undefined,
    });
    onNotify(`Added to Publishing Prep Calendar (${win.label}).`);
  };

  const charCount = editedPost.length;
  const overLimit = charCount > LINKEDIN_LIMITS.POST_MAX_CHARS;
  const score = liveEvaluation?.viralScore ?? output?.viralScore ?? 0;

  return (
    <div className="space-y-5 pb-32 lg:pb-8">
      {/* Compact Hero Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-indigo-400">
            Student Personal Branding Intelligence Engine
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-0.5">
            What did you achieve today?
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Share a real milestone in plain words. We ground every claim in your facts and turn it into an authentic LinkedIn post.
          </p>
        </div>
        {health && (
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1.5 text-xs shrink-0 self-start sm:self-auto">
            <span
              className={`h-2 w-2 rounded-full ${
                health.liveAiConfigured ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="text-slate-200 font-medium">
              {health.liveAiConfigured
                ? `Live AI: ${health.activeProvider}`
                : 'Local Grounded Engine ($0)'}
            </span>
          </div>
        )}
      </div>

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN — CAPTURE & STRATEGY */}
        <section className="lg:col-span-5 space-y-4">
          <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
            {/* Input Source Mode Tabs */}
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Input source mode">
              {(
                [
                  { id: 'text', label: 'Text', icon: FileText },
                  { id: 'certificate', label: 'Certificate', icon: Award },
                  { id: 'event_poster', label: 'Event Poster', icon: ImageIcon },
                  { id: 'github', label: 'GitHub', icon: Github },
                  { id: 'voice', label: 'Speak', icon: Mic },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={sourceKind === id}
                  type="button"
                  onClick={() => setSourceKind(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    sourceKind === id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-900/70 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Primary Topic Input (preserves 500-char limit) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="topic-input" className="text-xs font-semibold text-slate-200">
                  Your achievement or learning note
                </label>
                <span
                  className={`text-[11px] font-mono ${
                    topic.length >= APP_LIMITS.TOPIC_MAX_CHARS ? 'text-rose-400' : 'text-slate-500'
                  }`}
                >
                  {topic.length} / {APP_LIMITS.TOPIC_MAX_CHARS}
                </span>
              </div>
              <textarea
                id="topic-input"
                rows={3}
                maxLength={APP_LIMITS.TOPIC_MAX_CHARS}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder='e.g. "I completed a Python certification." or "I attended DevFest Vizag."'
                className="w-full rounded-xl bg-slate-950/80 border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 resize-y"
              />

              {/* Quick starter chips */}
              {!topic && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {EXAMPLE_PROMPTS.slice(0, 3).map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setTopic(ex)}
                      className="text-[11px] text-slate-400 hover:text-indigo-300 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-full px-2.5 py-1 transition cursor-pointer text-left"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              )}

              {/* Live Category Detection badge */}
              {liveClassification && (
                <div className="flex items-center flex-wrap gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    Detected: {liveClassification.category}
                  </span>
                  {liveScript !== 'en' && (
                    <span className="inline-flex items-center rounded-full bg-amber-500/15 border border-amber-400/25 px-2.5 py-0.5 text-[11px] text-amber-300">
                      {liveScript === 'te' ? 'Telugu script detected' : 'Hindi script detected'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Source-Specific Helper Panels */}
            {(sourceKind === 'certificate' || sourceKind === 'event_poster') && (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/50 p-3 space-y-2.5">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                  <Upload className="h-4 w-4 text-indigo-400" />
                  <span>
                    {sourceKind === 'certificate'
                      ? 'Upload certificate PDF (extracts text locally) or image preview'
                      : 'Upload event poster/photo (kept in your browser)'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,image/*"
                    className="sr-only"
                    onChange={(e) => handleFileUpload(e.target.files?.[0])}
                  />
                </label>
                {uploadedFileName && (
                  <p className="text-[11px] font-mono text-emerald-400">Loaded: {uploadedFileName}</p>
                )}
                {uploadedPreviewUrl && (
                  <img
                    src={uploadedPreviewUrl}
                    alt="Uploaded document preview"
                    className="max-h-36 rounded-lg border border-slate-800 object-contain"
                  />
                )}
                {sourceKind === 'event_poster' && (
                  <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={confirmedAttendance}
                      onChange={(e) => setConfirmedAttendance(e.target.checked)}
                      className="mt-0.5 rounded border-slate-600 accent-indigo-500"
                    />
                    <span>
                      I confirm I actually attended this event (prevents assuming attendance from a poster).
                    </span>
                  </label>
                )}
                {uploadWarnings.map((w) => (
                  <p key={w} className="text-[11px] text-amber-300/90 flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {w}
                  </p>
                ))}
              </div>
            )}

            {sourceKind === 'github' && (
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3 space-y-2.5">
                <label htmlFor="gh-url" className="block text-xs font-medium text-slate-200">
                  Public GitHub Repository URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="gh-url"
                    type="url"
                    value={githubInput}
                    onChange={(e) => setGithubInput(e.target.value)}
                    placeholder="https://github.com/owner/repo"
                    className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-slate-100"
                  />
                  <button
                    type="button"
                    disabled={githubLoading || !githubInput.trim()}
                    onClick={handleAnalyzeGithub}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                  >
                    {githubLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Github className="h-3.5 w-3.5" />}
                    Analyze
                  </button>
                </div>
                {githubData && (
                  <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 text-[11px] space-y-1 text-slate-300">
                    <p className="font-semibold text-white">{githubData.fullName}</p>
                    <p className="text-slate-400">
                      {githubData.languages.join(' · ') || 'No languages listed'} · ★ {githubData.stars} · License: {githubData.license}
                    </p>
                    <p className="text-amber-300/90">
                      Confirm your personal contribution below before posting.
                    </p>
                  </div>
                )}
              </div>
            )}

            {sourceKind === 'voice' && (
              <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-3 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  <p className="font-medium text-white">Speak to Post (Browser Speech API)</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {speechSupported
                      ? 'Speak naturally in English, Telugu, or Hindi, then review your transcript.'
                      : 'Not supported in this browser — use Chrome/Edge or type directly.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  }`}
                >
                  {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {isListening ? 'Stop' : 'Speak'}
                </button>
              </div>
            )}

            {/* Minimal optional context notes */}
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label htmlFor="notes-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Rough notes or takeaways <span className="text-slate-500">(optional)</span>
                </label>
                <textarea
                  id="notes-input"
                  rows={2}
                  maxLength={APP_LIMITS.NOTES_MAX_CHARS}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Bullet points, what confused you first, specific sessions, or bugs you fixed..."
                  className="w-full rounded-xl bg-slate-950/70 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 resize-y"
                />
              </div>

              <div>
                <label htmlFor="contrib-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Your specific role / contribution <span className="text-slate-500">(for authenticity)</span>
                </label>
                <input
                  id="contrib-input"
                  type="text"
                  maxLength={APP_LIMITS.CONTEXT_ANSWER_MAX_CHARS}
                  value={confirmedContribution}
                  onChange={(e) => setConfirmedContribution(e.target.value)}
                  placeholder="e.g. Built the REST API & login flow in a 3-person team"
                  className="w-full rounded-lg bg-slate-950/70 border border-slate-700/70 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Goal & Tone Selectors (preserving all legacy + student options) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="goal-select" className="block text-xs font-medium text-slate-300 mb-1">
                  Content Goal
                </label>
                <select
                  id="goal-select"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as ContentGoal)}
                  className="w-full rounded-lg bg-slate-950/80 border border-slate-700/80 px-2.5 py-2 text-xs text-slate-100"
                >
                  <optgroup label="Student & Early-Career Goals">
                    {STUDENT_GOALS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Classic Goals">
                    {LEGACY_GOALS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label htmlFor="tone-select" className="block text-xs font-medium text-slate-300 mb-1">
                  Writing Tone
                </label>
                <select
                  id="tone-select"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as WritingTone)}
                  className="w-full rounded-lg bg-slate-950/80 border border-slate-700/80 px-2.5 py-2 text-xs text-slate-100"
                >
                  <optgroup label="Student-Friendly Styles">
                    {STUDENT_TONES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Classic Tones">
                    {LEGACY_TONES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </optgroup>
                </select>
              </div>
            </div>

            {/* Visual Toggles */}
            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <Layers className="h-3.5 w-3.5 text-indigo-400" />
                  Carousel
                </span>
                <input
                  type="checkbox"
                  checked={includeCarousel}
                  onChange={(e) => setIncludeCarousel(e.target.checked)}
                  className="accent-indigo-500 h-4 w-4"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <ImageIcon className="h-3.5 w-3.5 text-cyan-400" />
                  3 Cover Styles
                </span>
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="accent-indigo-500 h-4 w-4"
                />
              </label>
            </div>

            {/* Progressive Disclosure: Advanced Controls */}
            <div className="border-t border-slate-800 pt-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-400 hover:text-slate-200 py-1 cursor-pointer"
              >
                <span>Advanced Controls (Language, Length, DNA, Brand)</span>
                {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>

              {showAdvanced && (
                <div className="pt-3 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="cat-override" className="block text-slate-400 mb-1">Category</label>
                      <select
                        id="cat-override"
                        value={categoryOverride}
                        onChange={(e) => setCategoryOverride(e.target.value as ContentCategory | '')}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                      >
                        <option value="">Auto-detect</option>
                        {CONTENT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="out-lang" className="block text-slate-400 mb-1">Output Language</label>
                      <select
                        id="out-lang"
                        value={outputLanguage}
                        onChange={(e) => {
                          const v = e.target.value as LanguageCode;
                          setOutputLanguage(v);
                          setInputLanguage(v);
                        }}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                      >
                        {SUPPORTED_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label} ({l.native})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="len-sel" className="block text-slate-400 mb-1">Length</label>
                      <select
                        id="len-sel"
                        value={postLength}
                        onChange={(e) => setPostLength(e.target.value as typeof postLength)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                      >
                        <option value="concise">Concise</option>
                        <option value="medium">Medium</option>
                        <option value="detailed">Detailed</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="depth-sel" className="block text-slate-400 mb-1">Technical Depth</label>
                      <select
                        id="depth-sel"
                        value={technicalDepth}
                        onChange={(e) => setTechnicalDepth(e.target.value as typeof technicalDepth)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                      >
                        <option value="light">Light</option>
                        <option value="moderate">Moderate</option>
                        <option value="deep">Deep</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="emoji-sel" className="block text-slate-400 mb-1">Emojis</label>
                      <select
                        id="emoji-sel"
                        value={emojiUsage}
                        onChange={(e) => setEmojiUsage(e.target.value as typeof emojiUsage)}
                        className="w-full rounded-lg bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
                      >
                        <option value="none">None</option>
                        <option value="minimal">Minimal</option>
                        <option value="expressive">Expressive</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tags-count" className="block text-slate-400 mb-1">
                        Hashtags: {hashtagCount}
                      </label>
                      <input
                        id="tags-count"
                        type="range"
                        min={0}
                        max={6}
                        value={hashtagCount}
                        onChange={(e) => setHashtagCount(Number(e.target.value))}
                        className="w-full accent-indigo-500 mt-1"
                      />
                    </div>
                  </div>
                  {includeCarousel && (
                    <div>
                      <label htmlFor="slide-count" className="block text-slate-400 mb-1">
                        Carousel Slides: {carouselSlideCount}
                      </label>
                      <input
                        id="slide-count"
                        type="range"
                        min={5}
                        max={8}
                        value={carouselSlideCount}
                        onChange={(e) => setCarouselSlideCount(Number(e.target.value))}
                        className="w-full accent-indigo-500"
                      />
                    </div>
                  )}
                  <div>
                    <label htmlFor="formality-range" className="block text-slate-400 mb-1">
                      Formality: {formality}/100
                    </label>
                    <input
                      id="formality-range"
                      type="range"
                      min={0}
                      max={100}
                      value={formality}
                      onChange={(e) => setFormality(Number(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useBrandBrain}
                        onChange={(e) => setUseBrandBrain(e.target.checked)}
                        className="accent-indigo-500"
                      />
                      Apply Brand Brain
                    </label>
                    <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useWritingDNA}
                        onChange={(e) => setUseWritingDNA(e.target.checked)}
                        className="accent-indigo-500"
                      />
                      Apply Writing DNA
                    </label>
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Primary Generate Button */}
            <button
              type="button"
              disabled={generating || topic.trim().length < 3}
              onClick={handleGenerate}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 flex items-center justify-center gap-2 transition cursor-pointer disabled:cursor-not-allowed"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Crafting Grounded Post...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Generate LinkedIn Studio Pack
                </>
              )}
            </button>
          </div>

          {/* Grounding Strategy Hint */}
          {liveClassification && (
            <div className="glass-card rounded-xl p-3.5 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Strategy for {liveClassification.category}
              </p>
              <p className="text-slate-400">
                {CATEGORY_STRATEGIES[liveClassification.category].narrativeFocus}
              </p>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN — EDITORIAL STUDIO & OUTPUT */}
        <section className="lg:col-span-7 space-y-4">
          {!output ? (
            <div className="glass-panel rounded-2xl p-8 text-center space-y-4 border-dashed border-slate-700/80">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h2 className="font-display text-lg font-bold text-white">
                  Your authentic post studio awaits
                </h2>
                <p className="text-sm text-slate-400">
                  Enter one real achievement on the left. We’ll generate a fact-grounded post, alternative hooks, 3 narrative angles, carousel PDF slides, 3 cover graphics, and an Engagement Readiness Score.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setTopic(ex)}
                    className="rounded-lg border border-slate-700/80 bg-slate-900/70 hover:border-indigo-500/60 px-3 py-1.5 text-xs text-slate-300 transition cursor-pointer"
                  >
                    Try: {ex.slice(0, 34)}...
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
              {/* Header Bar: Engine badge + Engagement Readiness Score */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2.5 py-0.5 text-[11px] font-medium text-indigo-200">
                    {output.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                      output.isFallback
                        ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                        : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                    }`}
                  >
                    {output.isFallback ? 'Local Grounded Engine ($0)' : `${output.provider} · ${output.model}`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">Engagement Readiness</span>
                  <span
                    className={`font-mono text-sm font-bold px-2.5 py-0.5 rounded-lg border ${
                      score >= 78
                        ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                        : score >= 60
                        ? 'bg-amber-500/15 border-amber-400/30 text-amber-300'
                        : 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                    }`}
                  >
                    {score}/100
                  </span>
                </div>
              </div>

              {output.fallbackReason && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-950/25 px-3 py-2 text-[11px] text-amber-200">
                  {output.fallbackReason}
                </div>
              )}

              {/* Output Sub-navigation */}
              <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2.5">
                {(
                  [
                    { id: 'edit', label: 'Edit & Hooks' },
                    { id: 'preview', label: 'LinkedIn Preview' },
                    { id: 'visuals', label: `Visuals (${output.carousel.length + output.images.length})` },
                    { id: 'quality', label: 'Facts & Quality' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveOutputTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                      activeOutputTab === t.id
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: EDIT & HOOKS */}
              {activeOutputTab === 'edit' && (
                <div className="space-y-4">
                  {/* Narrative Variations */}
                  {output.variations && output.variations.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 mr-1">Angle:</span>
                      {output.variations.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            pushEdit(v.text);
                            onNotify(`Switched to "${v.label}" draft.`);
                          }}
                          title={v.angle}
                          className="rounded-full border border-slate-700 bg-slate-900 hover:border-indigo-500 px-2.5 py-1 text-[11px] text-slate-200 transition cursor-pointer"
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Direct Editable Post Textarea */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="post-editor" className="text-xs font-medium text-slate-300">
                        Editable Draft
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Undo edit"
                          disabled={undoStack.length === 0}
                          onClick={handleUndo}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 disabled:opacity-30 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Redo edit"
                          disabled={redoStack.length === 0}
                          onClick={handleRedo}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 disabled:opacity-30 cursor-pointer"
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                        </button>
                        <span
                          className={`text-[11px] font-mono ${
                            overLimit ? 'text-rose-400 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {charCount} / {LINKEDIN_LIMITS.POST_MAX_CHARS}
                        </span>
                      </div>
                    </div>
                    <textarea
                      id="post-editor"
                      rows={12}
                      value={editedPost}
                      onChange={(e) => pushEdit(e.target.value)}
                      className={`w-full rounded-xl bg-slate-950/90 border px-4 py-3 text-sm leading-relaxed text-slate-100 resize-y ${
                        overLimit ? 'border-rose-500' : 'border-slate-700/80 focus:border-indigo-500'
                      }`}
                    />
                  </div>

                  {/* Granular Refinement Actions */}
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['shorten', 'Shorten'],
                        ['expand', 'Expand'],
                        ['simplify', 'Simplify English'],
                        ['more_professional', 'More Professional'],
                        ['more_technical', 'More Technical'],
                        ['strip_cliches', 'Remove Clichés'],
                        ['remove_emojis', 'Remove Emojis'],
                        ['new_hooks', 'Fresh Hooks'],
                      ] as Array<[RefineAction, string]>
                    ).map(([action, label]) => (
                      <button
                        key={action}
                        type="button"
                        disabled={refining !== null}
                        onClick={() => handleRefine(action)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 disabled:opacity-50 cursor-pointer"
                      >
                        {refining === action ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3 w-3 text-indigo-400" />
                        )}
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Hook Lab */}
                  {output.alternativeHooks && output.alternativeHooks.length > 0 && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-2">
                      <p className="text-xs font-semibold text-slate-200">
                        Hook Lab — click any line to swap your opening
                      </p>
                      <div className="space-y-1.5">
                        {output.alternativeHooks.map((h, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => applyHook(h)}
                            className="w-full text-left rounded-lg border border-slate-800 hover:border-indigo-500/60 bg-slate-900/70 px-3 py-2 text-xs text-slate-300 hover:text-white transition cursor-pointer"
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hashtags & Suggested Mentions */}
                  <div className="flex flex-wrap gap-1.5">
                    {output.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-indigo-500/10 border border-indigo-400/20 px-2.5 py-0.5 text-[11px] font-mono text-indigo-300"
                      >
                        {tag}
                      </span>
                    ))}
                    {(output.suggestedMentions ?? []).map((m) => (
                      <span
                        key={m}
                        className="rounded-full bg-cyan-500/10 border border-cyan-400/20 px-2.5 py-0.5 text-[11px] font-mono text-cyan-300"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: LINKEDIN PREVIEW */}
              {activeOutputTab === 'preview' && (
                <LinkedInPreview
                  text={editedPost}
                  authorName={brand.name}
                  authorHeadline={brand.headline || brand.education}
                />
              )}

              {/* TAB 3: VISUALS */}
              {activeOutputTab === 'visuals' && (
                <VisualStudio
                  slides={output.carousel}
                  onChangeSlides={(nextSlides) =>
                    setOutput((prev) => (prev ? { ...prev, carousel: nextSlides } : prev))
                  }
                  images={output.images}
                  topic={topic}
                  category={output.category ?? 'General Milestone'}
                  authorLabel={brand.name || 'Viral LinkedIn Studio'}
                  visualRecommendation={output.visualRecommendation}
                  onNotify={(msg) => onNotify(msg)}
                />
              )}

              {/* TAB 4: FACTS & QUALITY */}
              {activeOutputTab === 'quality' && (
                <div className="space-y-4">
                  <p className="text-[11px] text-slate-400">
                    AI-estimated editorial assessment — not a guarantee or probability of LinkedIn virality.
                  </p>

                  {/* Legacy 4-card breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {Object.entries(liveEvaluation?.scoreBreakdown ?? output.scoreBreakdown).map(
                      ([k, v]) => (
                        <div key={k} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            {k.replace(/([A-Z])/g, ' $1').trim()}
                          </p>
                          <p className="font-mono text-lg font-bold text-white mt-0.5">{v}</p>
                        </div>
                      )
                    )}
                  </div>

                  {/* Full Editorial Rubric */}
                  <div className="space-y-2">
                    {(liveEvaluation?.editorialRubric ?? output.editorialRubric ?? []).map((dim) => (
                      <div key={dim.key} className="rounded-lg bg-slate-950/60 border border-slate-800 p-2.5">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-medium text-slate-200">{dim.label}</span>
                          <span className="font-mono text-indigo-300">{dim.score}/100</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              dim.score >= 78
                                ? 'bg-emerald-500'
                                : dim.score >= 60
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${dim.score}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{dim.note}</p>
                      </div>
                    ))}
                  </div>

                  {/* Grounded Facts & Uncertain Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3 space-y-2">
                      <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Grounded Facts Used
                      </p>
                      {(output.confirmedFacts ?? []).map((f) => (
                        <div key={f.id} className="text-[11px] text-slate-300">
                          <span className="text-slate-400">{f.label}:</span> {f.value}{' '}
                          <span className="text-[10px] font-mono text-emerald-400/80">[{f.source}]</span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-3 space-y-2">
                      <p className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Verify Before Posting
                      </p>
                      {(output.uncertainDetails ?? []).length === 0 ? (
                        <p className="text-[11px] text-slate-400">No major unverified gaps flagged.</p>
                      ) : (
                        (output.uncertainDetails ?? []).map((u, idx) => (
                          <p key={idx} className="text-[11px] text-amber-100/90">• {u}</p>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Actionable Suggestions */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-200">Editorial Suggestions</p>
                    {(liveEvaluation?.suggestions ?? output.suggestions).map((s, idx) => (
                      <p key={idx} className="text-xs text-slate-300">• {s}</p>
                    ))}
                  </div>
                </div>
              )}

              {/* Ready-to-Post Action Footer */}
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-200">
                    Ready to Post (manual publishing aid — never auto-posts)
                  </p>
                  <select
                    aria-label="Suggested posting window"
                    value={selectedWindowIdx}
                    onChange={(e) => setSelectedWindowIdx(Number(e.target.value))}
                    className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    {SUGGESTED_POSTING_WINDOWS.map((w, i) => (
                      <option key={w.label} value={i}>
                        {w.label} ({defaultTimezone === 'Asia/Kolkata' ? 'IST' : defaultTimezone})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied!' : 'Copy Post'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadIcs}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 transition cursor-pointer"
                  >
                    <CalendarPlus className="h-3.5 w-3.5 text-indigo-400" />
                    Download .ICS
                  </button>
                  <button
                    type="button"
                    onClick={handleScheduleInCalendar}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-100 transition cursor-pointer"
                  >
                    Add to Calendar
                  </button>
                  <a
                    href="https://www.linkedin.com/feed/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-950/40 hover:bg-indigo-900/50 px-3.5 py-2 text-xs font-medium text-indigo-200 transition"
                  >
                    Open LinkedIn
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <p className="text-[11px] text-slate-500">
                  Suggested windows are general guidance ({SUGGESTED_POSTING_WINDOWS[selectedWindowIdx]?.note}). LinkedIn posting happens directly in your browser.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Sticky Mobile Generate Button (only shown before output, so it never obscures the editor tabs) */}
      {!output && (
        <div className="lg:hidden fixed bottom-[58px] inset-x-0 z-20 px-4 py-2 bg-gradient-to-t from-[#090d16] via-[#090d16]/95 to-transparent pointer-events-none">
          <button
            type="button"
            disabled={generating || topic.trim().length < 3}
            onClick={handleGenerate}
            className="pointer-events-auto w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-2xl shadow-indigo-950 px-4 py-2.5 text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {generating ? 'Generating...' : 'Generate Post'}
          </button>
        </div>
      )}
    </div>
  );
}
