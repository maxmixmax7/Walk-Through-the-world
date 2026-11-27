import React, { useState } from 'react';
import { Check, DollarSign, ShoppingBag, Trash2, Wrench, X } from 'lucide-react';
import {
  CarModelId,
  CarUpgrades,
  OwnedCar,
  PaintFinishType,
  RimStyle,
} from '../types/game';
import {
  CAR_CATALOG,
  PAINT_SWATCHES,
  RIM_COLORS,
  UNDERGLOW_COLORS,
  UPGRADE_COSTS,
  computeCarStats,
} from '../data/catalog';

interface GarageModalProps {
  initialTab: 'garage' | 'dealership';
  money: number;
  ownedCars: OwnedCar[];
  activeCarInstanceId: string;
  onSelectCar: (instanceId: string) => void;
  onBuyCar: (modelId: CarModelId) => void;
  onSellCar: (instanceId: string) => void;
  onUpgradeCar: (instanceId: string, nextUpgrades: CarUpgrades, cost: number) => void;
  onClose: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  initialTab,
  money,
  ownedCars,
  activeCarInstanceId,
  onSelectCar,
  onBuyCar,
  onSellCar,
  onUpgradeCar,
  onClose,
}) => {
  const [tab, setTab] = useState<'garage' | 'dealership'>(initialTab);
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  const activeCar = ownedCars.find((c) => c.instanceId === activeCarInstanceId) ?? ownedCars[0];
  const activeSpec = CAR_CATALOG[activeCar.modelId];
  const activeStats = computeCarStats(activeCar.modelId, activeCar.upgrades);

  const buyPerformanceUpgrade = (
    key: 'engineLevel' | 'turboLevel' | 'suspensionLevel' | 'tiresLevel' | 'brakesLevel',
    maxLevel: number,
    costArray: number[],
  ) => {
    const current = activeCar.upgrades[key];
    if (current >= maxLevel) return;
    const cost = costArray[current + 1];
    if (money < cost) return;
    onUpgradeCar(
      activeCar.instanceId,
      { ...activeCar.upgrades, [key]: current + 1 },
      cost,
    );
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#0c111b] border border-white/15 rounded-xl p-6 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#070a10] rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setTab('garage')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'garage'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Custom Garage ({ownedCars.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('dealership')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'dealership'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Auto Dealership</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[11px] text-slate-400">Available Funds</div>
              <div className="text-lg font-mono-hud font-bold text-emerald-400">
                ${money.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/12 text-slate-300 cursor-pointer"
              aria-label="Close garage"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {tab === 'garage' ? (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Owned Fleet + Stats */}
            <div className="lg:col-span-4 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Your Owned Vehicles
                </div>
                <div className="space-y-2">
                  {ownedCars.map((car) => {
                    const spec = CAR_CATALOG[car.modelId];
                    const st = computeCarStats(car.modelId, car.upgrades);
                    const isSelected = car.instanceId === activeCar.instanceId;
                    return (
                      <div
                        key={car.instanceId}
                        className={`p-3 rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-sky-500/12 border-sky-400/60'
                            : 'bg-[#080b12] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCar(car.instanceId)}
                            className="text-left flex-1 cursor-pointer"
                          >
                            <div className="text-sm font-display font-bold text-white">
                              {spec.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {st.hp} HP &middot; {st.topSpeedKmh} km/h &middot; Resale ${st.resaleValue.toLocaleString()}
                            </div>
                          </button>

                          {isSelected ? (
                            <span className="text-[11px] font-semibold text-sky-400 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Active
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSelectCar(car.instanceId)}
                              className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                            >
                              Drive
                            </button>
                          )}
                        </div>

                        {ownedCars.length > 1 && (
                          <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between">
                            {confirmSellId === car.instanceId ? (
                              <div className="flex items-center gap-2 w-full justify-between">
                                <span className="text-[11px] text-rose-300">
                                  Sell for ${st.resaleValue.toLocaleString()}?
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onSellCar(car.instanceId);
                                      setConfirmSellId(null);
                                    }}
                                    className="px-2.5 py-1 rounded bg-rose-500 hover:bg-rose-400 text-[11px] font-bold text-white cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmSellId(null)}
                                    className="px-2 py-1 rounded bg-white/10 text-[11px] text-slate-300 cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmSellId(car.instanceId)}
                                className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Sell Car (${st.resaleValue.toLocaleString()})</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Vehicle Telemetry Spec Sheet */}
              <div className="p-4 rounded-lg bg-[#080b12] border border-white/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-display font-bold text-white">{activeSpec.name}</span>
                  <span className="text-xs font-mono-hud text-amber-400">{activeStats.hp} HP</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{activeSpec.description}</p>
                <div className="space-y-1.5 pt-1 text-xs">
                  {[
                    ['Top Speed', `${activeStats.topSpeedKmh} km/h`, (activeStats.topSpeedKmh / 380) * 100],
                    ['Acceleration', `${activeStats.acceleration}/10`, activeStats.acceleration * 10],
                    ['Handling', `${activeStats.handling}/10`, activeStats.handling * 10],
                    ['Drift Control', `${activeStats.driftRating}/10`, activeStats.driftRating * 10],
                  ].map(([label, val, pct]) => (
                    <div key={String(label)}>
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <span className="text-slate-400">{label}</span>
                        <span className="font-mono-hud text-slate-200">{val}</span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, Number(pct))}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Performance & Visual Customization */}
            <div className="lg:col-span-8 space-y-6">
              {/* Performance Upgrades */}
              <div>
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                  Performance Tuning
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      key: 'engineLevel' as const,
                      title: 'Engine ECU & Internals',
                      levels: ['Stock', 'Stage 1', 'Stage 2', 'Pro Forged'],
                      costs: UPGRADE_COSTS.engine,
                    },
                    {
                      key: 'turboLevel' as const,
                      title: 'Twin-Turbo Induction',
                      levels: ['Stock', 'Sport Boost', 'Pro Twin-Scroll'],
                      costs: UPGRADE_COSTS.turbo,
                    },
                    {
                      key: 'suspensionLevel' as const,
                      title: 'Drift & Coilover Suspension',
                      levels: ['Street', 'Sport Coilovers', 'Pro Drift Angle'],
                      costs: UPGRADE_COSTS.suspension,
                    },
                    {
                      key: 'tiresLevel' as const,
                      title: 'Tire Compound',
                      levels: ['All-Season', 'Semi-Slick', 'Pro Drift Spec'],
                      costs: UPGRADE_COSTS.tires,
                    },
                    {
                      key: 'brakesLevel' as const,
                      title: 'Brake Kit',
                      levels: ['Ventilated Steel', '6-Piston Sport', 'Carbon-Ceramic'],
                      costs: UPGRADE_COSTS.brakes,
                    },
                  ].map((upg) => {
                    const lvl = activeCar.upgrades[upg.key];
                    const maxLvl = upg.levels.length - 1;
                    const isMax = lvl >= maxLvl;
                    const nextCost = isMax ? 0 : upg.costs[lvl + 1];
                    const canAfford = money >= nextCost;

                    return (
                      <div
                        key={upg.key}
                        className="p-3.5 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{upg.title}</div>
                          <div className="text-[11px] text-sky-300 mt-0.5">
                            Current: {upg.levels[lvl]} ({lvl}/{maxLvl})
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isMax || !canAfford}
                          onClick={() => buyPerformanceUpgrade(upg.key, maxLvl, upg.costs)}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap ${
                            isMax
                              ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                              : canAfford
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                                : 'bg-white/5 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? 'Maxed' : `Upgrade $${nextCost.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}

                  {/* Carbon Aero Kit */}
                  <div className="p-3.5 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-white">Carbon Aero GT Wing</div>
                      <div className="text-[11px] text-sky-300 mt-0.5">
                        {activeCar.upgrades.aeroKit ? 'Installed (+Downforce & Top Speed)' : 'Not Installed'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={activeCar.upgrades.aeroKit || money < UPGRADE_COSTS.aeroKit}
                      onClick={() =>
                        onUpgradeCar(
                          activeCar.instanceId,
                          { ...activeCar.upgrades, aeroKit: true },
                          UPGRADE_COSTS.aeroKit,
                        )
                      }
                      className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap ${
                        activeCar.upgrades.aeroKit
                          ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                          : money >= UPGRADE_COSTS.aeroKit
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {activeCar.upgrades.aeroKit
                        ? 'Installed'
                        : `Install $${UPGRADE_COSTS.aeroKit.toLocaleString()}`}
                    </button>
                  </div>
                </div>
              </div>

              {/* Paint, Rims, Underglow */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Exterior Paint</span>
                    <span className="text-[11px] text-slate-400">${UPGRADE_COSTS.paint.toLocaleString()} per respray</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PAINT_SWATCHES.map((sw) => {
                      const active = activeCar.upgrades.paintColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={sw.name}
                          onClick={() => {
                            if (active || money < UPGRADE_COSTS.paint) return;
                            onUpgradeCar(
                              activeCar.instanceId,
                              { ...activeCar.upgrades, paintColor: sw.hex },
                              UPGRADE_COSTS.paint,
                            );
                          }}
                          className={`w-8 h-8 rounded-md border-2 cursor-pointer ${
                            active ? 'border-amber-400 scale-110' : 'border-white/20'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    {(['metallic', 'matte', 'pearl'] as PaintFinishType[]).map((fin) => (
                      <button
                        key={fin}
                        type="button"
                        onClick={() =>
                          onUpgradeCar(
                            activeCar.instanceId,
                            { ...activeCar.upgrades, paintFinish: fin },
                            0,
                          )
                        }
                        className={`px-3 py-1.5 rounded text-xs font-medium capitalize cursor-pointer border ${
                          activeCar.upgrades.paintFinish === fin
                            ? 'bg-sky-500 text-slate-950 border-sky-500 font-bold'
                            : 'bg-[#080b12] text-slate-300 border-white/10'
                        }`}
                      >
                        {fin}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-300">Forged Wheels &amp; Underglow</span>
                    <span className="text-[11px] text-slate-400">Free finish swap</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['m_sport', 'M-Sport 5-Spoke'],
                        ['mesh', 'Multi-Spoke Mesh'],
                        ['deep_dish', 'Deep-Dish Track'],
                        ['turbofan', 'Aero Turbofan'],
                      ] as Array<[RimStyle, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          onUpgradeCar(
                            activeCar.instanceId,
                            { ...activeCar.upgrades, rimStyle: id },
                            0,
                          )
                        }
                        className={`px-2.5 py-1.5 rounded text-xs font-medium cursor-pointer border ${
                          activeCar.upgrades.rimStyle === id
                            ? 'bg-sky-500 text-slate-950 border-sky-500 font-bold'
                            : 'bg-[#080b12] text-slate-300 border-white/10'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 mr-1">Rim:</span>
                    {RIM_COLORS.map((rc) => (
                      <button
                        key={rc.hex}
                        type="button"
                        title={rc.name}
                        onClick={() =>
                          onUpgradeCar(
                            activeCar.instanceId,
                            { ...activeCar.upgrades, rimColor: rc.hex },
                            0,
                          )
                        }
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          activeCar.upgrades.rimColor === rc.hex ? 'border-amber-400' : 'border-white/20'
                        }`}
                        style={{ backgroundColor: rc.hex }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 mr-1">Neon:</span>
                    {UNDERGLOW_COLORS.map((ug) => (
                      <button
                        key={ug.name}
                        type="button"
                        title={ug.name}
                        onClick={() =>
                          onUpgradeCar(
                            activeCar.instanceId,
                            { ...activeCar.upgrades, underglowColor: ug.hex },
                            0,
                          )
                        }
                        className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                          activeCar.upgrades.underglowColor === ug.hex
                            ? 'border-amber-400 text-amber-300 bg-amber-400/10 font-bold'
                            : 'border-white/10 text-slate-300 bg-[#080b12]'
                        }`}
                      >
                        {ug.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Dealership Tab */
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.keys(CAR_CATALOG) as CarModelId[]).map((modelId) => {
              const spec = CAR_CATALOG[modelId];
              const ownedCount = ownedCars.filter((c) => c.modelId === modelId).length;
              const canAfford = money >= spec.price;

              return (
                <div
                  key={modelId}
                  className="p-4 rounded-xl bg-[#080b12] border border-white/12 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                      <span>{spec.brand} &middot; {spec.category}</span>
                      {ownedCount > 0 && (
                        <span className="text-sky-400 font-semibold">Owned ({ownedCount})</span>
                      )}
                    </div>
                    <h3 className="text-lg font-display font-bold text-white">{spec.name}</h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{spec.description}</p>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center bg-[#0d121c] rounded-lg p-2 border border-white/8">
                      <div>
                        <div className="text-[10px] text-slate-400">Power</div>
                        <div className="text-xs font-mono-hud font-bold text-white">{spec.baseHorsepower} HP</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Top Speed</div>
                        <div className="text-xs font-mono-hud font-bold text-white">{spec.topSpeedKmh}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-slate-400">Drift</div>
                        <div className="text-xs font-mono-hud font-bold text-amber-400">{spec.driftRating}/10</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10">
                    <div className="flex items-center gap-1 text-base font-mono-hud font-bold text-emerald-400">
                      <DollarSign className="w-4 h-4" />
                      <span>{spec.price.toLocaleString()}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyCar(modelId)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          : 'bg-white/5 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Purchase Vehicle' : 'Insufficient Funds'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
