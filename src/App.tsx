import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BankTransaction,
  CarModelId,
  CarUpgrades,
  CharacterConfig,
  HudSnapshot,
  MusicStationId,
  OwnedCar,
  PhoneMessage,
  PlayerSaveData,
  QuestDefinition,
  TransmissionMode,
  WeatherType,
  WorldInteractable,
} from './types/game';
import {
  CAR_CATALOG,
  FoodMenuItem,
  INITIAL_PHONE_MESSAGES,
  MUSIC_STATIONS,
  computeCarStats,
  createDefaultUpgrades,
  createInitialSaveData,
} from './data/catalog';
import { SoundEngine } from './audio/soundEngine';
import { GameEngine } from './engine/GameEngine';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { GarageModal, ShowcaseFocus } from './components/GarageModal';
import { CharacterModal } from './components/CharacterModal';
import { QuestsModal } from './components/QuestsModal';
import { PauseModal } from './components/PauseModal';
import { PhoneModal } from './components/PhoneModal';
import { ServiceModal } from './components/ServiceModal';

const SAVE_KEY = 'walk_through_the_world_save_v1';

function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const fallback = createInitialSaveData();
    const ownedCars =
      Array.isArray(parsed.ownedCars) && parsed.ownedCars.length > 0
        ? parsed.ownedCars.map((c) => ({
            ...c,
            upgrades: { ...createDefaultUpgrades(c.modelId), ...(c.upgrades ?? {}) },
          }))
        : fallback.ownedCars;

    return {
      ...fallback,
      ...parsed,
      character: { ...fallback.character, ...(parsed.character ?? {}) },
      ownedCars,
      transmissionMode: parsed.transmissionMode ?? fallback.transmissionMode,
      musicEnabled: parsed.musicEnabled ?? fallback.musicEnabled,
      musicStation: parsed.musicStation ?? fallback.musicStation,
      bassBoost: parsed.bassBoost ?? fallback.bassBoost,
      sfxEnabled: parsed.sfxEnabled ?? fallback.sfxEnabled,
    };
  } catch {
    return createInitialSaveData();
  }
}

type ActiveModal =
  | null
  | 'garage'
  | 'dealership'
  | 'character'
  | 'quests'
  | 'pause'
  | 'phone'
  | 'restaurant'
  | 'fuel';

