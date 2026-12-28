export const LINKEDIN_LIMITS = {
  POST_MAX_CHARS: 3000,
  FEED_FOLD_CHARS: 210,
  COMMENT_MAX_CHARS: 1250,
  CONNECTION_NOTE_MAX_CHARS: 300,
  HEADLINE_MAX_CHARS: 220,
  ABOUT_MAX_CHARS: 2600,
  CAROUSEL_MAX_PAGES: 300,
  CAROUSEL_RECOMMENDED_MIN: 5,
  CAROUSEL_RECOMMENDED_MAX: 8,
  CAROUSEL_MAX_FILE_MB: 100,
  CAROUSEL_PORTRAIT: { width: 1080, height: 1350, label: '4:5 Portrait (1080×1350)' },
  CAROUSEL_SQUARE: { width: 1080, height: 1080, label: '1:1 Square (1080×1080)' },
  COVER_GRAPHIC: { width: 1200, height: 627, label: 'Link Cover (1200×627)' },
} as const;

export const APP_LIMITS = {
  TOPIC_MAX_CHARS: 500,
  NOTES_MAX_CHARS: 4000,
  CONTEXT_ANSWER_MAX_CHARS: 300,
  WRITING_SAMPLE_MAX_CHARS: 2500,
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024, // 5 MB client safety cap
  LEGACY_HISTORY_LIMIT: 15,
  MAX_HISTORY_ITEMS: 50,
} as const;

export const LEGACY_GOALS = [
  'Personal Branding',
  'Lead Generation',
  'Thought Leadership',
  'Engagement Farming',
  'Hiring/Recruiting',
] as const;

export const STUDENT_GOALS = [
  'Share an Achievement',
  'Demonstrate Learning',
  'Showcase a Project',
  'Build Professional Credibility',
  'Share an Experience',
  'Start a Meaningful Discussion',
  'Explore Career Opportunities',
  'Grow a Professional Network',
] as const;

export const ALL_GOALS = [...STUDENT_GOALS, ...LEGACY_GOALS] as const;

export const LEGACY_TONES = [
  'Story',
  'Bold Take',
  'How-To',
  'Listicle',
  'Contrarian',
] as const;

export const STUDENT_TONES = [
  'Professional',
  'Personal & Reflective',
  'Technical',
  'Concise',
  'Achievement-Focused',
  'Learning-Focused',
  'Networking-Focused',
  'Educational',
  'Confident & Understated',
] as const;

export const ALL_TONES = [...STUDENT_TONES, ...LEGACY_TONES] as const;

export const CONTENT_CATEGORIES = [
  'Certifications',
  'Online Courses',
  'Learning Milestones',
  'Conferences',
  'Events',
  'Workshops',
  'Hackathons',
  'Competitions',
  'Project Launches',
  'Open-Source Contributions',
  'Internships',
  'Job Announcements',
  'Academic Achievements',
  'Volunteering',
  'Leadership Experiences',
  'Technical Discoveries',
  'Career Reflections',
  'Failures & Lessons',
  'Professional Insights',
  'Community Participation',
  'Research & Innovation',
  'General Milestone',
] as const;

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
] as const;

export const AI_CLICHES = [
  "i'm thrilled to announce",
  'i am thrilled to announce',
  "i'm excited to share",
  'i am excited to share',
  'humbled and honored',
  'humbled to announce',
  'delighted to share',
  'game-changer',
  'game changer',
  'unlock your potential',
  'skyrocket your',
  'let that sink in',
  'read that again',
  'agree?',
  'thoughts?',
  'in today\'s fast-paced world',
  'tapestry of',
  'delve into',
  'testament to',
  'embark on a journey',
  'level up your',
  'stop scrolling',
  'here\'s the truth nobody tells you',
  'buckle up',
  'unleash the power',
] as const;

