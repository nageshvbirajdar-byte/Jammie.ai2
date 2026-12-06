import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { trackEvent } from '../lib/analytics.ts';
import { sanitizeExternalHref } from '../lib/share.ts';
import { soundFx } from '../lib/soundFx.ts';
import type {
  AskJammieMessage,
  SpillContextKey,
  WorkspaceState,
} from '../types/jammie.ts';

interface AskJammieDrawerProps {
  open: boolean;
  workspace: WorkspaceState;
  activeSpill: SpillContextKey;
  prefillPrompt?: string | null;
  onClose: () => void;
  onAppendChatMessages: (messages: AskJammieMessage[]) => void;
}

const DEFAULT_PROMPTS = [
  'Explain this market opportunity simply.',
  'What should I test first?',
  'Turn this insight into a customer message.',
  'Why is this a hypothesis?',
];

const SPILL_CONTEXT_LABELS: Record<SpillContextKey, string> = {
  overview: 'All Five Spills',
  mirror: 'Spill 01 · The Mirror',
  rivals: 'Spill 02 · The Rivals',
  market: 'Spill 03 · The Market',
  collab: 'Spill 04 · The Collab',
  brand_move: 'Spill 05 · The Brand Move',
  hq: 'Jammie HQ',
};

function renderFormattedReply(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1" />;
        }

        const isObserved = /^observed:/i.test(trimmed);
        const isHypothesis = /^ai hypothesis:/i.test(trimmed);

        if (isObserved || isHypothesis) {
          const splitIdx = trimmed.indexOf(':');
          const prefix = trimmed.slice(0, splitIdx + 1);
          const body = trimmed.slice(splitIdx + 1).trim();
          return (
            <p key={i} className="text-xs sm:text-sm">
              <span
                className={`inline-block font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded mr-1.5 align-middle ${
                  isObserved
                    ? 'bg-[#DCFCE7] text-[#14532D] border border-[#16A34A]/40'
                    : 'bg-[#FEF3C7] text-[#78350F] border border-[#D97706]/40'
                }`}
              >
                {prefix.replace(':', '')}
              </span>
              <span>{body}</span>
            </p>
          );
        }

        return (
          <p key={i} className="text-xs sm:text-sm whitespace-pre-wrap">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export function AskJammieDrawer({
  open,
  workspace,
  activeSpill,
  prefillPrompt,
  onClose,
  onAppendChatMessages,
}: AskJammieDrawerProps) {
  const [input, setInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUnavailableMode, setIsUnavailableMode] = useState(false);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  const activeWorkspaceIdRef = useRef(workspace.workspaceId);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Strict business isolation: reset transient input/error whenever workspace changes
  useEffect(() => {
    if (activeWorkspaceIdRef.current !== workspace.workspaceId) {
      activeWorkspaceIdRef.current = workspace.workspaceId;
      setInput('');
      setError(null);
      setIsUnavailableMode(false);
      setLastFailedQuestion(null);
      setIsAsking(false);
    }
  }, [workspace.workspaceId]);

  useEffect(() => {
    if (open && prefillPrompt) {
      setInput(prefillPrompt);
    }
  }, [open, prefillPrompt]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, workspace.chatHistory.length, isAsking]);

  const sendQuestion = async (
    overrideText?: string,
    options?: { isRetry?: boolean }
  ) => {
    const q = (overrideText ?? input).trim();
    if (!q || isAsking) return;

    const targetWorkspaceId = workspace.workspaceId;
    const userMsg: AskJammieMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      timestamp: new Date().toISOString(),
    };

    if (!options?.isRetry) {
      onAppendChatMessages([userMsg]);
      if (!overrideText) setInput('');
    }

    setIsAsking(true);
    setError(null);
    setIsUnavailableMode(false);
    setLastFailedQuestion(null);
    trackEvent('ask_jammie_sent', { stage: workspace.profile.stage });

    const historyPayload = options?.isRetry
      ? workspace.chatHistory
      : [...workspace.chatHistory, userMsg];

    try {
      const res = await fetch('/api/ask-jammie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          workspace,
          activeSpill,
          history: historyPayload,
        }),
      });
      if (activeWorkspaceIdRef.current !== targetWorkspaceId) return;

      const data = (await res.json()) as {
        reply?: string;
        sources?: AskJammieMessage['sources'];
        error?: string;
        message?: string;
      };

      if (!res.ok || !data.reply) {
        setLastFailedQuestion(q);
        if (res.status === 503 || data.error === 'MISSING_API_KEY') {
          setIsUnavailableMode(true);
          setError(
            data.message ||
              'Live Ask Jammie AI is unavailable right now because no server API key is configured.'
          );
        } else {
          setError(
            data.message ||
              'Jammie could not answer live right now. Try again shortly.'
          );
        }
      } else {
        onAppendChatMessages([
          {
            id: `j-${Date.now()}`,
            role: 'jammie',
            text: data.reply,
            timestamp: new Date().toISOString(),
            sources: data.sources,
          },
        ]);
      }
    } catch {
      if (activeWorkspaceIdRef.current === targetWorkspaceId) {
        setLastFailedQuestion(q);
        setError('Network error reaching Ask Jammie.');
      }
    } finally {
      if (activeWorkspaceIdRef.current === targetWorkspaceId) {
        setIsAsking(false);
      }
    }
  };

  const businessLabel =
    workspace.profile.businessName ||
    workspace.teaser?.marketCategory ||
    'Active Business';
  const savedCount =
    workspace.reveals?.opportunities.filter((o) => o.status === 'saved').length ?? 0;
  const spillContextLabel = SPILL_CONTEXT_LABELS[activeSpill] || 'All Five Spills';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Jammie contextual drawer"
        >
          {/* Quiet Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0D0706]/70 backdrop-blur-[2px]"
          />

          {/* Compact Contextual Slide-Over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 w-full max-w-md h-full bg-[#FFF4E2] text-[#1E1412] border-l-2 border-[#1E1412] shadow-2xl flex flex-col"
          >
            {/* Header scoped strictly to active business & spill */}
            <div className="px-5 py-4 border-b border-[#DFCBB1] bg-[#F4E7D2] flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D7192F] inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>Ask Jammie · {businessLabel}</span>
                  </span>
                  <span className="font-mono text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#1E1412] text-[#FFF4E2]">
                    {spillContextLabel}
                  </span>
                </div>
                <p className="text-xs text-[#6E5A4C] leading-snug">
                  Grounded in your 5 Spills, {savedCount} saved{' '}
                  {savedCount === 1 ? 'opportunity' : 'opportunities'}, and sources.
                  Unverified ideas are labeled <strong>AI Hypothesis</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask Jammie drawer"
                className="p-2 rounded-xl border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#1E1412] text-[#1E1412] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Conversation Feed */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-3"
            >
              {workspace.chatHistory.length === 0 ? (
                <div className="space-y-3">
                  <div className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 text-xs text-[#3D2E29] leading-relaxed">
                    Ask anything about <strong>{businessLabel}</strong> while exploring{' '}
                    <strong>{spillContextLabel}</strong>. Jammie separates{' '}
                    <span className="font-mono font-bold text-[#14532D]">Observed</span>{' '}
                    signals from{' '}
                    <span className="font-mono font-bold text-[#78350F]">
                      AI Hypothesis
                    </span>{' '}
                    angles.
                  </div>
                  <div className="space-y-1.5">
                    {DEFAULT_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isAsking}
                        onClick={() => void sendQuestion(prompt)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#DFCBB1] bg-white hover:border-[#D7192F] text-xs font-semibold text-[#1E1412] cursor-pointer transition-colors disabled:opacity-50"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {workspace.chatHistory.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl p-3.5 space-y-2 ${
                        msg.role === 'user'
                          ? 'bg-[#281B18] text-[#FFF4E2] ml-8 border border-[#3F2D28]'
                          : 'bg-white border-2 border-[#1E1412] text-[#1E1412] mr-4'
                      }`}
                    >
                      <div className="font-mono text-[10px] font-bold uppercase opacity-75">
                        {msg.role === 'user' ? 'You' : 'Jammie Detective'}
                      </div>
                      {msg.role === 'user' ? (
                        <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                          {msg.text}
                        </p>
                      ) : (
                        renderFormattedReply(msg.text)
                      )}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F4E7D2]">
                          {msg.sources.slice(0, 3).map((src, i) => {
                            const href = sanitizeExternalHref(src.sourceUrl);
                            return href ? (
                              <a
                                key={i}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-[10px] underline underline-offset-2 text-[#D7192F] inline-flex items-center gap-1"
                              >
                                <span>{src.sourceName}</span>
                                <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                              </a>
                            ) : null;
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}

              {isAsking && (
                <div
                  className="rounded-2xl p-3.5 bg-white border-2 border-[#1E1412] text-[#1E1412] mr-4 flex items-center gap-2.5 text-xs font-semibold"
                  role="status"
                  aria-live="polite"
                >
                  <Loader2
                    className="w-4 h-4 text-[#D7192F] animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>Jammie is checking your {spillContextLabel} context...</span>
                </div>
              )}

              {error && (
                <div
                  className={`rounded-2xl border p-3.5 text-xs space-y-2 ${
                    isUnavailableMode
                      ? 'border-[#D97706]/50 bg-[#FEF3C7] text-[#78350F]'
                      : 'border-[#D7192F]/50 bg-[#FFE6E9] text-[#8E0D20]'
                  }`}
                  role="alert"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-1">
                      <div className="font-bold">
                        {isUnavailableMode
                          ? 'Live AI Q&A is paused in offline mode'
                          : 'Ask Jammie hit a snag'}
                      </div>
                      <p className="leading-relaxed">{error}</p>
                    </div>
                  </div>
                  {lastFailedQuestion && !isUnavailableMode && (
                    <button
                      type="button"
                      disabled={isAsking}
                      onClick={() =>
                        void sendQuestion(lastFailedQuestion, { isRetry: true })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#1E1412] text-[#FFF4E2] font-mono text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#33221E]"
                    >
                      <RefreshCw className="w-3 h-3" aria-hidden="true" />
                      <span>Retry Question</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Footer Input + Compact Quick Prompts */}
            <div className="px-5 py-4 border-t border-[#DFCBB1] bg-[#F4E7D2] space-y-2.5">
              {workspace.chatHistory.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {DEFAULT_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isAsking}
                      onClick={() => void sendQuestion(prompt)}
                      className="px-2.5 py-1 rounded-full border border-[#DFCBB1] bg-[#FFF9F0] hover:border-[#D7192F] text-[10px] font-semibold text-[#1E1412] whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendQuestion();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask about ${businessLabel}...`}
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border-2 border-[#1E1412] bg-white text-sm text-[#1E1412] focus:outline-none focus:ring-2 focus:ring-[#D7192F]/30"
                />
                <button
                  type="submit"
                  disabled={isAsking || !input.trim()}
                  onMouseEnter={() => soundFx.playHover()}
                  className="jammie-btn-primary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAsking ? '...' : 'Ask'}</span>
                </button>
              </form>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
