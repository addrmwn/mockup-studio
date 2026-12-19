import { useEffect, useState } from 'react';
import {
  Plus,
  Copy,
  Layers,
  Trash2,
  LayoutGrid,
  Square,
  SlashSquare,
  SquareDashed,
  Magnet,
  Maximize,
  Minimize,
} from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';

/**
 * Bottom bar. Left group: frame selector (1, 2, 3…), add frame, delete active,
 * x/y indicator. Right group: view mode (grid vs single) + CUT-guide toggle.
 */
export function FramesBar() {
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const setActiveFrame = useEditorStore((s) => s.setActiveFrame);
  const addFrame = useEditorStore((s) => s.addFrame);
  const deleteFrame = useEditorStore((s) => s.deleteFrame);
  const duplicateFrame = useEditorStore((s) => s.duplicateFrame);
  const viewMode = useEditorStore((s) => s.viewMode);
  const setViewMode = useEditorStore((s) => s.setViewMode);
  const showGuides = useEditorStore((s) => s.showGuides);
  const toggleGuides = useEditorStore((s) => s.toggleGuides);
  const showSafeArea = useEditorStore((s) => s.showSafeArea);
  const toggleSafeArea = useEditorStore((s) => s.toggleSafeArea);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const toggleSnap = useEditorStore((s) => s.toggleSnap);

  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  };

  const activeIndex = frames.findIndex((f) => f.id === activeFrameId);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900/80 px-4 py-2.5 backdrop-blur">
      {/* ---- left: frame management ---- */}
      <div className="flex items-center gap-1.5 pr-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        <Layers className="h-4 w-4" />
        Frames
      </div>

      <div className="flex items-center gap-1.5">
        {frames.map((f, i) => {
          const active = f.id === activeFrameId;
          return (
            <button
              key={f.id}
              onClick={() => setActiveFrame(f.id)}
              className={`h-9 w-9 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-neutral-800 text-white ring-2 ring-indigo-500'
                  : 'bg-neutral-800/60 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'
              }`}
            >
              {i + 1}
            </button>
          );
        })}

        <button
          onClick={addFrame}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-dashed border-neutral-700 text-neutral-400 transition-colors enabled:hover:border-neutral-600 enabled:hover:text-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"
          title='Add frame'
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      <div className="ml-1 flex items-center gap-2 border-l border-neutral-800 pl-3">
        <span className="text-xs tabular-nums text-neutral-500">
          {activeIndex + 1}/{frames.length}
        </span>
        <button
          onClick={() => duplicateFrame(activeFrameId)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors enabled:hover:bg-neutral-800 enabled:hover:text-neutral-200 disabled:opacity-30"
          title='Duplicate frame'
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          onClick={() => deleteFrame(activeFrameId)}
          disabled={frames.length === 1}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors enabled:hover:bg-red-500/10 enabled:hover:text-red-400 disabled:opacity-30"
          title="Delete frame"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* ---- right: view mode ---- */}
      <div className="ml-auto flex items-center gap-2 border-l border-neutral-800 pl-3">
        <div className="flex items-center gap-1 rounded-lg bg-neutral-800/60 p-1">
          <button
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Grid — show all frames"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => setViewMode('single')}
            aria-pressed={viewMode === 'single'}
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              viewMode === 'single'
                ? 'bg-indigo-600 text-white'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
            title="Single — focus the active frame"
          >
            <Square className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={toggleSnap}
          aria-pressed={snapEnabled}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
            snapEnabled
              ? 'text-indigo-400 hover:text-indigo-300'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
          title={snapEnabled ? 'Matikan snap magnet' : 'Nyalakan snap magnet'}
        >
          <Magnet className="h-4 w-4" />
        </button>

        <button
          onClick={toggleSafeArea}
          aria-pressed={showSafeArea}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
            showSafeArea
              ? 'text-amber-400 hover:text-amber-300'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
          title={showSafeArea ? 'Hide safe area' : 'Show App Store safe area'}
        >
          <SquareDashed className="h-4 w-4" />
        </button>

        <button
          onClick={toggleGuides}
          aria-pressed={showGuides}
          className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
            showGuides
              ? 'text-indigo-400 hover:text-indigo-300'
              : 'text-neutral-500 hover:text-neutral-300'
          }`}
          title={showGuides ? 'Hide cut guides' : 'Show cut guides'}
        >
          <SlashSquare className="h-4 w-4" />
        </button>

        <button
          onClick={toggleFullscreen}
          aria-pressed={isFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200"
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? (
            <Minimize className="h-4 w-4" />
          ) : (
            <Maximize className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
