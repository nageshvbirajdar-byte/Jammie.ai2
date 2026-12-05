import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Send, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { trackEvent } from '../lib/analytics.ts';
import { sanitizeExternalHref } from '../lib/share.ts';
import { soundFx } from '../lib/soundFx.ts';
import type { AskJammieMessage, WorkspaceState } from '../types/jammie.ts';

interface AskJammieDrawerProps {
  open: boolean;
  workspace: WorkspaceState;
  prefillPrompt?: string | null;
  onClose: () => void;
  onAppendChatMessages: (messages: AskJammieMessage[]) => void;
}

const DEFAULT_PROMPTS = [
  'Challenge my blind spot — where could I be wrong?',
  'How do I test Week 1 on my current budget?',
  'Which competitor gap is easiest to win first?',
];

export function AskJammieDrawer({
  open,
  workspace,
  prefillPrompt,
  onClose,
  onAppendChatMessages,
}: AskJammieDrawerProps) {
  const [input, setInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeWorkspaceIdRef = useRef(workspace.workspaceId);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Strict business isolation: reset transient input/error whenever workspace changes
  useEffect(() => {
    if (activeWorkspaceIdRef.current !== workspace.workspaceId) {
      activeWorkspaceIdRef.current = workspace.workspaceId;
      setInput('');
      setError(null);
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
  }, [open, workspace.chatHistory.length]);

  const sendQuestion = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || isAsking) return;

    const targetWorkspaceId = workspace.workspaceId;
    const userMsg: AskJammieMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
      timestamp: new Date().toISOString(),
    };
    onAppendChatMessages([userMsg]);
    if (!overrideText) setInput('');
    setIsAsking(true);
    setError(null);
    trackEvent('ask_jammie_sent', { stage: workspace.profile.stage });

    try {
      const res = await fetch('/api/ask-jammie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          workspace,
          history: [...workspace.chatHistory, userMsg],
        }),
      });
      if (activeWorkspaceIdRef.current !== targetWorkspaceId) return;

      const data = (await res.json()) as {
        reply?: string;
        sources?: AskJammieMessage['sources'];
        message?: string;
      };
      if (!res.ok || !data.reply) {
        setError(
          data.message || 'Jammie could not answer live right now. Try again shortly.'
        );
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
            {/* Header scoped strictly to active business */}
            <div className="px-5 py-4 border-b border-[#DFCBB1] bg-[#F4E7D2] flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#D7192F] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>Ask Jammie · Scoped to {businessLabel}</span>
                </div>
                <p className="text-xs text-[#6E5A4C] leading-snug">
                  Grounded in your profile, findings, {savedCount} saved{' '}
                  {savedCount === 1 ? 'opportunity' : 'opportunities'}, 30-day plan & sources. Unverified angles are labeled AI Hypothesis.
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
                    Ask a specific question about <strong>{businessLabel}</strong> — rivals, buyer objections, saved opportunities, or Week 1 execution.
                  </div>
                  <div className="space-y-1.5">
                    {DEFAULT_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendQuestion(prompt)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl border border-[#DFCBB1] bg-white hover:border-[#D7192F] text-xs font-semibold text-[#1E1412] cursor-pointer transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                workspace.chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-2xl p-3.5 text-xs sm:text-sm space-y-1.5 ${
                      msg.role === 'user'
                        ? 'bg-[#281B18] text-[#FFF4E2] ml-8 border border-[#3F2D28]'
                        : 'bg-white border-2 border-[#1E1412] text-[#1E1412] mr-4'
                    }`}
                  >
                    <div className="font-mono text-[10px] font-bold uppercase opacity-75">
                      {msg.role === 'user' ? 'You' : 'Jammie Detective'}
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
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
                ))
              )}
            </div>

            {/* Footer Input */}
            <div className="px-5 py-4 border-t border-[#DFCBB1] bg-[#F4E7D2] space-y-2.5">
              {error && (
                <p className="text-xs font-semibold text-[#B3122A]" role="alert">
                  {error}
                </p>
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
