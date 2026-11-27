import React from 'react';
import { WeatherType } from '../types/game';
import { WEATHER_PRESETS } from '../data/catalog';
import { Music, Volume2, VolumeX } from 'lucide-react';

interface TitleScreenProps {
  characterName: string;
  onNameChange: (name: string) => void;
  weather: WeatherType;
  onWeatherChange: (w: WeatherType) => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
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
  onToggleMusic,
  sfxEnabled,
  onToggleSfx,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-auto bg-gradient-to-r from-[#07090e]/92 via-[#07090e]/55 to-transparent p-8 md:p-14">
      {/* Top minimal utility bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-medium tracking-widest text-slate-400 uppercase">
          Open-World Urban Driving &amp; Foot Exploration
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0d111a]/90 border border-white/15 rounded-lg hover:bg-[#171e2e] transition-colors cursor-pointer"
          >
            <Music className={`w-4 h-4 ${musicEnabled ? 'text-sky-400' : 'text-slate-500'}`} />
            <span>{musicEnabled ? 'Music On' : 'Music Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0d111a]/90 border border-white/15 rounded-lg hover:bg-[#171e2e] transition-colors cursor-pointer"
          >
            {sfxEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            <span>{sfxEnabled ? 'SFX On' : 'SFX Off'}</span>
          </button>
        </div>
      </div>

      {/* Main Title Lockup & Start Controls over calm negative space */}
      <div className="max-w-xl my-auto">
        <svg
          viewBox="0 0 640 150"
          className="w-full max-w-[540px] h-auto mb-5"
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

        <p className="text-sm md:text-base text-slate-300 leading-relaxed mb-7 max-w-md">
          Pilot the BMW M5 CS through rain-slicked avenues, shift manual or automatic gears, switch inside the cockpit, step out onto the sidewalk, and build your dream garage.
        </p>

        {/* Driver Name & Starting Weather */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7 max-w-md">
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
            <span className="block text-xs font-medium text-slate-400 mb-1.5">Atmosphere</span>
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
        </div>

        <button
          type="button"
          onClick={onStart}
          className="px-8 py-3.5 text-base font-display font-bold tracking-wider uppercase text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-transform active:scale-[0.98] cursor-pointer shadow-lg"
        >
          Enter City — Press Enter
        </button>
      </div>

      {/* Single flat control hint line */}
      <div className="text-xs md:text-sm font-mono-hud text-slate-400 tracking-wide">
        WASD Drive / Walk &middot; Space Drift / Jump &middot; G Auto/Manual &middot; Z/X Gears &middot; C Inside Car &middot; F Exit/Enter &middot; E Interact
      </div>
    </div>
  );
};
