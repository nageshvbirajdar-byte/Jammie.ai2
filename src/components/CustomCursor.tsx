import { useEffect, useState } from 'react';

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [isPointerHover, setIsPointerHover] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);

    const onMove = (e: PointerEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) return;
      const labeledEl = target.closest<HTMLElement>('[data-cursor-label]');
      const interactiveEl = target.closest('button, a, input, textarea, select');
      setLabel(labeledEl?.dataset.cursorLabel ?? null);
      setIsPointerHover(Boolean(interactiveEl));
    };

    const onLeave = () => setVisible(false);

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled || !visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 transition-transform duration-75 ease-out"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
      }}
    >
      {label ? (
        <div className="-translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[#1E1412] text-[#FFF4E2] font-mono text-[11px] font-bold border border-[#D7192F] shadow-md whitespace-nowrap">
          {label}
        </div>
      ) : (
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-all duration-150 ${
            isPointerHover
              ? 'w-9 h-9 border-[#D7192F] bg-[#D7192F]/15'
              : 'w-4 h-4 border-[#FFF4E2]/55 bg-transparent'
          }`}
        />
      )}
    </div>
  );
}
