import React from 'react';
import { X } from 'lucide-react';
import { CharacterConfig, EyewearStyle, HeadwearStyle, JacketStyle } from '../types/game';

interface CharacterModalProps {
  character: CharacterConfig;
  onUpdate: (updated: CharacterConfig) => void;
  onClose: () => void;
}

const SKIN_TONES = ['#f2cbb2', '#d9a482', '#b97b56', '#8b5638', '#563423'];
const JACKET_COLORS = ['#1e293b', '#111827', '#7f1d1d', '#065f46', '#1d4ed8', '#b45309', '#e5e7eb'];
const PANTS_COLORS = ['#111827', '#1e293b', '#374151', '#3f3f46', '#1e3a8a'];
const SHOE_COLORS = ['#e5e7eb', '#18181b', '#dc2626', '#d97706', '#0284c7'];
const HEADWEAR_COLORS = ['#1f2937', '#dc2626', '#0284c7', '#f59e0b', '#e5e7eb'];

export const CharacterModal: React.FC<CharacterModalProps> = ({
  character,
  onUpdate,
  onClose,
}) => {
  const setField = <K extends keyof CharacterConfig>(key: K, val: CharacterConfig[K]) => {
    onUpdate({ ...character, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#0d121c] border border-white/15 rounded-xl p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="text-xl font-display font-bold text-white">Atelier Character Customizer</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Edit your driver name and modify your on-foot outfit in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/12 text-slate-300 cursor-pointer"
            aria-label="Close character customizer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* Character Name Edit */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Character Name</label>
            <input
              type="text"
              maxLength={24}
              value={character.name}
              onChange={(e) => setField('name', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080b12] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-amber-400"
              placeholder="Enter character name"
            />
          </div>

          {/* Skin Tone */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Skin Tone</div>
            <div className="flex items-center gap-2.5">
              {SKIN_TONES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setField('skinTone', hex)}
                  className={`w-8 h-8 rounded-lg border-2 cursor-pointer ${
                    character.skinTone === hex ? 'border-amber-400 scale-105' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Skin tone ${hex}`}
                />
              ))}
            </div>
          </div>

          {/* Headwear & Eyewear */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">Headwear / Hair</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['fade', 'cap', 'beanie', 'helmet'] as HeadwearStyle[]).map((hw) => (
                  <button
                    key={hw}
                    type="button"
                    onClick={() => setField('headwear', hw)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer border ${
                      character.headwear === hw
                        ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                        : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {hw}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2.5">
                {HEADWEAR_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setField('headwearColor', hex)}
                    className={`w-6 h-6 rounded border cursor-pointer ${
                      character.headwearColor === hex ? 'border-amber-400' : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">Eyewear</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['none', 'aviators', 'visor'] as EyewearStyle[]).map((ew) => (
                  <button
                    key={ew}
                    type="button"
                    onClick={() => setField('eyewear', ew)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer border ${
                      character.eyewear === ew
                        ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                        : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {ew}
                  </button>
                ))}
              </div>

              <div className="mt-4">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={character.hasBackpack}
                    onChange={(e) => setField('hasBackpack', e.target.checked)}
                    className="w-4 h-4 accent-amber-400"
                  />
                  <span className="text-xs font-medium text-slate-200">Equip Urban Courier Backpack</span>
                </label>
              </div>
            </div>
          </div>

          {/* Jacket Style & Color */}
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">Jacket Style &amp; Color</div>
            <div className="grid grid-cols-4 gap-1.5 mb-2.5">
              {(['leather', 'bomber', 'hoodie', 'racing'] as JacketStyle[]).map((js) => (
                <button
                  key={js}
                  type="button"
                  onClick={() => setField('jacketStyle', js)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium capitalize cursor-pointer border ${
                    character.jacketStyle === js
                      ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                      : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                  }`}
                >
                  {js}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {JACKET_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setField('jacketColor', hex)}
                  className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                    character.jacketColor === hex ? 'border-amber-400' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {/* Pants & Shoes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">Pants Color</div>
              <div className="flex items-center gap-2">
                {PANTS_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setField('pantsColor', hex)}
                    className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                      character.pantsColor === hex ? 'border-amber-400' : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">Sneakers Color</div>
              <div className="flex items-center gap-2">
                {SHOE_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setField('shoeColor', hex)}
                    className={`w-7 h-7 rounded-md border-2 cursor-pointer ${
                      character.shoeColor === hex ? 'border-amber-400' : 'border-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold cursor-pointer"
          >
            Save &amp; Apply Look
          </button>
        </div>
      </div>
    </div>
  );
};
