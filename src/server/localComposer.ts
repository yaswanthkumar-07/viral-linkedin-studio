import {
  CATEGORY_STRATEGIES,
  LINKEDIN_LIMITS,
} from '../shared/constants.js';
import {
  classifyContent,
  detectLanguageScript,
  evaluatePostQuality,
  extractGroundedFacts,
  stripClichesFromPost,
} from '../shared/intelligence.js';
import type {
  CarouselSlide,
  ContentCategory,
  CoverImage,
  GenerateRequest,
  PostVariation,
  RefineAction,
  ViralOutput,
} from '../shared/schema.js';
import { scanAndSanitizeUntrustedText } from '../shared/security.js';

function cleanTopicSentence(topic: string): string {
  const t = topic.trim().replace(/\s+/g, ' ');
  return t.endsWith('.') ? t.slice(0, -1) : t;
}

/**
 * Convert first-person verb sentences like "I completed a Python certification"
 * into natural noun phrases like "my Python certification" for smooth embedding.
 */
function toTopicNounPhrase(topic: string): string {
  const clean = cleanTopicSentence(topic);
  const replaced = clean
    .replace(/^(?:i\s+(?:just\s+)?(?:completed|finished|earned|got|received)\s+(?:a|an|the|my)\s+)/i, 'my ')
    .replace(/^(?:i\s+(?:just\s+)?(?:built|created|launched|shipped|made)\s+(?:a|an|the|my)\s+)/i, 'my ')
    .replace(/^(?:i\s+(?:just\s+)?(?:attended|joined|went\s+to)\s+(?:a|an|the)?\s*)/i, '')
    .replace(/^(?:i\s+(?:just\s+)?participated\s+in\s+(?:a|an|the)?\s*)/i, '')
    .replace(/^(?:i\s+(?:just\s+)?started\s+(?:my|a|an|the)\s+)/i, 'my ');
  return replaced.trim() || clean;
}

function buildHashtags(
  category: ContentCategory,
  techTerms: string[],
  orgs: string[],
  maxCount: number
): string[] {
  if (maxCount <= 0) return [];
  const strategy = CATEGORY_STRATEGIES[category];
  const candidates: string[] = [];

  for (const term of techTerms.slice(0, 2)) {
    candidates.push(term.replace(/[^a-zA-Z0-9]/g, ''));
  }
  for (const org of orgs.slice(0, 1)) {
    const cleaned = org.replace(/[^a-zA-Z0-9]/g, '');
    if (cleaned.length >= 2) candidates.push(cleaned);
  }
  candidates.push(...strategy.defaultHashtags);

  const unique: string[] = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    const norm = c.replace(/^#/, '').trim();
    if (!norm) continue;
    const key = norm.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(`#${norm}`);
    if (unique.length >= maxCount) break;
  }
  return unique;
}

