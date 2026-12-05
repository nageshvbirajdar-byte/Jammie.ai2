import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Bookmark,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Compass,
  Loader2,
  MessageSquare,
  OctagonAlert,
  Sparkles,
} from 'lucide-react';
import type {
  GrowthPlanData,
  OpportunityItem,
  RoadmapTaskStatus,
} from '../../types/jammie.ts';
import { EvidenceBadge } from './GateHelpers.tsx';

interface GateNextMovesProps {
  opportunities: OpportunityItem[];
  growthPlan: GrowthPlanData;
  onUpdateOpportunityStatus: (
    oppId: string,
    status: OpportunityItem['status']
  ) => void;
  onReprioritizeOpportunity: (oppId: string) => void;
  onUpdateTaskStatus: (taskId: string, status: RoadmapTaskStatus) => void;
  onExploreOpportunity: (opp: OpportunityItem) => void;
  onOpenPlan: () => void;
  onOpenCard: () => void;
}

const WEEK_LABELS: Record<number, string> = {
  1: 'WEEK 01 — VALIDATE',
  2: 'WEEK 02 — EXPERIMENT',
  3: 'WEEK 03 — LEARN',
  4: 'WEEK 04 — MOVE',
};

export function GateNextMoves({
  opportunities,
  growthPlan,
  onUpdateOpportunityStatus,
  onReprioritizeOpportunity,
  onUpdateTaskStatus,
  onExploreOpportunity,
  onOpenPlan,
  onOpenCard,
}: GateNextMovesProps) {
  const topMove = opportunities[0];
  const backupMoves = opportunities.slice(1, 3);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(
    growthPlan.tasks[0]?.id ?? ''
  );

  const doneCount = growthPlan.tasks.filter((t) => t.status === 'done').length;
  const activeTask =
    growthPlan.tasks.find((t) => t.id === selectedTaskId) ??
    growthPlan.tasks[0];

  const jamProgressPct =
    growthPlan.tasks.length > 0
      ? Math.round((doneCount / growthPlan.tasks.length) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* #1 Priority Spotlight Card */}
      <div className="jammie-card-cream rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DFCBB1] pb-5">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#D7192F] inline-flex items-center gap-1.5">
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Spill 05 · The Next Moves</span>
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E1412] leading-[0.95]">
              If Jammie ran your next 30 days, start right here.
            </h1>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCard}
              className="jammie-btn-secondary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
              <span>Reality Card</span>
            </button>
            <button
              type="button"
              onClick={onOpenPlan}
              className="jammie-btn-primary px-4 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Full Journey in HQ</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* #1 Top Priority */}
        {topMove && (
          <div className="rounded-3xl border-2 border-[#1E1412] bg-[#FFF9F0] p-6 shadow-[6px_6px_0px_#D7192F] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-[#D7192F] text-[#FFF4E2] font-mono text-[11px] font-bold uppercase">
                #1 Clear Priority
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#6E5A4C]">
                  {topMove.estimatedEffort} · {topMove.estimatedCost}
                </span>
                <EvidenceBadge
                  tag={topMove.tag}
                  confidence={topMove.confidence}
                  compact
                />
              </div>
            </div>

            <h2 className="font-display text-3xl font-black uppercase text-[#1E1412] leading-tight">
              {topMove.title}
            </h2>
            <p className="text-sm sm:text-base text-[#3D2E29] leading-relaxed">
              {topMove.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F4E7D2] border border-[#DFCBB1] p-3.5 space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[#D7192F] block">
                  First Experiment
                </span>
                <p className="text-[#1E1412] font-medium">{topMove.suggestedExperiment}</p>
              </div>
              <div className="rounded-xl bg-[#E9F7EE] border border-[#78C794] p-3.5 space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[#1F7A3A] block">
                  Success Metric
                </span>
                <p className="text-[#1E1412] font-medium">{topMove.successMetric}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  onUpdateOpportunityStatus(
                    topMove.id,
                    topMove.status === 'saved' ? 'unreviewed' : 'saved'
                  )
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer border-2 border-[#1E1412] ${
                  topMove.status === 'saved'
                    ? 'bg-[#1F7A3A] text-[#FFF4E2]'
                    : 'bg-[#D7192F] text-[#FFF4E2]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{topMove.status === 'saved' ? 'Saved to HQ' : 'Save to HQ'}</span>
              </button>

              <button
                type="button"
                onClick={() => onExploreOpportunity(topMove)}
                className="jammie-btn-secondary px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Plan with Jammie</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick Runner-ups that can be promoted to #1 */}
        {backupMoves.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {backupMoves.map((opp, idx) => (
              <div
                key={opp.id}
                className="rounded-2xl border border-[#DFCBB1] bg-[#F4E7D2] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase text-[#6E5A4C]">
                    <span>Option 0{idx + 2}</span>
                    <span>
                      {opp.estimatedEffort} · {opp.estimatedCost}
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-black uppercase text-[#1E1412] leading-tight">
                    {opp.title}
                  </h3>
                  <p className="text-xs text-[#3D2E29] line-clamp-2">
                    {opp.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onReprioritizeOpportunity(opp.id)}
                    className="px-3 py-1.5 rounded-lg border border-[#1E1412] bg-[#FFF9F0] hover:bg-[#FFF4E2] text-xs font-bold text-[#1E1412] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5 text-[#D7192F]" aria-hidden="true" />
                    <span>Make #1 Priority</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExploreOpportunity(opp)}
                    className="font-mono text-[11px] font-bold text-[#D7192F] hover:underline cursor-pointer"
                  >
                    Ask Jammie
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive 30-Day Growth Journey (Connected Milestones + Advancing Jam Ribbon) */}
      <div className="jammie-card-dark rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-mono text-xs font-bold uppercase text-[#FF8FA3] inline-flex items-center gap-1.5">
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
              <span>30-Day Growth Journey</span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-black uppercase text-[#FFF4E2]">
              {growthPlan.planTitle}
            </h2>
          </div>

          <span className="font-mono text-xs font-bold text-[#F5A54A] tabular-nums px-3 py-1.5 rounded-full bg-[#160D0C] border border-[#3F2D28]">
            {doneCount} of {growthPlan.tasks.length} Milestones Complete
          </span>
        </div>

        {/* Visual Milestone Path with Advancing Jam Stream */}
        <div className="relative pt-2">
          {/* Desktop Connecting Jam Track */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute left-[10%] right-[10%] top-[28px] h-2 rounded-full bg-[#160D0C] border border-[#3F2D28] overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-[#FF4259] to-[#D7192F] transition-all duration-500"
              style={{ width: `${jamProgressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
            {growthPlan.tasks.map((task) => {
              const selected = activeTask?.id === task.id;
              const weekLabel = WEEK_LABELS[task.week] || `WEEK 0${task.week}`;

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTaskId(task.id)}
                  className={`text-left rounded-2xl border-2 p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                    selected
                      ? 'bg-[#FFF4E2] text-[#1E1412] border-[#1E1412] shadow-[5px_5px_0px_#D7192F]'
                      : 'bg-[#160D0C] text-[#FFF4E2] border-[#3F2D28] hover:border-[#FF8FA3]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[10px] font-bold uppercase ${
                          selected ? 'text-[#D7192F]' : 'text-[#F5A54A]'
                        }`}
                      >
                        {weekLabel}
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
                            selected ? 'text-[#6E5A4C]' : 'text-[#BBA99C]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <h3 className="font-display text-xl font-black uppercase leading-tight">
                      {task.whatToDo}
                    </h3>
                  </div>

                  <span
                    className={`font-mono text-[11px] font-bold uppercase ${
                      selected ? 'text-[#6E5A4C]' : 'text-[#BBA99C]'
                    }`}
                  >
                    {task.status.replace('_', ' ')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focused Active Milestone Control Strip */}
        {activeTask && (
          <div className="rounded-2xl border border-[#3F2D28] bg-[#160D0C] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-2xl">
                <div className="font-mono text-[11px] font-bold uppercase text-[#FF8FA3]">
                  {WEEK_LABELS[activeTask.week]} · {activeTask.estimatedEffort}
                </div>
                <p className="text-sm sm:text-base font-bold text-[#FFF4E2]">
                  {activeTask.whatToDo}
                </p>
                <p className="text-xs sm:text-sm text-[#D9C9BC] leading-relaxed">
                  <strong>How to run it:</strong> {activeTask.howToExecute}
                </p>
                <p className="text-xs font-mono text-[#4ADE80] pt-1">
                  Metric: {activeTask.successMetric}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 shrink-0">
                {(
                  [
                    { val: 'not_started', label: 'Todo' },
                    { val: 'in_progress', label: 'Start' },
                    { val: 'done', label: 'Complete' },
                    { val: 'blocked', label: 'Blocked' },
                  ] as const
                ).map((st) => {
                  const isCurrent = activeTask.status === st.val;
                  return (
                    <button
                      key={st.val}
                      type="button"
                      onClick={() => onUpdateTaskStatus(activeTask.id, st.val)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer border transition-colors min-h-[40px] ${
                        isCurrent
                          ? 'bg-[#D7192F] text-[#FFF4E2] border-[#FFF4E2]'
                          : 'bg-[#281B18] text-[#D9C9BC] border-[#3F2D28] hover:border-[#FF8FA3] hover:text-[#FFF4E2]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