export const SUGGESTED_POSTING_WINDOWS = [
  {
    day: 'Tuesday',
    time24: '09:30',
    label: 'Tue · 9:30 AM',
    note: 'General B2B/student morning check-in window (not account-specific analytics).',
  },
  {
    day: 'Wednesday',
    time24: '12:30',
    label: 'Wed · 12:30 PM',
    note: 'Midweek lunch-break reading window (general guidance).',
  },
  {
    day: 'Thursday',
    time24: '18:00',
    label: 'Thu · 6:00 PM',
    note: 'Post-class / post-work scrolling window (general guidance).',
  },
  {
    day: 'Saturday',
    time24: '10:30',
    label: 'Sat · 10:30 AM',
    note: 'Weekend reflective / project showcase window (general guidance).',
  },
] as const;

export const TIMEZONES = [
  { value: 'Asia/Kolkata', label: 'IST (Asia/Kolkata, UTC+5:30)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'ET (America/New_York)' },
  { value: 'America/Los_Angeles', label: 'PT (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'GMT/BST (Europe/London)' },
  { value: 'Asia/Singapore', label: 'SGT (Asia/Singapore)' },
] as const;

// Verified Dec 2026 published approximate rates (USD per 1M tokens)
export const PROVIDER_PRICING_PER_1M: Record<
  string,
  { input: number; output: number; note: string }
> = {
  gemini: {
    input: 0.3,
    output: 2.5,
    note: 'Gemini 2.5 Flash paid tier ($0 on free tier with project RPM/RPD caps; free tier data may be used to improve product).',
  },
  groq: {
    input: 0,
    output: 0,
    note: 'Groq Free Tier: 10 RPM / 100 RPD / 8K TPM / 200K TPD (verify current limits in Groq Console).',
  },
  lovable: {
    input: 0.3,
    output: 2.5,
    note: 'Estimated gateway rate based on Gemini 2.5 Flash equivalent; actual rate depends on your Lovable workspace plan.',
  },
  custom: {
    input: 0.5,
    output: 1.5,
    note: 'Generic estimate — check your custom OpenAI-compatible provider billing.',
  },
  local: {
    input: 0,
    output: 0,
    note: 'Local Grounded Engine runs deterministically with zero external API calls ($0).',
  },
};

export const KNOWN_TECH_TERMS = [
  'Python',
  'JavaScript',
  'TypeScript',
  'React',
  'Next.js',
  'TanStack',
  'Node.js',
  'Express',
  'FastAPI',
  'Flask',
  'Django',
  'Java',
  'Spring Boot',
  'C++',
  'SQL',
  'PostgreSQL',
  'MongoDB',
  'Firebase',
  'Supabase',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'Google Cloud',
  'Git',
  'GitHub',
  'Tailwind CSS',
  'HTML',
  'CSS',
  'REST API',
  'GraphQL',
  'Machine Learning',
  'Deep Learning',
  'PyTorch',
  'TensorFlow',
  'Pandas',
  'NumPy',
  'Scikit-learn',
  'RAG',
  'LLM',
  'Gemini',
  'Vite',
  'Linux',
  'Redis',
  'Prisma',
  'Figma',
] as const;

export const KNOWN_ORGS = [
  'Google',
  'Google Cloud',
  'AWS',
  'Amazon Web Services',
  'Microsoft',
  'Meta',
  'IBM',
  'Oracle',
  'Coursera',
  'Udemy',
  'edX',
  'NPTEL',
  'DeepLearning.AI',
  'freeCodeCamp',
  'HackerRank',
  'LeetCode',
  'Kaggle',
  'Cisco',
  'Postman',
  'MongoDB University',
  'GitHub',
  'DevFest',
  'GDG',
  'IEEE',
  'ACM',
  'Smart India Hackathon',
  'SIH',
  'MLH',
  'Infosys',
  'TCS',
  'Wipro',
  'Accenture',
  'Deloitte',
  'Zoho',
  'NASSCOM',
] as const;

export const CATEGORY_STRATEGIES: Record<
  (typeof CONTENT_CATEGORIES)[number],
  {
    narrativeFocus: string;
    recommendedVisual: string;
    missingPrompts: string[];
    defaultHashtags: string[];
  }
> = {
  Certifications: {
    narrativeFocus: 'Lead with what you can now reason about or practice — never imply instant mastery.',
    recommendedVisual: 'Attach your original certificate PDF or image (preferred over generated graphics).',
    missingPrompts: [
      'Which issuing organization granted the certificate?',
      'What 1–2 concrete concepts or exercises stood out most?',
    ],
    defaultHashtags: ['LearningInPublic', 'Certification', 'ContinuousLearning'],
  },
  'Online Courses': {
    narrativeFocus: 'Share one practical insight from the coursework and how you plan to apply it.',
    recommendedVisual: 'Screenshot of a real exercise/output you built, or no graphic if concise.',
    missingPrompts: [
      'What course/platform did you finish?',
      'What single concept clicked for you?',
    ],
    defaultHashtags: ['ContinuousLearning', 'Upskilling', 'StudentDeveloper'],
  },
  'Learning Milestones': {
    narrativeFocus: 'Normalize beginner progress by explaining what confused you before it clicked.',
    recommendedVisual: 'A clean 5-slide educational carousel explaining the concept in plain words.',
    missingPrompts: ['What clicked that felt confusing before?'],
    defaultHashtags: ['BuildInPublic', 'LearningJourney', 'SoftwareEngineering'],
  },
  Conferences: {
    narrativeFocus: 'Focus on sessions/conversations you personally experienced, not brochure hype.',
    recommendedVisual: 'Your own event photo (only if you attended) — never a fabricated attendance badge.',
    missingPrompts: [
      'Confirm you attended in person or virtually (do not assume from a poster).',
      'Name 1–2 sessions, speakers, or takeaways that stuck with you.',
    ],
    defaultHashtags: ['TechCommunity', 'DeveloperEvents', 'LearningInPublic'],
  },
  Events: {
    narrativeFocus: 'Capture one genuine takeaway and thank people/organizers without over-tagging.',
    recommendedVisual: 'Original event photo or concise summary slide.',
    missingPrompts: [
      'Confirm whether you attended the event.',
      'What moment or conversation was most valuable?',
    ],
    defaultHashtags: ['Community', 'TechEvents', 'Networking'],
  },
  Workshops: {
    narrativeFocus: 'Show what you actually practiced hands-on during the workshop.',
    recommendedVisual: 'Photo of your notes/hands-on result or a short how-to carousel.',
    missingPrompts: [
      'What did you build or try hands-on?',
      'Who facilitated the workshop?',
    ],
    defaultHashtags: ['HandsOnLearning', 'Workshop', 'SkillBuilding'],
  },
  Hackathons: {
    narrativeFocus: 'Highlight the problem, your exact role in the team, and one honest engineering trade-off.',
    recommendedVisual: 'Demo screenshot, architecture diagram, or team photo.',
    missingPrompts: [
      'What was your specific contribution in the team?',
      'What problem did your prototype try to solve (and any verified result)?',
    ],
    defaultHashtags: ['Hackathon', 'BuildInPublic', 'Teamwork'],
  },
  Competitions: {
    narrativeFocus: 'Focus on preparation, execution lessons, and verified placement only.',
    recommendedVisual: 'Original result screenshot or concise reflection graphic.',
    missingPrompts: ['What was your confirmed outcome or round reached?'],
    defaultHashtags: ['StudentGrowth', 'ProblemSolving', 'Competitions'],
  },
  'Project Launches': {
    narrativeFocus: 'Explain the real problem, your specific architecture/decisions, and honest current status.',
    recommendedVisual: 'Real UI screenshot or 6-slide project walkthrough carousel.',
    missingPrompts: [
      'What exact problem does the project solve?',
      'Is it a local prototype, open repo, or live deployed app?',
    ],
    defaultHashtags: ['BuildInPublic', 'SideProject', 'WebDevelopment'],
  },
  'Open-Source Contributions': {
    narrativeFocus: 'Describe the issue/PR scope accurately and credit maintainers/community.',
    recommendedVisual: 'Clean code diff summary or repo card screenshot.',
    missingPrompts: ['What specific bug, doc, or feature did you personally contribute?'],
    defaultHashtags: ['OpenSource', 'GitHub', 'SoftwareEngineering'],
  },
  Internships: {
    narrativeFocus: 'State role and organization clearly; share grounded learning without disclosing confidential data.',
    recommendedVisual: 'Text-only or a clean minimal cover graphic.',
    missingPrompts: [
      'What is your role title and organization?',
      'If ongoing/completed, what skill or workflow stood out most?',
    ],
    defaultHashtags: ['Internship', 'EarlyCareer', 'CareerGrowth'],
  },
  'Job Announcements': {
    narrativeFocus: 'Keep gratitude specific and understated; state role, team/org, and start context accurately.',
    recommendedVisual: 'Text-only performs cleanly; optional simple welcome card if approved by employer.',
    missingPrompts: ['Confirm the exact role title and organization name.'],
    defaultHashtags: ['NewChapter', 'CareerUpdate', 'EarlyCareer'],
  },
  'Academic Achievements': {
    narrativeFocus: 'Connect coursework or grades to practical curiosity and people who helped.',
    recommendedVisual: 'Original award/project visual or clean text post.',
    missingPrompts: ['What course, subject, or academic milestone is this?'],
    defaultHashtags: ['AcademicJourney', 'StudentLife', 'Learning'],
  },
  Volunteering: {
    narrativeFocus: 'Center the people and community served rather than self-congratulation.',
    recommendedVisual: 'Authentic community photo (with permission).',
    missingPrompts: ['What community or cause did you support, and what did you help do?'],
    defaultHashtags: ['Volunteering', 'Community', 'Impact'],
  },
  'Leadership Experiences': {
    narrativeFocus: 'Credit collaborators and share one concrete decision or lesson in coordination.',
    recommendedVisual: 'Event/team photo or simple reflection text.',
    missingPrompts: ['What specific responsibility did you handle?'],
    defaultHashtags: ['Leadership', 'StudentLeadership', 'Teamwork'],
  },
  'Technical Discoveries': {
    narrativeFocus: 'Teach one crisp concept using a concrete example or bug you solved.',
    recommendedVisual: 'A 5–7 slide technical carousel works best for teaching posts.',
    missingPrompts: ['What technical problem led you to this discovery?'],
    defaultHashtags: ['SoftwareEngineering', 'DevTips', 'LearnToCode'],
  },
  'Career Reflections': {
    narrativeFocus: 'Stay grounded in your own real stage; avoid sounding like unsolicited executive advice.',
    recommendedVisual: 'Plain text post without a graphic keeps reflections human.',
    missingPrompts: ['What recent moment triggered this reflection?'],
    defaultHashtags: ['EarlyCareer', 'CareerReflections', 'GrowthMindset'],
  },
  'Failures & Lessons': {
    narrativeFocus: 'Be candid about what broke and specific about what you changed next time.',
    recommendedVisual: 'Plain text post or a minimal before/after lesson slide.',
    missingPrompts: ['What went wrong, and what concrete habit did you adjust?'],
    defaultHashtags: ['LessonsLearned', 'BuildInPublic', 'Growth'],
  },
  'Professional Insights': {
    narrativeFocus: 'Frame as an observation from your experience rather than a universal law.',
    recommendedVisual: 'Short carousel if structured as steps; otherwise text-only.',
    missingPrompts: ['What firsthand observation supports this point?'],
    defaultHashtags: ['ProfessionalGrowth', 'TechCareers', 'Perspective'],
  },
  'Community Participation': {
    narrativeFocus: 'Highlight shared energy, peer learning, and organizations worth checking out.',
    recommendedVisual: 'Original group/community photo (with consent).',
    missingPrompts: ['Which community or club did you participate in?'],
    defaultHashtags: ['TechCommunity', 'Networking', 'StudentsInTech'],
  },
  'Research & Innovation': {
    narrativeFocus: 'Summarize the hypothesis, method, and limitations accurately without overclaiming.',
    recommendedVisual: 'Diagram or clean slide deck summary of the approach.',
    missingPrompts: ['What question does your research explore, and what stage is it in?'],
    defaultHashtags: ['Research', 'Innovation', 'AI'],
  },
  'General Milestone': {
    narrativeFocus: 'Turn a small real step into a clear, relatable note worth reading.',
    recommendedVisual: 'Text-only or a single crisp cover graphic.',
    missingPrompts: ['What specifically changed or moved forward today?'],
    defaultHashtags: ['LearningInPublic', 'Progress', 'EarlyCareer'],
  },
};
