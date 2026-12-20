import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Pause, Play, RefreshCw, SkipBack, SkipForward, Upload } from 'lucide-react';
import {
  ALL_ANIMATION_STATES,
  characterAnimationRegistry,
  computeSheetGrid,
  validateCharacterConfig,
  type AnimationStateKey,
  type AssetValidationReport,
  type CharacterAnimationConfig,
} from '../../game/registry';
import { gameEngine } from '../../game/engine';
import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function SpriteLabView() {
  const { dict } = useI18n();
  const characters = useMemo(() => characterAnimationRegistry.getAll(), []);

  const [selectedId, setSelectedId] = useState<string>(characters[0]?.id ?? 'hero_lilith_vampire');
  const [selectedState, setSelectedState] = useState<AnimationStateKey>('idle');
  const [playing, setPlaying] = useState<boolean>(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [inspectedFrame, setInspectedFrame] = useState<number>(0);

  const [activeConfig, setActiveConfig] = useState<CharacterAnimationConfig | null>(
    () => characterAnimationRegistry.get(selectedId) ?? null,
  );
  const [sheetImg, setSheetImg] = useState<HTMLImageElement | null>(null);
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [portraitOk, setPortraitOk] = useState<boolean>(true);
  const [report, setReport] = useState<AssetValidationReport | null>(null);
  const [statusNote, setStatusNote] = useState<string>('');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sheetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCharacterAssets = useCallback(
    async (id: string, cacheBust = false, overrideSheetUrl?: string) => {
      const diskCfg = overrideSheetUrl
        ? characterAnimationRegistry.get(id)
        : await characterAnimationRegistry.loadManifestFromDisk(id, cacheBust);
      const manifestExists = overrideSheetUrl ? true : diskCfg !== null;
      const cfg = diskCfg ?? characterAnimationRegistry.get(id) ?? null;

      if (!cfg) {
        setActiveConfig(null);
        setSheetImg(null);
        setReport(null);
        return;
      }

      const suffix = cacheBust && !overrideSheetUrl ? `?v=${Date.now()}` : '';
      const sheetUrl = overrideSheetUrl ?? `${cfg.spriteSheet}${suffix}`;
      const portraitUrl = `${cfg.portrait ?? characterAnimationRegistry.getDefaultPortraitUrl(id)}${suffix}`;

      const [img, portraitExists] = await Promise.all([
        loadImage(sheetUrl),
        characterAnimationRegistry.checkAssetExists(portraitUrl),
      ]);

      setActiveConfig(cfg);
      setSheetImg(img);
      setPortraitOk(portraitExists);

      const validation = validateCharacterConfig(
        cfg,
        img?.naturalWidth ?? 0,
        img?.naturalHeight ?? 0,
        {
          manifestExists,
          sheetExists: img !== null,
          portraitExists,
        },
      );
      setReport(validation);

      const resolved = characterAnimationRegistry.resolveAnimation(id, selectedState);
      if (resolved) {
        setInspectedFrame(resolved.definition.startFrame);
      } else {
        setInspectedFrame(0);
      }
    },
    [selectedState],
  );

  // Clean up blob URLs when unmounting or switching characters
  useEffect(() => {
    return () => {
      if (customUrl) URL.revokeObjectURL(customUrl);
    };
  }, [customUrl]);

  useEffect(() => {
    setCustomUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setStatusNote('');
    void loadCharacterAssets(selectedId, false);
  }, [selectedId, loadCharacterAssets]);

  const resolvedAnim = useMemo(() => {
    if (!activeConfig) return null;
    return characterAnimationRegistry.resolveAnimation(activeConfig.id, selectedState);
  }, [activeConfig, selectedState]);

  // Animation playback timer driven cleanly by resolved animation definition
  useEffect(() => {
    if (!playing || !resolvedAnim || !sheetImg) return;
    const { startFrame, frameCount, frameRate } = resolvedAnim.definition;
    if (frameCount <= 1) {
      setInspectedFrame(startFrame);
      return;
    }

    const intervalMs = Math.max(40, Math.round(1000 / Math.max(0.5, frameRate * speedMultiplier)));
    const timer = window.setInterval(() => {
      setInspectedFrame((prev) => {
        const offset = prev - startFrame;
        if (offset < 0 || offset >= frameCount - 1) return startFrame;
        return startFrame + offset + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [playing, resolvedAnim, speedMultiplier, sheetImg]);

  // Draw magnified pixel preview frame
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeConfig) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fw = activeConfig.frameWidth;
    const fh = activeConfig.frameHeight;
    const margin = activeConfig.margin ?? 0;
    const spacing = activeConfig.spacing ?? 0;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle transparency checkerboard
    const check = 8;
    for (let y = 0; y < canvas.height; y += check) {
      for (let x = 0; x < canvas.width; x += check) {
        ctx.fillStyle = ((x / check + y / check) & 1) === 0 ? '#120c21' : '#19112e';
        ctx.fillRect(x, y, check, check);
      }
    }

    if (!sheetImg) return;
    const grid = computeSheetGrid(sheetImg.naturalWidth, sheetImg.naturalHeight, activeConfig);
    if (grid.cols <= 0) return;

    const frameIdx = Math.max(0, Math.min(grid.totalFrames - 1, inspectedFrame));
    const col = frameIdx % grid.cols;
    const row = Math.floor(frameIdx / grid.cols);
    const sx = margin + col * (fw + spacing);
    const sy = margin + row * (fh + spacing);

    const drawScale = Math.max(2, Math.floor(Math.min((canvas.width - 24) / fw, (canvas.height - 24) / fh)));
    const dw = fw * drawScale;
    const dh = fh * drawScale;
    const dx = Math.round((canvas.width - dw) / 2);
    const dy = Math.round((canvas.height - dh) / 2);

    ctx.drawImage(sheetImg, sx, sy, fw, fh, dx, dy, dw, dh);
  }, [sheetImg, activeConfig, inspectedFrame]);

  // Draw full spritesheet inspector with grid + active frame highlight
  useEffect(() => {
    const canvas = sheetCanvasRef.current;
    if (!canvas || !activeConfig || !sheetImg) return;

    const zoom = 2;
    const w = sheetImg.naturalWidth;
    const h = sheetImg.naturalHeight;
    canvas.width = w * zoom;
    canvas.height = h * zoom;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Checker backdrop
    const check = 6;
    for (let y = 0; y < canvas.height; y += check) {
      for (let x = 0; x < canvas.width; x += check) {
        ctx.fillStyle = ((x / check + y / check) & 1) === 0 ? '#110b20' : '#18102d';
        ctx.fillRect(x, y, check, check);
      }
    }

    ctx.drawImage(sheetImg, 0, 0, w * zoom, h * zoom);

    const fw = activeConfig.frameWidth;
    const fh = activeConfig.frameHeight;
    const margin = activeConfig.margin ?? 0;
    const spacing = activeConfig.spacing ?? 0;
    const grid = computeSheetGrid(w, h, activeConfig);

    const rangeStart = resolvedAnim?.definition.startFrame ?? -1;
    const rangeEnd = resolvedAnim ? rangeStart + resolvedAnim.definition.frameCount - 1 : -1;

    for (let i = 0; i < grid.totalFrames; i++) {
      const col = i % grid.cols;
      const row = Math.floor(i / grid.cols);
      const gx = (margin + col * (fw + spacing)) * zoom;
      const gy = (margin + row * (fh + spacing)) * zoom;
      const gw = fw * zoom;
      const gh = fh * zoom;

      const isCurrent = i === inspectedFrame;
      const inRange = i >= rangeStart && i <= rangeEnd;

      ctx.strokeStyle = isCurrent ? '#38bdf8' : inRange ? '#f472b6' : 'rgba(155, 93, 229, 0.35)';
      ctx.lineWidth = isCurrent ? 2 : 1;
      ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);

      ctx.fillStyle = isCurrent ? '#38bdf8' : inRange ? '#fbcfe8' : '#b9add0';
      ctx.font = '10px monospace';
      ctx.fillText(String(i), gx + 3, gy + 11);
    }
  }, [sheetImg, activeConfig, inspectedFrame, resolvedAnim]);

  const handleSheetClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!sheetCanvasRef.current || !activeConfig || !sheetImg) return;
    const rect = sheetCanvasRef.current.getBoundingClientRect();
    const scaleX = sheetCanvasRef.current.width / rect.width;
    const scaleY = sheetCanvasRef.current.height / rect.height;
    const px = ((e.clientX - rect.left) * scaleX) / 2;
    const py = ((e.clientY - rect.top) * scaleY) / 2;

    const fw = activeConfig.frameWidth;
    const fh = activeConfig.frameHeight;
    const margin = activeConfig.margin ?? 0;
    const spacing = activeConfig.spacing ?? 0;
    const grid = computeSheetGrid(sheetImg.naturalWidth, sheetImg.naturalHeight, activeConfig);

    for (let i = 0; i < grid.totalFrames; i++) {
      const col = i % grid.cols;
      const row = Math.floor(i / grid.cols);
      const fx = margin + col * (fw + spacing);
      const fy = margin + row * (fh + spacing);
      if (px >= fx && px <= fx + fw && py >= fy && py <= fy + fh) {
        soundFX.playUiClick();
        setPlaying(false);
        setInspectedFrame(i);
        return;
      }
    }
  };

  const handleReloadFromDisk = async () => {
    soundFX.playUiClick();
    if (customUrl) {
      URL.revokeObjectURL(customUrl);
      setCustomUrl(null);
    }
    await loadCharacterAssets(selectedId, true);
    gameEngine.reloadCharacter(selectedId);
    setStatusNote(dict.spriteLab.reloadedNotice);
  };

  const handleUploadReplacement = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (customUrl) URL.revokeObjectURL(customUrl);
    const blobUrl = URL.createObjectURL(file);
    setCustomUrl(blobUrl);
    await loadCharacterAssets(selectedId, false, blobUrl);
    gameEngine.reloadCharacter(selectedId, blobUrl);
    setStatusNote(`${dict.spriteLab.replacedNotice}: ${file.name}`);
  };

  const handleStepFrame = (delta: number) => {
    if (!report || report.totalFrames <= 0) return;
    soundFX.playUiClick();
    setPlaying(false);
    setInspectedFrame((prev) => (prev + delta + report.totalFrames) % report.totalFrames);
  };

  const inspectedCoords = useMemo(() => {
    if (!activeConfig || !report || report.cols <= 0) return null;
    const margin = activeConfig.margin ?? 0;
    const spacing = activeConfig.spacing ?? 0;
    const col = inspectedFrame % report.cols;
    const row = Math.floor(inspectedFrame / report.cols);
    return {
      x: margin + col * (activeConfig.frameWidth + spacing),
      y: margin + row * (activeConfig.frameHeight + spacing),
      w: activeConfig.frameWidth,
      h: activeConfig.frameHeight,
    };
  }, [activeConfig, report, inspectedFrame]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="border-b border-[#2f2250] pb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.spriteLab.heading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#b9add0]">
            {dict.spriteLab.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleReloadFromDisk()}
            className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{dict.spriteLab.reloadDisk}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{dict.spriteLab.testReplace}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png"
            className="hidden"
            onChange={(e) => void handleUploadReplacement(e)}
          />
        </div>
      </header>

      {statusNote && (
        <div className="border border-[#38bdf8] bg-[#0f172a]/80 px-4 py-2 text-xs text-[#bae6fd]">
          {statusNote}
        </div>
      )}

      {/* Character Selector & Metadata */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          <div className="pixel-panel p-4 space-y-3">
            <label htmlFor="sprite-char-select" className="block text-xs text-[#82739d]">
              {dict.spriteLab.characterLabel}
            </label>
            <select
              id="sprite-char-select"
              value={selectedId}
              onChange={(e) => {
                soundFX.playUiClick();
                setSelectedId(e.target.value);
              }}
              className="w-full bg-[#090612] border-2 border-[#4e3882] px-3 py-2 text-xs font-mono text-[#f1ecf9]"
            >
              {characters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.name} ({ch.id}) — {ch.frameWidth}x{ch.frameHeight}
                </option>
              ))}
            </select>

            {activeConfig && (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[#2f2250] pt-3 text-xs">
                <div>
                  <dt className="text-[#82739d]">{dict.spriteLab.frameSizeLabel}</dt>
                  <dd className="font-mono tabular-nums text-[#f1ecf9]">
                    {activeConfig.frameWidth}×{activeConfig.frameHeight}px
                  </dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.spriteLab.spacingLabel}</dt>
                  <dd className="font-mono tabular-nums text-[#f1ecf9]">
                    m={activeConfig.margin ?? 0} · s={activeConfig.spacing ?? 0}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.spriteLab.sheetSizeLabel}</dt>
                  <dd className="font-mono tabular-nums text-[#f1ecf9]">
                    {report ? `${report.sheetWidth}×${report.sheetHeight}px` : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.spriteLab.totalFramesLabel}</dt>
                  <dd className="font-mono tabular-nums text-[#38bdf8]">
                    {report?.totalFrames ?? 0}
                  </dd>
                </div>
              </dl>
            )}

            <div className="flex items-center gap-3 border-t border-[#2f2250] pt-3">
              {portraitOk && activeConfig?.portrait ? (
                <img
                  src={activeConfig.portrait}
                  alt={activeConfig.name}
                  className="pixelated h-16 w-16 border-2 border-[#4e3882] bg-[#090612] object-contain"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center border-2 border-[#2f2250] bg-[#090612] text-xs font-mono text-[#82739d]">
                  N/A
                </div>
              )}
              <div className="min-w-0 text-xs">
                <div className="text-[#82739d]">{dict.spriteLab.assetPathLabel}</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#b9add0] break-all">
                  /assets/characters/{selectedId}/
                </div>
              </div>
            </div>
          </div>

          {/* Validator Report */}
          <div className="pixel-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#f1ecf9]">
                {dict.spriteLab.validatorTitle}
              </h3>
              <span
                className={`font-mono text-[11px] ${
                  report?.isValid ? 'text-[#38bdf8]' : 'text-[#f472b6]'
                }`}
              >
                {report?.isValid ? dict.spriteLab.statusValid : dict.spriteLab.statusInvalid}
              </span>
            </div>

            {report && (
              <ul className="space-y-1.5 text-xs">
                {report.issues.length === 0 ? (
                  <li className="text-[#b9add0]">{dict.spriteLab.noIssues}</li>
                ) : (
                  report.issues.map((issue, i) => (
                    <li
                      key={`${issue.code}-${i}`}
                      className={
                        issue.severity === 'error'
                          ? 'text-[#fda4af]'
                          : issue.severity === 'warning'
                            ? 'text-[#f5c451]'
                            : 'text-[#b9add0]'
                      }
                    >
                      <span className="font-mono">[{issue.severity.toUpperCase()}]</span> {issue.message}
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        </div>

        {/* Live Animated Preview & Controls */}
        <div className="lg:col-span-8 space-y-4">
          <div className="pixel-panel p-4 sm:p-5 space-y-4">
            {/* Animation State Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_ANIMATION_STATES.map((state) => {
                const active = state === selectedState;
                return (
                  <button
                    key={state}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setSelectedState(state);
                      const resolved = characterAnimationRegistry.resolveAnimation(selectedId, state);
                      if (resolved) setInspectedFrame(resolved.definition.startFrame);
                    }}
                    className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                      active
                        ? 'bg-[#241942] border-[#f472b6] text-white'
                        : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0] hover:border-[#9b5de5] hover:text-white'
                    }`}
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {dict.spriteLab.states[state]}
                  </button>
                );
              })}
            </div>

            {resolvedAnim?.usedFallback && (
              <div className="text-xs text-[#f5c451]">
                {dict.spriteLab.fallbackNotice}: {resolvedAnim.resolvedState}
              </div>
            )}

            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              <canvas
                ref={previewCanvasRef}
                width={220}
                height={200}
                className="pixelated shrink-0 border-2 border-[#4e3882] bg-[#090612]"
              />

              <div className="flex-1 w-full space-y-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepFrame(-1)}
                    className="pixel-btn-secondary p-2 cursor-pointer"
                    aria-label={dict.spriteLab.prevFrame}
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      setPlaying((p) => !p);
                    }}
                    className="pixel-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 cursor-pointer"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing ? dict.battlefield.pause : dict.battlefield.resume}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepFrame(1)}
                    className="pixel-btn-secondary p-2 cursor-pointer"
                    aria-label={dict.spriteLab.nextFrame}
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[#b9add0] mb-1">
                    <label htmlFor="sprite-speed-slider">{dict.spriteLab.speedLabel}</label>
                    <span className="font-mono tabular-nums text-[#38bdf8]">
                      {speedMultiplier.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="sprite-speed-slider"
                    type="range"
                    min="0.25"
                    max="3"
                    step="0.25"
                    value={speedMultiplier}
                    onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
                    className="w-full accent-[#f472b6]"
                  />
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#2f2250] pt-3">
                  <div>
                    <dt className="text-[#82739d]">{dict.spriteLab.currentFrameLabel}</dt>
                    <dd className="font-mono tabular-nums text-[#f1ecf9]">
                      #{inspectedFrame}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#82739d]">{dict.spriteLab.rangeLabel}</dt>
                    <dd className="font-mono tabular-nums text-[#f472b6]">
                      {resolvedAnim
                        ? `${resolvedAnim.definition.startFrame}..${
                            resolvedAnim.definition.startFrame + resolvedAnim.definition.frameCount - 1
                          } (${resolvedAnim.definition.frameRate} fps)`
                        : '—'}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#82739d]">{dict.spriteLab.coordsLabel}</dt>
                    <dd className="font-mono tabular-nums text-[#b9add0]">
                      {inspectedCoords
                        ? `x=${inspectedCoords.x}, y=${inspectedCoords.y}, w=${inspectedCoords.w}, h=${inspectedCoords.h}`
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          {/* Full Spritesheet Inspector */}
          <div className="pixel-panel p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#f1ecf9]">
                {dict.spriteLab.inspectorTitle}
              </h3>
              <span className="text-[11px] text-[#82739d]">
                {dict.spriteLab.inspectorHint}
              </span>
            </div>
            <div className="overflow-x-auto border-2 border-[#2f2250] bg-[#090612] p-3">
              <canvas
                ref={sheetCanvasRef}
                onClick={handleSheetClick}
                className="pixelated block cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
