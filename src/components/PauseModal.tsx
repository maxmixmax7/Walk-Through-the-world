import React from 'react';
import { Music, Radio, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { MusicStationId, PlayerSaveData, TransmissionMode, WeatherType } from '../types/game';
import { MUSIC_STATIONS, WEATHER_PRESETS } from '../data/catalog';

interface PauseModalProps {
  saveData: PlayerSaveData;
  onToggleMusic: () => void;
  onStationChange: (station: MusicStationId) => void;
  onToggleBassBoost: () => void;
  onToggleSfx: () => void;
  onTransmissionChange: (mode: TransmissionMode) => void;
  onWeatherChange: (w: WeatherType) => void;
  onResetSave: () => void;
  onResume: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  saveData,
  onToggleMusic,
  onStationChange,
  onToggleBassBoost,
  onToggleSfx,
  onTransmissionChange,
  onWeatherChange,
  onResetSave,
  onResume,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0c111b] border border-white/15 rounded-xl p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h2 className="text-xl font-display font-bold text-white">Game Paused</h2>
          <button
            type="button"
            onClick={onResume}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/12 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Career Summary */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 text-center bg-[#080b12] rounded-lg p-3 border border-white/10">
          <div>
            <div className="text-[11px] text-slate-400">Best Drift</div>
            <div className="text-sm font-mono-hud font-bold text-amber-400">
              {saveData.bestDriftScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Top Speed</div>
            <div className="text-sm font-mono-hud font-bold text-sky-400">
              {saveData.topSpeedReached} km/h
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Quests Done</div>
            <div className="text-sm font-mono-hud font-bold text-emerald-400">
              {saveData.completedQuestIds.length}
            </div>
          </div>
        </div>

        {/* Transmission, Weather, Radio & Audio */}
        <div className="mt-5 space-y-4">
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Gearbox Transmission</div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['auto', 'Automatic (D1–D7)'],
                  ['manual', 'Manual (Z / X Gears)'],
                ] as Array<[TransmissionMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onTransmissionChange(mode)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    saveData.transmissionMode === mode
                      ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">City Weather &amp; Time of Day</div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(WEATHER_PRESETS) as WeatherType[]).map((wk) => (
                <button
                  key={wk}
                  type="button"
                  onClick={() => onWeatherChange(wk)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                    saveData.weather === wk
                      ? 'bg-sky-500 text-slate-950 border-sky-500 font-bold'
                      : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {WEATHER_PRESETS[wk].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-300 mb-2">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-sky-400" /> Radio Station
              </span>
              <button
                type="button"
                onClick={onToggleBassBoost}
                className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                  saveData.bassBoost
                    ? 'border-amber-400 text-amber-300 bg-amber-400/15'
                    : 'border-white/10 text-slate-400 bg-[#080b12]'
                }`}
              >
                Bass Boost {saveData.bassBoost ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(MUSIC_STATIONS) as MusicStationId[]).map((sk) => (
                <button
                  key={sk}
                  type="button"
                  onClick={() => onStationChange(sk)}
                  className={`px-3 py-2 rounded-lg text-xs text-left border cursor-pointer ${
                    saveData.musicStation === sk
                      ? 'bg-sky-500 text-slate-950 border-sky-500 font-bold'
                      : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div>{MUSIC_STATIONS[sk].label}</div>
                  <div className="text-[10px] opacity-75">{MUSIC_STATIONS[sk].genre}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleMusic}
              className="flex items-center justify-between p-3 rounded-lg bg-[#080b12] border border-white/10 hover:border-white/25 cursor-pointer"
            >
              <span className="text-xs font-medium text-slate-200 flex items-center gap-2">
                <Music className={`w-4 h-4 ${saveData.musicEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
                <span>Music</span>
              </span>
              <span className={`text-xs font-bold ${saveData.musicEnabled ? 'text-sky-400' : 'text-slate-500'}`}>
                {saveData.musicEnabled ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              className="flex items-center justify-between p-3 rounded-lg bg-[#080b12] border border-white/10 hover:border-white/25 cursor-pointer"
            >
              <span className="text-xs font-medium text-slate-200 flex items-center gap-2">
                {saveData.sfxEnabled ? (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                ) : (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                )}
                <span>Engine &amp; SFX</span>
              </span>
              <span className={`text-xs font-bold ${saveData.sfxEnabled ? 'text-amber-400' : 'text-rose-400'}`}>
                {saveData.sfxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>

        {/* Controls Reference */}
        <div className="mt-5 p-3.5 rounded-lg bg-[#080b12] border border-white/10 text-xs text-slate-300 space-y-1.5">
          <div className="font-semibold text-white mb-1">Controls</div>
          <div className="flex justify-between">
            <span className="text-slate-400">Drive / Walk / Heli Fly</span>
            <span className="font-mono-hud">W A S D / Arrows</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Drift / Jump / Heli Ascend</span>
            <span className="font-mono-hud">Space (Q Descend)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Auto/Manual &amp; Gears</span>
            <span className="font-mono-hud">G · Z / X</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Exit/Enter Car, Bike, Heli, Hijack</span>
            <span className="font-mono-hud">F</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Open Front Hood / Rear Trunk</span>
            <span className="font-mono-hud">O / P</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Weapons (Fists / Pistol / SMG)</span>
            <span className="font-mono-hud">1 / 2 / 3 · Click or J</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Interact / Fix Hood / Interiors</span>
            <span className="font-mono-hud">E</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Companion Maya / Radio / Weather</span>
            <span className="font-mono-hud">K / M / V</span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onResetSave}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Progress</span>
          </button>

          <button
            type="button"
            onClick={onResume}
            className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
          >
            Resume Game
          </button>
        </div>
      </div>
    </div>
  );
};
