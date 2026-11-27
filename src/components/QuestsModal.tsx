import React from 'react';
import { CheckCircle2, Compass, MapPin, X } from 'lucide-react';
import { ActiveQuestState } from '../types/game';
import { QUEST_CATALOG, WORLD_INTERACTABLES } from '../data/catalog';

interface QuestsModalProps {
  activeQuest: ActiveQuestState | null;
  completedQuestIds: string[];
  onStartQuest: (questId: string) => void;
  onCancelQuest: () => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onClose: () => void;
}

export const QuestsModal: React.FC<QuestsModalProps> = ({
  activeQuest,
  completedQuestIds,
  onStartQuest,
  onCancelQuest,
  onSetWaypoint,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#0c111b] border border-white/15 rounded-xl p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="text-xl font-display font-bold text-white">City Contracts &amp; GPS Directory</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Complete driving, drifting, and on-foot exploration contracts to earn cash for new cars and upgrades.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/12 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quests Grid */}
        <div className="mt-5">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Available Quests (Repeatable)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {QUEST_CATALOG.map((q) => {
              const isActive = activeQuest?.questId === q.id;
              const isDone = completedQuestIds.includes(q.id);

              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                    isActive
                      ? 'bg-amber-400/10 border-amber-400/60'
                      : 'bg-[#080b12] border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span>{q.subtitle}</span>
                      <span className="font-mono-hud font-bold text-emerald-400">
                        +${q.reward.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-display font-bold text-white">{q.title}</h3>
                      {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{q.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <span className="text-[11px] font-mono-hud text-slate-400">
                      Time Limit: {q.timeLimitSec}s
                    </span>
                    {isActive ? (
                      <button
                        type="button"
                        onClick={onCancelQuest}
                        className="px-3.5 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white cursor-pointer"
                      >
                        Abandon Quest
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onStartQuest(q.id);
                          onClose();
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-xs font-bold text-slate-950 cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>{isDone ? 'Replay Quest' : 'Start Quest'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* City Locations Waypoint Setter */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            City Landmarks &amp; Interactive Shops (Set GPS Beacon)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {WORLD_INTERACTABLES.filter((w) => w.kind !== 'briefcase').map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => {
                  onSetWaypoint(spot.x, spot.z, spot.label);
                  onClose();
                }}
                className="p-3 rounded-lg bg-[#080b12] border border-white/10 hover:border-sky-400/50 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{spot.label}</span>
                  <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">{spot.sublabel}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
