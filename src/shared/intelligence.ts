import {
  AI_CLICHES,
  CATEGORY_STRATEGIES,
  KNOWN_ORGS,
  KNOWN_TECH_TERMS,
  LINKEDIN_LIMITS,
  PROVIDER_PRICING_PER_1M,
} from './constants.js';
import type {
  ContentCategory,
  EditorialDimension,
  ExtractedFact,
  SourceKind,
  WritingDNA,
} from './schema.js';

export interface ClassificationResult {
  category: ContentCategory;
  confidence: number;
  matchedSignals: string[];
}

const CATEGORY_RULES: Array<{
  category: ContentCategory;
  keywords: RegExp[];
  weight: number;
}> = [
  {
    category: 'Hackathons',
    keywords: [/\bhackathon\b/i, /\bsih\b/i, /smart india/i, /24[-\s]?hour/i, /36[-\s]?hour/i, /\bdevpost\b/i, /\bmlh\b/i],
    weight: 1.25,
  },
  {
    category: 'Certifications',
    keywords: [/\bcertif(ied|ication|icate)\b/i, /\bcredential\b/i, /\bbadge\b/i, /\baws\s+certified\b/i, /\bcoursera\s+cert/i, /\bpassed\s+(the\s+)?exam\b/i],
    weight: 1.2,
  },
  {
    category: 'Online Courses',
    keywords: [/\bcourse\b/i, /\bcoursera\b/i, /\budemy\b/i, /\bedx\b/i, /\bnptel\b/i, /\bbootcamp\b/i, /\btutorial\s+series\b/i, /\bmodule\b/i],
    weight: 1.0,
  },
  {
    category: 'Conferences',
    keywords: [/\bconference\b/i, /\bdevfest\b/i, /\bsummit\b/i, /\bkeynote\b/i, /\bkubecon\b/i, /\bpycon\b/i, /\bgdg\b/i],
    weight: 1.2,
  },
  {
    category: 'Workshops',
    keywords: [/\bworkshop\b/i, /\bhands[-\s]?on\s+session\b/i, /\bcodelab\b/i, /\bseminar\b/i, /\bwebinar\b/i],
    weight: 1.1,
  },
  {
    category: 'Events',
    keywords: [/\bmeetup\b/i, /\bevent\b/i, /\btech\s+talk\b/i, /\bpanel\b/i, /\bfest\b/i, /\battended\b/i],
    weight: 0.9,
  },
  {
    category: 'Open-Source Contributions',
    keywords: [/\bopen[-\s]?source\b/i, /\bpull\s+request\b/i, /\bmerged\s+pr\b/i, /\bcontributor\b/i, /\bissue\s+#\d+/i],
    weight: 1.2,
  },
  {
    category: 'Project Launches',
    keywords: [/\bbuilt\b/i, /\blaunched\b/i, /\bshipped\b/i, /\bfull[-\s]?stack\b/i, /\bweb\s+app\b/i, /\bmobile\s+app\b/i, /\bmy\s+first\s+(app|project|api|website)\b/i, /\bdeployed\b/i, /\bgithub\b/i, /\bportfolio\b/i],
    weight: 1.1,
  },
  {
    category: 'Internships',
    keywords: [/\binternship\b/i, /\bintern\b/i, /\bstipend\b/i, /\bsummer\s+analyst\b/i, /\bstarted\s+my\s+internship\b/i],
    weight: 1.25,
  },
  {
    category: 'Job Announcements',
    keywords: [/\bjoined\b/i, /\bnew\s+role\b/i, /\boffer\s+letter\b/i, /\bplaced\s+at\b/i, /\bsoftware\s+engineer\b/i, /\bfull[-\s]?time\b/i],
    weight: 1.15,
  },
  {
    category: 'Competitions',
    keywords: [/\bcompetition\b/i, /\bcontest\b/i, /\bfinalist\b/i, /\bwon\b/i, /\bprize\b/i, /\btop\s+\d+\b/i, /\bcoding\s+challenge\b/i],
    weight: 1.05,
  },
  {
    category: 'Academic Achievements',
    keywords: [/\bsemester\b/i, /\bcgpa\b/i, /\bgpa\b/i, /\bscholarship\b/i, /\bdean'?s\s+list\b/i, /\btopper\b/i, /\bthesis\b/i, /\bgraduat(ed|ion)\b/i],
    weight: 1.05,
  },
  {
    category: 'Research & Innovation',
    keywords: [/\bresearch\b/i, /\bpaper\b/i, /\bjournal\b/i, /\bpatent\b/i, /\bexperiment\b/i, /\bpublished\b/i, /\bprototype\b/i],
    weight: 1.05,
  },
  {
    category: 'Volunteering',
    keywords: [/\bvolunteer(ed|ing)?\b/i, /\bngo\b/i, /\bmentor(ed|ing)\b/i, /\bcommunity\s+service\b/i],
    weight: 1.1,
  },
  {
    category: 'Leadership Experiences',
    keywords: [/\blead\b/i, /\borganized\b/i, /\bcoordinator\b/i, /\bpresident\b/i, /\bcaptain\b/i, /\bclub\b/i, /\bteam\s+of\b/i],
    weight: 1.0,
  },
  {
    category: 'Community Participation',
    keywords: [/\bcommunity\b/i, /\bpeer\s+learning\b/i, /\bstudy\s+group\b/i, /\bdiscord\b/i, /\bnetworking\b/i],
    weight: 0.85,
  },
  {
    category: 'Failures & Lessons',
    keywords: [/\bfail(ed|ure)?\b/i, /\bmistake\b/i, /\breject(ed|ion)\b/i, /\bbroke\b/i, /\bstruggled\b/i, /\bwhat\s+went\s+wrong\b/i],
    weight: 1.15,
  },
  {
    category: 'Technical Discoveries',
    keywords: [/\bdebug(ged|ging)\b/i, /\bhow\s+.*\s+works?\b/i, /\brealized\b/i, /\bdiscovered\b/i, /\bbug\b/i, /\boptimiz(ed|ation)\b/i, /\barchitecture\b/i, /\bapis?\b/i],
    weight: 0.95,
  },
  {
    category: 'Learning Milestones',
    keywords: [/\blearned\b/i, /\bday\s+\d+\b/i, /\bfirst\s+time\b/i, /\bpracticed\b/i, /\bcompleted\s+.*\s+problems\b/i, /\bunderstood\b/i],
    weight: 0.9,
  },
  {
    category: 'Career Reflections',
    keywords: [/\breflect(ion|ing)\b/i, /\bcareer\b/i, /\bmindset\b/i, /\bimposter\b/i, /\bconfidence\b/i, /\byear\s+in\s+review\b/i],
    weight: 0.95,
  },
  {
    category: 'Professional Insights',
    keywords: [/\binsight\b/i, /\bunpopular\s+opinion\b/i, /\btakeaway\b/i, /\bnotice(d)?\s+that\b/i, /\blesson\b/i],
    weight: 0.75,
  },
];

export function classifyContent(
  topic: string,
  notes = '',
  sourceKind: SourceKind = 'text'
): ClassificationResult {
  const combined = `${topic} ${notes}`.trim();
  let best: ClassificationResult = {
    category: 'General Milestone',
    confidence: 0.42,
    matchedSignals: [],
  };
  let bestScore = 0;

  if (sourceKind === 'certificate') {
    return { category: 'Certifications', confidence: 0.95, matchedSignals: ['source:certificate'] };
  }
  if (sourceKind === 'github') {
    return { category: 'Project Launches', confidence: 0.9, matchedSignals: ['source:github'] };
  }
  if (sourceKind === 'event_poster') {
    return { category: 'Events', confidence: 0.85, matchedSignals: ['source:event_poster'] };
  }

  for (const rule of CATEGORY_RULES) {
    const matched: string[] = [];
    for (const rx of rule.keywords) {
      const m = combined.match(rx);
      if (m) matched.push(m[0]);
    }
    if (matched.length > 0) {
      const score = matched.length * rule.weight;
      if (score > bestScore) {
        bestScore = score;
        best = {
          category: rule.category,
          confidence: Math.min(0.96, 0.52 + matched.length * 0.14),
          matchedSignals: matched,
        };
      }
    }
  }

  return best;
}

export function detectLanguageScript(text: string): 'en' | 'te' | 'hi' {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return 'en';
}

export interface FactExtractionResult {
  facts: ExtractedFact[];
  uncertainDetails: string[];
  techTerms: string[];
  orgs: string[];
}

export function extractGroundedFacts(params: {
  topic: string;
  notes?: string;
  sourceKind: SourceKind;
  sourceSummary?: string;
  category: ContentCategory;
  confirmedAttendance?: boolean;
  confirmedContribution?: string;
}): FactExtractionResult {
  const facts: ExtractedFact[] = [];
  const uncertainDetails: string[] = [];
  const userText = `${params.topic}\n${params.notes ?? ''}`.trim();
  const sourceText = params.sourceSummary ?? '';
  const allText = `${userText}\n${sourceText}`;

  let idx = 1;
  const addFact = (
    label: string,
    value: string,
    source: ExtractedFact['source'],
    needsConfirmation = false
  ): void => {
    const cleaned = value.trim();
    if (!cleaned) return;
    if (facts.some((f) => f.label === label && f.value.toLowerCase() === cleaned.toLowerCase())) {
      return;
    }
    facts.push({ id: `f${idx++}`, label, value: cleaned, source, needsConfirmation });
  };

  addFact('Core Achievement', params.topic, 'user_provided', false);

  // Extract known technologies accurately
  const techTerms = KNOWN_TECH_TERMS.filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(allText);
  });
  if (techTerms.length > 0) {
    addFact(
      'Tools / Technologies',
      techTerms.slice(0, 8).join(', '),
      userText && techTerms.some((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').test(userText))
        ? 'user_provided'
        : params.sourceKind === 'github'
        ? 'repo_verified'
        : 'document_extracted',
      false
    );
  }

  // Extract known organizations
  const orgs = KNOWN_ORGS.filter((org) => {
    const escaped = org.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i').test(allText);
  });
  if (orgs.length > 0) {
    addFact(
      'Organization / Event',
      orgs.slice(0, 4).join(', '),
      sourceText && !userText.includes(orgs[0]) ? 'document_extracted' : 'user_provided',
      params.sourceKind === 'event_poster'
    );
  }

  // Extract URLs mentioned
  const urls = allText.match(/https?:\/\/[^\s)>,]+/g) ?? [];
  for (const url of urls.slice(0, 2)) {
    addFact('Reference Link', url, params.sourceKind === 'github' ? 'repo_verified' : 'user_provided', false);
  }

  // Extract dates (e.g., 2026, Jan 2026, 2026-12-20)
  const dateMatch = allText.match(
    /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?|\b20\d{2}-\d{2}-\d{2}\b|\b20\d{2}\b/i
  );
  if (dateMatch) {
    addFact('Date / Period', dateMatch[0], 'document_extracted', false);
  }

  if (params.confirmedContribution && params.confirmedContribution.trim()) {
    addFact('Personal Contribution', params.confirmedContribution.trim(), 'user_confirmed', false);
  }

  // Guardrails against common student over-claiming / unconfirmed source assumptions
  if (params.sourceKind === 'event_poster' && !params.confirmedAttendance) {
    uncertainDetails.push(
      'You uploaded an event poster without confirming attendance. We will avoid claiming you attended until you confirm.'
    );
  }
  if (params.sourceKind === 'certificate' && orgs.length === 0) {
    uncertainDetails.push('Issuing organization was not confidently detected — verify before posting.');
  }
  if (params.sourceKind === 'github' && !params.confirmedContribution?.trim()) {
    uncertainDetails.push(
      'A public repository link does not prove solo authorship. Confirm your exact role/contribution before posting.'
    );
  }
  if (params.category === 'Project Launches' && !/\b(deploy|live|vercel|netlify|render|production)\b/i.test(allText)) {
    uncertainDetails.push('Deployment status is unconfirmed — avoid calling this project "live" or "production-ready".');
  }
  if (params.category === 'Hackathons' && !/\b(won|winner|finalist|first|second|third|top\s+\d+|prize)\b/i.test(allText)) {
    uncertainDetails.push('No verified award/ranking provided — framed as participation and learning, not a win.');
  }
  if (params.category === 'Certifications') {
    uncertainDetails.push('Remember: a certificate shows coursework completion — frame it as learning, not instant mastery.');
  }

  // Category-specific missing info hints (keep short & helpful!)
  const strategy = CATEGORY_STRATEGIES[params.category];
  if (userText.length < 48 && strategy.missingPrompts.length > 0) {
    uncertainDetails.push(strategy.missingPrompts[0]);
  }

  return { facts, uncertainDetails: uncertainDetails.slice(0, 4), techTerms, orgs };
}

export function detectCliches(text: string): string[] {
  const lower = text.toLowerCase();
  return AI_CLICHES.filter((phrase) => lower.includes(phrase));
}

export function stripClichesFromPost(text: string): string {
  let out = text;
  const replacements: Array<[RegExp, string]> = [
    [/^\s*(i'?m|i am)\s+(thrilled|excited|delighted|humbled)\s+to\s+(announce|share)(?:\s+that)?[:\s—,-]*/i, ''],
    [/\bgame[-\s]?changer\b/gi, 'practical shift'],
    [/\blet that sink in\.?\s*/gi, ''],
    [/\bread that again\.?\s*/gi, ''],
    [/\bin today'?s fast-paced world,?\s*/gi, ''],
    [/\bdelve into\b/gi, 'explore'],
    [/\bembark on a journey\b/gi, 'start working'],
    [/\bstop scrolling[.!]*\s*/gi, ''],
    [/\bbuckle up[.!]*\s*/gi, ''],
    [/\s*\bagree\?\s*$/i, ''],
    [/\s*\bthoughts\?\s*$/i, ''],
  ];
  for (const [rx, rep] of replacements) {
    out = out.replace(rx, rep);
  }
  return out
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+/gm, (m) => (m.includes('\n') ? m : ''))
    .trim();
}

export function countEmojis(text: string): number {
  const matches = text.match(/[\p{Extended_Pictographic}]/gu);
  return matches ? matches.length : 0;
}

export interface EditorialEvaluation {
  viralScore: number; // legacy field retained for API compatibility (displayed as Engagement Readiness Score)
  scoreBreakdown: {
    hookStrength: number;
    storytelling: number;
    valueDensity: number;
    ctaPower: number;
  };
  editorialRubric: EditorialDimension[];
  clicheHits: string[];
  suggestions: string[];
}

export function evaluatePostQuality(params: {
  post: string;
  topic: string;
  hashtags: string[];
  facts?: ExtractedFact[];
  category?: ContentCategory;
}): EditorialEvaluation {
  const text = params.post.trim();
  const len = text.length;
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] ?? '';
  const lastLine = lines[lines.length - 1] ?? '';
  const clicheHits = detectCliches(text);
  const emojis = countEmojis(text);
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 3);
  const avgWords =
    sentences.length > 0
      ? text.split(/\s+/).length / sentences.length
      : text.split(/\s+/).length;

  // Hook effectiveness (lands cleanly in LinkedIn's ~210-char fold without clichés)
  let hookStrength = 62;
  if (firstLine.length >= 20 && firstLine.length <= 165) hookStrength += 18;
  else if (firstLine.length > 210) hookStrength -= 14;
  if (clicheHits.some((c) => firstLine.toLowerCase().includes(c))) hookStrength -= 22;
  if (/\b(built|learned|fixed|attended|completed|finished|failed|noticed|why|what|how)\b/i.test(firstLine)) {
    hookStrength += 10;
  }
  hookStrength = clampScore(hookStrength);

  // Authenticity (penalizes clichés, excessive exclamation/emojis, hype words)
  let authenticity = 86 - clicheHits.length * 16;
  if (emojis > 6) authenticity -= 12;
  if ((text.match(/!/g) ?? []).length > 4) authenticity -= 10;
  if (/\b(10x|guaranteed|secret formula|everyone is wrong|viral)\b/i.test(text)) authenticity -= 14;
  authenticity = clampScore(authenticity);

  // Factual grounding (checks overlap with user's topic / extracted facts)
  const topicTokens = tokenize(params.topic);
  const postTokens = new Set(tokenize(text));
  const overlap =
    topicTokens.length > 0
      ? topicTokens.filter((t) => postTokens.has(t)).length / topicTokens.length
      : 0.7;
  let factualGrounding = Math.round(52 + overlap * 42);
  if (params.facts && params.facts.some((f) => f.source === 'user_confirmed' || f.source === 'repo_verified')) {
    factualGrounding += 6;
  }
  // Check suspicious ungrounded hype numbers like "$140k" or "10,000 users" not in topic
  const suspiciousClaims = text.match(/\$\d+[kKmM]?|\b\d{1,3}(,\d{3})+\s*(users|followers|views|impressions)\b/g) ?? [];
  const ungroundedClaims = suspiciousClaims.filter((c) => !params.topic.includes(c));
  if (ungroundedClaims.length > 0) factualGrounding -= ungroundedClaims.length * 18;
  factualGrounding = clampScore(factualGrounding);

  // Readability (paragraph breaks, sentence length, LinkedIn 3000-char limit)
  let readability = 64;
  if (lines.length >= 4 && lines.length <= 18) readability += 18;
  if (avgWords >= 7 && avgWords <= 20) readability += 12;
  if (avgWords > 28) readability -= 14;
  if (len > LINKEDIN_LIMITS.POST_MAX_CHARS) readability -= 35;
  readability = clampScore(readability);

  // Specificity (concrete nouns, tech terms, action verbs)
  let specificity = 56;
  if (KNOWN_TECH_TERMS.some((t) => text.toLowerCase().includes(t.toLowerCase()))) specificity += 18;
  if (/\b(because|specifically|instead|for example|trade-?off|learned that|built|tested)\b/i.test(text)) {
    specificity += 14;
  }
  if (len >= 350 && len <= 1900) specificity += 8;
  specificity = clampScore(specificity);

  // Storytelling & Clarity
  let storytelling = 58;
  if (lines.length >= 4) storytelling += 12;
  if (/\b(i |my |we )\b/i.test(text)) storytelling += 10;
  if (/\b(before|after|then|next|changed|shifted|turned out|realized)\b/i.test(text)) storytelling += 12;
  storytelling = clampScore(storytelling);

  // Value Density
  let valueDensity = 58;
  if (/^\s*([-•*]|\d+[.)])/m.test(text)) valueDensity += 14;
  if (/\b(takeaway|lesson|learned|tip|step|note|next time)\b/i.test(text)) valueDensity += 12;
  if (len >= 300 && len <= 2200) valueDensity += 8;
  valueDensity = clampScore(valueDensity);

  // Closing / CTA effectiveness
  let ctaPower = 54;
  if (lastLine.includes('?') && lastLine.length > 20) ctaPower += 28;
  else if (/\b(happy to share|open to feedback|curious|would love to hear|link in)\b/i.test(lastLine)) ctaPower += 20;
  if (/^\s*(agree|thoughts)\?\s*$/i.test(lastLine)) ctaPower -= 18;
  ctaPower = clampScore(ctaPower);

  // Hashtag relevance
  let hashtagScore = 82;
  if (params.hashtags.length === 0) hashtagScore = 65;
  else if (params.hashtags.length > 5) hashtagScore = 50;
  else if (params.hashtags.length >= 3 && params.hashtags.length <= 5) hashtagScore = 90;

  const editorialRubric: EditorialDimension[] = [
    {
      key: 'grounding',
      label: 'Factual Grounding',
      score: factualGrounding,
      note:
        ungroundedClaims.length > 0
          ? `Check unsupported metrics: ${ungroundedClaims.join(', ')}`
          : 'Aligned with your provided achievement context.',
    },
    {
      key: 'authenticity',
      label: 'Authenticity',
      score: authenticity,
      note:
        clicheHits.length > 0
          ? `Detected cliché phrases: ${clicheHits.slice(0, 2).join(', ')}`
          : 'Reads like a real person rather than generic AI hype.',
    },
    {
      key: 'hook',
      label: 'Hook Effectiveness',
      score: hookStrength,
      note:
        firstLine.length > LINKEDIN_LIMITS.FEED_FOLD_CHARS
          ? 'Opening line exceeds ~210-char fold — trim it so readers see the hook.'
          : 'Fits inside LinkedIn’s mobile "see more" preview window.',
    },
    {
      key: 'readability',
      label: 'Readability',
      score: readability,
      note:
        len > LINKEDIN_LIMITS.POST_MAX_CHARS
          ? `Over LinkedIn’s 3,000-character limit (${len} chars).`
          : `${len} chars · ~${Math.round(avgWords)} words/sentence.`,
    },
    {
      key: 'specificity',
      label: 'Specificity',
      score: specificity,
      note: specificity >= 75 ? 'Concrete details make your work credible.' : 'Add 1 concrete example or tool name.',
    },
    {
      key: 'value',
      label: 'Value Density',
      score: valueDensity,
      note: valueDensity >= 72 ? 'Gives readers a clear takeaway.' : 'Consider adding 2–3 short takeaway lines.',
    },
    {
      key: 'closing',
      label: 'Closing Effectiveness',
      score: ctaPower,
      note: lastLine.includes('?') ? 'Ends with a natural conversation prompt.' : 'Optional: add a specific closing question.',
    },
    {
      key: 'hashtags',
      label: 'Hashtag Relevance',
      score: hashtagScore,
      note: `${params.hashtags.length} hashtags (3–5 focused tags work cleanly).`,
    },
  ];

  const viralScore = Math.round(
    factualGrounding * 0.18 +
      authenticity * 0.18 +
      hookStrength * 0.16 +
      readability * 0.14 +
      specificity * 0.12 +
      valueDensity * 0.1 +
      storytelling * 0.06 +
      ctaPower * 0.06
  );

  const suggestions: string[] = [];
  if (len > LINKEDIN_LIMITS.POST_MAX_CHARS) {
    suggestions.push(`Trim ${len - LINKEDIN_LIMITS.POST_MAX_CHARS} characters to fit LinkedIn’s 3,000-character limit.`);
  }
  if (clicheHits.length > 0) {
    suggestions.push(`Remove generic AI phrase(s): "${clicheHits.slice(0, 2).join('", "')}".`);
  }
  if (ungroundedClaims.length > 0) {
    suggestions.push(`Verify or remove metrics not in your input: ${ungroundedClaims.join(', ')}.`);
  }
  if (firstLine.length > LINKEDIN_LIMITS.FEED_FOLD_CHARS) {
    suggestions.push('Shorten the opening line under 165 characters so it lands before "...see more".');
  }
  if (specificity < 70) {
    suggestions.push('Add one concrete detail (a bug you solved, concept learned, or specific tool used).');
  }
  if (!lastLine.includes('?') && ctaPower < 70) {
    suggestions.push('Replace a flat ending with one specific question peers or mentors can easily answer.');
  }
  if (params.hashtags.length > 5) {
    suggestions.push('Keep hashtags focused (3–5 relevant tags instead of stuffing).');
  }
  if (suggestions.length === 0) {
    suggestions.push('Solid draft. Double-check every factual claim, attach genuine evidence if available, and publish when ready.');
  }

  return {
    viralScore: clampScore(viralScore),
    scoreBreakdown: {
      hookStrength,
      storytelling: clampScore(storytelling),
      valueDensity: clampScore(valueDensity),
      ctaPower,
    },
    editorialRubric,
    clicheHits,
    suggestions: suggestions.slice(0, 5),
  };
}

