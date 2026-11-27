import React, { useState } from 'react';
import {
  Car,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Footprints,
  Lightbulb,
  Music,
  Pause,
  ShoppingBag,
  User,
  Video,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CameraMode, HudSnapshot } from '../types/game';
import { WEATHER_PRESETS } from '../data/catalog';

const INSIDE_CAMERAS: Array<{ id: CameraMode; label: string }> = [
  { id: 'cockpit', label: 'Driver' },
  { id: 'dash', label: 'Dash' },
  { id: 'passenger', label: 'Passenger' },
  { id: 'rear_cabin', label: 'Backseat' },
];

function isInsideCameraMode(mode: CameraMode): boolean {
  return mode === 'cockpit' || mode === 'dash' || mode === 'passenger' || mode === 'rear_cabin';
}

function formatCameraName(mode: CameraMode): string {
  switch (mode) {
    case 'cockpit':
      return 'Inside: Driver';
    case 'dash':
      return 'Inside: Dash';
    case 'passenger':
      return 'Inside: Passenger';
    case 'rear_cabin':
      return 'Inside: Backseat';
    case 'bumper':
      return 'Bumper Cam';
    default:
      return mode.toUpperCase();
  }
}

interface GameHUDProps {
  hud: HudSnapshot;
  money: number;
  characterName: string;
  carName: string;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  onToggleExitCar: () => void;
  onRecallCar: () => void;
  onOpenGarage: () => void;
  onOpenDealership: () => void;
  onOpenCharacter: () => void;
  onOpenQuests: () => void;
  onCancelQuest: () => void;
  onCycleWeather: () => void;
  onCycleCamera: () => void;
  onCycleInsideAngle: () => void;
  onSelectCamera: (mode: CameraMode) => void;
  onToggleInsideCar: () => void;
  onToggleTransmission: () => void;
  onShiftUp: () => void;
  onShiftDown: () => void;
  onToggleHeadlights: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onPause: () => void;
  onTriggerInteract: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  money,
  characterName,
  carName,
  musicEnabled,
  sfxEnabled,
  onToggleExitCar,
  onRecallCar,
  onOpenGarage,
  onOpenDealership,
  onOpenCharacter,
  onOpenQuests,
  onCancelQuest,
  onCycleWeather,
  onCycleCamera,
  onCycleInsideAngle,
  onSelectCamera,
  onToggleInsideCar,
  onToggleTransmission,
  onShiftUp,
  onShiftDown,
  onToggleHeadlights,
  onToggleMusic,
  onToggleSfx,
  onPause,
  onTriggerInteract,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const inInsideCam = hud.mode === 'driving' && isInsideCameraMode(hud.cameraMode);

  const actorX = hud.mode === 'driving' ? hud.carX : hud.playerX;
  const actorZ = hud.mode === 'driving' ? hud.carZ : hud.playerZ;

  // Map city coordinates (-260..260) into 140x140 SVG minimap
  const mapScale = 140 / 520;
  const toMapX = (wx: number) => 70 + wx * mapScale;
  const toMapY = (wz: number) => 70 + wz * mapScale;

  const rpmPct = Math.min(100, Math.max(0, (hud.rpm / 7800) * 100));

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: Driver, Cash, Location, Active Quest */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="bg-[#090d16]/88 border border-white/12 rounded-lg px-4 py-2.5 flex items-center gap-4">
            <div>
              <div className="text-xs text-slate-400 font-medium flex items-center gap-2">
                <span>{characterName}</span>
                <span aria-hidden="true">&middot;</span>
                <span>{hud.mode === 'driving' ? carName : 'On Foot'}</span>
              </div>
              <div className="text-xl font-mono-hud font-bold text-emerald-400 tracking-tight">
                ${money.toLocaleString()}
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div>
              <div className="text-[11px] text-slate-400">District</div>
              <div className="text-xs font-semibold text-slate-100 whitespace-nowrap">
                {hud.districtName}
              </div>
            </div>
          </div>

