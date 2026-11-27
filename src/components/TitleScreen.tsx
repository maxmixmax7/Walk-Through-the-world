import React from 'react';
import { MusicStationId, WeatherType } from '../types/game';
import { MUSIC_STATIONS, WEATHER_PRESETS } from '../data/catalog';
import { Music, Radio, Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  characterName: string;
  onNameChange: (name: string) => void;
  weather: WeatherType;
  onWeatherChange: (w: WeatherType) => void;
  musicEnabled: boolean;
  musicStation: MusicStationId;
  bassBoost: boolean;
  onToggleMusic: () => void;
  onStationChange: (station: MusicStationId) => void;
  onToggleBassBoost: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  characterName,
  onNameChange,
  weather,
  onWeatherChange,
  musicEnabled,
  musicStation,
  bassBoost,
  onToggleMusic,
  onStationChange,
  onToggleBassBoost,
  sfxEnabled,
  onToggleSfx,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto flex flex-col justify-between gap-6 pointer-events-auto bg-gradient-to-r from-[#07090e]/92 via-[#07090e]/60 to-transparent p-6 md:p-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-medium tracking-widest text-slate-400 uppercase">
          Veridia &amp; Oakwood Open-World Driving, Drifting &amp; Foot Exploration
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0d111a]/90 border border-white/15 rounded-lg hover:bg-[#171e2e] cursor-pointer"
          >
            <Music className={`w-4 h-4 ${musicEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
            <span>{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleBassBoost}
            className={`px-3 py-2 text-xs font-bold rounded-lg border cursor-pointer ${
              bassBoost
                ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                : 'bg-[#0d111a]/90 border-white/15 text-slate-400'
            }`}
          >
            Bass Boost {bassBoost ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0d111a]/90 border border-white/15 rounded-lg hover:bg-[#171e2e] cursor-pointer"
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>{sfxEnabled ? 'V8 Audio On' : 'SFX Off'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-xl my-auto">
        <svg
          viewBox="0 0 640 150"
          className="w-full max-w-[500px] h-auto mb-3"
          role="img"
          aria-label="Walk Through The World"
        >
          <defs>
            <linearGradient id="wtwAccent" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="55%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>
          <rect x="2" y="12" width="64" height="4" rx="2" fill="url(#wtwAccent)" />
          <text
            x="0"
            y="64"
            fill="#f8fafc"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="54"
            letterSpacing="2"
          >
            WALK THROUGH
          </text>
          <text
            x="0"
            y="122"
            fill="url(#wtwAccent)"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="58"
            letterSpacing="3"
          >
            THE WORLD
          </text>
        </svg>

        <p className="text-sm md:text-base text-slate-300 leading-relaxed mb-5 max-w-lg">
          Race custom supercars through Veridia City &amp; Oakwood, step outside on foot in close, 360° orbit or first-person POV, fuel up at gas stations, dine or drink at coolers, climb rooftops to peek down, and survive real police chases.
        </p>

        <div className="flex flex-wrap items-center gap-4 mb-5">
          <button
            type="button"
            onClick={onStart}
            className="px-10 py-3.5 text-lg font-display font-bold tracking-widest uppercase text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-transform active:scale-[0.98] cursor-pointer shadow-xl shadow-emerald-500/20"
          >
            PLAY
          </button>
          <span className="text-xs text-slate-400 font-mono-hud">
            or press <strong className="text-amber-300">Enter</strong> to spawn in Veridia Plaza
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
          <label className="block">
            <span className="block text-xs font-medium text-slate-400 mb-1.5">Driver Name</span>
            <input
              type="text"
              maxLength={22}
              value={characterName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Enter driver name"
              className="w-full px-3.5 py-2.5 text-sm font-medium text-white bg-[#0d111a]/95 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-400 mb-1.5">Weather &amp; Time</span>
            <select
              value={weather}
              onChange={(e) => onWeatherChange(e.target.value as WeatherType)}
              className="w-full px-3.5 py-2.5 text-sm font-medium text-white bg-[#0d111a]/95 border border-white/15 rounded-lg focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {(Object.keys(WEATHER_PRESETS) as WeatherType[]).map((wk) => (
                <option key={wk} value={wk}>
                  {WEATHER_PRESETS[wk].label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-sky-400" />
              <span>Radio Station</span>
            </span>
            <select
              value={musicStation}
              onChange={(e) => onStationChange(e.target.value as MusicStationId)}
              className="w-full px-3.5 py-2.5 text-sm font-medium text-white bg-[#0d111a]/95 border border-white/15 rounded-lg focus:outline-none focus:border-sky-400 cursor-pointer"
            >
              {(Object.keys(MUSIC_STATIONS) as MusicStationId[]).map((sk) => (
                <option key={sk} value={sk}>
                  {MUSIC_STATIONS[sk].label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="text-xs md:text-sm font-mono-hud text-slate-400 tracking-wide">
        WASD Drive / Walk &middot; C Cycle Driving / Outside / 1st-Person POV &middot; F Enter/Hijack &middot; N Phone &middot; R Rooftop Peek &middot; 1/2/3 Weapons &middot; E Interact
      </div>
    </div>
  );
};
