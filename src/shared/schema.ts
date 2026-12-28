import { z } from 'zod';
import {
  ALL_GOALS,
  ALL_TONES,
  APP_LIMITS,
  CONTENT_CATEGORIES,
} from './constants.js';

export const ContentGoalSchema = z.enum(ALL_GOALS);
export type ContentGoal = z.infer<typeof ContentGoalSchema>;

export const WritingToneSchema = z.enum(ALL_TONES);
export type WritingTone = z.infer<typeof WritingToneSchema>;

export const ContentCategorySchema = z.enum(CONTENT_CATEGORIES);
export type ContentCategory = z.infer<typeof ContentCategorySchema>;

export const LanguageCodeSchema = z.enum(['en', 'te', 'hi']);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export const SourceKindSchema = z.enum([
  'text',
  'certificate',
  'event_poster',
  'github',
  'voice',
  'draft',
]);
export type SourceKind = z.infer<typeof SourceKindSchema>;

export const FactConfidenceSchema = z.enum([
  'user_provided',
  'document_extracted',
  'repo_verified',
  'user_confirmed',
  'inferred_suggestion',
]);

export const ExtractedFactSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  source: FactConfidenceSchema,
  needsConfirmation: z.boolean().default(false),
});
export type ExtractedFact = z.infer<typeof ExtractedFactSchema>;

export const PersonalBrandSchema = z.object({
  name: z.string().max(120).default(''),
  headline: z.string().max(220).default(''),
  education: z.string().max(200).default(''),
  skills: z.array(z.string().max(60)).max(40).default([]),
  interests: z.array(z.string().max(80)).max(20).default([]),
  careerGoals: z.string().max(500).default(''),
  projects: z
    .array(
      z.object({
        name: z.string().max(120),
        summary: z.string().max(300),
        stack: z.string().max(160).default(''),
        url: z.string().max(300).default(''),
      })
    )
    .max(20)
    .default([]),
  certifications: z.array(z.string().max(160)).max(30).default([]),
  internships: z.array(z.string().max(200)).max(15).default([]),
  targetAudience: z.string().max(200).default('Students, recruiters, and fellow builders'),
  preferredLanguage: LanguageCodeSchema.default('en'),
  networkingObjective: z.string().max(250).default(''),
});
export type PersonalBrand = z.infer<typeof PersonalBrandSchema>;

export const WritingDNASchema = z.object({
  formality: z.number().min(0).max(100).default(55),
  sentenceLength: z.enum(['short', 'balanced', 'detailed']).default('balanced'),
  technicalDepth: z.enum(['light', 'moderate', 'deep']).default('moderate'),
  emojiUsage: z.enum(['none', 'minimal', 'expressive']).default('minimal'),
  hashtagCount: z.number().min(0).max(6).default(4),
  preferredLength: z.enum(['concise', 'medium', 'detailed']).default('medium'),
  hookPreference: z
    .enum(['observation', 'lesson', 'question', 'concise_fact', 'problem_solution'])
    .default('concise_fact'),
  closingStyle: z
    .enum(['question', 'reflection', 'resource_share', 'quiet_end'])
    .default('question'),
  firstPersonVoice: z.boolean().default(true),
  samples: z.array(z.string().max(APP_LIMITS.WRITING_SAMPLE_MAX_CHARS)).max(5).default([]),
  analyzedSummary: z
    .object({
      avgWordsPerSentence: z.number(),
      avgParagraphs: z.number(),
      emojiRate: z.number(),
      questionRate: z.number(),
      detectedHabits: z.array(z.string()),
    })
    .optional(),
});
export type WritingDNA = z.infer<typeof WritingDNASchema>;

export const GenerateRequestSchema = z.object({
  topic: z.string().trim().min(3, 'Tell us what you achieved in at least 3 characters.').max(APP_LIMITS.TOPIC_MAX_CHARS),
  notes: z.string().max(APP_LIMITS.NOTES_MAX_CHARS).optional().default(''),
  goal: ContentGoalSchema.default('Share an Achievement'),
  tone: WritingToneSchema.default('Professional'),
  categoryOverride: ContentCategorySchema.optional(),
  inputLanguage: LanguageCodeSchema.default('en'),
  outputLanguage: LanguageCodeSchema.default('en'),
  sourceKind: SourceKindSchema.default('text'),
  sourceSummary: z.string().max(APP_LIMITS.NOTES_MAX_CHARS).optional().default(''),
  sourceRefs: z.array(z.string().max(300)).max(5).optional().default([]),
  confirmedAttendance: z.boolean().optional(),
  confirmedContribution: z.string().max(APP_LIMITS.CONTEXT_ANSWER_MAX_CHARS).optional(),
  contextAnswers: z.record(z.string().max(120), z.string().max(APP_LIMITS.CONTEXT_ANSWER_MAX_CHARS)).optional().default({}),
  includeCarousel: z.boolean().default(true),
  carouselSlideCount: z.number().int().min(5).max(8).default(6),
  includeImages: z.boolean().default(true),
  postLength: z.enum(['concise', 'medium', 'detailed']).default('medium'),
  technicalDepth: z.enum(['light', 'moderate', 'deep']).default('moderate'),
  emojiUsage: z.enum(['none', 'minimal', 'expressive']).default('minimal'),
  hashtagCount: z.number().int().min(0).max(6).default(4),
  formality: z.number().int().min(0).max(100).default(55),
  useBrandBrain: z.boolean().default(true),
  useWritingDNA: z.boolean().default(true),
  personalBrand: PersonalBrandSchema.optional(),
  writingDNA: WritingDNASchema.optional(),
});
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;