function buildHooks(params: {
  topic: string;
  category: ContentCategory;
  sourceKind: GenerateRequest['sourceKind'];
  confirmedAttendance?: boolean;
  techTerms: string[];
}): string[] {
  const clean = cleanTopicSentence(params.topic);
  const np = toTopicNounPhrase(params.topic);
  const techHint = params.techTerms.length > 0 ? params.techTerms.slice(0, 2).join(' and ') : '';

  if (params.sourceKind === 'event_poster' && !params.confirmedAttendance) {
    return [
      `Looking at what stands out from this event notice: ${clean}.`,
      `Sharing an upcoming learning opportunity on my radar: ${clean}.`,
      `Events like this are worth keeping on the calendar for practical exposure.`,
      `Notes from reviewing the agenda for ${np}.`,
      `If you are exploring this space, here is what caught my eye: ${clean}.`,
    ];
  }

  switch (params.category) {
    case 'Certifications':
      return [
        `I just wrapped up a milestone in my learning: ${clean}.`,
        `A certificate does not make you an expert — here is what I actually learned from ${np}.`,
        `One step closer to getting comfortable with the fundamentals: ${clean}.`,
        techHint
          ? `Spent focused time strengthening my basics in ${techHint} through ${np}.`
          : `Taking structured time to build stronger fundamentals pays off: ${clean}.`,
        `Small proof of consistency: ${clean}.`,
      ];
    case 'Conferences':
    case 'Events':
    case 'Workshops':
      return [
        `Stepping away from tutorials to learn in person changed my perspective: ${np}.`,
        `A quick honest recap from ${np}.`,
        `My main takeaway from ${np} was simpler than I expected.`,
        `Real conversations beat passive scrolling. Reflections on ${np}.`,
        `Three minutes of notes from ${np} worth remembering.`,
      ];
    case 'Hackathons':
      return [
        `Building under a tight clock forces real decisions: ${np}.`,
        `Hackathons expose what tutorials hide. Here is what I learned from ${np}.`,
        `Honest notes from our build sprint: ${np}.`,
        `Speed is easy to chase; clarity is harder. Takeaways from ${np}.`,
        `What actually broke (and taught us the most) during ${np}.`,
      ];
    case 'Project Launches':
    case 'Open-Source Contributions':
      return [
        `I built something practical to turn theory into working code: ${np}.`,
        techHint
          ? `Why I chose ${techHint} while working on ${np}.`
          : `Most concepts only click once you ship them. Update on ${np}.`,
        `Behind the scenes of a project I have been working on: ${np}.`,
        `Lessons from building (not just reading about): ${np}.`,
        `Progress over perfection: sharing ${np}.`,
      ];
    case 'Internships':
    case 'Job Announcements':
      return [
        `Grateful to share a clear next step in my early career: ${clean}.`,
        `Starting a new learning chapter: ${clean}.`,
        `Moving from coursework to real-world context: ${clean}.`,
        `Keeping this update simple and honest: ${clean}.`,
        `A milestone I worked steadily toward: ${clean}.`,
      ];
    case 'Failures & Lessons':
      return [
        `Not every update is a win — sharing a lesson worth keeping: ${clean}.`,
        `What went wrong taught me more than getting it right the first time: ${clean}.`,
        `An honest postmortem from my week: ${clean}.`,
        `The mistake was small. The lesson stuck: ${clean}.`,
        `If I had to redo this step, I would change one thing: ${clean}.`,
      ];
    default:
      return [
        `Documenting a real step forward: ${clean}.`,
        `Small consistent updates add up: ${clean}.`,
        `A quick reflection on something I worked through recently: ${clean}.`,
        `Sharing progress while it is still fresh: ${clean}.`,
        `One concrete learning note from my week: ${clean}.`,
      ];
  }
}

function buildClosing(req: GenerateRequest): string {
  const closingStyle = req.useWritingDNA && req.writingDNA ? req.writingDNA.closingStyle : 'question';
  if (closingStyle === 'quiet_end') {
    return 'Documenting the process one step at a time.';
  }
  if (closingStyle === 'resource_share') {
    return 'If you are working on something similar, happy to compare notes.';
  }
  if (closingStyle === 'reflection') {
    return 'Still early in the journey, focusing on depth over hype.';
  }
  switch (req.goal) {
    case 'Demonstrate Learning':
      return 'What is one concept in this area that finally clicked for you recently?';
    case 'Showcase a Project':
    case 'Build Professional Credibility':
      return 'If you spot an area I can improve or simplify, I would appreciate honest feedback.';
    case 'Grow a Professional Network':
    case 'Start a Meaningful Discussion':
      return 'How are you approaching this in your own learning or projects?';
    default:
      return 'If you are on a similar path, what are you focusing on learning next?';
  }
}

function maybeEmoji(kind: 'bullet' | 'spark' | 'check', level: GenerateRequest['emojiUsage']): string {
  if (level === 'none') return kind === 'bullet' ? '-' : '';
  if (level === 'minimal') return kind === 'bullet' ? '→' : '';
  if (kind === 'bullet') return '•';
  if (kind === 'spark') return '✨';
  return '✅';
}

