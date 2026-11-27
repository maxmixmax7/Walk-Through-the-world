import React, { useState } from 'react';
import {
  AlertTriangle,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Compass,
  Crosshair,
  Droplets,
  Eye,
  Flame,
  Footprints,
  Fuel,
  Heart,
  Lightbulb,
  Music,
  Pause,
  Radio,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  User,
  Users,
  Utensils,
  Video,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { CameraMode, HudSnapshot, WalkingCameraMode, WeaponId } from '../types/game';
import { MUSIC_STATIONS, WEATHER_PRESETS } from '../data/catalog';

const INSIDE_CAMERAS: Array<{ id: CameraMode; label: string }> = [
  { id: 'cockpit', label: 'Driver' },
  { id: 'dash', label: 'Dash' },
  { id: 'passenger', label: 'Passenger' },
  { id: 'rear_cabin', label: 'Backseat' },
];

const ROAD_GRID = [-420, -280, -140, 0, 140, 280, 420];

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

function formatWalkingCameraName(mode: WalkingCameraMode): string {
  switch (mode) {
    case 'wide_orbit':
      return 'Outside 360°';
    case 'first_person':
      return '1st Person';
    default:
      return 'Outside POV';
  }
}

function focusSafeClick(fn: () => void) {
  return (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    fn();
  };
}

function preventFocus(e: React.MouseEvent<HTMLButtonElement>) {
  e.preventDefault();
}

interface GameHUDProps {
  hud: HudSnapshot;
  money: number;
  characterName: string;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  unreadMessages?: number;
  onToggleExitCar: () => void;
  onRecallCar: () => void;
  onOpenGarage: () => void;
  onOpenDealership: () => void;
  onOpenCharacter: () => void;
  onOpenQuests: () => void;
  onOpenPhone: () => void;
  onCancelQuest: () => void;
  onCycleWeather: () => void;
  onCycleCamera: () => void;
  onCycleWalkingCamera: () => void;
  onCycleInsideAngle: () => void;
  onSelectCamera: (mode: CameraMode) => void;
  onToggleInsideCar: () => void;
  onToggleTransmission: () => void;
  onShiftUp: () => void;
  onShiftDown: () => void;
  onToggleHeadlights: () => void;
  onToggleHood: () => void;
  onToggleTrunk: () => void;
  onCallMechanic: () => void;
  onUseJerryCan: () => void;
  onTriggerExhaustBlast: () => void;
  onToggleRoofPeek: () => void;
  onToggleMusic: () => void;
  onCycleStation: () => void;
  onToggleBassBoost: () => void;
  onToggleSfx: () => void;
  onToggleCompanion: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onFireWeapon: () => void;
  onPause: () => void;
  onTriggerInteract: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  money,
  characterName,
  musicEnabled,
  sfxEnabled,
  unreadMessages = 0,
  onToggleExitCar,
  onRecallCar,
  onOpenGarage,
  onOpenDealership,
  onOpenCharacter,
  onOpenQuests,
  onOpenPhone,
  onCancelQuest,
  onCycleWeather,
  onCycleCamera,
  onCycleWalkingCamera,
  onCycleInsideAngle,
  onSelectCamera,
  onToggleInsideCar,
  onToggleTransmission,
  onShiftUp,
  onShiftDown,
  onToggleHeadlights,
  onToggleHood,
  onToggleTrunk,
  onCallMechanic,
  onUseJerryCan,
  onTriggerExhaustBlast,
  onToggleRoofPeek,
  onToggleMusic,
  onCycleStation,
  onToggleBassBoost,
  onToggleSfx,
  onToggleCompanion,
  onSelectWeapon,
  onFireWeapon,
  onPause,
  onTriggerInteract,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const inInsideCam =
    hud.mode === 'driving' && hud.activeTransport === 'car' && isInsideCameraMode(hud.cameraMode);

  const actorX = hud.mode === 'driving' ? hud.carX : hud.playerX;
  const actorZ = hud.mode === 'driving' ? hud.carZ : hud.playerZ;

  // Map expanded metro grid (-500..500) cleanly into 140x140 SVG radar minimap
  const mapScale = 140 / 1000;
  const toMapX = (wx: number) => 70 + wx * mapScale;
  const toMapY = (wz: number) => 70 + wz * mapScale;

  const rpmPct = Math.min(100, Math.max(0, (hud.rpm / 7800) * 100));
  const stationInfo = MUSIC_STATIONS[hud.currentStation];

  return (
    <>
      {/* Hurt Flash Vignette when shot, punched, or struck by car */}
      {hud.playerHurtFlash && (
        <div className="fixed inset-0 z-10 pointer-events-none border-[10px] border-rose-500/80 bg-rose-600/25" />
      )}

      {/* First-person Crosshair */}
      {hud.mode === 'walking' && !hud.insideBuilding && hud.walkingCameraMode === 'first_person' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
          <div className="w-2.5 h-2.5 rounded-full border-2 border-amber-300/90 bg-white/30" />
        </div>
      )}

      <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 md:p-5">
        {/* TOP BAR ROW */}
        <div className="flex items-start justify-between gap-4">
          {/* Top-Left: Driver, Cash, Clock, Survival Bars, Wanted Stars, Active Quest */}
          <div className="flex flex-col gap-2 pointer-events-auto">
            <div className="bg-[#090d16]/90 border border-white/12 rounded-lg px-4 py-2.5 flex items-center gap-4">
              <div>
                <div className="text-xs text-slate-400 font-medium flex items-center gap-2">
                  <span>{characterName}</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="text-sky-300">
                    {hud.mode === 'driving' ? hud.activeCarLabel : 'On Foot'}
                  </span>
                </div>
                <div className="text-xl font-mono-hud font-bold text-emerald-400 tracking-tight">
                  ${money.toLocaleString()}
                </div>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div>
                <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1.5">
                  <span>{hud.cityName}</span>
                  <span className="text-slate-500">&middot;</span>
                  <span className="text-slate-300 font-mono-hud inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-sky-400" />
                    {hud.inGameClock} (D{hud.inGameDay})
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-100 whitespace-nowrap">
                  {hud.districtName}
                </div>
              </div>
            </div>

            {/* Player Daily Survival Bars: Health, Hunger, Thirst */}
            <div className="bg-[#090d16]/90 border border-white/12 rounded-lg px-3.5 py-2 grid grid-cols-3 gap-3 max-w-xs text-[10px]">
              <div>
                <div className="flex items-center justify-between text-slate-300 mb-0.5">
                  <span className="flex items-center gap-1 font-semibold">
                    <Heart className="w-3 h-3 text-rose-400" /> HP
                  </span>
                  <span className="font-mono-hud font-bold">{hud.playerHealth}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${hud.playerHealth < 30 ? 'bg-rose-500' : 'bg-rose-400'}`}
                    style={{ width: `${hud.playerHealth}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-slate-300 mb-0.5">
                  <span className="flex items-center gap-1 font-semibold">
                    <Utensils className="w-3 h-3 text-amber-400" /> Food
                  </span>
                  <span className="font-mono-hud font-bold">{hud.hunger}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-amber-400" style={{ width: `${hud.hunger}%` }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-slate-300 mb-0.5">
                  <span className="flex items-center gap-1 font-semibold">
                    <Droplets className="w-3 h-3 text-sky-400" /> Water
                  </span>
                  <span className="font-mono-hud font-bold">{hud.thirst}%</span>
                </div>
                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${hud.thirst}%` }} />
                </div>
              </div>
            </div>

            {/* Police Wanted Stars + Evade Progress + Active Officer Arrest Progress */}
            {hud.wantedStars > 0 && (
              <div className="bg-[#180a10]/94 border border-rose-500/60 rounded-lg px-3.5 py-2 max-w-xs space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                      Police Pursuit
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-amber-400 tracking-widest">
                      {'★'.repeat(hud.wantedStars)}
                      <span className="text-slate-600">{'★'.repeat(3 - hud.wantedStars)}</span>
                    </span>
                    {hud.wantedEvadePct > 5 && (
                      <span className="text-[10px] font-mono-hud text-sky-300">
                        Evade {hud.wantedEvadePct}%
                      </span>
                    )}
                  </div>
                </div>
                {hud.arrestProgress > 0 && (
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-rose-300 animate-pulse">
                      <span>HANDS UP — ARRESTING</span>
                      <span className="font-mono-hud">{hud.arrestProgress}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${hud.arrestProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {hud.activeQuest && (
              <div className="bg-[#090d16]/90 border border-amber-400/40 rounded-lg px-4 py-2.5 max-w-xs">
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span className="text-xs font-display font-bold text-amber-400 uppercase tracking-wide">
                    {hud.activeQuest.title}
                  </span>
                  <button
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(onCancelQuest)}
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

          {/* Top-Right: Expanded City Radar Minimap + Vehicle Health & Breakdown Alert */}
          <div className="flex flex-col items-end gap-2 pointer-events-auto">
            <div className="bg-[#090d16]/90 border border-white/12 rounded-lg p-2">
              <svg width="140" height="140" viewBox="0 0 140 140" className="block rounded bg-[#0c121e]">
                {ROAD_GRID.map((r) => (
                  <g key={r}>
                    <line x1={toMapX(r)} y1={0} x2={toMapX(r)} y2={140} stroke="#243044" strokeWidth="2.8" />
                    <line x1={0} y1={toMapY(r)} x2={140} y2={toMapY(r)} stroke="#243044" strokeWidth="2.8" />
                  </g>
                ))}

                {hud.radarBlips.map((b, idx) => {
                  const bx = toMapX(b.x);
                  const by = toMapY(b.z);
                  const color =
                    b.kind === 'garage'
                      ? '#38bdf8'
                      : b.kind === 'dealership'
                        ? '#f59e0b'
                        : b.kind === 'hospital'
                          ? '#ef4444'
                          : b.kind === 'house'
                            ? '#84cc16'
                            : b.kind === 'police'
                              ? '#3b82f6'
                              : b.kind === 'bike'
                                ? '#fb923c'
                                : b.kind === 'heli'
                                  ? '#22d3ee'
                                  : b.kind === 'fuel'
                                    ? '#fbbf24'
                                    : b.kind === 'food'
                                      ? '#fb7185'
                                      : b.kind === 'water'
                                        ? '#38bdf8'
                                        : b.kind === 'roof'
                                          ? '#c084fc'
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
                      r={b.kind === 'target' || b.kind === 'police' ? 3.8 : 2.5}
                      fill={color}
                      stroke="#090d16"
                      strokeWidth="0.9"
                    />
                  );
                })}

                <g
                  transform={`translate(${toMapX(actorX)}, ${toMapY(actorZ)}) rotate(${(-hud.playerYaw * 180) / Math.PI + 180})`}
                >
                  <polygon points="0,-5.5 4,4.5 0,2 -4,4.5" fill="#fbbf24" stroke="#090d16" strokeWidth="1" />
                </g>
              </svg>
              <div className="mt-1.5 grid grid-cols-4 gap-1 text-[9px] text-slate-400 text-center">
                <span className="text-amber-300">Fuel</span>
                <span className="text-rose-300">Food</span>
                <span className="text-sky-300">Water</span>
                <span className="text-violet-300">Roof</span>
              </div>
            </div>

            {/* Vehicle Breakdown / Detached Parts / Mechanic Callout */}
            {(hud.isBrokenDown || hud.vehicleHealth < 75 || hud.detachedPartsCount > 0) && (
              <div className="bg-[#160b10]/94 border border-amber-500/50 rounded-lg px-3 py-2 flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="text-[11px]">
                  <div className="font-bold text-amber-300">
                    {hud.isBrokenDown ? 'ENGINE BROKEN DOWN' : `Body HP: ${hud.vehicleHealth}%`}
                    {hud.detachedPartsCount > 0 && ` · ${hud.detachedPartsCount} Part${hud.detachedPartsCount > 1 ? 's' : ''} Lost`}
                  </div>
                  <div className="text-slate-300">
                    {hud.mode === 'walking' ? 'Walk to front hood [E] to fix' : 'Exit & fix hood [E] or call mechanic'}
                  </div>
                </div>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onCallMechanic)}
                  className="px-2.5 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  Mechanic $250
                </button>
              </div>
            )}
          </div>
        </div>

        {/* CENTER TOAST & NPC DIALOGUE */}
        <div className="flex flex-col items-center gap-2">
          {hud.toastMessage && (
            <div className="bg-[#090d16]/94 border border-amber-400/45 text-amber-200 px-5 py-2 rounded-lg text-sm font-medium shadow-lg text-center max-w-lg">
              {hud.toastMessage}
            </div>
          )}
          {hud.npcDialogue && (
            <div className="bg-[#090d16]/94 border border-sky-400/45 rounded-xl px-5 py-3 max-w-md text-center shadow-xl">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-0.5">
                {hud.npcDialogue.speaker}
              </div>
              <div className="text-sm text-slate-100">&ldquo;{hud.npcDialogue.text}&rdquo;</div>
            </div>
          )}
        </div>

        {/* BOTTOM HUD ROW */}
        <div className="flex items-end justify-between gap-4">
          {/* Bottom-Left: Weather, Radio Station, Bass Boost, Walking POV & Weapons */}
          <div className="hidden md:flex flex-col gap-2 pointer-events-auto">
            {hud.mode === 'walking' && !hud.insideBuilding && (
              <div className="bg-[#090d16]/92 border border-white/12 rounded-lg px-2.5 py-2 flex items-center gap-1.5">
                {(
                  [
                    ['unarmed', '1 Fists'],
                    ['pistol', '2 Pistol'],
                    ['smg', '3 SMG'],
                  ] as Array<[WeaponId, string]>
                ).map(([wId, lbl]) => (
                  <button
                    key={wId}
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(() => onSelectWeapon(wId))}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      hud.activeWeapon === wId
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/12'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onFireWeapon)}
                  className="px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  title="Attack / Fire (Click or J)"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Fire</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onCycleWalkingCamera)}
                  className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  title="Cycle Outside Player / 360 Orbit / First-Person POV (C)"
                >
                  <Video className="w-3 h-3" />
                  <span>{formatWalkingCameraName(hud.walkingCameraMode)} (C)</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onToggleRoofPeek)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                    hud.isPeekingRoof
                      ? 'bg-violet-500 text-white'
                      : 'bg-white/5 text-violet-300 hover:bg-white/12'
                  }`}
                  title="Peek Over Rooftop Ledge / Corner (R)"
                >
                  <Eye className="w-3 h-3" />
                  <span>{hud.isPeekingRoof ? 'Peeking' : 'Peek (R)'}</span>
                </button>
              </div>
            )}

            <div className="bg-[#090d16]/90 border border-white/12 rounded-lg px-3 py-2 text-xs text-slate-300 flex items-center gap-3">
              <div>
                <div className="font-medium text-white">{WEATHER_PRESETS[hud.weather].label}</div>
                <div className="text-[11px] text-slate-400">
                  {hud.mode === 'driving'
                    ? `${formatCameraName(hud.cameraMode)} · ${hud.transmissionMode === 'manual' ? 'Manual' : 'Auto'}`
                    : `${formatWalkingCameraName(hud.walkingCameraMode)} · Drag mouse or Q/Arrows`}
                </div>
              </div>
              <div className="h-7 w-px bg-white/10" />
              <button
                type="button"
                onMouseDown={preventFocus}
                onClick={focusSafeClick(onCycleStation)}
                className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/5 hover:bg-white/12 text-left cursor-pointer"
                title="Switch Radio Station (M)"
              >
                <Radio className="w-3.5 h-3.5 text-sky-400" />
                <div>
                  <div className="text-[11px] font-semibold text-sky-300">{stationInfo.label}</div>
                  <div className="text-[10px] text-slate-400">Radio (M)</div>
                </div>
              </button>
              <button
                type="button"
                onMouseDown={preventFocus}
                onClick={focusSafeClick(onToggleBassBoost)}
                className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer border ${
                  hud.bassBoost
                    ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
                title="Toggle +11dB Bass Boost"
              >
                Bass {hud.bassBoost ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Bottom-Center: Contextual Prompts + Inside Cam Bar + Action Dock */}
          <div className="mx-auto flex flex-col items-center gap-2 pointer-events-auto">
            {inInsideCam && (
              <div className="bg-[#090d16]/90 border border-sky-400/35 rounded-lg px-2 py-1 flex items-center gap-1">
                <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wide px-1.5">
                  Cabin View (B):
                </span>
                {INSIDE_CAMERAS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(() => onSelectCamera(cam.id))}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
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

            {(hud.nearestInteractable || hud.canEnterCar || hud.canHijackLabel) && (
              <div className="flex flex-wrap justify-center items-center gap-2">
                {hud.nearestInteractable && (
                  <button
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(onTriggerInteract)}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wide uppercase shadow-md cursor-pointer"
                  >
                    [E] {hud.nearestInteractable.label} — {hud.nearestInteractable.sublabel}
                  </button>
                )}
                {(hud.canEnterCar || hud.canHijackLabel) && (
                  <button
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(onToggleExitCar)}
                    className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold tracking-wide uppercase shadow-md cursor-pointer"
                  >
                    [F] {hud.canHijackLabel ?? `Enter ${hud.activeCarLabel}`}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onMouseDown={preventFocus}
              onClick={focusSafeClick(() => setDockCollapsed((v) => !v))}
              className="flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-[#090d16]/90 border border-b-0 border-white/12 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{dockCollapsed ? 'Show Dock' : 'Hide Dock'}</span>
            </button>

            {!dockCollapsed && (
              <div className="bg-[#090d16]/92 border border-white/12 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-center gap-1.5 max-w-[95vw]">
                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onToggleExitCar)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/18 text-white whitespace-nowrap cursor-pointer"
                >
                  {hud.mode === 'driving' ? <Footprints className="w-3.5 h-3.5 text-sky-400" /> : <Car className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{hud.mode === 'driving' ? 'Exit (F)' : hud.canHijackLabel ? 'Board (F)' : 'Enter (F)'}</span>
                </button>

                {hud.mode === 'walking' && !hud.canEnterCar && !hud.insideBuilding && (
                  <button
                    type="button"
                    onMouseDown={preventFocus}
                    onClick={focusSafeClick(onRecallCar)}
                    className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 whitespace-nowrap cursor-pointer"
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>Recall</span>
                  </button>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onOpenPhone)}
                  className="relative flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 whitespace-nowrap cursor-pointer"
                  title="Open Smartphone (N or Tab)"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Phone (N)</span>
                  {unreadMessages > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {unreadMessages}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onOpenGarage)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 whitespace-nowrap cursor-pointer"
                  title="Customize Car Live In Front of You"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  <span>Mod Car</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onOpenDealership)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Dealer</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onOpenCharacter)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-pink-400" />
                  <span>Style</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onOpenQuests)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Quests</span>
                </button>

                {!hud.isDrivingStolen && hud.activeTransport === 'car' && !hud.insideBuilding && (
                  <>
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(onToggleHood)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                        hud.hoodOpen ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
                      }`}
                      title="Open/Close Front Hood (O)"
                    >
                      Hood (O)
                    </button>
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(onToggleTrunk)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                        hud.trunkOpen ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
                      }`}
                      title="Open/Close Trunk (P)"
                    >
                      Trunk (P)
                    </button>
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(onTriggerExhaustBlast)}
                      className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-orange-300 hover:bg-orange-500/20 whitespace-nowrap cursor-pointer"
                      title="Shoot Silencer Fire Blast"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">Backfire</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onToggleCompanion)}
                  className={`flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    hud.companionActive ? 'text-pink-300 hover:bg-white/10' : 'text-slate-500 hover:bg-white/10'
                  }`}
                  title="Toggle Co-Driver Companion (K)"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">{hud.companionName.split(' ')[0]} (K)</span>
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onCycleWeather)}
                  className="flex items-center gap-1 px-2 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                  title="Cycle Weather (V)"
                >
                  <CloudRain className="w-3.5 h-3.5 text-sky-300" />
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onCycleCamera)}
                  className="flex items-center gap-1 px-2 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                  title="Cycle Camera POV (C)"
                >
                  <Video className="w-3.5 h-3.5 text-slate-300" />
                </button>

                {hud.mode === 'driving' && hud.activeTransport === 'car' && (
                  <>
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(inInsideCam ? onCycleInsideAngle : onToggleInsideCar)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        inInsideCam ? 'bg-sky-500 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {inInsideCam ? 'Inside (B)' : 'Inside'}
                    </button>
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(onToggleHeadlights)}
                      className="p-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      title="Headlights (L)"
                    >
                      <Lightbulb className={`w-3.5 h-3.5 ${hud.headlightsOn ? 'text-amber-300' : 'text-slate-500'}`} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onToggleMusic)}
                  className={`p-2 rounded-lg cursor-pointer ${
                    musicEnabled ? 'text-sky-300 hover:bg-white/10' : 'text-slate-500 hover:bg-white/10'
                  }`}
                  title="Toggle Music"
                >
                  <Music className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onToggleSfx)}
                  className="p-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
                  title="Toggle Engine & SFX"
                >
                  {sfxEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-300" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
                </button>

                <button
                  type="button"
                  onMouseDown={preventFocus}
                  onClick={focusSafeClick(onPause)}
                  className="p-2 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
                  title="Pause (Esc)"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom-Right: Speedometer / Fuel / Vehicle Health / Gears / Foot Stamina */}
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
              <div className="bg-[#090d16]/92 border border-white/12 rounded-xl px-4 py-3 min-w-[238px] pointer-events-auto">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <span className="text-3xl font-mono-hud font-bold text-white">{hud.speedKmh}</span>
                    <span className="text-xs text-slate-400 ml-1">KM/H</span>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase">
                      {hud.activeTransport === 'heli'
                        ? 'Heli Altitude'
                        : hud.activeTransport === 'bike'
                          ? 'Superbike'
                          : hud.transmissionMode === 'manual'
                            ? 'Manual'
                            : 'Auto'}
                    </div>
                    <div className={`text-xl font-mono-hud font-bold ${hud.revLimiter ? 'text-rose-400' : 'text-amber-400'}`}>
                      {hud.activeTransport === 'heli'
                        ? 'FLY'
                        : hud.gear === -1
                          ? 'R'
                          : hud.gear === 0
                            ? 'N'
                            : hud.transmissionMode === 'manual'
                              ? `M${hud.gear}`
                              : `D${hud.gear}`}
                    </div>
                  </div>
                </div>

                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-none ${rpmPct > 84 || hud.revLimiter ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${rpmPct}%` }}
                  />
                </div>

                {hud.activeTransport === 'car' && (
                  <div className="mt-2.5 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onMouseDown={preventFocus}
                      onClick={focusSafeClick(onToggleTransmission)}
                      className={`px-2 py-1 rounded text-[11px] font-bold uppercase cursor-pointer ${
                        hud.transmissionMode === 'manual'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {hud.transmissionMode === 'manual' ? 'Manual (G)' : 'Auto (G)'}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onMouseDown={preventFocus}
                        onClick={focusSafeClick(onShiftDown)}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-mono-hud font-bold text-white cursor-pointer"
                      >
                        - Z
                      </button>
                      <button
                        type="button"
                        onMouseDown={preventFocus}
                        onClick={focusSafeClick(onShiftUp)}
                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-mono-hud font-bold text-white cursor-pointer"
                      >
                        + X
                      </button>
                    </div>
                  </div>
                )}

                {/* Vehicle Health, Fuel & Nitro Bars */}
                <div className="mt-2.5 grid grid-cols-3 gap-2 text-[10px] text-slate-400">
                  <div>
                    <div className="flex justify-between">
                      <span>Body</span>
                      <span className={`font-mono-hud ${hud.vehicleHealth < 35 ? 'text-rose-400' : 'text-emerald-300'}`}>
                        {hud.vehicleHealth}%
                      </span>
                    </div>
                    <div className="mt-1 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={hud.vehicleHealth < 35 ? 'h-full bg-rose-500' : 'h-full bg-emerald-400'}
                        style={{ width: `${hud.vehicleHealth}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-0.5"><Fuel className="w-2.5 h-2.5 text-amber-400" /> Fuel</span>
                      <span className={`font-mono-hud ${hud.fuel < 20 ? 'text-rose-400' : 'text-amber-300'}`}>
                        {hud.fuel}%
                      </span>
                    </div>
                    <div className="mt-1 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={hud.fuel < 20 ? 'h-full bg-rose-500' : 'h-full bg-amber-400'}
                        style={{ width: `${hud.fuel}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>Nitro</span>
                      <span className="font-mono-hud text-sky-300">{hud.nitro}%</span>
                    </div>
                    <div className="mt-1 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-sky-400" style={{ width: `${hud.nitro}%` }} />
                    </div>
                  </div>
                </div>

                {(hud.jerryCans > 0 || hud.outOfFuel) && (
                  <div className="mt-2 flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[10px]">
                    <span className={hud.outOfFuel ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                      {hud.outOfFuel ? 'TANK EMPTY!' : `Jerry Cans: ${hud.jerryCans}/3`}
                    </span>
                    {hud.jerryCans > 0 && hud.fuel < 96 && (
                      <button
                        type="button"
                        onMouseDown={preventFocus}
                        onClick={focusSafeClick(onUseJerryCan)}
                        className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer"
                      >
                        Refuel [J]
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[#090d16]/90 border border-white/12 rounded-xl px-4 py-3 min-w-[185px] pointer-events-auto">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-semibold text-sky-300 uppercase tracking-wide">
                    {hud.insideBuilding
                      ? `${hud.insideBuilding} Inside`
                      : hud.onRooftop
                        ? 'Rooftop'
                        : 'On Foot'}
                  </span>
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
    </>
  );
};