export function analyzeWritingSamples(samples: string[]): NonNullable<WritingDNA['analyzedSummary']> {
  const cleanSamples = samples.map((s) => s.trim()).filter(Boolean);
  if (cleanSamples.length === 0) {
    return {
      avgWordsPerSentence: 14,
      avgParagraphs: 5,
      emojiRate: 0,
      questionRate: 0,
      detectedHabits: ['Add 1–3 past posts to infer your personal sentence rhythm and tone.'],
    };
  }
  const combined = cleanSamples.join('\n\n');
  const sentences = combined.split(/[.!?]+/).map((s) => s.trim()).filter((s) => s.length > 2);
  const words = combined.split(/\s+/).filter(Boolean).length;
  const paragraphs = cleanSamples.reduce(
    (sum, s) => sum + s.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length,
    0
  );
  const emojis = countEmojis(combined);
  const questions = (combined.match(/\?/g) ?? []).length;

  const avgWordsPerSentence = sentences.length > 0 ? Math.round((words / sentences.length) * 10) / 10 : 14;
  const avgParagraphs = Math.round((paragraphs / cleanSamples.length) * 10) / 10;
  const emojiRate = Math.round((emojis / Math.max(1, words)) * 1000) / 10;
  const questionRate = Math.round((questions / cleanSamples.length) * 10) / 10;

  const detectedHabits: string[] = [];
  if (avgWordsPerSentence <= 11) detectedHabits.push('Crisp, short sentences');
  else if (avgWordsPerSentence >= 20) detectedHabits.push('Thoughtful, longer explanatory sentences');
  else detectedHabits.push('Balanced sentence pacing');

  if (emojiRate === 0) detectedHabits.push('Zero-emoji clean prose');
  else if (emojiRate > 12) detectedHabits.push('Uses emojis frequently');
  else detectedHabits.push('Uses emojis sparingly');

  if (questionRate >= 1) detectedHabits.push('Often ends or punctuates with questions');
  if (/\b(i |my |me )\b/i.test(combined)) detectedHabits.push('First-person personal voice');
  const cliches = detectCliches(combined);
  if (cliches.length > 0) detectedHabits.push(`Watch out for cliché habit: "${cliches[0]}"`);

  return {
    avgWordsPerSentence,
    avgParagraphs,
    emojiRate,
    questionRate,
    detectedHabits,
  };
}

