import React from 'react';
import { Coffee, Droplets, Fuel, Heart, Utensils, Wrench, X } from 'lucide-react';
import { FOOD_MENU_ITEMS, FoodMenuItem } from '../data/catalog';
import { HudSnapshot } from '../types/game';

interface ServiceModalProps {
  mode: 'restaurant' | 'fuel';
  money: number;
  hud: HudSnapshot;
  onBuyFood: (item: FoodMenuItem) => void;
  onRefuelFull: (cost: number) => void;
  onBuyJerryCan: () => void;
  onUseJerryCan: () => void;
  onClose: () => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  mode,
  money,
  hud,
  onBuyFood,
  onRefuelFull,
  onBuyJerryCan,
  onUseJerryCan,
  onClose,
}) => {
  const missingFuel = Math.max(0, 100 - Math.round(hud.fuel));
  const fullRefuelCost = Math.max(12, Math.round(missingFuel * 2.1));
  const waterItem = FOOD_MENU_ITEMS[0];
  const tacoItem = FOOD_MENU_ITEMS[2];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
      <div className="w-full max-w-xl bg-[#0b101b] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0f1625]">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                mode === 'fuel' ? 'bg-amber-400/20 text-amber-400' : 'bg-emerald-400/20 text-emerald-400'
              }`}
            >
              {mode === 'fuel' ? <Fuel className="w-5 h-5" /> : <Utensils className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white">
                {mode === 'fuel' ? 'Fuel Pump & Service Mart' : 'Veridia Dining & Drinks'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'fuel'
                  ? `Active Tank: ${Math.round(hud.fuel)}% · Trunk Jerry Cans: ${hud.jerryCans}/3`
                  : 'Order fresh meals, espresso & chilled hydration'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-mono-hud font-bold text-emerald-400">
              ${money.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Survival Bar Strip */}
        <div className="grid grid-cols-3 gap-3 px-6 py-3 bg-[#090d16] border-b border-white/10 text-xs">
          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 text-rose-400" />
                Health
              </span>
              <span className="font-mono-hud font-bold">{Math.round(hud.playerHealth)}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-rose-400" style={{ width: `${hud.playerHealth}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-amber-400" />
                Hunger
              </span>
              <span className="font-mono-hud font-bold">{Math.round(hud.hunger)}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${hud.hunger}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-slate-300 mb-1">
              <span className="flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
                Thirst
              </span>
              <span className="font-mono-hud font-bold">{Math.round(hud.thirst)}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-sky-400" style={{ width: `${hud.thirst}%` }} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-3">
          {mode === 'fuel' ? (
            <>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Fuel className="w-4 h-4 text-amber-400" />
                    <span>Fill 100% Octane Tank + Nitro &amp; Tune-Up</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Current Fuel: {Math.round(hud.fuel)}% · Nitro: {hud.nitro}% · Repairs minor wear
                  </p>
                </div>
                <button
                  type="button"
                  disabled={money < fullRefuelCost || (missingFuel < 2 && hud.nitro >= 98)}
                  onClick={() => onRefuelFull(fullRefuelCost)}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  {missingFuel < 2 && hud.nitro >= 98 ? 'Full' : `Pump $${fullRefuelCost}`}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-emerald-400" />
                    <span>Portable 20L Fuel Jerry Can ({hud.jerryCans}/3)</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Keep in trunk &amp; press [J] anytime if you run dry on the highway (+60% Fuel)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {hud.jerryCans > 0 && hud.fuel < 96 && (
                    <button
                      type="button"
                      onClick={onUseJerryCan}
                      className="px-3 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-bold cursor-pointer"
                    >
                      Use Now
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={money < 120 || hud.jerryCans >= 3}
                    onClick={onBuyJerryCan}
                    className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {hud.jerryCans >= 3 ? 'Max 3/3' : 'Buy $120'}
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Quick Station Mart Snacks &amp; Water
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[waterItem, tacoItem].map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{item.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {item.hungerRestore > 0 ? `+${item.hungerRestore}% Food ` : ''}
                          {item.thirstRestore > 0 ? `+${item.thirstRestore}% Drink` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={money < item.price}
                        onClick={() => onBuyFood(item)}
                        className="px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:bg-slate-700 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        ${item.price}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              {FOOD_MENU_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-white/8 flex items-center justify-center shrink-0">
                      {item.category === 'drink' ? (
                        <Coffee className="w-4 h-4 text-sky-400" />
                      ) : (
                        <Utensils className="w-4 h-4 text-amber-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{item.name}</div>
                      <div className="text-xs text-slate-400">{item.description}</div>
                      <div className="flex flex-wrap gap-2 mt-1 text-[11px] font-mono-hud">
                        {item.hungerRestore > 0 && (
                          <span className="text-amber-300">+{item.hungerRestore}% Hunger</span>
                        )}
                        {item.thirstRestore > 0 && (
                          <span className="text-sky-300">+{item.thirstRestore}% Thirst</span>
                        )}
                        {item.healthRestore > 0 && (
                          <span className="text-rose-300">+{item.healthRestore}% HP</span>
                        )}
                        {item.staminaRestore > 0 && (
                          <span className="text-emerald-300">+{item.staminaRestore}% Stamina</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={money < item.price}
                    onClick={() => onBuyFood(item)}
                    className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Order ${item.price}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