function assembleMainPost(params: {
  req: GenerateRequest;
  category: ContentCategory;
  hook: string;
  techTerms: string[];
  orgs: string[];
  hashtags: string[];
  variant: 'story' | 'structured' | 'concise';
}): string {
  const { req, category, hook, techTerms, orgs, hashtags, variant } = params;
  const cleanTopic = cleanTopicSentence(req.topic);
  const notes = req.notes?.trim() ?? '';
  const contribution = req.confirmedContribution?.trim() ?? '';
  const contextVals = Object.values(req.contextAnswers ?? {})
    .map((v) => v.trim())
    .filter(Boolean);
  const brand = req.useBrandBrain ? req.personalBrand : undefined;
  const b = maybeEmoji('bullet', req.emojiUsage);
  const bulletPrefix = b ? `${b} ` : '- ';

  // Only connect brand career goals when relevant to category or tech overlap
  let brandLine = '';
  if (brand && brand.careerGoals.trim()) {
    const goalTokens = brand.careerGoals.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
    const topicLower = `${req.topic} ${notes} ${techTerms.join(' ')}`.toLowerCase();
    const relevant = goalTokens.some((tok) => topicLower.includes(tok));
    if (relevant) {
      brandLine = `This ties directly into my broader focus: ${brand.careerGoals.trim().replace(/\.$/, '')}.`;
    }
  }

  const lines: string[] = [hook];

  if (variant === 'concise') {
    const detail = notes
      ? notes.split(/[.!\n]/)[0]?.trim()
      : contextVals[0] ?? '';
    lines.push('');
    lines.push(
      req.sourceKind === 'event_poster' && !req.confirmedAttendance
        ? `Sharing details for reference: ${cleanTopic}. (I have not confirmed attendance yet.)`
        : `Context: ${cleanTopic}.`
    );
    if (detail && detail.toLowerCase() !== cleanTopic.toLowerCase()) {
      lines.push(detail.endsWith('.') ? detail : `${detail}.`);
    }
    if (contribution) {
      lines.push(`My role: ${contribution}.`);
    }
    if (techTerms.length > 0) {
      lines.push(`Focus areas: ${techTerms.slice(0, 5).join(', ')}.`);
    }
  } else if (variant === 'structured') {
    lines.push('');
    lines.push(`What I worked on:`);
    lines.push(`${bulletPrefix}${cleanTopic}`);
    if (contribution) lines.push(`${bulletPrefix}My specific contribution: ${contribution}`);
    if (orgs.length > 0) lines.push(`${bulletPrefix}Organization / Context: ${orgs.slice(0, 2).join(', ')}`);
    if (techTerms.length > 0) lines.push(`${bulletPrefix}Tools / Concepts referenced: ${techTerms.slice(0, 6).join(', ')}`);

    lines.push('');
    lines.push('Key takeaways grounded in what I actually covered:');
    if (notes) {
      const chunks = notes
        .split(/\n+|(?<=[.!?])\s+/)
        .map((c) => c.trim())
        .filter((c) => c.length > 8)
        .slice(0, 3);
      for (const ch of chunks) lines.push(`${bulletPrefix}${ch}`);
    } else if (contextVals.length > 0) {
      for (const cv of contextVals.slice(0, 3)) lines.push(`${bulletPrefix}${cv}`);
    } else {
      lines.push(`${bulletPrefix}${CATEGORY_STRATEGIES[category].narrativeFocus}`);
    }
    if (brandLine) {
      lines.push('');
      lines.push(brandLine);
    }
  } else {
    // Story / narrative default
    const np = toTopicNounPhrase(req.topic);
    lines.push('');
    if (req.sourceKind === 'event_poster' && !req.confirmedAttendance) {
      lines.push(
        `I came across ${np} and wanted to note the details clearly before deciding whether I can attend.`
      );
    } else if (category === 'Certifications' || category === 'Online Courses') {
      lines.push(
        `I treated ${np} as a structured starting point — not a shortcut to calling myself an expert.`
      );
    } else if (category === 'Project Launches' || category === 'Open-Source Contributions') {
      lines.push(
        `It is easy to stay stuck watching tutorials, so I put focus into real work on ${np}.`
      );
    } else if (category === 'Hackathons') {
      lines.push(
        `Participating in ${np} reminded me how different classroom exercises are from building with real constraints.`
      );
    } else {
      lines.push(
        `I wanted to write down a clear snapshot of ${np} while the details are still fresh.`
      );
    }

    if (notes && req.postLength !== 'concise') {
      const snippet = notes.slice(0, req.postLength === 'detailed' ? 750 : 420).trim();
      lines.push('');
      lines.push(snippet);
    }

    if (contribution) {
      lines.push('');
      lines.push(`My specific part: ${contribution.replace(/\.$/, '')}.`);
    }

    if (contextVals.length > 0) {
      lines.push('');
      lines.push(contextVals.map((v) => `${bulletPrefix}${v}`).join('\n'));
    }

    if (techTerms.length > 0 && req.technicalDepth !== 'light') {
      lines.push('');
      lines.push(`Concepts & tools touched along the way: ${techTerms.slice(0, 6).join(', ')}.`);
    }

    if (brandLine) {
      lines.push('');
      lines.push(brandLine);
    }

    if (req.postLength === 'detailed') {
      lines.push('');
      lines.push(`Next step for me: ${CATEGORY_STRATEGIES[category].narrativeFocus}`);
    }
  }

  lines.push('');
  lines.push(buildClosing(req));

  if (hashtags.length > 0) {
    lines.push('');
    lines.push(hashtags.join(' '));
  }

  const assembled = lines.join('\n').trim();
  return assembled.length > LINKEDIN_LIMITS.POST_MAX_CHARS
    ? assembled.slice(0, LINKEDIN_LIMITS.POST_MAX_CHARS - 3) + '...'
    : assembled;
}