const INITIAL_HUD: HudSnapshot = {
  mode: 'driving',
  speedKmh: 0,
  rpm: 900,
  gear: 1,
  transmissionMode: 'auto',
  revLimiter: false,
  nitro: 100,
  fuel: 92,
  outOfFuel: false,
  jerryCans: 1,
  isDrifting: false,
  driftAngleDeg: 0,
  driftComboScore: 0,
  driftMultiplier: 1,
  headlightsOn: true,
  weather: 'sunny_morning',
  cameraMode: 'chase',
  walkingCameraMode: 'third_person',
  playerX: -3,
  playerY: 0,
  playerZ: 18,
  playerYaw: Math.PI,
  carX: 0,
  carZ: 18,
  carYaw: Math.PI,
  cityName: 'Veridia City',
  districtName: 'Downtown Financial Core',
  nearestInteractable: null,
  canEnterCar: false,
  activeQuest: null,
  radarBlips: [],
  toastMessage: null,
  stamina: 100,
  playerHealth: 100,
  hunger: 92,
  thirst: 88,
  playerHurtFlash: false,
  arrestProgress: 0,
  detachedPartsCount: 0,
  isPeekingRoof: false,
  onRooftop: false,
  inGameClock: '08:45 AM',
  inGameDay: 1,
  wantedStars: 0,
  wantedEvadePct: 0,
  insideBuilding: null,
  npcDialogue: null,
  isAirborne: false,
  vehicleHealth: 100,
  activeWeapon: 'unarmed',
  canHijackLabel: null,
  isDrivingStolen: false,
  activeCarLabel: 'BMW M5 CS',
  currentStation: 'bass_phonk',
  bassBoost: true,
  activeTransport: 'car',
  companionActive: true,
  companionName: 'Maya Lin',
  isBrokenDown: false,
  hoodOpen: false,
  trunkOpen: false,
  canRepairAtHood: false,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const [saveData, setSaveData] = useState<PlayerSaveData>(() => loadSaveData());
  const [started, setStarted] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [webglError, setWebglError] = useState(false);

  const [messages, setMessages] = useState<PhoneMessage[]>(INITIAL_PHONE_MESSAGES);
  const [transactions, setTransactions] = useState<BankTransaction[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [lastDailyBonusDay, setLastDailyBonusDay] = useState<number>(0);

  const hudClockRef = useRef<string>(INITIAL_HUD.inGameClock);
  hudClockRef.current = hud.inGameClock;

  // Persist save data to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch {
      // ignore storage quota errors
    }
  }, [saveData]);

  // Ref-bridged callbacks so WebGL engine mounts once and never tears down
  const handleEarnMoney = useCallback((amount: number, reason = 'City Activity') => {
    setSaveData((prev) => ({
      ...prev,
      money: Math.max(0, prev.money + amount),
    }));
    if (amount !== 0) {
      setTransactions((prev) => [
        {
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: reason,
          amount,
          timeLabel: hudClockRef.current,
        },
        ...prev.slice(0, 14),
      ]);
    }
  }, []);

  const handleQuestComplete = useCallback((quest: QuestDefinition) => {
    setSaveData((prev) => ({
      ...prev,
      completedQuestIds: prev.completedQuestIds.includes(quest.id)
        ? prev.completedQuestIds
        : [...prev.completedQuestIds, quest.id],
    }));
  }, []);

  const handleRecordStats = useCallback((driftScore: number, topSpeed: number, distKm: number) => {
    setSaveData((prev) => {
      if (
        driftScore <= prev.bestDriftScore &&
        topSpeed <= prev.topSpeedReached &&
        distKm <= 0
      ) {
        return prev;
      }
      return {
        ...prev,
        bestDriftScore: Math.max(prev.bestDriftScore, driftScore),
        topSpeedReached: Math.max(prev.topSpeedReached, topSpeed),
        totalDistanceKm: +(prev.totalDistanceKm + distKm).toFixed(2),
      };
    });
  }, []);

  const handleInteract = useCallback((item: WorldInteractable) => {
    if (item.kind === 'garage') {
      setActiveModal('garage');
    } else if (item.kind === 'dealership') {
      setActiveModal('dealership');
    } else if (item.kind === 'tailor') {
      setActiveModal('character');
    } else if (item.kind === 'quest_board') {
      setActiveModal('quests');
    } else if (item.kind === 'kiosk') {
      engineRef.current?.refillKioskBoost();
      handleEarnMoney(250, 'Coffee Kiosk Bonus');
    } else if (item.kind === 'bench') {
      engineRef.current?.showToast('Watching traffic & pedestrians across Veridia Plaza...');
    } else if (item.kind === 'briefcase') {
      setSaveData((prev) => ({
        ...prev,
        collectedBriefcaseIds: prev.collectedBriefcaseIds.includes(item.id)
          ? prev.collectedBriefcaseIds
          : [...prev.collectedBriefcaseIds, item.id],
      }));
    }
  }, [handleEarnMoney]);

  const handleOpenModalFromEngine = useCallback(
    (modal: 'garage' | 'dealership' | 'character' | 'restaurant' | 'fuel') => {
      setActiveModal(modal);
    },
    [],
  );

  const handleTogglePhone = useCallback(() => {
    setActiveModal((cur) => (cur === 'phone' ? null : 'phone'));
  }, []);

  const handlePhoneNotification = useCallback((sender: string, role: string, text: string) => {
    setMessages((prev) => [
      {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        role,
        text,
        timeLabel: hudClockRef.current,
        unread: true,
      },
      ...prev.slice(0, 18),
    ]);
  }, []);

  const handleStationChangeFromEngine = useCallback((station: MusicStationId) => {
    setSaveData((prev) => ({ ...prev, musicStation: station }));
  }, []);

  const callbacksRef = useRef({
    handleEarnMoney,
    handleQuestComplete,
    handleRecordStats,
    handleInteract,
    handleOpenModalFromEngine,
    handleStationChangeFromEngine,
    handleTogglePhone,
    handlePhoneNotification,
  });
  callbacksRef.current = {
    handleEarnMoney,
    handleQuestComplete,
    handleRecordStats,
    handleInteract,
    handleOpenModalFromEngine,
    handleStationChangeFromEngine,
    handleTogglePhone,
    handlePhoneNotification,
  };

  // Mount Three.js engine once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialSave = loadSaveData();
    const sound = new SoundEngine();
    sound.setMusicEnabled(initialSave.musicEnabled);
    sound.setMusicStation(initialSave.musicStation);
    sound.setBassBoost(initialSave.bassBoost);
    sound.setSfxEnabled(initialSave.sfxEnabled);
    soundRef.current = sound;

    const activeCar =
      initialSave.ownedCars.find((c) => c.instanceId === initialSave.activeCarInstanceId) ??
      initialSave.ownedCars[0];

    try {
      const engine = new GameEngine(
        container,
        activeCar.modelId,
        activeCar.upgrades,
        initialSave.character,
        initialSave.weather,
        initialSave.collectedBriefcaseIds,
        {
          onHudUpdate: (snapshot) => setHud(snapshot),
          onEarnMoney: (amt, reason) => callbacksRef.current.handleEarnMoney(amt, reason),
          onInteract: (item) => callbacksRef.current.handleInteract(item),
          onQuestComplete: (q) => callbacksRef.current.handleQuestComplete(q),
          onQuestFail: () => {},
          onRecordStats: (d, s, km) => callbacksRef.current.handleRecordStats(d, s, km),
          onPauseRequest: () => {
            setActiveModal((cur) => (cur ? null : 'pause'));
          },
          onOpenModal: (m) => callbacksRef.current.handleOpenModalFromEngine(m),
          onMusicStationChange: (st) => callbacksRef.current.handleStationChangeFromEngine(st),
          onTogglePhone: () => callbacksRef.current.handleTogglePhone(),
          onPhoneNotification: (s, r, t) => callbacksRef.current.handlePhoneNotification(s, r, t),
        },
        sound,
      );
      engine.setTransmissionMode(initialSave.transmissionMode);
      engine.setMusicStation(initialSave.musicStation);
      engine.setBassBoost(initialSave.bassBoost);
      engineRef.current = engine;

      return () => {
        engine.dispose();
        sound.dispose();
        engineRef.current = null;
        soundRef.current = null;
      };
    } catch {
      setWebglError(true);
      sound.dispose();
      return undefined;
    }
  }, []);

  // Sync playing / modal pause state with engine
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPlaying(started);
    engine.setPaused(activeModal !== null);
  }, [started, activeModal]);

  // Enter key on TitleScreen starts game
  useEffect(() => {
    if (started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'SELECT') {
        soundRef.current?.unlock();
        setStarted(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started]);

  const activeCar =
    saveData.ownedCars.find((c) => c.instanceId === saveData.activeCarInstanceId) ??
    saveData.ownedCars[0];

  const handleToggleMusic = () => {
    soundRef.current?.unlock();
    const next = !saveData.musicEnabled;
    setSaveData((prev) => ({ ...prev, musicEnabled: next }));
    soundRef.current?.setMusicEnabled(next);
    engineRef.current?.showToast(next ? 'Radio Music: ON' : 'Radio Music: OFF');
  };

  const handleStationChange = (station: MusicStationId) => {
    soundRef.current?.unlock();
    setSaveData((prev) => ({ ...prev, musicStation: station }));
    engineRef.current?.setMusicStation(station);
    engineRef.current?.showToast(`Radio: ${MUSIC_STATIONS[station].label}`);
  };

  const handleCycleStation = () => {
    soundRef.current?.unlock();
    const next = engineRef.current?.cycleMusicStation();
    if (next) setSaveData((prev) => ({ ...prev, musicStation: next }));
  };

  const handleToggleBassBoost = () => {
    soundRef.current?.unlock();
    const next = !saveData.bassBoost;
    setSaveData((prev) => ({ ...prev, bassBoost: next }));
    engineRef.current?.setBassBoost(next);
    engineRef.current?.showToast(`Bass Boost: ${next ? 'ON (+11dB Sub)' : 'OFF'}`);
  };

  const handleToggleSfx = () => {
    soundRef.current?.unlock();
    const next = !saveData.sfxEnabled;
    setSaveData((prev) => ({ ...prev, sfxEnabled: next }));
    soundRef.current?.setSfxEnabled(next);
    engineRef.current?.showToast(next ? 'Engine & SFX: ON' : 'Engine & SFX: OFF');
  };

  const handleTransmissionChange = (mode: TransmissionMode) => {
    setSaveData((prev) => ({ ...prev, transmissionMode: mode }));
    engineRef.current?.setTransmissionMode(mode);
  };

  const handleToggleTransmission = () => {
    if (!engineRef.current) return;
    const next = engineRef.current.toggleTransmissionMode();
    setSaveData((prev) => ({ ...prev, transmissionMode: next }));
  };

  const handleWeatherChange = (w: WeatherType) => {
    setSaveData((prev) => ({ ...prev, weather: w }));
    engineRef.current?.setWeather(w);
  };

  const handleCycleWeather = () => {
    if (!engineRef.current) return;
    const next = engineRef.current.cycleWeather();
    setSaveData((prev) => ({ ...prev, weather: next }));
  };

  const handleSelectCar = (instanceId: string) => {
    const car = saveData.ownedCars.find((c) => c.instanceId === instanceId);
    if (!car) return;
    setSaveData((prev) => ({ ...prev, activeCarInstanceId: instanceId }));
    engineRef.current?.updateVehicle(car.modelId, car.upgrades);
    engineRef.current?.showToast(`Active Vehicle: ${CAR_CATALOG[car.modelId].name}`);
  };

  const handleBuyCar = (modelId: CarModelId) => {
    const spec = CAR_CATALOG[modelId];
    if (saveData.money < spec.price) return;
    const newCar: OwnedCar = {
      instanceId: `${modelId}-${Date.now()}`,
      modelId,
      upgrades: createDefaultUpgrades(modelId),
      mileageKm: 0,
    };
    handleEarnMoney(-spec.price, `Bought ${spec.name}`);
    setSaveData((prev) => ({
      ...prev,
      ownedCars: [...prev.ownedCars, newCar],
      activeCarInstanceId: newCar.instanceId,
    }));
    engineRef.current?.updateVehicle(newCar.modelId, newCar.upgrades);
    soundRef.current?.playRewardChime();
    engineRef.current?.showToast(`Purchased ${spec.name}!`);
  };

  const handleSellCar = (instanceId: string) => {
    if (saveData.ownedCars.length <= 1) return;
    const target = saveData.ownedCars.find((c) => c.instanceId === instanceId);
    if (!target) return;
    const { resaleValue } = computeCarStats(target.modelId, target.upgrades);
    const remaining = saveData.ownedCars.filter((c) => c.instanceId !== instanceId);
    const nextActive =
      saveData.activeCarInstanceId === instanceId
        ? remaining[0]
        : remaining.find((c) => c.instanceId === saveData.activeCarInstanceId) ?? remaining[0];

    handleEarnMoney(resaleValue, `Sold ${CAR_CATALOG[target.modelId].name}`);
    setSaveData((prev) => ({
      ...prev,
      ownedCars: remaining,
      activeCarInstanceId: nextActive.instanceId,
    }));
    engineRef.current?.updateVehicle(nextActive.modelId, nextActive.upgrades);
    soundRef.current?.playRewardChime();
    engineRef.current?.showToast(
      `Sold ${CAR_CATALOG[target.modelId].name} for $${resaleValue.toLocaleString()}`,
    );
  };

  const handleUpgradeCar = (instanceId: string, nextUpgrades: CarUpgrades, cost: number) => {
    if (saveData.money < cost) return;
    if (cost > 0) {
      handleEarnMoney(-cost, 'Garage Modification');
    }
    setSaveData((prev) => ({
      ...prev,
      ownedCars: prev.ownedCars.map((c) =>
        c.instanceId === instanceId ? { ...c, upgrades: nextUpgrades } : c,
      ),
    }));
    if (instanceId === saveData.activeCarInstanceId) {
      engineRef.current?.updateVehicle(activeCar.modelId, nextUpgrades);
    }
    if (cost > 0) {
      soundRef.current?.playRewardChime();
    }
  };

  const handleUpdateCharacter = (updated: CharacterConfig) => {
    const cleanName = updated.name.length > 0 ? updated : { ...updated, name: 'Driver' };
    setSaveData((prev) => ({ ...prev, character: cleanName }));
    engineRef.current?.updateCharacter(cleanName);
  };

  const handleResetSave = () => {
    const fresh = createInitialSaveData();
    setSaveData(fresh);
    const car = fresh.ownedCars[0];
    engineRef.current?.updateVehicle(car.modelId, car.upgrades);
    engineRef.current?.updateCharacter(fresh.character);
    engineRef.current?.setWeather(fresh.weather);
    engineRef.current?.setTransmissionMode(fresh.transmissionMode);
    engineRef.current?.setMusicStation(fresh.musicStation);
    engineRef.current?.setBassBoost(fresh.bassBoost);
    soundRef.current?.setMusicEnabled(fresh.musicEnabled);
    soundRef.current?.setSfxEnabled(fresh.sfxEnabled);
    engineRef.current?.syncCollectedBriefcases([]);
    engineRef.current?.cancelQuest();
    setMessages(INITIAL_PHONE_MESSAGES);
    setTransactions([]);
    setPhotos([]);
    setLastDailyBonusDay(0);
    setActiveModal(null);
  };

  const handleShowcaseFocus = useCallback((active: boolean, focus: ShowcaseFocus) => {
    engineRef.current?.setShowcaseMode(active, focus);
  }, []);

  const handleBuyFood = (item: FoodMenuItem) => {
    if (saveData.money < item.price) return;
    engineRef.current?.buyFoodOrDrink(
      item.name,
      item.price,
      item.hungerRestore,
      item.thirstRestore,
      item.healthRestore,
      item.staminaRestore,
      item.category === 'drink',
    );
  };

  const unreadMessagesCount = messages.filter((m) => m.unread).length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07090e]">
      {/* Isolated 3D WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090e] p-6 text-center">
          <div className="max-w-md bg-[#0d121c] border border-white/15 rounded-xl p-6">
            <h1 className="text-xl font-display font-bold text-white">WebGL Unavailable</h1>
            <p className="text-sm text-slate-400 mt-2">
              Please enable hardware acceleration or use a modern WebGL2-capable browser to play Walk Through The World.
            </p>
          </div>
        </div>
      )}

      {!started && !webglError && (
        <TitleScreen
          characterName={saveData.character.name}
          onNameChange={(name) =>
            setSaveData((prev) => ({
              ...prev,
              character: { ...prev.character, name },
            }))
          }
          weather={saveData.weather}
          onWeatherChange={handleWeatherChange}
          musicEnabled={saveData.musicEnabled}
          musicStation={saveData.musicStation}
          bassBoost={saveData.bassBoost}
          onToggleMusic={handleToggleMusic}
          onStationChange={handleStationChange}
          onToggleBassBoost={handleToggleBassBoost}
          sfxEnabled={saveData.sfxEnabled}
          onToggleSfx={handleToggleSfx}
          onStart={() => {
            soundRef.current?.unlock();
            if (!saveData.character.name.trim()) {
              handleUpdateCharacter({ ...saveData.character, name: 'Alex Mercer' });
            } else {
              engineRef.current?.updateCharacter(saveData.character);
            }
            setStarted(true);
          }}
        />
      )}

      {started && (activeModal === null || activeModal === 'phone') && (
        <GameHUD
          hud={hud}
          money={saveData.money}
          characterName={saveData.character.name || 'Alex Mercer'}
          musicEnabled={saveData.musicEnabled}
          sfxEnabled={saveData.sfxEnabled}
          unreadMessages={unreadMessagesCount}
          onToggleExitCar={() => engineRef.current?.toggleExitOrEnterCar()}
          onRecallCar={() => engineRef.current?.recallCarNearby()}
          onOpenGarage={() => setActiveModal('garage')}
          onOpenDealership={() => setActiveModal('dealership')}
          onOpenCharacter={() => setActiveModal('character')}
          onOpenQuests={() => setActiveModal('quests')}
          onOpenPhone={() => setActiveModal((cur) => (cur === 'phone' ? null : 'phone'))}
          onCancelQuest={() => engineRef.current?.cancelQuest()}
          onCycleWeather={handleCycleWeather}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onCycleWalkingCamera={() => engineRef.current?.cycleWalkingCamera()}
          onCycleInsideAngle={() => engineRef.current?.cycleInsideAngle()}
          onSelectCamera={(mode) => engineRef.current?.setCameraMode(mode)}
          onToggleInsideCar={() => engineRef.current?.toggleInsideCar()}
          onToggleTransmission={handleToggleTransmission}
          onShiftUp={() => engineRef.current?.shiftUp()}
          onShiftDown={() => engineRef.current?.shiftDown()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onToggleHood={() => engineRef.current?.toggleHood()}
          onToggleTrunk={() => engineRef.current?.toggleTrunk()}
          onCallMechanic={() => engineRef.current?.callMechanic()}
          onUseJerryCan={() => engineRef.current?.useJerryCan()}
          onTriggerExhaustBlast={() => engineRef.current?.triggerExhaustFireBlast(1.1)}
          onToggleRoofPeek={() => engineRef.current?.toggleRoofPeek()}
          onToggleMusic={handleToggleMusic}
          onCycleStation={handleCycleStation}
          onToggleBassBoost={handleToggleBassBoost}
          onToggleSfx={handleToggleSfx}
          onToggleCompanion={() => engineRef.current?.toggleCompanion()}
          onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
          onFireWeapon={() => engineRef.current?.fireActiveWeapon()}
          onPause={() => setActiveModal('pause')}
          onTriggerInteract={() => engineRef.current?.triggerNearestInteractable()}
        />
      )}

      {activeModal === 'phone' && (
        <PhoneModal
          hud={hud}
          money={saveData.money}
          messages={messages}
          transactions={transactions}
          photos={photos}
          dailyBonusClaimedToday={lastDailyBonusDay === hud.inGameDay}
          musicEnabled={saveData.musicEnabled}
          onClaimDailyBonus={() => {
            if (lastDailyBonusDay === hud.inGameDay) return;
            setLastDailyBonusDay(hud.inGameDay);
            handleEarnMoney(500, `Day ${hud.inGameDay} Direct Deposit`);
            soundRef.current?.playRewardChime();
            engineRef.current?.showToast(`Claimed Day ${hud.inGameDay} Direct Deposit (+$500)!`);
          }}
          onMarkMessagesRead={() => {
            setMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
          }}
          onSendQuickReply={(sender, replyText) => {
            handlePhoneNotification('You -> ' + sender, 'Sent SMS', replyText);
            engineRef.current?.showToast(`Texted ${sender}`);
          }}
          onDeliveryOrder={(order) => engineRef.current?.deliverOrderFromPhone(order)}
          onCallMechanic={() => engineRef.current?.callMechanic()}
          onToggleCompanion={() => engineRef.current?.toggleCompanion()}
          onSetWaypoint={(x, z, label) => {
            engineRef.current?.setWaypoint(x, z, label);
            setActiveModal(null);
          }}
          onStationChange={handleStationChange}
          onToggleMusic={handleToggleMusic}
          onToggleBassBoost={handleToggleBassBoost}
          onCapturePhoto={() => {
            const url = engineRef.current?.captureViewportPhoto();
            if (url) setPhotos((prev) => [url, ...prev.slice(0, 9)]);
          }}
          onDeletePhoto={(idx) => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
          onAdvanceTime={(h) => engineRef.current?.advanceTimeHours(h)}
          onCycleWeather={handleCycleWeather}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'restaurant' || activeModal === 'fuel') && (
        <ServiceModal
          mode={activeModal}
          money={saveData.money}
          hud={hud}
          onBuyFood={handleBuyFood}
          onRefuelFull={(cost) => engineRef.current?.refuelAtStation(cost)}
          onBuyJerryCan={() => engineRef.current?.buyJerryCan()}
          onUseJerryCan={() => engineRef.current?.useJerryCan()}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'garage' || activeModal === 'dealership') && (
        <GarageModal
          initialTab={activeModal}
          money={saveData.money}
          ownedCars={saveData.ownedCars}
          activeCarInstanceId={saveData.activeCarInstanceId}
          onSelectCar={handleSelectCar}
          onBuyCar={handleBuyCar}
          onSellCar={handleSellCar}
          onUpgradeCar={handleUpgradeCar}
          onSetShowcaseFocus={handleShowcaseFocus}
          onTestExhaustBlast={() => {
            soundRef.current?.unlock();
            engineRef.current?.triggerExhaustFireBlast(1.25);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'character' && (
        <CharacterModal
          character={saveData.character}
          onUpdate={handleUpdateCharacter}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'quests' && (
        <QuestsModal
          activeQuest={hud.activeQuest}
          completedQuestIds={saveData.completedQuestIds}
          onStartQuest={(id) => engineRef.current?.startQuest(id)}
          onCancelQuest={() => engineRef.current?.cancelQuest()}
          onSetWaypoint={(x, z, label) => engineRef.current?.setWaypoint(x, z, label)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pause' && (
        <PauseModal
          saveData={saveData}
          onToggleMusic={handleToggleMusic}
          onStationChange={handleStationChange}
          onToggleBassBoost={handleToggleBassBoost}
          onToggleSfx={handleToggleSfx}
          onTransmissionChange={handleTransmissionChange}
          onWeatherChange={handleWeatherChange}
          onResetSave={handleResetSave}
          onResume={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
