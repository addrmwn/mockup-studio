import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, LayoutDashboard, Smartphone, Undo2, Redo2 } from 'lucide-react';
import { AddDevicePanel } from '../panels/AddDevicePanel';
import { ConfigPanel } from '../panels/ConfigPanel';
import { CanvasSizePanel } from '../panels/CanvasSizePanel';
import { BackgroundPanel } from '../panels/BackgroundPanel';
import { TextPanel } from '../panels/TextPanel';
import { ObjectsPanel } from '../panels/ObjectsPanel';
import { LayerPanel } from '../panels/LayerPanel';
import { exportStripToFrames } from '../../lib/exportImage';
import { STRIP_ID } from './Canvas';
import { useEditorStore } from '../../store/useEditorStore';

const SAVE_LABEL: Partial<Record<string, string>> = {
  saving: 'Menyimpan…',
  saved: 'Tersimpan',
  error: 'Gagal menyimpan',
};

export function Sidebar() {
  const [exporting, setExporting] = useState(false);
  const canvas = useEditorStore((s) => s.canvas);
  const frames = useEditorStore((s) => s.frames);
  const activeFrameId = useEditorStore((s) => s.activeFrameId);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const canUndo = useEditorStore((s) => s.canUndo());
  const canRedo = useEditorStore((s) => s.canRedo());
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const runExport = async (onlyIndex?: number) => {
    const strip = document.getElementById(STRIP_ID);
    if (!strip) return;
    // clear selection outlines so they don't end up in the exported image
    useEditorStore.setState({
      selectedDeviceId: null,
      selectedTextId: null,
      selection: null,
    });
    useEditorStore.getState().setExporting(true);
    setExporting(true);
    try {
      const { failed } = await exportStripToFrames(strip, {
        frameCount: frames.length,
        frameWidth: canvas.width,
        frameHeight: canvas.height,
        onlyIndex,
        fileName: (i) => `mockup-${i + 1}-${canvas.width}x${canvas.height}.png`,
      });
      // Some frames exported, some didn't — warn without treating it as a total failure.
      if (failed > 0) {
        alert(`${failed} frame gagal diekspor. Sisanya berhasil diunduh.`);
      }
    } catch (err) {
      console.error('Export failed', err);
      const msg = err instanceof Error ? err.message : String(err);
      // A tainted-canvas SecurityError means a screenshot image could not be
      // read back out of the canvas (CORS).
      const isTaint = /tainted|insecure|SecurityError/i.test(msg);
      alert(
        isTaint
          ? 'Export gagal: gambar screenshot tidak bisa dibaca dari kanvas (CORS). Pastikan gambar dilayani dari origin yang sama.'
          : `Export gagal: ${msg}`,
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportActive = () => {
    const index = frames.findIndex((f) => f.id === activeFrameId);
    if (index < 0) return;
    void runExport(index);
  };

  const handleExportAll = () => void runExport();

  return (
    <aside className="flex h-full w-[340px] shrink-0 flex-col border-r border-neutral-800 bg-neutral-950">
      {/* header */}
      <div className="flex items-center gap-3 border-b border-neutral-800 px-4 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
          <Smartphone className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-sm font-semibold text-neutral-100">MockStudio</h1>
          <p className="truncate text-xs text-neutral-500">
            {SAVE_LABEL[saveStatus] ?? 'Device Screenshot Generator'}
          </p>
        </div>
        <Link
          to="/dashboard"
          title="Dashboard"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200"
        >
          <LayoutDashboard className="h-4 w-4" />
        </Link>
        <button
          onClick={undo}
          disabled={!canUndo }
          title="Undo (Ctrl+Z)"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          onClick={redo}
          disabled={!canRedo }
          title="Redo (Ctrl+Shift+Z)"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Redo2 className="h-4 w-4" />
        </button>
      </div>

      {/* scrollable panels */}
      <div className="thin-scroll flex-1 space-y-6 overflow-y-auto px-4 py-4">
        <AddDevicePanel />
        <ConfigPanel />
        <CanvasSizePanel />
        <BackgroundPanel />
        <ObjectsPanel />
        <TextPanel />
        <LayerPanel />
      </div>

      {/* export */}
      <div className="space-y-2 border-t border-neutral-800 p-4">
        <button
          onClick={handleExportActive}
          disabled={exporting}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting…' : 'Export Frame'}
        </button>
        {frames.length > 1 && (
          <button
            onClick={handleExportAll}
            disabled={exporting}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-700 py-2 text-sm font-medium text-neutral-300 transition-colors hover:bg-neutral-800 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            Export All ({frames.length})
          </button>
        )}
      </div>
    </aside>
  );
}