function buildCarouselSlides(params: {
  topic: string;
  category: ContentCategory;
  slideCount: number;
  techTerms: string[];
  notes: string;
  contribution: string;
}): CarouselSlide[] {
  const clean = cleanTopicSentence(params.topic);
  const noteSentences = params.notes
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  const pool: Array<{ title: string; text: string; visualPrompt: string }> = [
    {
      title: clean.length > 52 ? `${clean.slice(0, 49)}...` : clean,
      text: `${params.category} — grounded notes from my actual experience.`,
      visualPrompt: `Minimal dark editorial cover slide featuring clean typography and subtle ${params.category.toLowerCase()} accent motif.`,
    },
    {
      title: 'Why It Mattered',
      text:
        noteSentences[0] ??
        `I wanted to move beyond passive learning and capture real takeaways from: ${clean}.`,
      visualPrompt: 'Simple split card contrasting passive consumption with active progress.',
    },
    {
      title: 'What I Actually Covered',
      text:
        params.techTerms.length > 0
          ? `Core tools & concepts involved: ${params.techTerms.slice(0, 5).join(' · ')}.`
          : noteSentences[1] ?? CATEGORY_STRATEGIES[params.category].narrativeFocus,
      visualPrompt: 'Clean pill/grid layout summarizing core concepts on deep slate background.',
    },
    {
      title: 'My Specific Role',
      text:
        params.contribution ||
        noteSentences[2] ||
        'Focusing on honest scope: documenting what I personally worked on and learned.',
      visualPrompt: 'Minimal quote-style highlight card with crisp left border bar.',
    },
    {
      title: 'Honest Limitation / Challenge',
      text: 'Still learning the deeper edge cases — sharing progress accurately matters more than sounding like an expert.',
      visualPrompt: 'Subtle progress bar diagram showing continuous learning step.',
    },
    {
      title: 'Practical Takeaway',
      text: 'Small documented milestones compound into a credible portfolio over time.',
      visualPrompt: 'Simple ascending three-step visual diagram with clean monospace numbering.',
    },
    {
      title: 'What Comes Next',
      text: 'Apply these fundamentals in one small hands-on experiment and review what broke.',
      visualPrompt: 'Forward-arrow roadmap card with single focal callout.',
    },
    {
      title: 'Thanks for Reading',
      text: 'If you are learning something similar, let us compare notes in the comments.',
      visualPrompt: 'Clean closing card with author handle placeholder and understated accent.',
    },
  ];

  const count = Math.max(5, Math.min(8, params.slideCount));
  const selected =
    count < pool.length
      ? [...pool.slice(0, count - 1), pool[pool.length - 1]]
      : pool;

  return selected.map((item, i) => ({
    slide: i + 1,
    title: item.title,
    text: item.text,
    visualPrompt: item.visualPrompt,
  }));
}

function buildCoverImages(topic: string, category: ContentCategory): CoverImage[] {
  const shortTopic = cleanTopicSentence(topic).slice(0, 60);
  return [
    {
      style: 'Professional',
      prompt: `Clean minimalist dark navy editorial LinkedIn cover card for "${shortTopic}" (${category}), subtle grid, crisp white sans-serif typography, slate-indigo accent bar.`,
      url: '',
      isGeneratedIllustration: true,
    },
    {
      style: 'Bold',
      prompt: `High-contrast modern graphic cover card for "${shortTopic}", bold geometric diagonal shape, electric indigo and cyan accent highlights, strong headline hierarchy.`,
      url: '',
      isGeneratedIllustration: true,
    },
    {
      style: 'Cinematic',
      prompt: `Atmospheric moody dark-room studio backdrop with soft volumetric indigo and teal light glow framing "${shortTopic}", restrained editorial typography.`,
      url: '',
      isGeneratedIllustration: true,
    },
  ];
}

