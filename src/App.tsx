import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CarModelId,
  CarUpgrades,
  CharacterConfig,
  HudSnapshot,
  OwnedCar,
  PlayerSaveData,
  QuestDefinition,
  TransmissionMode,
  WeatherType,
  WorldInteractable,
} from './types/game';
import {
  CAR_CATALOG,
  computeCarStats,
  createDefaultUpgrades,
  createInitialSaveData,
} from './data/catalog';
import { SoundEngine } from './audio/soundEngine';
import { GameEngine } from './engine/GameEngine';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { GarageModal } from './components/GarageModal';
import { CharacterModal } from './components/CharacterModal';
import { QuestsModal } from './components/QuestsModal';
import { PauseModal } from './components/PauseModal';

const SAVE_KEY = 'walk_through_the_world_save_v1';

function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const fallback = createInitialSaveData();
    return {
      ...fallback,
      ...parsed,
      character: { ...fallback.character, ...(parsed.character ?? {}) },
      ownedCars:
        Array.isArray(parsed.ownedCars) && parsed.ownedCars.length > 0
          ? parsed.ownedCars
          : fallback.ownedCars,
      transmissionMode: parsed.transmissionMode ?? fallback.transmissionMode,
      musicEnabled: parsed.musicEnabled ?? fallback.musicEnabled,
      sfxEnabled: parsed.sfxEnabled ?? fallback.sfxEnabled,
    };
  } catch {
    return createInitialSaveData();
  }
}

type ActiveModal = null | 'garage' | 'dealership' | 'character' | 'quests' | 'pause';