export function findSimilarTopics(
  candidate: string,
  existing: Array<{ id: string; title: string }>
): Array<{ id: string; title: string; similarity: number }> {
  const cSet = new Set(tokenize(candidate));
  if (cSet.size === 0) return [];
  return existing
    .map((item) => {
      const iSet = new Set(tokenize(item.title));
      if (iSet.size === 0) return { ...item, similarity: 0 };
      let inter = 0;
      for (const t of cSet) if (iSet.has(t)) inter++;
      const union = cSet.size + iSet.size - inter;
      return { ...item, similarity: union > 0 ? inter / union : 0 };
    })
    .filter((r) => r.similarity >= 0.45)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);
}

export function estimateGenerationCostUsd(
  provider: 'lovable' | 'gemini' | 'groq' | 'custom' | 'local',
  inputTokens: number,
  outputTokens: number
): number {
  const rates = PROVIDER_PRICING_PER_1M[provider] ?? PROVIDER_PRICING_PER_1M.local;
  const cost = (inputTokens / 1_000_000) * rates.input + (outputTokens / 1_000_000) * rates.output;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export function approxTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function tokenize(text: string): string[] {
  const stop = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'have', 'was',
    'were', 'are', 'you', 'your', 'about', 'what', 'when', 'where', 'today',
    'just', 'some', 'very', 'more', 'also', 'than', 'then', 'they', 'them',
    'been', 'will', 'would', 'could', 'should', 'my', 'our', 'his', 'her',
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
}