export function generateWithLocalEngine(
  req: GenerateRequest,
  fallbackReason?: string
): ViralOutput {
  const topicScan = scanAndSanitizeUntrustedText(req.topic);
  const notesScan = scanAndSanitizeUntrustedText(req.notes ?? '');
  const sourceScan = scanAndSanitizeUntrustedText(req.sourceSummary ?? '');
  const warnings = [
    ...topicScan.warnings,
    ...notesScan.warnings,
    ...sourceScan.warnings,
  ];

  const detectedLang = detectLanguageScript(`${topicScan.sanitized} ${notesScan.sanitized}`);
  const classification = req.categoryOverride
    ? { category: req.categoryOverride, confidence: 1, matchedSignals: ['user:override'] }
    : classifyContent(topicScan.sanitized, notesScan.sanitized, req.sourceKind);

  const extraction = extractGroundedFacts({
    topic: topicScan.sanitized,
    notes: notesScan.sanitized,
    sourceKind: req.sourceKind,
    sourceSummary: sourceScan.sanitized,
    category: classification.category,
    confirmedAttendance: req.confirmedAttendance,
    confirmedContribution: req.confirmedContribution,
  });

  const hashtags = buildHashtags(
    classification.category,
    extraction.techTerms,
    extraction.orgs,
    req.hashtagCount
  );

  const hooks = buildHooks({
    topic: topicScan.sanitized,
    category: classification.category,
    sourceKind: req.sourceKind,
    confirmedAttendance: req.confirmedAttendance,
    techTerms: extraction.techTerms,
  });

  const safeReq: GenerateRequest = {
    ...req,
    topic: topicScan.sanitized,
    notes: notesScan.sanitized,
  };

  const mainPost = assembleMainPost({
    req: safeReq,
    category: classification.category,
    hook: hooks[0],
    techTerms: extraction.techTerms,
    orgs: extraction.orgs,
    hashtags,
    variant: req.postLength === 'concise' ? 'concise' : 'story',
  });

  const structuredPost = assembleMainPost({
    req: safeReq,
    category: classification.category,
    hook: hooks[1] ?? hooks[0],
    techTerms: extraction.techTerms,
    orgs: extraction.orgs,
    hashtags,
    variant: 'structured',
  });

  const concisePost = assembleMainPost({
    req: safeReq,
    category: classification.category,
    hook: hooks[2] ?? hooks[0],
    techTerms: extraction.techTerms,
    orgs: extraction.orgs,
    hashtags,
    variant: 'concise',
  });

  const variations: PostVariation[] = [
    {
      id: 'narrative',
      label: 'Narrative',
      angle: 'Personal, understated reflection grounded in your real stage',
      text: mainPost,
    },
    {
      id: 'structured',
      label: 'Structured Notes',
      angle: 'Scannable bullets highlighting scope and takeaways',
      text: structuredPost,
    },
    {
      id: 'concise',
      label: 'Concise Update',
      angle: 'Short, punchy update under ~500 characters',
      text: concisePost,
    },
  ];

  const evaluation = evaluatePostQuality({
    post: mainPost,
    topic: topicScan.sanitized,
    hashtags,
    facts: extraction.facts,
    category: classification.category,
  });

  const uncertainDetails = [...extraction.uncertainDetails];
  if (detectedLang !== 'en' && req.outputLanguage === 'en') {
    uncertainDetails.unshift(
      `Non-English (${detectedLang === 'te' ? 'Telugu' : 'Hindi'}) script detected. Connect a Gemini or Groq API key in .env for full semantic translation; Local Grounded Engine preserves your original text verbatim to avoid mechanical mistranslation.`
    );
  }
  if (warnings.length > 0) {
    uncertainDetails.unshift(
      'Prompt-injection-like instructions were detected and neutralized. Only factual context was used.'
    );
  }

  const carousel = req.includeCarousel
    ? buildCarouselSlides({
        topic: topicScan.sanitized,
        category: classification.category,
        slideCount: req.carouselSlideCount,
        techTerms: extraction.techTerms,
        notes: notesScan.sanitized,
        contribution: req.confirmedContribution?.trim() ?? '',
      })
    : [];

  const images = req.includeImages
    ? buildCoverImages(topicScan.sanitized, classification.category)
    : [];

  const suggestedMentions = extraction.orgs.map((o) => `@${o}`);

  return {
    mainPost,
    carousel,
    images,
    viralScore: evaluation.viralScore,
    scoreBreakdown: evaluation.scoreBreakdown,
    suggestions: evaluation.suggestions,
    hashtags,
    category: classification.category,
    categoryConfidence: classification.confidence,
    confirmedFacts: extraction.facts,
    uncertainDetails,
    alternativeHooks: hooks,
    variations,
    suggestedMentions,
    editorialRubric: evaluation.editorialRubric,
    clicheHits: evaluation.clicheHits,
    visualRecommendation: CATEGORY_STRATEGIES[classification.category].recommendedVisual,
    sourceRefs: req.sourceRefs ?? [],
    provider: 'local',
    model: 'local-grounded-engine-v1',
    isFallback: true,
    fallbackReason:
      fallbackReason ??
      'No external AI API key configured. Generated honestly via the deterministic Local Grounded Engine ($0).',
    tokenUsage: { inputTokens: 0, outputTokens: 0 },
    estimatedCostUsd: 0,
    promptInjectionWarnings: warnings,
  };
}