          {hud.activeQuest && (
            <div className="bg-[#090d16]/90 border border-amber-400/40 rounded-lg px-4 py-2.5 max-w-xs">
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="text-xs font-display font-bold text-amber-400 uppercase tracking-wide">
                  {hud.activeQuest.title}
                </span>
                <button
                  type="button"
                  onClick={onCancelQuest}
                  className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                >
                  Abort
                </button>
              </div>
              <div className="flex items-center justify-between text-xs font-mono-hud text-slate-200">
                <span>
                  {hud.activeQuest.type === 'drift_zone'
                    ? `Drift: ${Math.round(hud.activeQuest.progressValue).toLocaleString()} / ${hud.activeQuest.targetValue.toLocaleString()}`
                    : hud.activeQuest.type === 'speed_trap'
                      ? `Peak: ${hud.activeQuest.progressValue} / ${hud.activeQuest.targetValue} km/h`
                      : `Step ${hud.activeQuest.checkpointIndex + 1} / ${hud.activeQuest.totalCheckpoints}`}
                </span>
                <span className={hud.activeQuest.timeRemaining < 15 ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                  {Math.max(0, Math.ceil(hud.activeQuest.timeRemaining))}s
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: City Radar Minimap */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="bg-[#090d16]/88 border border-white/12 rounded-lg p-2">
            <svg width="140" height="140" viewBox="0 0 140 140" className="block rounded bg-[#0c121e]">
              {/* Road Grid */}
              {[-180, -90, 0, 90, 180].map((r) => (
                <g key={r}>
                  <line
                    x1={toMapX(r)}
                    y1={0}
                    x2={toMapX(r)}
                    y2={140}
                    stroke="#243044"
                    strokeWidth="4.2"
                  />
                  <line
                    x1={0}
                    y1={toMapY(r)}
                    x2={140}
                    y2={toMapY(r)}
                    stroke="#243044"
                    strokeWidth="4.2"
                  />
                </g>
              ))}

              {/* World Blips */}
              {hud.radarBlips.map((b, idx) => {
                const bx = toMapX(b.x);
                const by = toMapY(b.z);
                const color =
                  b.kind === 'garage'
                    ? '#38bdf8'
                    : b.kind === 'dealership'
                      ? '#f59e0b'
                      : b.kind === 'tailor'
                        ? '#ec4899'
                        : b.kind === 'briefcase'
                          ? '#10b981'
                          : b.kind === 'target'
                            ? '#facc15'
                            : b.kind === 'car'
                              ? '#ffffff'
                              : '#a855f7';
                return (
                  <circle
                    key={`${b.kind}-${idx}`}
                    cx={bx}
                    cy={by}
                    r={b.kind === 'target' ? 4.2 : b.kind === 'car' ? 3.5 : 2.8}
                    fill={color}
                    stroke="#090d16"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Player Heading Triangle */}
              <g
                transform={`translate(${toMapX(actorX)}, ${toMapY(actorZ)}) rotate(${(-hud.playerYaw * 180) / Math.PI + 180})`}
              >
                <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#fbbf24" stroke="#090d16" strokeWidth="1" />
              </g>
            </svg>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 px-0.5">
              <span>Blue: Garage</span>
              <span>Gold: Market</span>
              <span>Green: Cash</span>
            </div>
          </div>
        </div>
      </div>

      {/* CENTER TOAST (Non-blocking) */}
      {hud.toastMessage && (
        <div className="mx-auto bg-[#090d16]/92 border border-amber-400/45 text-amber-200 px-5 py-2 rounded-lg text-sm font-medium shadow-lg">
          {hud.toastMessage}
        </div>
      )}

      {/* BOTTOM HUD ROW */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Weather & Mode quick info */}
        <div className="hidden md:block bg-[#090d16]/88 border border-white/12 rounded-lg px-3.5 py-2 text-xs text-slate-300">
          <div>{WEATHER_PRESETS[hud.weather].label}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {hud.mode === 'driving'
              ? `${formatCameraName(hud.cameraMode)} · ${hud.transmissionMode === 'manual' ? 'Manual (Z/X)' : 'Auto'} · Drag mouse to look`
              : 'Drag mouse or Q/Arrow to look'}
          </div>
        </div>

        {/* Bottom-Center: Contextual Interact + Inside Camera Angles + Collapsible Action Dock */}
        <div className="mx-auto flex flex-col items-center gap-2 pointer-events-auto">
          {/* Inside Car Multi-Angle Bar when seated inside */}
          {inInsideCam && (
            <div className="bg-[#090d16]/90 border border-sky-400/35 rounded-lg px-2 py-1 flex items-center gap-1">
              <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wide px-1.5">
                Cabin View (B):
              </span>
              {INSIDE_CAMERAS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCamera(cam.id)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    hud.cameraMode === cam.id
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>
          )}

          {/* Contextual Prompt */}
          {(hud.nearestInteractable || hud.canEnterCar) && (
            <div className="flex items-center gap-2">
              {hud.nearestInteractable && (
                <button
                  type="button"
                  onClick={onTriggerInteract}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wide uppercase shadow-md cursor-pointer transition-colors"
                >
                  [E] {hud.nearestInteractable.label} — {hud.nearestInteractable.sublabel}
                </button>
              )}
              {hud.canEnterCar && (
                <button
                  type="button"
                  onClick={onToggleExitCar}
                  className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold tracking-wide uppercase shadow-md cursor-pointer transition-colors"
                >
                  [F] Enter {carName}
                </button>
              )}
            </div>
          )}

          {/* Collapse Toggle */}
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#090d16]/90 border border-b-0 border-white/12 text-[11px] text-slate-400 hover:text-white cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Dock' : 'Hide Dock'}</span>
          </button>

          {!dockCollapsed && (
            <div className="bg-[#090d16]/92 border border-white/12 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-center gap-1.5 max-w-[94vw]">
              <button
                type="button"
                onClick={onToggleExitCar}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/18 text-white whitespace-nowrap cursor-pointer"
              >
                {hud.mode === 'driving' ? <Footprints className="w-3.5 h-3.5 text-sky-400" /> : <Car className="w-3.5 h-3.5 text-amber-400" />}
                <span>{hud.mode === 'driving' ? 'Exit Car (F)' : hud.canEnterCar ? 'Enter Car (F)' : 'Near Car (F)'}</span>
              </button>

              {hud.mode === 'walking' && !hud.canEnterCar && (
                <button
                  type="button"
                  onClick={onRecallCar}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 whitespace-nowrap cursor-pointer"
                >
                  <Car className="w-3.5 h-3.5" />
                  <span>Recall Car</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenGarage}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-sky-400" />
                <span>Garage</span>
              </button>

              <button
                type="button"
                onClick={onOpenDealership}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                <span>Dealership</span>
              </button>

              <button
                type="button"
                onClick={onOpenCharacter}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-pink-400" />
                <span>Character</span>
              </button>

              <button
                type="button"
                onClick={onOpenQuests}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-emerald-400" />
                <span>Quests</span>
              </button>

              <button
                type="button"
                onClick={onCycleWeather}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                title="Cycle Weather (V)"
              >
                <CloudRain className="w-3.5 h-3.5 text-sky-300" />
                <span className="hidden sm:inline">Weather (V)</span>
              </button>

              <button
                type="button"
                onClick={onCycleCamera}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                title="Cycle Camera (C)"
              >
                <Video className="w-3.5 h-3.5 text-slate-300" />
                <span className="hidden lg:inline">Cam (C)</span>
              </button>

              {hud.mode === 'driving' && (
                <>
                  <button
                    type="button"
                    onClick={inInsideCam ? onCycleInsideAngle : onToggleInsideCar}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      inInsideCam
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                    title={inInsideCam ? 'Next Inside Camera Angle (B)' : 'Enter Inside Car View (B)'}
                  >
                    <span>{inInsideCam ? 'Inside Angle (B)' : 'Inside Car'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleHeadlights}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                    title="Headlights (L)"
                  >
                    <Lightbulb className={`w-3.5 h-3.5 ${hud.headlightsOn ? 'text-amber-300' : 'text-slate-500'}`} />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onToggleMusic}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  musicEnabled ? 'text-sky-300 hover:bg-white/10' : 'text-slate-500 hover:bg-white/10'
                }`}
                title={musicEnabled ? 'Turn Music Off' : 'Turn Music On'}
              >
                <Music className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{musicEnabled ? 'Music On' : 'Music Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleSfx}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                title={sfxEnabled ? 'Turn SFX Off' : 'Turn SFX On'}
              >
                {sfxEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
              </button>

              <button
                type="button"
                onClick={onPause}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                title="Pause (Esc)"
              >
                <Pause className="w-3.5 h-3.5 text-slate-300" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom-Right: Speedometer / Transmission / Drift Combo / Foot Stamina */}
        <div className="flex flex-col items-end gap-2">
          {hud.mode === 'driving' && hud.driftComboScore > 40 && (
            <div className="bg-[#090d16]/90 border border-amber-400/50 rounded-lg px-4 py-2 text-right">
              <div className="text-[11px] font-display uppercase tracking-wider text-amber-300">
                {hud.isDrifting ? `Drifting ${hud.driftAngleDeg}°` : 'Banking Drift'} &middot; {hud.driftMultiplier}x
              </div>
              <div className="text-2xl font-mono-hud font-bold text-amber-400">
                +{hud.driftComboScore.toLocaleString()}
              </div>
            </div>
          )}

          {hud.mode === 'driving' ? (
            <div className="bg-[#090d16]/92 border border-white/12 rounded-xl px-4 py-3 min-w-[215px] pointer-events-auto">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <span className="text-3xl font-mono-hud font-bold text-white">{hud.speedKmh}</span>
                  <span className="text-xs text-slate-400 ml-1">KM/H</span>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 uppercase">
                    {hud.transmissionMode === 'manual' ? 'Manual' : 'Auto'}
                  </div>
                  <div className={`text-xl font-mono-hud font-bold ${hud.revLimiter ? 'text-rose-400' : 'text-amber-400'}`}>
                    {hud.gear === -1
                      ? 'R'
                      : hud.gear === 0
                        ? 'N'
                        : hud.transmissionMode === 'manual'
                          ? `M${hud.gear}`
                          : `D${hud.gear}`}
                  </div>
                </div>
              </div>

              {/* RPM bar */}
              <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-none ${rpmPct > 84 || hud.revLimiter ? 'bg-rose-500' : 'bg-amber-400'}`}
                  style={{ width: `${rpmPct}%` }}
                />
              </div>

              {/* Auto / Manual toggle & Paddle Shifters */}
              <div className="mt-2.5 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTransmission}
                  className={`px-2 py-1 rounded text-[11px] font-bold uppercase tracking-wide cursor-pointer ${
                    hud.transmissionMode === 'manual'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                  title="Switch Auto / Manual Transmission (G)"
                >
                  {hud.transmissionMode === 'manual' ? 'Manual (G)' : 'Auto (G)'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onShiftDown}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-mono-hud font-bold text-white cursor-pointer"
                    title="Shift Down (Z)"
                  >
                    - Z
                  </button>
                  <button
                    type="button"
                    onClick={onShiftUp}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-mono-hud font-bold text-white cursor-pointer"
                    title="Shift Up (X)"
                  >
                    + X
                  </button>
                </div>
              </div>

              {/* Nitro bar */}
              <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>Nitro (Shift)</span>
                <span className="font-mono-hud text-sky-300">{hud.nitro}%</span>
              </div>
              <div className="mt-1 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${hud.nitro}%` }} />
              </div>
            </div>
          ) : (
            <div className="bg-[#090d16]/90 border border-white/12 rounded-xl px-4 py-3 min-w-[165px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-sky-300 uppercase tracking-wide">On Foot</span>
                <span className="text-sm font-mono-hud text-white">{hud.speedKmh} km/h</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                <span>Sprint Stamina (Shift)</span>
                <span className="font-mono-hud text-emerald-300">{hud.stamina}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-400" style={{ width: `${hud.stamina}%` }} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
