import React, { useEffect, useState } from 'react';
import {
  Check,
  DollarSign,
  Flame,
  Paintbrush,
  ShoppingBag,
  Sparkles,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  CarModelId,
  CarUpgrades,
  OwnedCar,
  PaintFinishType,
  RimStyle,
} from '../types/game';
import {
  CAR_CATALOG,
  EXHAUST_FLAME_SWATCHES,
  PAINT_SWATCHES,
  RIM_COLORS,
  TIRE_SMOKE_SWATCHES,
  UNDERGLOW_COLORS,
  UPGRADE_COSTS,
  computeCarStats,
} from '../data/catalog';

export type ShowcaseFocus = 'overview' | 'wheels' | 'engine' | 'exhaust';
type ModSection = 'wheels' | 'exhaust' | 'engine' | 'body' | 'fleet';

interface GarageModalProps {
  initialTab: 'garage' | 'dealership';
  money: number;
  ownedCars: OwnedCar[];
  activeCarInstanceId: string;
  onSelectCar: (instanceId: string) => void;
  onBuyCar: (modelId: CarModelId) => void;
  onSellCar: (instanceId: string) => void;
  onUpgradeCar: (instanceId: string, nextUpgrades: CarUpgrades, cost: number) => void;
  onSetShowcaseFocus: (active: boolean, focus: ShowcaseFocus) => void;
  onTestExhaustBlast: () => void;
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
  onSetShowcaseFocus,
  onTestExhaustBlast,
  onClose,
}) => {
  const [tab, setTab] = useState<'garage' | 'dealership'>(initialTab);
  const [modSection, setModSection] = useState<ModSection>('wheels');
  const [focus, setFocus] = useState<ShowcaseFocus>('overview');
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  const activeCar = ownedCars.find((c) => c.instanceId === activeCarInstanceId) ?? ownedCars[0];
  const activeSpec = CAR_CATALOG[activeCar.modelId];
  const activeStats = computeCarStats(activeCar.modelId, activeCar.upgrades);

  // Sync live 3D car-in-front showcase camera whenever tab or focus changes
  useEffect(() => {
    onSetShowcaseFocus(tab === 'garage', focus);
    return () => {
      onSetShowcaseFocus(false, 'overview');
    };
  }, [tab, focus, onSetShowcaseFocus]);

  const switchModSection = (sec: ModSection) => {
    setModSection(sec);
    if (sec === 'wheels') setFocus('wheels');
    else if (sec === 'exhaust') setFocus('exhaust');
    else if (sec === 'engine') setFocus('engine');
    else setFocus('overview');
  };

  const buyPerformanceUpgrade = (
    key: 'engineLevel' | 'turboLevel' | 'suspensionLevel' | 'tiresLevel' | 'brakesLevel' | 'exhaustLevel',
    maxLevel: number,
    costArray: number[],
  ) => {
    const current = activeCar.upgrades[key] ?? 0;
    if (current >= maxLevel) return;
    const cost = costArray[current + 1];
    if (money < cost) return;
    onUpgradeCar(
      activeCar.instanceId,
      { ...activeCar.upgrades, [key]: current + 1 },
      cost,
    );
  };

  if (tab === 'dealership') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4">
        <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[#0c111b] border border-white/15 rounded-xl p-6 text-slate-100 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div className="flex items-center gap-1 p-1 bg-[#070a10] rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setTab('garage')}
                className="flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Live Mod Bay ({ownedCars.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('dealership')}
                className="flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-amber-400 text-slate-950 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Auto Dealership</span>
              </button>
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
                aria-label="Close dealership"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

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
        </div>
      </div>
    );
  }

  // LIVE IN-FRONT 3D CAR MODIFICATION STUDIO (Left/Center viewport stays 100% visible!)
  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex flex-col md:flex-row justify-between">
      {/* Left/Center Live 3D Showcase Controls (Car is right here in front of you!) */}
      <div className="flex-1 flex flex-col justify-between p-4 md:p-6">
        <div className="pointer-events-auto self-start bg-[#090d16]/90 border border-white/15 rounded-xl px-4 py-2.5 shadow-lg">
          <div className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
            Live 3D Modification Studio · Drag Car to Orbit 360°
          </div>
          <div className="text-lg font-display font-bold text-white flex items-center gap-3">
            <span>{activeSpec.name}</span>
            <span className="text-xs font-mono-hud text-sky-400">{activeStats.hp} HP · {activeStats.topSpeedKmh} km/h</span>
          </div>
        </div>

        {/* Camera Focus & Flame Test Controls at Bottom Left over unobstructed viewport */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 self-start bg-[#090d16]/92 border border-white/15 rounded-xl p-2 shadow-xl">
          {(
            [
              ['overview', 'Full Car'],
              ['wheels', 'Zoom Rims'],
              ['engine', 'Open Hood & Engine'],
              ['exhaust', 'Rear Silencers'],
            ] as Array<[ShowcaseFocus, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFocus(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                focus === id
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'bg-white/5 hover:bg-white/12 text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setFocus('exhaust');
              onTestExhaustBlast();
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-bold cursor-pointer shadow"
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Rev &amp; Fire Blast!</span>
          </button>
        </div>
      </div>

      {/* Right-Side Modification Dock (Leaves the car completely clear in front of you!) */}
      <div className="pointer-events-auto w-full md:w-[430px] max-h-[55vh] md:max-h-screen overflow-y-auto bg-[#0a0f19]/96 border-t md:border-t-0 md:border-l border-white/15 p-5 text-slate-100 flex flex-col gap-4 shadow-2xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex items-center gap-1 p-1 bg-[#070a10] rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => setTab('garage')}
              className="px-3 py-1.5 rounded text-xs font-bold bg-sky-500 text-slate-950 cursor-pointer"
            >
              Mod Bay
            </button>
            <button
              type="button"
              onClick={() => setTab('dealership')}
              className="px-3 py-1.5 rounded text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              Dealership
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-mono-hud font-bold text-emerald-400">
              ${money.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Drive Out
            </button>
          </div>
        </div>

        {/* Category Selector Tabs */}
        <div className="grid grid-cols-5 gap-1 bg-[#070a10] p-1 rounded-lg border border-white/10">
          {(
            [
              ['wheels', 'Rims'],
              ['exhaust', 'Exhaust'],
              ['engine', 'Engine'],
              ['body', 'Paint'],
              ['fleet', `Cars (${ownedCars.length})`],
            ] as Array<[ModSection, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => switchModSection(id)}
              className={`py-2 rounded text-[11px] font-semibold cursor-pointer ${
                modSection === id
                  ? 'bg-amber-400 text-slate-950 font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* SECTION 1: RIMS, ALLOY FINISH & TIRE SMOKE */}
        {modSection === 'wheels' && (
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Hollow 3D Forged Rim Styles (Spinning Live)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['m_sport', 'M-Sport Twin Y'],
                    ['mesh', 'BBS Basket Mesh'],
                    ['deep_dish', 'Deep-Dish Chrome'],
                    ['turbofan', 'Aero Turbofan'],
                    ['forged_star', '5-Star Monoblock'],
                    ['bronze_concave', '7-Spoke Concave'],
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
                    className={`px-3 py-2 rounded-lg text-xs font-medium cursor-pointer border text-left ${
                      activeCar.upgrades.rimStyle === id
                        ? 'bg-sky-500 text-slate-950 border-sky-500 font-bold'
                        : 'bg-[#080b12] text-slate-300 border-white/10 hover:border-white/25'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">Rim Alloy Finish</div>
              <div className="flex items-center gap-2.5">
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
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer ${
                      activeCar.upgrades.rimColor === rc.hex ? 'border-amber-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: rc.hex }}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">
                Drift &amp; Burnout Tire Smoke Color
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TIRE_SMOKE_SWATCHES.map((sw) => {
                  const active = (activeCar.upgrades.tireSmokeColor ?? 'white') === sw.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() =>
                        onUpgradeCar(
                          activeCar.instanceId,
                          { ...activeCar.upgrades, tireSmokeColor: sw.id },
                          0,
                        )
                      }
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                        active
                          ? 'border-amber-400 bg-amber-400/15 text-amber-300 font-bold'
                          : 'border-white/10 bg-[#080b12] text-slate-300'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full border border-white/30" style={{ backgroundColor: sw.hex }} />
                      <span>{sw.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: EXHAUST SILENCERS & FIRE BLAST TUNE */}
        {modSection === 'exhaust' && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-[#080b12] border border-orange-500/30 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-orange-300">Silencer Backfire &amp; Flame</div>
                <div className="text-[11px] text-slate-400">
                  Shoots real exhaust fire blasts on gear shifts, decel &amp; Nitro!
                </div>
              </div>
              <button
                type="button"
                onClick={onTestExhaustBlast}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Blast Flame</span>
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">Silencer Exhaust System</div>
              <div className="space-y-2">
                {[
                  { lvl: 0, title: 'Dual Street Silencer', sub: 'Stock dual exhaust tips', cost: 0 },
                  { lvl: 1, title: 'Quad Titanium Tips', sub: 'Quad burnt-blue titanium mufflers', cost: UPGRADE_COSTS.exhaust[1] },
                  { lvl: 2, title: 'Flame Straight-Pipe', sub: 'Large-bore cannons + aggressive fire blasts', cost: UPGRADE_COSTS.exhaust[2] },
                ].map((opt) => {
                  const cur = activeCar.upgrades.exhaustLevel ?? 1;
                  const installed = cur === opt.lvl;
                  const canAfford = money >= opt.cost || opt.lvl <= cur;
                  return (
                    <div
                      key={opt.lvl}
                      className="p-3 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{opt.title}</div>
                        <div className="text-[11px] text-slate-400">{opt.sub}</div>
                      </div>
                      <button
                        type="button"
                        disabled={installed || !canAfford}
                        onClick={() => {
                          const cost = opt.lvl > cur ? opt.cost : 0;
                          if (money < cost) return;
                          onUpgradeCar(
                            activeCar.instanceId,
                            { ...activeCar.upgrades, exhaustLevel: opt.lvl },
                            cost,
                          );
                          setTimeout(() => onTestExhaustBlast(), 80);
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                          installed
                            ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-white/5 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {installed ? 'Active' : opt.lvl < cur ? 'Equip Free' : `$${opt.cost.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">Silencer Fire Blast Color</div>
              <div className="grid grid-cols-3 gap-2">
                {EXHAUST_FLAME_SWATCHES.map((fl) => {
                  const active = (activeCar.upgrades.exhaustFlameColor ?? 'amber') === fl.id;
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      onClick={() => {
                        onUpgradeCar(
                          activeCar.instanceId,
                          { ...activeCar.upgrades, exhaustFlameColor: fl.id },
                          0,
                        );
                        setTimeout(() => onTestExhaustBlast(), 80);
                      }}
                      className={`px-2.5 py-2 rounded-lg text-xs border cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'border-orange-400 bg-orange-500/15 text-orange-200 font-bold'
                          : 'border-white/10 bg-[#080b12] text-slate-300'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: fl.hex }} />
                      <span className="truncate">{fl.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SECTION 3: ENGINE BAY & PERFORMANCE TUNING */}
        {modSection === 'engine' && (
          <div className="space-y-2.5">
            <div className="text-xs text-sky-300 bg-sky-500/10 border border-sky-400/25 rounded-lg px-3 py-2 flex items-center gap-2">
              <Zap className="w-4 h-4 shrink-0" />
              <span>Front hood is open so you can see your 3D Twin-Turbo engine bay while tuning!</span>
            </div>

            {[
              {
                key: 'engineLevel' as const,
                title: 'Engine ECU & Forged Internals',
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
                title: 'Coilover & Drift Angle Kit',
                levels: ['Street', 'Sport Lowered', 'Pro Drift Angle'],
                costs: UPGRADE_COSTS.suspension,
              },
              {
                key: 'tiresLevel' as const,
                title: 'Racing Tire Compound',
                levels: ['All-Season', 'Semi-Slick', 'Pro Drift Spec'],
                costs: UPGRADE_COSTS.tires,
              },
              {
                key: 'brakesLevel' as const,
                title: 'Brembo Brake Caliper Kit',
                levels: ['Ventilated', '6-Piston Red', 'Carbon-Ceramic'],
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
                  className="p-3 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">{upg.title}</div>
                    <div className="text-[11px] text-sky-300">
                      {upg.levels[lvl]} ({lvl}/{maxLvl})
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => buyPerformanceUpgrade(upg.key, maxLvl, upg.costs)}
                    className={`px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap ${
                      isMax
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                          : 'bg-white/5 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'Maxed' : `$${nextCost.toLocaleString()}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* SECTION 4: PAINT, CARBON HOOD, AERO WING & UNDERGLOW */}
        {modSection === 'body' && (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Paintbrush className="w-3.5 h-3.5 text-sky-400" /> Exterior Paint (${UPGRADE_COSTS.paint.toLocaleString()})
                </span>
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
              <div className="flex items-center gap-1.5 mt-2.5">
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
                    className={`flex-1 py-1.5 rounded text-xs font-medium capitalize cursor-pointer border ${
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

            {/* Carbon Hood + Carbon GT Wing */}
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Exposed Carbon Fiber Hood</div>
                  <div className="text-[11px] text-slate-400">Lightweight motorsport weave hood</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpgradeCar(
                      activeCar.instanceId,
                      {
                        ...activeCar.upgrades,
                        carbonHood: !(activeCar.upgrades.carbonHood ?? activeCar.modelId === 'bmw_m5_cs'),
                      },
                      0,
                    )
                  }
                  className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                    (activeCar.upgrades.carbonHood ?? activeCar.modelId === 'bmw_m5_cs')
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {(activeCar.upgrades.carbonHood ?? activeCar.modelId === 'bmw_m5_cs') ? 'Carbon On' : 'Painted'}
                </button>
              </div>

              <div className="p-3 rounded-lg bg-[#080b12] border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Carbon Aero GT Wing</div>
                  <div className="text-[11px] text-slate-400">+Downforce &amp; +8 km/h Top Speed</div>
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
                  className={`px-3 py-1.5 rounded text-xs font-bold ${
                    activeCar.upgrades.aeroKit
                      ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                      : money >= UPGRADE_COSTS.aeroKit
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                        : 'bg-white/5 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {activeCar.upgrades.aeroKit ? 'Installed' : `$${UPGRADE_COSTS.aeroKit.toLocaleString()}`}
                </button>
              </div>
            </div>

            {/* Neon Underglow */}
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Neon Underglow Kit
              </div>
              <div className="flex flex-wrap gap-1.5">
                {UNDERGLOW_COLORS.map((ug) => (
                  <button
                    key={ug.name}
                    type="button"
                    onClick={() =>
                      onUpgradeCar(
                        activeCar.instanceId,
                        { ...activeCar.upgrades, underglowColor: ug.hex },
                        0,
                      )
                    }
                    className={`px-2.5 py-1.5 rounded text-xs border cursor-pointer ${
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
        )}

        {/* SECTION 5: OWNED FLEET */}
        {modSection === 'fleet' && (
          <div className="space-y-2.5">
            {ownedCars.map((car) => {
              const spec = CAR_CATALOG[car.modelId];
              const st = computeCarStats(car.modelId, car.upgrades);
              const isSelected = car.instanceId === activeCar.instanceId;
              return (
                <div
                  key={car.instanceId}
                  className={`p-3 rounded-lg border ${
                    isSelected
                      ? 'bg-sky-500/12 border-sky-400/60'
                      : 'bg-[#080b12] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCar(car.instanceId)}
                      className="text-left flex-1 cursor-pointer"
                    >
                      <div className="text-sm font-display font-bold text-white">{spec.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {st.hp} HP · {st.topSpeedKmh} km/h · Resale ${st.resaleValue.toLocaleString()}
                      </div>
                    </button>
                    {isSelected ? (
                      <span className="text-xs font-semibold text-sky-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectCar(car.instanceId)}
                        className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer"
                      >
                        Select
                      </button>
                    )}
                  </div>
                  {ownedCars.length > 1 && (
                    <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between">
                      {confirmSellId === car.instanceId ? (
                        <div className="flex items-center gap-2 w-full justify-between">
                          <span className="text-xs text-rose-300">
                            Sell for ${st.resaleValue.toLocaleString()}?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onSellCar(car.instanceId);
                                setConfirmSellId(null);
                              }}
                              className="px-2.5 py-1 rounded bg-rose-500 text-xs font-bold text-white cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmSellId(null)}
                              className="px-2 py-1 rounded bg-white/10 text-xs text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmSellId(car.instanceId)}
                          className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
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
        )}
      </div>
    </div>
  );
};
