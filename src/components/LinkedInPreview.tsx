import { useState } from 'react';
import { Globe, MessageSquare, Repeat2, Send, ThumbsUp } from 'lucide-react';
import { LINKEDIN_LIMITS } from '../shared/constants';

interface LinkedInPreviewProps {
  text: string;
  authorName: string;
  authorHeadline: string;
}

export function LinkedInPreview({
  text,
  authorName,
  authorHeadline,
}: LinkedInPreviewProps) {
  const [expanded, setExpanded] = useState(false);
  const foldLimit = LINKEDIN_LIMITS.FEED_FOLD_CHARS;
  const shouldFold = !expanded && text.length > foldLimit;
  const displayed = shouldFold ? text.slice(0, foldLimit).trimEnd() : text;
  const initials = (authorName || 'Student Builder')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="rounded-xl border border-slate-700/70 bg-white text-slate-900 shadow-xl overflow-hidden">
      <div className="px-4 pt-3.5 pb-2 flex items-start gap-3">
        <div
          aria-hidden="true"
          className="h-11 w-11 shrink-0 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-display font-bold flex items-center justify-center text-sm"
        >
          {initials || 'SB'}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {authorName || 'Your Name'}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {authorHeadline || 'Student · Learning in Public'}
          </p>
          <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
            <span>Just now · Preview</span>
            <Globe className="h-3 w-3" />
          </p>
        </div>
      </div>

      <div className="px-4 py-2 text-[14px] leading-[1.45] whitespace-pre-wrap break-words text-slate-800">
        {displayed}
        {shouldFold && (
          <>
            <span>... </span>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-slate-500 hover:text-indigo-700 font-medium cursor-pointer"
            >
              see more
            </button>
          </>
        )}
        {expanded && text.length > foldLimit && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="block mt-2 text-xs text-slate-500 hover:text-indigo-700 font-medium cursor-pointer"
          >
            show fold preview (~{foldLimit} chars)
          </button>
        )}
      </div>

      <div className="px-4 pt-2 pb-1">
        <div className="flex items-center justify-between text-[11px] text-slate-500 pb-2 border-b border-slate-200">
          <span>Sample preview layout (no live LinkedIn stats)</span>
          <span>
            {text.length} / {LINKEDIN_LIMITS.POST_MAX_CHARS} chars
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 py-1.5 text-slate-500 text-xs font-medium">
          <span className="flex items-center justify-center gap-1.5 py-1.5 rounded">
            <ThumbsUp className="h-3.5 w-3.5" /> Like
          </span>
          <span className="flex items-center justify-center gap-1.5 py-1.5 rounded">
            <MessageSquare className="h-3.5 w-3.5" /> Comment
          </span>
          <span className="flex items-center justify-center gap-1.5 py-1.5 rounded">
            <Repeat2 className="h-3.5 w-3.5" /> Repost
          </span>
          <span className="flex items-center justify-center gap-1.5 py-1.5 rounded">
            <Send className="h-3.5 w-3.5" /> Send
          </span>
        </div>
      </div>
    </div>
  );
}
