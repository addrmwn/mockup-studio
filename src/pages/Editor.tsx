import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Monitor } from 'lucide-react';
import { Sidebar } from '../components/layout/Sidebar';
import { Canvas } from '../components/layout/Canvas';
import { FramesBar } from '../components/layout/FramesBar';
import { useEditorStore, type EditorDocument } from '../store/useEditorStore';
import { useProjectAutosave } from '../lib/useProjectAutosave';
import { api, ApiRequestError } from '../lib/api';

/** Detect mobile/tablet via user agent. Not perfect, but good enough. */
function isMobileDevice(): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent,
  );
}

interface ProjectResponse {
  project: {
    id: number;
    name: string;
    document: EditorDocument;
  };
}

/** The editor workspace. */
export function Editor() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const loadDocument = useEditorStore((s) => s.loadDocument);
  const newDocument = useEditorStore((s) => s.newDocument);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const [loading, setLoading] = useState(!!projectId);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Block mobile devices with a helpful message — the editor is desktop-only.
  if (isMobileDevice()) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-neutral-950 px-6 text-center text-neutral-300">
        <Monitor className="h-16 w-16 text-neutral-600" />
        <h1 className="text-2xl font-semibold text-neutral-100">
          Editor membutuhkan layar desktop
        </h1>
        <p className="max-w-md text-sm text-neutral-400">
          Editor mockup dirancang untuk laptop atau komputer. Silakan buka dari perangkat desktop
          untuk pengalaman terbaik.
        </p>
        <button
          onClick={() => navigate('/dashboard')}
          className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  useEffect(() => {
    let cancelled = false;
    setLoaded(false);

    if (!projectId) {
      // Fresh editor: only reset if we're arriving from a bound project,
      // so an in-progress local draft at /app is preserved across re-renders.
      if (useEditorStore.getState().projectId !== null) newDocument();
      setLoading(false);
      setLoaded(true);
      return;
    }

    setLoading(true);
    setError(null);
    api
      .get<ProjectResponse>(`/projects/${projectId}`)
      .then((res) => {
        if (cancelled) return;
        loadDocument(res.project.document, {
          id: res.project.id,
          name: res.project.name,
        });
        setLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        // 404/403 → project isn't the user's (or gone); send them back to the list.
        if (err instanceof ApiRequestError && (err.status === 404 || err.status === 403)) {
          navigate('/dashboard', { replace: true });
          return;
        }
        setError(err instanceof ApiRequestError ? err.message : 'Gagal memuat project');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, loadDocument, newDocument, navigate]);

  // Arm autosave only once the document is loaded — otherwise the store's empty
  // default could overwrite real data during load.
  useProjectAutosave(loaded);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      if (modifier && e.shiftKey && e.key === 'Z') {
        e.preventDefault();
        redo();
      } else if (modifier && e.key === 'z') {
        e.preventDefault();
        undo();
      } else if (modifier && e.key === 'y') {
        e.preventDefault();
        redo();
      } else if (modifier && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        duplicateSelection();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelection();
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        nudgeSelection(e.key, e.shiftKey);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  /** Move the selected object with arrow keys (1px, Shift = 10px). */
  const nudgeSelection = (key: string, big: boolean) => {
    const s = useEditorStore.getState();
    const step = big ? 10 : 1;
    const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0;
    const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0;
    if (s.selectedDeviceId) {
      const d = s.frames.flatMap((f) => f.devices).find((d) => d.id === s.selectedDeviceId);
      if (!d) return;
      s.updateDeviceTransform(d.id, { x: d.transform.x + dx, y: d.transform.y + dy });
      return;
    }
    if (s.selectedTextId) {
      const t = s.frames.flatMap((f) => f.texts).find((t) => t.id === s.selectedTextId);
      if (!t) return;
      s.updateText(t.id, {
        left: t.left + (dx / s.canvas.width) * 100,
        top: t.top + (dy / s.canvas.height) * 100,
      });
      return;
    }
    const sel = s.selection;
    if (!sel) return;
    const field = `${sel.kind}s` as keyof typeof s.frames[number];
    const layer = s.frames
      .flatMap((f) => ((f[field] ?? []) as { id: string; left: number; top: number }[]))
      .find((l) => l.id === sel.id);
    if (!layer) return;
    if (sel.kind === 'chipRow') {
      s.updateLayer('chipRow', sel.id, {
        left: layer.left + (dx / s.canvas.width) * 100,
        top: layer.top + (dy / s.canvas.height) * 100,
      });
      return;
    }
    s.updateLayer(
      sel.kind as 'image' | 'chip' | 'chipRow' | 'shape',
      sel.id,
      {
        left: layer.left + (dx / s.canvas.width) * 100,
        top: layer.top + (dy / s.canvas.height) * 100,
      },
    );
  };

  /** Duplicate whatever is selected (device, text, or generic object). */
  const duplicateSelection = () => {
    const s = useEditorStore.getState();
    if (s.selectedDeviceId) {
      s.duplicateDevice(s.selectedDeviceId);
      return;
    }
    if (s.selectedTextId) {
      s.duplicateText(s.selectedTextId);
      return;
    }
    if (s.selection) {
      s.duplicateLayer(s.selection.kind, s.selection.id);
    }
  };

  /** Delete whatever is selected. */
  const deleteSelection = () => {
    const s = useEditorStore.getState();
    if (s.selectedDeviceId) {
      s.deleteDevice(s.selectedDeviceId);
      return;
    }
    if (s.selectedTextId) {
      s.deleteText(s.selectedTextId);
      return;
    }
    if (s.selection) {
      s.deleteLayer(s.selection.kind, s.selection.id);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-neutral-950 text-neutral-400">
        Memuat project…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 bg-neutral-950 text-neutral-300">
        <p>{error}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Kembali ke dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-200">
      <Sidebar />

      <main className="relative flex flex-1 flex-col">
        <Canvas />

        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2">
          <div className="pointer-events-auto">
            <FramesBar />
          </div>
        </div>
      </main>
    </div>
  );
}