const INITIAL_HUD: HudSnapshot = {
  mode: 'driving',
  speedKmh: 0,
  rpm: 900,
  gear: 1,
  transmissionMode: 'auto',
  revLimiter: false,
  nitro: 100,
  isDrifting: false,
  driftAngleDeg: 0,
  driftComboScore: 0,
  driftMultiplier: 1,
  headlightsOn: true,
  weather: 'rainstorm',
  cameraMode: 'chase',
  playerX: -3,
  playerZ: 18,
  playerYaw: Math.PI,
  carX: 0,
  carZ: 18,
  carYaw: Math.PI,
  districtName: 'Downtown Financial Core',
  nearestInteractable: null,
  canEnterCar: false,
  activeQuest: null,
  radarBlips: [],
  toastMessage: null,
  stamina: 100,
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

  // Persist save data to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    } catch {
      // ignore storage quota errors
    }
  }, [saveData]);

  // Ref-bridged callbacks so WebGL engine mounts once and never tears down
  const handleEarnMoney = useCallback((amount: number) => {
    setSaveData((prev) => ({
      ...prev,
      money: prev.money + amount,
    }));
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
      setSaveData((prev) => ({ ...prev, money: prev.money + 250 }));
    } else if (item.kind === 'bench') {
      engineRef.current?.showToast('Taking in the neon rain over Central Monument Park...');
    } else if (item.kind === 'briefcase') {
      setSaveData((prev) => ({
        ...prev,
        collectedBriefcaseIds: prev.collectedBriefcaseIds.includes(item.id)
          ? prev.collectedBriefcaseIds
          : [...prev.collectedBriefcaseIds, item.id],
      }));
    }
  }, []);

  const callbacksRef = useRef({
    handleEarnMoney,
    handleQuestComplete,
    handleRecordStats,
    handleInteract,
  });
  callbacksRef.current = {
    handleEarnMoney,
    handleQuestComplete,
    handleRecordStats,
    handleInteract,
  };

  // Mount Three.js engine once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialSave = loadSaveData();
    const sound = new SoundEngine();
    sound.setMusicEnabled(initialSave.musicEnabled);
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
          onEarnMoney: (amt) => callbacksRef.current.handleEarnMoney(amt),
          onInteract: (item) => callbacksRef.current.handleInteract(item),
          onQuestComplete: (q) => callbacksRef.current.handleQuestComplete(q),
          onQuestFail: () => {},
          onRecordStats: (d, s, km) => callbacksRef.current.handleRecordStats(d, s, km),
          onPauseRequest: () => {
            setActiveModal((cur) => (cur ? null : 'pause'));
          },
        },
        sound,
      );
      engine.setTransmissionMode(initialSave.transmissionMode);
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
        setStarted(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started]);

  const activeCar =
    saveData.ownedCars.find((c) => c.instanceId === saveData.activeCarInstanceId) ??
    saveData.ownedCars[0];
  const activeCarName = CAR_CATALOG[activeCar.modelId].name;

  const handleToggleMusic = () => {
    soundRef.current?.unlock();
    const next = !saveData.musicEnabled;
    setSaveData((prev) => ({ ...prev, musicEnabled: next }));
    soundRef.current?.setMusicEnabled(next);
    engineRef.current?.showToast(next ? 'Music: ON' : 'Music: OFF');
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
    setSaveData((prev) => ({
      ...prev,
      money: prev.money - spec.price,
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

    setSaveData((prev) => ({
      ...prev,
      money: prev.money + resaleValue,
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
    setSaveData((prev) => ({
      ...prev,
      money: prev.money - cost,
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
    soundRef.current?.setMusicEnabled(fresh.musicEnabled);
    soundRef.current?.setSfxEnabled(fresh.sfxEnabled);
    engineRef.current?.syncCollectedBriefcases([]);
    engineRef.current?.cancelQuest();
    setActiveModal(null);
  };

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
          onToggleMusic={handleToggleMusic}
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

      {started && (
        <GameHUD
          hud={hud}
          money={saveData.money}
          characterName={saveData.character.name || 'Alex Mercer'}
          carName={activeCarName}
          musicEnabled={saveData.musicEnabled}
          sfxEnabled={saveData.sfxEnabled}
          onToggleExitCar={() => engineRef.current?.toggleExitOrEnterCar()}
          onRecallCar={() => engineRef.current?.recallCarNearby()}
          onOpenGarage={() => setActiveModal('garage')}
          onOpenDealership={() => setActiveModal('dealership')}
          onOpenCharacter={() => setActiveModal('character')}
          onOpenQuests={() => setActiveModal('quests')}
          onCancelQuest={() => engineRef.current?.cancelQuest()}
          onCycleWeather={handleCycleWeather}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onCycleInsideAngle={() => engineRef.current?.cycleInsideAngle()}
          onSelectCamera={(mode) => engineRef.current?.setCameraMode(mode)}
          onToggleInsideCar={() => engineRef.current?.toggleInsideCar()}
          onToggleTransmission={handleToggleTransmission}
          onShiftUp={() => engineRef.current?.shiftUp()}
          onShiftDown={() => engineRef.current?.shiftDown()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onToggleMusic={handleToggleMusic}
          onToggleSfx={handleToggleSfx}
          onPause={() => setActiveModal('pause')}
          onTriggerInteract={() => {
            if (hud.nearestInteractable) {
              if (hud.nearestInteractable.kind === 'briefcase') {
                if (hud.mode === 'driving') {
                  engineRef.current?.showToast('Exit your vehicle (F) to pick up the cash briefcase!');
                } else {
                  const reward = hud.nearestInteractable.reward ?? 2500;
                  handleEarnMoney(reward);
                  handleInteract(hud.nearestInteractable);
                  engineRef.current?.syncCollectedBriefcases([
                    ...saveData.collectedBriefcaseIds,
                    hud.nearestInteractable.id,
                  ]);
                  soundRef.current?.playRewardChime();
                  engineRef.current?.showToast(
                    `Collected ${hud.nearestInteractable.label}: +$${reward.toLocaleString()}!`,
                  );
                }
              } else {
                handleInteract(hud.nearestInteractable);
              }
            }
          }}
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