export const CarouselSlideSchema = z.object({
  slide: z.number().int().min(1).max(12),
  title: z.string().max(120).optional(),
  text: z.string().max(600),
  visualPrompt: z.string().max(500),
});
export type CarouselSlide = z.infer<typeof CarouselSlideSchema>;

export const CoverImageSchema = z.object({
  style: z.string(),
  prompt: z.string(),
  url: z.string(), // empty or data/remote URL; rendered programmatically if empty
  isGeneratedIllustration: z.boolean().optional(),
});
export type CoverImage = z.infer<typeof CoverImageSchema>;

export const ScoreBreakdownSchema = z.object({
  hookStrength: z.number().min(0).max(100),
  storytelling: z.number().min(0).max(100),
  valueDensity: z.number().min(0).max(100),
  ctaPower: z.number().min(0).max(100),
});

export const EditorialDimensionSchema = z.object({
  key: z.string(),
  label: z.string(),
  score: z.number().min(0).max(100),
  note: z.string(),
});
export type EditorialDimension = z.infer<typeof EditorialDimensionSchema>;

export const PostVariationSchema = z.object({
  id: z.string(),
  label: z.string(),
  angle: z.string(),
  text: z.string(),
});
export type PostVariation = z.infer<typeof PostVariationSchema>;

// Preserves 100% backward compatibility with the original structured output contract
export const ViralOutputSchema = z.object({
  // Original core contract fields
  mainPost: z.string(),
  carousel: z.array(CarouselSlideSchema),
  images: z.array(CoverImageSchema),
  viralScore: z.number().min(0).max(100),
  scoreBreakdown: ScoreBreakdownSchema,
  suggestions: z.array(z.string()),
  hashtags: z.array(z.string()),

  // Deliberate, backward-compatible extensions
  category: ContentCategorySchema.optional(),
  categoryConfidence: z.number().min(0).max(1).optional(),
  confirmedFacts: z.array(ExtractedFactSchema).optional(),
  uncertainDetails: z.array(z.string()).optional(),
  alternativeHooks: z.array(z.string()).optional(),
  variations: z.array(PostVariationSchema).optional(),
  suggestedMentions: z.array(z.string()).optional(),
  editorialRubric: z.array(EditorialDimensionSchema).optional(),
  clicheHits: z.array(z.string()).optional(),
  visualRecommendation: z.string().optional(),
  sourceRefs: z.array(z.string()).optional(),
  provider: z.enum(['lovable', 'gemini', 'groq', 'custom', 'local']).optional(),
  model: z.string().optional(),
  isFallback: z.boolean().optional(),
  fallbackReason: z.string().optional(),
  tokenUsage: z
    .object({
      inputTokens: z.number(),
      outputTokens: z.number(),
    })
    .optional(),
  estimatedCostUsd: z.number().optional(),
  promptInjectionWarnings: z.array(z.string()).optional(),
});
export type ViralOutput = z.infer<typeof ViralOutputSchema>;

export const RefineActionSchema = z.enum([
  'shorten',
  'expand',
  'simplify',
  'more_technical',
  'more_professional',
  'remove_emojis',
  'strip_cliches',
  'new_hooks',
]);
export type RefineAction = z.infer<typeof RefineActionSchema>;

export const RefineRequestSchema = z.object({
  post: z.string().min(1).max(4000),
  action: RefineActionSchema,
  topic: z.string().max(APP_LIMITS.TOPIC_MAX_CHARS).optional().default(''),
  category: ContentCategorySchema.optional(),
  outputLanguage: LanguageCodeSchema.default('en'),
});
export type RefineRequest = z.infer<typeof RefineRequestSchema>;

export const GithubAnalyzeRequestSchema = z.object({
  url: z.string().trim().min(10).max(300),
});

export interface GithubRepoAnalysis {
  fullName: string;
  name: string;
  owner: string;
  description: string;
  url: string;
  homepage: string;
  languages: string[];
  topics: string[];
  stars: number;
  forks: number;
  license: string;
  updatedAt: string;
  readmeExcerpt: string;
  isFork: boolean;
  warnings: string[];
}

export interface HistoryItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  topic: string;
  goal: ContentGoal;
  tone: WritingTone;
  category: ContentCategory;
  output: ViralOutput;
  editedPost?: string;
  status: 'draft' | 'ready' | 'posted';
}

export type JournalEntryType =
  | 'learned'
  | 'built'
  | 'completed'
  | 'event'
  | 'problem_solved'
  | 'challenge'
  | 'skill'
  | 'idea';

export interface JournalEntry {
  id: string;
  date: string;
  type: JournalEntryType;
  title: string;
  details: string;
  tags: string[];
  category: ContentCategory;
  linkedPostId?: string;
}

export interface CalendarSlot {
  id: string;
  dateISO: string; // YYYY-MM-DD
  time24: string; // HH:mm
  timezone: string;
  title: string;
  postText: string;
  hashtags: string[];
  status: 'draft' | 'ready' | 'posted';
  historyId?: string;
}

export interface ProviderHealth {
  activeProvider: 'lovable' | 'gemini' | 'groq' | 'custom' | 'local';
  activeModel: string;
  liveAiConfigured: boolean;
  availableProviders: Array<{
    id: 'lovable' | 'gemini' | 'groq' | 'custom' | 'local';
    label: string;
    configured: boolean;
    model: string;
  }>;
  rateLimit: {
    maxPerMin: number;
    maxPerHour: number;
  };
  pricingNote: string;
  timestamp: string;
}
