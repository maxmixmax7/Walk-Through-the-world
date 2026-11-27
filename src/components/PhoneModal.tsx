import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Car,
  Clock,
  CloudSun,
  Coffee,
  CreditCard,
  Droplets,
  Fuel,
  Heart,
  MapPin,
  MessageSquare,
  Music,
  Navigation,
  Radio,
  ShoppingBag,
  Trash2,
  Users,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import { BankTransaction, HudSnapshot, MusicStationId, PhoneMessage } from '../types/game';
import { MUSIC_STATIONS, WEATHER_PRESETS } from '../data/catalog';

type PhoneTab = 'home' | 'messages' | 'bank' | 'delivery' | 'gps' | 'radio' | 'camera';

interface PhoneModalProps {
  hud: HudSnapshot;
  money: number;
  messages: PhoneMessage[];
  transactions: BankTransaction[];
  photos: string[];
  dailyBonusClaimedToday: boolean;
  musicEnabled: boolean;
  onClaimDailyBonus: () => void;
  onMarkMessagesRead: () => void;
  onSendQuickReply: (sender: string, replyText: string) => void;
  onDeliveryOrder: (order: 'meal' | 'drink' | 'fuel_can' | 'valet') => void;
  onCallMechanic: () => void;
  onToggleCompanion: () => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onStationChange: (st: MusicStationId) => void;
  onToggleMusic: () => void;
  onToggleBassBoost: () => void;
  onCapturePhoto: () => void;
  onDeletePhoto: (idx: number) => void;
  onAdvanceTime: (hours: number) => void;
  onCycleWeather: () => void;
  onClose: () => void;
}

const GPS_DESTINATIONS: Array<{ label: string; category: string; x: number; z: number }> = [
  { label: 'Apex Fuel & Nitro (East)', category: 'Fuel', x: 210, z: -154 },
  { label: 'Westside Petro & Mart', category: 'Fuel', x: -210, z: -70 },
  { label: 'Harbor Shell Pitstop', category: 'Fuel', x: 70, z: 210 },
  { label: 'Veridia Flame Bistro', category: 'Dining', x: 30, z: 22 },
  { label: 'Oakwood Family Diner', category: 'Dining', x: -162, z: 225 },
  { label: 'Bayfront Harbor Grill', category: 'Dining', x: 298, z: -304 },
  { label: 'Central Park Water Cooler', category: 'Free Water', x: -56, z: -56 },
  { label: 'Skyview 48m Rooftop Lift', category: 'Rooftop', x: 42, z: -24 },
  { label: 'St. Jude Metro Hospital', category: 'Hospital', x: 140, z: 195 },
  { label: 'Oakwood Residence (Home)', category: 'Home', x: -210, z: 195 },
  { label: 'M-Sport Custom Garage', category: 'Garage', x: -140, z: 45 },
  { label: 'Apex Exotic Dealership', category: 'Cars', x: 140, z: -45 },
];

