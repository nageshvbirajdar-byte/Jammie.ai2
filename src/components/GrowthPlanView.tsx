import { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  OctagonAlert,
  Sparkles,
} from 'lucide-react';
import type { GrowthPlanData, RoadmapTaskStatus } from '../types/jammie.ts';

interface GrowthPlanViewProps {
  plan: GrowthPlanData;
  onUpdateTaskStatus: (taskId: string, status: RoadmapTaskStatus) => void;
  onOpenCard?: () => void;
}

const WEEK_LABELS: Record<number, string> = {
  1: 'WEEK 01 — VALIDATE',
  2: 'WEEK 02 — EXPERIMENT',
  3: 'WEEK 03 — LEARN',
  4: 'WEEK 04 — MOVE',
};

const STATUS_CHOICES: Array<{
  value: RoadmapTaskStatus;
  label: string;
}> = [
  { value: 'not_started', label: 'Todo' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'done', label: 'Complete' },
  { value: 'blocked', label: 'Blocked' },
];

export function GrowthPlanView({
  plan,
  onUpdateTaskStatus,
  onOpenCard,
}: GrowthPlanViewProps) {
  const [activeTaskId, setActiveTaskId] = useState<string>(
    plan.tasks[0]?.id ?? ''
  );

  const doneCount = plan.tasks.filter((t) => t.status === 'done').length;
  const progressPct =
    plan.tasks.length > 0 ? Math.round((doneCount / plan.tasks.length) * 100) : 0;

  const focusedTask =
    plan.tasks.find((t) => t.id === activeTaskId) ?? plan.tasks[0];

  return (
    <div className="space-y-6">
      {/* Header + Advancing Jam Progress Bar */}
      <div className="jammie-card-dark rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-xs font-bold text-[#FF8FA3] uppercase">
              30-Day Growth Journey · {plan.stageLabel}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-black uppercase text-[#FFF4E2]">
              {plan.planTitle}
            </h2>
            <p className="text-sm text-[#D9C9BC]">{plan.budgetFitNote}</p>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div className="font-mono text-sm font-bold text-[#F5A54A] tabular-nums">
              {doneCount} / {plan.tasks.length} Milestones Complete
            </div>
            {onOpenCard && (
              <button
                type="button"
                onClick={onOpenCard}
                title="Turn your business insight into a shareable Jammie label."
                className="jammie-btn-primary px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CRACK MY BUSINESS JAR →</span>
              </button>
            )}
          </div>
        </div>

        {/* Continuous Crimson Jam Journey Ribbon */}
        <div className="space-y-2">
          <div className="h-3 w-full rounded-full bg-[#160D0C] border border-[#3F2D28] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FF4259] via-[#D7192F] to-[#F5A54A] transition-all duration-500 rounded-full"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Connected 4-Milestone Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plan.tasks.map((task) => {
          const isFocused = focusedTask?.id === task.id;
          const isDone = task.status === 'done';
          const phaseLabel = WEEK_LABELS[task.week] || `WEEK 0${task.week}`;

          return (
            <button
              key={task.id}
              type="button"
              onClick={() => setActiveTaskId(task.id)}
              className={`rounded-3xl p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-4 border-2 ${
                isFocused
                  ? 'bg-[#FFF4E2] text-[#1E1412] border-[#1E1412] shadow-[6px_6px_0px_#D7192F]'
                  : isDone
                    ? 'bg-[#281B18] text-[#FFF4E2] border-[#1F7A3A]'
                    : 'bg-[#281B18] text-[#FFF4E2] border-[#3F2D28] hover:border-[#FF8FA3]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] font-bold uppercase ${
                      isFocused ? 'text-[#D7192F]' : 'text-[#F5A54A]'
                    }`}
                  >
                    {phaseLabel}
                  </span>
                  {task.status === 'done' && (
                    <CheckCircle2 className="w-4 h-4 text-[#1F7A3A]" aria-hidden="true" />
                  )}
                  {task.status === 'in_progress' && (
                    <Loader2 className="w-4 h-4 text-[#F5A54A]" aria-hidden="true" />
                  )}
                  {task.status === 'blocked' && (
                    <OctagonAlert className="w-4 h-4 text-[#D7192F]" aria-hidden="true" />
                  )}
                  {task.status === 'not_started' && (
                    <Circle
                      className={`w-4 h-4 ${
                        isFocused ? 'text-[#6E5A4C]' : 'text-[#BBA99C]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h3 className="font-display text-xl font-black uppercase leading-tight">
                  {task.whatToDo}
                </h3>
              </div>

              <div
                className={`font-mono text-[11px] font-bold uppercase ${
                  isFocused ? 'text-[#6E5A4C]' : 'text-[#BBA99C]'
                }`}
              >
                {task.estimatedEffort} · {task.status.replace('_', ' ')}
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Milestone Deep Execution Panel */}
      {focusedTask && (
        <div className="jammie-card-cream rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DFCBB1] pb-4">
            <div className="space-y-1">
              <div className="font-mono text-xs font-bold uppercase text-[#D7192F]">
                {WEEK_LABELS[focusedTask.week]} · {focusedTask.weekTheme}
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-black uppercase text-[#1E1412]">
                {focusedTask.whatToDo}
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STATUS_CHOICES.map((st) => {
                const active = focusedTask.status === st.value;
                return (
                  <button
                    key={st.value}
                    type="button"
                    onClick={() => onUpdateTaskStatus(focusedTask.id, st.value)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-colors min-h-[40px] ${
                      active
                        ? 'bg-[#D7192F] text-[#FFF4E2] border-[#1E1412]'
                        : 'bg-[#FFF9F0] text-[#6E5A4C] border-[#DFCBB1] hover:border-[#1E1412] hover:text-[#1E1412]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-[#3D2E29]">
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#DFCBB1] p-4 space-y-1">
              <strong className="font-mono text-[11px] uppercase text-[#D7192F] block">
                Why This Matters
              </strong>
              <p className="leading-relaxed text-[#1E1412]">
                {focusedTask.whyItMatters}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#DFCBB1] p-4 space-y-1">
              <strong className="font-mono text-[11px] uppercase text-[#1F7A3A] block">
                How to Execute
              </strong>
              <p className="leading-relaxed text-[#1E1412]">
                {focusedTask.howToExecute}
              </p>
            </div>
          </div>

          <div className="jammie-card-cream-soft rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span>
              <strong>Success Metric:</strong> {focusedTask.successMetric}
            </span>
            <span className="text-[#6E5A4C]">
              <strong>Basis:</strong> {focusedTask.evidenceBasis}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
