import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ClipboardList,
  Crosshair,
  Flame,
  Gamepad2,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ToolIcon } from './components/ToolIcons';
import { FireSafetyEngine } from './game/engine';
import {
  FeedbackToast,
  HudSnapshot,
  LEVELS,
  LevelId,
  ToolId,
  TOOLS,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  levelId: 1,
  score: 0,
  resolvedCount: 0,
  totalHazards: 12,
  currentRoom: 'Phòng khách',
  selectedTool: 'hand',
  aimTarget: null,
  isHoldingAction: false,
  isPointerLocked: false,
  levelCompleted: false,
  allCompleted: false,
  hazardChecklist: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FireSafetyEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [hasStarted, setHasStarted] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<FeedbackToast | null>(null);
  const [dangerFlash, setDangerFlash] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglLost, setWebglLost] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    if (isTouch) {
      setShowTouchPad(true);
    }
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new FireSafetyEngine(mount, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onToast: (nextToast) => {
        setToast(nextToast);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setToast(null);
        }, nextToast.type === 'danger' ? 4600 : 3400);
      },
      onDangerFlash: () => {
        setDangerFlash(true);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => {
          setDangerFlash(false);
        }, 520);
      },
      onWebglLost: () => {
        setWebglLost(true);
      },
    });

    engineRef.current = engine;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartGame = useCallback(() => {
    setHasStarted(true);
    engineRef.current?.startPlaying(true);
  }, []);

  const handleSelectTool = useCallback((tool: ToolId) => {
    engineRef.current?.selectTool(tool);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleSwitchLevel = useCallback((levelId: LevelId, resetScore = false) => {
    setShowChecklist(false);
    setToast(null);
    engineRef.current?.loadLevel(levelId, resetScore);
    if (hasStarted) {
      engineRef.current?.startPlaying(false);
    }
  }, [hasStarted]);

  const handleNextLevel = useCallback(() => {
    const nextId: LevelId = hud.levelId === 1 ? 2 : hud.levelId === 2 ? 3 : 1;
    const resetScore = hud.levelId === 3;
    handleSwitchLevel(nextId, resetScore);
    engineRef.current?.startPlaying(true);
  }, [hud.levelId, handleSwitchLevel]);

  const activeToolSpec =
    TOOLS.find((t) => t.id === hud.selectedTool) ?? TOOLS[0];
  const levelInfo = LEVELS[hud.levelId];

  const aimTarget = hud.aimTarget;
  const progressPct = aimTarget ? Math.round(aimTarget.progress * 100) : 0;

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-950 text-stone-100">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full z-0"
      />

      {/* Danger Flare-up Red Vignette Flash */}
      <div
        className={`pointer-events-none fixed inset-0 z-10 transition-opacity duration-200 ${
          dangerFlash ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          boxShadow: 'inset 0 0 110px 36px rgba(220, 38, 38, 0.72)',
        }}
      />

      {/* Compact Top Header Bar */}
      <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-4 px-4 py-2.5 bg-stone-950/92 border-b border-stone-800">
        {/* Zone 1: Brand Title & Current Room */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Flame className="w-5 h-5 text-orange-500 shrink-0" />
            <span className="font-display text-lg font-bold tracking-wide text-stone-100">
              FIRE SAFETY GAME
            </span>
          </div>
          <span className="hidden lg:inline text-stone-600" aria-hidden="true">
            ·
          </span>
          <span className="hidden lg:inline text-xs font-medium text-stone-300 truncate max-w-[190px]">
            {hud.currentRoom}
          </span>
        </div>

        {/* Zone 2: Level Switcher (Segmented Control) */}
        <nav
          aria-label="Chọn màn chơi"
          className="hidden md:flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-lg shrink-0"
        >
          {([1, 2, 3] as LevelId[]).map((lid) => {
            const active = hud.levelId === lid;
            return (
              <button
                key={lid}
                type="button"
                onClick={() => handleSwitchLevel(lid, false)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'text-stone-400 hover:text-stone-100 hover:bg-stone-800'
                }`}
              >
                {LEVELS[lid].shortTitle}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Hazards Counter, Score, Checklist & Audio */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-stone-200 whitespace-nowrap">
            <span className="text-stone-400 hidden sm:inline">Nguy cơ:</span>
            <span className="font-mono-num font-bold text-orange-400">
              {hud.resolvedCount}/{hud.totalHazards}
            </span>
            <span className="text-stone-600" aria-hidden="true">
              /
            </span>
            <span className="font-mono-num font-bold text-emerald-400">
              {hud.score} điểm
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowChecklist((v) => !v)}
            title="Danh sách nguy cơ trong màn"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-200 bg-stone-900 hover:bg-stone-800 border border-stone-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-orange-400" />
            <span className="hidden sm:inline">Nhiệm vụ</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTouchPad((v) => !v)}
            title="Bật/tắt phím di chuyển trên màn hình"
            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
              showTouchPad
                ? 'bg-orange-600/20 border-orange-500 text-orange-300'
                : 'bg-stone-900 border-stone-700 text-stone-300 hover:bg-stone-800'
            }`}
            aria-label="Điều khiển cảm ứng"
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="p-1.5 bg-stone-900 hover:bg-stone-800 border border-stone-700 rounded-md text-stone-200 transition-colors cursor-pointer"
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-stone-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
        </div>
      </header>

      {/* Top-Center Feedback Toast */}
      {toast && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-30 w-[min(560px,92vw)]">
          <div
            className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg ${
              toast.type === 'danger'
                ? 'bg-red-950/95 border-red-500 text-red-100'
                : toast.type === 'warning'
                  ? 'bg-amber-950/95 border-amber-500 text-amber-100'
                  : 'bg-emerald-950/95 border-emerald-500 text-emerald-100'
            }`}
          >
            {toast.type === 'danger' || toast.type === 'warning' ? (
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold leading-snug">{toast.title}</div>
              <p className="text-xs leading-relaxed opacity-90 mt-0.5">
                {toast.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Center Crosshair & Contextual Hazard Prompt */}
      {hasStarted && !hud.levelCompleted && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
          <div className="relative flex flex-col items-center">
            {/* Crosshair reticle */}
            <div
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform duration-150 ${
                aimTarget && aimTarget.inRange
                  ? 'border-orange-400 scale-125'
                  : aimTarget
                    ? 'border-amber-300/75 scale-110'
                    : 'border-white/70 scale-100'
              }`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  aimTarget && aimTarget.inRange ? 'bg-orange-400' : 'bg-white'
                }`}
              />
            </div>

            {/* Aimed Hazard Interaction Card directly below Crosshair */}
            {aimTarget && !aimTarget.resolved && (
              <div className="mt-4 w-[min(360px,86vw)] px-4 py-2.5 rounded-lg bg-stone-950/90 border border-stone-700 text-center shadow-lg">
                <div className="text-[11px] font-medium text-orange-400">
                  {aimTarget.roomName} · {aimTarget.distance.toFixed(1)}m
                </div>
                <div className="text-sm font-bold text-stone-50 mt-0.5">
                  {aimTarget.name}
                </div>
                <div className="text-xs text-stone-300 mt-1">
                  {aimTarget.inRange ? (
                    <>
                      <span className="font-semibold text-amber-300">
                        [Giữ chuột trái / Space]
                      </span>{' '}
                      {aimTarget.actionHint}
                    </>
                  ) : (
                    <span className="text-stone-400">
                      Tiến lại gần hơn để thực hiện thao tác
                    </span>
                  )}
                </div>

                {/* Progress bar when acting */}
                {(aimTarget.progress > 0.01 || hud.isHoldingAction) &&
                  aimTarget.inRange && (
                    <div className="mt-2.5">
                      <div className="h-2 w-full bg-stone-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-75"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <div className="font-mono-num text-[11px] text-emerald-300 mt-1">
                        Đang xử lý... {progressPct}%
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Pointer-Lock Helper (when playing unlocked) */}
      {hasStarted && !hud.levelCompleted && !hud.isPointerLocked && (
        <div className="fixed top-14 right-4 z-20 flex items-center gap-2">
          <button
            type="button"
            onClick={() => engineRef.current?.tryRequestPointerLock()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-200 bg-stone-900/92 hover:bg-stone-800 border border-stone-700 rounded-md cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5 text-orange-400" />
            <span>Khóa chuột FPS</span>
          </button>
        </div>
      )}

      {/* Optional On-Screen Touch / Accessibility Controls (Bottom-Left) */}
      {hasStarted && !hud.levelCompleted && showTouchPad && (
        <div className="fixed bottom-28 left-4 z-20 flex items-end gap-3">
          <div className="grid grid-cols-3 gap-1.5 p-2 bg-stone-950/90 border border-stone-800 rounded-xl">
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualMove(0, 1)}
              onPointerUp={() => engineRef.current?.setVirtualMove(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualMove(0, 0)}
              className="w-11 h-11 flex items-center justify-center rounded-lg bg-stone-800 active:bg-orange-600 text-stone-100"
              aria-label="Đi tới"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualMove(-1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualMove(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualMove(0, 0)}
              className="w-11 h-11 flex items-center justify-center rounded-lg bg-stone-800 active:bg-orange-600 text-stone-100"
              aria-label="Sang trái"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualMove(0, -1)}
              onPointerUp={() => engineRef.current?.setVirtualMove(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualMove(0, 0)}
              className="w-11 h-11 flex items-center justify-center rounded-lg bg-stone-800 active:bg-orange-600 text-stone-100"
              aria-label="Đi lùi"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
            <button
              type="button"
              onPointerDown={() => engineRef.current?.setVirtualMove(1, 0)}
              onPointerUp={() => engineRef.current?.setVirtualMove(0, 0)}
              onPointerLeave={() => engineRef.current?.setVirtualMove(0, 0)}
              className="w-11 h-11 flex items-center justify-center rounded-lg bg-stone-800 active:bg-orange-600 text-stone-100"
              aria-label="Sang phải"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onPointerDown={() => engineRef.current?.setTouchHoldAction(true)}
            onPointerUp={() => engineRef.current?.setTouchHoldAction(false)}
            onPointerLeave={() => engineRef.current?.setTouchHoldAction(false)}
            className="h-12 px-4 rounded-xl bg-orange-600 active:bg-orange-500 text-white text-xs font-bold border border-orange-400 whitespace-nowrap"
          >
            Giữ để xử lý
          </button>
        </div>
      )}

      {/* Unified Collapsible Bottom Tool Dock (Keys 1-7) */}
      {hasStarted && !hud.levelCompleted && (
        <div
          className={`fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[84px]' : 'translate-y-0'
          }`}
          style={{ maxWidth: 'min(920px, 96vw)' }}
        >
          {/* Active Tool Usage Line + Collapse Toggle */}
          <div className="flex items-center gap-3 mb-1.5 px-3 py-1 rounded-md bg-stone-950/90 border border-stone-800 text-xs text-stone-300">
            <span className="font-semibold text-stone-100 whitespace-nowrap">
              [{activeToolSpec.keyNum}] {activeToolSpec.name}
            </span>
            <span className="hidden sm:inline text-stone-600" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-stone-300 truncate max-w-[380px]">
              {activeToolSpec.usage}
            </span>
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="ml-1 text-[11px] font-medium text-stone-400 hover:text-stone-100 whitespace-nowrap cursor-pointer"
            >
              {dockCollapsed ? '▴ Hiện công cụ' : '▾ Ẩn'}
            </button>
          </div>

          {/* 7-Tool Horizontal Bar */}
          <div className="flex items-center gap-1.5 p-1.5 bg-stone-950/94 border border-stone-800 rounded-xl shadow-xl overflow-x-auto max-w-full">
            {TOOLS.map((tool) => {
              const selected = hud.selectedTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleSelectTool(tool.id)}
                  className={`relative flex flex-col items-center justify-center min-w-[76px] sm:min-w-[96px] px-2 py-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                    selected
                      ? 'bg-orange-600/25 border-orange-500 text-white'
                      : 'bg-stone-900/90 border-stone-800 text-stone-300 hover:bg-stone-800 hover:text-white'
                  }`}
                >
                  <span className="font-mono-num absolute top-1 left-1.5 text-[10px] font-bold text-stone-400">
                    {tool.keyNum}
                  </span>
                  <div
                    className="mt-1 mb-1"
                    style={{ color: selected ? '#fb923c' : tool.accentHex }}
                  >
                    <ToolIcon id={tool.id} className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold leading-tight whitespace-nowrap">
                    {tool.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Checklist Modal (On-Demand — Never Obstructs Viewport During Play) */}
      {showChecklist && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-lg bg-stone-950 border border-stone-700 rounded-xl p-5 shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-800">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-100">
                  {levelInfo.title}
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  Đã xử lý {hud.resolvedCount}/{hud.totalHazards} nguy cơ cháy nổ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowChecklist(false)}
                className="p-1.5 rounded-md bg-stone-900 hover:bg-stone-800 text-stone-300 cursor-pointer"
                aria-label="Đóng danh sách"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 max-h-[55vh] overflow-y-auto divide-y divide-stone-800/80">
              {hud.hazardChecklist.map((item, idx) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-start justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div
                      className={`font-medium ${
                        item.resolved
                          ? 'line-through text-stone-500'
                          : 'text-stone-100'
                      }`}
                    >
                      {idx + 1}. {item.name}
                    </div>
                    <div className="text-xs text-stone-400 mt-0.5">
                      Khu vực: {item.roomName}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                      item.resolved ? 'text-emerald-400' : 'text-orange-400'
                    }`}
                  >
                    {item.resolved ? 'An toàn' : 'Chưa xử lý'}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-stone-800 flex items-center justify-between gap-3">
              <div className="flex md:hidden items-center gap-1">
                {([1, 2, 3] as LevelId[]).map((lid) => (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => handleSwitchLevel(lid, false)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded cursor-pointer ${
                      hud.levelId === lid
                        ? 'bg-orange-600 text-white'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Màn {lid}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowChecklist(false)}
                className="ml-auto px-4 py-2 text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white rounded-lg cursor-pointer"
              >
                Tiếp tục kiểm tra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Initial Start Screen Overlay (Over Live 3D Vietnamese Apartment) */}
      {!hasStarted && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/76 p-4">
          <div className="w-full max-w-2xl bg-stone-950/96 border border-stone-700 rounded-2xl p-6 sm:p-8 shadow-2xl">
            <div className="text-xs font-semibold text-orange-400 tracking-wide">
              MÔ PHỎNG 3D GÓC NHÌN THỨ NHẤT · GIÁO DỤC AN TOÀN PCCC
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-stone-50 mt-2 leading-tight [text-wrap:balance]">
              FIRE SAFETY GAME – THỬ THÁCH AN TOÀN PCCC
            </h1>
            <p className="text-sm sm:text-base text-stone-300 mt-2">
              Nhận diện nguy cơ – Chủ động phòng ngừa – Ứng phó an toàn
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-stone-800 text-xs text-stone-300">
              <div>
                <div className="font-semibold text-stone-100 mb-1">
                  1. Di chuyển tự do
                </div>
                <p className="leading-relaxed text-stone-400">
                  Dùng phím <span className="text-stone-200 font-semibold">W A S D</span> / mũi tên hoặc{' '}
                  <span className="text-stone-200 font-semibold">click lên sàn</span> để bước tới. Rê chuột xoay góc nhìn 360°.
                </p>
              </div>
              <div>
                <div className="font-semibold text-stone-100 mb-1">
                  2. Chọn đúng dụng cụ (1–7)
                </div>
                <p className="leading-relaxed text-stone-400">
                  Bấm phím <span className="text-stone-200 font-semibold">1–7</span> chọn Bình CO2, Bình bột ABC, Nắp vung, Khăn ướt, Cầu dao điện hay Tay không.
                </p>
              </div>
              <div>
                <div className="font-semibold text-stone-100 mb-1">
                  3. Xử lý trực tiếp
                </div>
                <p className="leading-relaxed text-stone-400">
                  Đưa tâm ngắm vào điểm cháy nổ,{' '}
                  <span className="text-stone-200 font-semibold">giữ chuột trái</span> (hoặc Space) đến 100%. Tránh tạt nước vào dầu sôi & điện!
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-stone-400">
                3 Màn chơi: Căn hộ (12 nguy cơ) · Tầng hầm xe điện · Hành lang thoát nạn
              </div>
              <button
                type="button"
                onClick={handleStartGame}
                className="px-6 py-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                Bắt đầu làm nhiệm vụ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Complete / All Complete Overlay */}
      {hud.levelCompleted && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/80 p-4">
          <div className="w-full max-w-lg bg-stone-950 border border-emerald-600/60 rounded-2xl p-6 sm:p-7 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
            </div>
            <h2 className="font-display text-3xl font-bold text-stone-50">
              Hoàn thành {levelInfo.title}!
            </h2>
            <p className="text-sm text-stone-300 mt-2 leading-relaxed">
              Bạn đã nhận diện và xử lý an toàn toàn bộ{' '}
              <span className="font-mono-num font-bold text-emerald-400">
                {hud.totalHazards}/{hud.totalHazards}
              </span>{' '}
              nguy cơ cháy nổ. Tổng điểm hiện tại:{' '}
              <span className="font-mono-num font-bold text-orange-400">
                {hud.score} điểm
              </span>
              .
            </p>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleSwitchLevel(hud.levelId, false)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại màn này</span>
              </button>
              <button
                type="button"
                onClick={handleNextLevel}
                className="px-5 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-sm font-bold cursor-pointer"
              >
                {hud.levelId < 3
                  ? `Sang Màn ${hud.levelId + 1}: ${
                      LEVELS[(hud.levelId + 1) as LevelId].shortTitle.split(': ')[1]
                    }`
                  : 'Chơi lại từ Màn 1'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Graceful Fallback */}
      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950 p-6 text-center">
          <div className="max-w-md">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <h2 className="font-display text-2xl font-bold text-stone-100">
              Mất kết nối đồ họa 3D WebGL
            </h2>
            <p className="text-sm text-stone-400 mt-2">
              Trình duyệt vừa tạm ngắt ngữ cảnh WebGL. Hãy tải lại trang để tiếp tục trải nghiệm mô phỏng PCCC 3D.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-5 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-semibold cursor-pointer"
            >
              Tải lại trò chơi
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