export const PhoneModal: React.FC<PhoneModalProps> = ({
  hud,
  money,
  messages,
  transactions,
  photos,
  dailyBonusClaimedToday,
  musicEnabled,
  onClaimDailyBonus,
  onMarkMessagesRead,
  onSendQuickReply,
  onDeliveryOrder,
  onCallMechanic,
  onToggleCompanion,
  onSetWaypoint,
  onStationChange,
  onToggleMusic,
  onToggleBassBoost,
  onCapturePhoto,
  onDeletePhoto,
  onAdvanceTime,
  onCycleWeather,
  onClose,
}) => {
  const [tab, setTab] = useState<PhoneTab>('home');
  const unreadCount = messages.filter((m) => m.unread).length;

  const openMessages = () => {
    setTab('messages');
    onMarkMessagesRead();
  };

  return (
    <div className="fixed right-4 bottom-20 z-30 w-[332px] max-w-[92vw] pointer-events-auto">
      <div className="bg-[#080c14] border-2 border-slate-700/80 rounded-[28px] shadow-2xl overflow-hidden text-slate-100">
        {/* Status Notch Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-[#0d1422] border-b border-white/10 text-[11px] font-mono-hud">
          <div className="flex items-center gap-2">
            {tab !== 'home' && (
              <button
                type="button"
                onClick={() => setTab('home')}
                className="p-1 -ml-1 rounded hover:bg-white/10 text-sky-300 cursor-pointer"
                title="Back to Home Screen"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            )}
            <span className="font-bold text-white">{hud.inGameClock}</span>
            <span className="text-slate-400">Day {hud.inGameDay}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold">${money.toLocaleString()}</span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full bg-white/10 hover:bg-rose-500/30 text-slate-300 cursor-pointer"
              title="Put Phone Away (N / Tab)"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Screen Content */}
        <div className="h-[430px] overflow-y-auto p-3.5 space-y-3 bg-gradient-to-b from-[#0b111e] to-[#070a12]">
          {tab === 'home' && (
            <>
              {/* Weather & Daily Widget */}
              <div className="p-3 rounded-2xl bg-[#11192b] border border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-sky-300 font-semibold">{hud.cityName}</div>
                  <div className="text-sm font-bold text-white">{WEATHER_PRESETS[hud.weather].label}</div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[175px]">{hud.districtName}</div>
                </div>
                <button
                  type="button"
                  onClick={onCycleWeather}
                  className="px-2.5 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 flex flex-col items-center gap-0.5 text-[10px] font-bold cursor-pointer"
                >
                  <CloudSun className="w-4 h-4" />
                  <span>Weather</span>
                </button>
              </div>

              {/* Live Health & Vehicle Monitor Widget */}
              <div className="p-3 rounded-2xl bg-[#11192b] border border-white/10 space-y-2 text-[11px]">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span className="flex items-center gap-1"><Heart className="w-3 h-3 text-rose-400" /> HP</span>
                      <span>{Math.round(hud.playerHealth)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-400" style={{ width: `${hud.playerHealth}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span className="flex items-center gap-1"><Fuel className="w-3 h-3 text-amber-400" /> Fuel</span>
                      <span>{Math.round(hud.fuel)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-400" style={{ width: `${hud.fuel}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span className="flex items-center gap-1"><Utensils className="w-3 h-3 text-orange-400" /> Food</span>
                      <span>{Math.round(hud.hunger)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-400" style={{ width: `${hud.hunger}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-300 mb-0.5">
                      <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-sky-400" /> Water</span>
                      <span>{Math.round(hud.thirst)}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-sky-400" style={{ width: `${hud.thirst}%` }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* App Grid */}
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={openMessages}
                  className="relative p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-[10px] font-bold flex items-center justify-center text-white">
                      {unreadCount}
                    </span>
                  )}
                  <MessageSquare className="w-5 h-5 text-emerald-400" />
                  <span className="text-[11px] font-semibold">CityPulse</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('bank')}
                  className="p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-5 h-5 text-amber-400" />
                  <span className="text-[11px] font-semibold">VeridiaBank</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('delivery')}
                  className="p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5 text-orange-400" />
                  <span className="text-[11px] font-semibold">Delivery</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('gps')}
                  className="p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-5 h-5 text-sky-400" />
                  <span className="text-[11px] font-semibold">CityNav</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('radio')}
                  className="p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-5 h-5 text-violet-400" />
                  <span className="text-[11px] font-semibold">RadioFM</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('camera')}
                  className="p-3 rounded-2xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-5 h-5 text-pink-400" />
                  <span className="text-[11px] font-semibold">SnapShot</span>
                </button>
              </div>

              {/* Daily Time Controls */}
              <div className="p-3 rounded-2xl bg-[#11192b] border border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Daily Rest</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdvanceTime(4)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold cursor-pointer"
                  >
                    +4h
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdvanceTime(8)}
                    className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 text-[11px] font-bold cursor-pointer"
                  >
                    Sleep +8h
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'messages' && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                CityPulse Messages
              </div>
              {messages.map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-[#131d31] border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-white">{m.sender}</span>
                    <span className="text-slate-400">{m.timeLabel}</span>
                  </div>
                  <div className="text-[10px] text-sky-300">{m.role}</div>
                  <p className="text-xs text-slate-200 leading-snug">{m.text}</p>
                </div>
              ))}
              <div className="pt-1 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onSendQuickReply('Maya Lin', 'On my way to pickup — meet at Veridia Plaza!')}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] font-semibold cursor-pointer"
                >
                  Text Maya: Meet Up
                </button>
                <button
                  type="button"
                  onClick={onToggleCompanion}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Users className="w-3 h-3 text-pink-400" />
                  <span>{hud.companionActive ? 'Dismiss Maya' : 'Call Maya'}</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'bank' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-sky-500/15 border border-emerald-400/35">
                <div className="text-[11px] text-emerald-300 font-semibold uppercase">VeridiaBank Checking</div>
                <div className="text-2xl font-mono-hud font-bold text-white mt-0.5">
                  ${money.toLocaleString()}
                </div>
                <button
                  type="button"
                  disabled={dailyBonusClaimedToday}
                  onClick={onClaimDailyBonus}
                  className="mt-3 w-full py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  {dailyBonusClaimedToday
                    ? `Day ${hud.inGameDay} Stipend Claimed`
                    : `Claim Day ${hud.inGameDay} Direct Deposit (+$500)`}
                </button>
              </div>

              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Recent Activity
                </div>
                <div className="space-y-1.5">
                  {transactions.length === 0 ? (
                    <div className="text-xs text-slate-500 py-3 text-center">No transactions yet today.</div>
                  ) : (
                    transactions.map((tx) => (
                      <div
                        key={tx.id}
                        className="px-3 py-2 rounded-xl bg-[#131d31] border border-white/8 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-medium text-slate-100">{tx.label}</div>
                          <div className="text-[10px] text-slate-500">{tx.timeLabel}</div>
                        </div>
                        <span
                          className={`font-mono-hud font-bold ${
                            tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {tx.amount >= 0 ? '+' : '-'}${Math.abs(tx.amount).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'delivery' && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-orange-400">
                QuickDelivery &amp; Roadside
              </div>

              <button
                type="button"
                disabled={money < 32}
                onClick={() => onDeliveryOrder('meal')}
                className="w-full p-3 rounded-xl bg-[#131d31] hover:bg-[#1a2742] disabled:opacity-50 border border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Utensils className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold">Hot Bistro Meal</div>
                    <div className="text-[10px] text-slate-400">+80% Food · +35% Drink · +25% HP</div>
                  </div>
                </div>
                <span className="text-xs font-mono-hud font-bold text-emerald-400">$32</span>
              </button>

              <button
                type="button"
                disabled={money < 18}
                onClick={() => onDeliveryOrder('drink')}
                className="w-full p-3 rounded-xl bg-[#131d31] hover:bg-[#1a2742] disabled:opacity-50 border border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Coffee className="w-4 h-4 text-sky-400" />
                  <div>
                    <div className="text-xs font-bold">Iced Cold Brew &amp; Water</div>
                    <div className="text-[10px] text-slate-400">+58% Thirst · +48% Stamina</div>
                  </div>
                </div>
                <span className="text-xs font-mono-hud font-bold text-emerald-400">$18</span>
              </button>

              <button
                type="button"
                disabled={money < 145}
                onClick={() => onDeliveryOrder('fuel_can')}
                className="w-full p-3 rounded-xl bg-[#131d31] hover:bg-[#1a2742] disabled:opacity-50 border border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Fuel className="w-4 h-4 text-orange-400" />
                  <div>
                    <div className="text-xs font-bold">Emergency 20L Jerry Can</div>
                    <div className="text-[10px] text-slate-400">Carry up to 3 cans ({hud.jerryCans}/3)</div>
                  </div>
                </div>
                <span className="text-xs font-mono-hud font-bold text-emerald-400">$145</span>
              </button>

              <button
                type="button"
                disabled={money < 250}
                onClick={onCallMechanic}
                className="w-full p-3 rounded-xl bg-[#131d31] hover:bg-[#1a2742] disabled:opacity-50 border border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Wrench className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-bold">Dispatch Mobile Mechanic</div>
                    <div className="text-[10px] text-slate-400">Fix Breakdown + Top Up Fuel</div>
                  </div>
                </div>
                <span className="text-xs font-mono-hud font-bold text-emerald-400">$250</span>
              </button>

              <button
                type="button"
                disabled={money < 120}
                onClick={() => onDeliveryOrder('valet')}
                className="w-full p-3 rounded-xl bg-[#131d31] hover:bg-[#1a2742] disabled:opacity-50 border border-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Car className="w-4 h-4 text-sky-300" />
                  <div>
                    <div className="text-xs font-bold">Valet Summon Car</div>
                    <div className="text-[10px] text-slate-400">Brings your active car to street</div>
                  </div>
                </div>
                <span className="text-xs font-mono-hud font-bold text-emerald-400">$120</span>
              </button>
            </div>
          )}

          {tab === 'gps' && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-400">
                CityNav GPS Waypoints
              </div>
              {GPS_DESTINATIONS.map((dest) => (
                <button
                  key={dest.label}
                  type="button"
                  onClick={() => onSetWaypoint(dest.x, dest.z, dest.label)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#131d31] hover:bg-[#1a2742] border border-white/10 flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-white">{dest.label}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-sky-300 font-semibold">
                    {dest.category}
                  </span>
                </button>
              ))}
            </div>
          )}

          {tab === 'radio' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider text-violet-400">
                  Veridia Radio FM
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      musicEnabled ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {musicEnabled ? 'Playing' : 'Muted'}
                  </button>
                  <button
                    type="button"
                    onClick={onToggleBassBoost}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      hud.bassBoost ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    Bass {hud.bassBoost ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              {(Object.keys(MUSIC_STATIONS) as MusicStationId[]).map((sid) => {
                const st = MUSIC_STATIONS[sid];
                const active = hud.currentStation === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => onStationChange(sid)}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between text-left cursor-pointer ${
                      active
                        ? 'bg-violet-500/20 border-violet-400 text-white'
                        : 'bg-[#131d31] border-white/10 text-slate-300 hover:bg-[#1a2742]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Music className={`w-4 h-4 ${active ? 'text-violet-300' : 'text-slate-500'}`} />
                      <div>
                        <div className="text-xs font-bold">{st.label}</div>
                        <div className="text-[10px] text-slate-400">
                          {st.genre} &middot; {st.bpm} BPM
                        </div>
                      </div>
                    </div>
                    {active && <span className="text-[10px] font-bold text-violet-300">LIVE</span>}
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'camera' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider text-pink-400">
                  SnapShot Camera ({photos.length})
                </div>
                <button
                  type="button"
                  onClick={onCapturePhoto}
                  className="px-3 py-1.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Photo</span>
                </button>
              </div>
              {photos.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#131d31] border border-white/10 text-center text-xs text-slate-400">
                  Climb onto a rooftop [R], pose by your car, or scout Veridia Plaza and snap a photo!
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {photos.map((url, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border border-white/15">
                      <img src={url} alt={`Veridia snap ${idx + 1}`} className="w-full h-24 object-cover" />
                      <button
                        type="button"
                        onClick={() => onDeletePhoto(idx)}
                        className="absolute top-1 right-1 p-1 rounded bg-black/75 text-rose-400 hover:text-rose-300 cursor-pointer"
                        title="Delete Photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Home Pill Bar */}
        <div className="px-4 py-2 bg-[#0d1422] border-t border-white/10 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setTab('home')}
            className="w-24 h-1.5 rounded-full bg-slate-600 hover:bg-slate-400 cursor-pointer"
            title="Home Screen"
          />
        </div>
      </div>
    </div>
  );
};