export function refineWithLocalEngine(params: {
  post: string;
  action: RefineAction;
  topic?: string;
}): { post: string; alternativeHooks?: string[]; note: string } {
  const { post, action, topic } = params;
  switch (action) {
    case 'remove_emojis': {
      const cleaned = post.replace(/[\p{Extended_Pictographic}]/gu, '').replace(/[ \t]{2,}/g, ' ').trim();
      return { post: cleaned, note: 'Removed emojis while preserving your text.' };
    }
    case 'strip_cliches': {
      const cleaned = stripClichesFromPost(post);
      return { post: cleaned, note: 'Removed common generic AI clichés.' };
    }
    case 'shorten': {
      const blocks = post.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
      const hashtagsLine = blocks.length > 0 && blocks[blocks.length - 1].startsWith('#') ? blocks.pop() : '';
      const kept = blocks.slice(0, Math.max(2, Math.min(4, blocks.length - 1)));
      if (hashtagsLine) kept.push(hashtagsLine);
      return {
        post: kept.join('\n\n'),
        note: 'Tightened to key paragraphs (local deterministic trim).',
      };
    }
    case 'expand': {
      const extra =
        '\n\nOne thing I am keeping in mind next: turn this concept into a small repeatable habit or documented example so the learning sticks beyond today.';
      const idx = post.lastIndexOf('\n\n#');
      const expanded = idx > -1 ? `${post.slice(0, idx)}${extra}${post.slice(idx)}` : `${post}${extra}`;
      return {
        post: expanded,
        note: 'Added a grounded next-step reflection (connect Gemini/Groq for deeper custom expansion).',
      };
    }
    case 'simplify': {
      const simplified = post
        .replace(/\bleverage\b/gi, 'use')
        .replace(/\butilize\b/gi, 'use')
        .replace(/\bcommence\b/gi, 'start')
        .replace(/\bfacilitate\b/gi, 'help')
        .replace(/\bdemonstrate\b/gi, 'show')
        .replace(/\bcomprehensive\b/gi, 'clear')
        .replace(/\bsynergy\b/gi, 'teamwork')
        .replace(/\bin order to\b/gi, 'to');
      return { post: simplified, note: 'Simplified stiff words into plain, direct English.' };
    }
    case 'more_technical': {
      const note =
        '\n\nTechnical note to customize: mention one specific trade-off, API/data constraint, or edge case you actually encountered.';
      const idx = post.lastIndexOf('\n\n#');
      return {
        post: idx > -1 ? `${post.slice(0, idx)}${note}${post.slice(idx)}` : `${post}${note}`,
        note: 'Inserted a technical placeholder prompt so we never fabricate technical details.',
      };
    }
    case 'more_professional': {
      const cleaned = stripClichesFromPost(post)
        .replace(/[\p{Extended_Pictographic}]/gu, '')
        .replace(/!{2,}/g, '.')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();
      return { post: cleaned, note: 'Removed hype punctuation, emojis, and clichés for a calm professional tone.' };
    }
    case 'new_hooks': {
      const cat = classifyContent(topic || post).category;
      const hooks = buildHooks({
        topic: topic || post.split('\n')[0] || 'this milestone',
        category: cat,
        sourceKind: 'text',
        techTerms: [],
      });
      return {
        post,
        alternativeHooks: hooks,
        note: 'Generated 5 fresh authentic opening hooks.',
      };
    }
  }
}
