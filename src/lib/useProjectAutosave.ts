import { useEffect, useRef } from 'react';
import { toBlob } from 'html-to-image';
import { api } from './api';
import { uploadImage } from './uploadImage';
import { useEditorStore } from '../store/useEditorStore';
import { STRIP_ID } from '../components/layout/Canvas';

const DEBOUNCE_MS = 1500;
// Thumbnails are expensive (render + upload); refresh at most this often.
const THUMB_MIN_INTERVAL_MS = 15000;

interface ProjectResponse {
  project: { id: number; name: string };
}

/**
 * Persists the editor document to the database.
 *
 * Watches the document slice of the store and, after a short idle debounce,
 * creates the project row lazily (first save) or updates it. A "load" — signalled
 * by projectId changing — only re-baselines; it never triggers a save of the data
 * we just fetched. Thumbnail regeneration is best-effort and throttled.
 */
export function useProjectAutosave(enabled: boolean) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef('');
  const prevProjectId = useRef<number | null>(useEditorStore.getState().projectId);
  const lastThumbAt = useRef(0);

  useEffect(() => {
    // Don't arm autosave until the project's document is actually loaded.
    // Arming early lets the store's default (empty) document overwrite real
    // data in the load window — a refresh would then persist a blank doc.
    if (!enabled) return;

    const store = useEditorStore.getState();
    lastSaved.current = JSON.stringify(store.getDocument());
    prevProjectId.current = store.projectId;

    async function save() {
      const s = useEditorStore.getState();
      const doc = s.getDocument();
      const serialized = JSON.stringify(doc);
      // nothing changed since the last successful save — skip (guards the unmount flush)
      if (serialized === lastSaved.current) return;
      s.setSaveStatus('saving');
      try {
        let id = s.projectId;
        if (id == null) {
          const res = await api.post<ProjectResponse>('/projects', {
            name: s.projectName,
            document: doc,
          });
          id = res.project.id;
          // bind the freshly created row; keep the baseline in sync
          useEditorStore.setState({ projectId: id });
          prevProjectId.current = id;
        } else {
          await api.put(`/projects/${id}`, { document: doc });
        }
        lastSaved.current = serialized;
        useEditorStore.getState().setSaveStatus('saved');
        void maybeThumbnail(id);
      } catch (err) {
        console.error('Autosave failed', err);
        useEditorStore.getState().setSaveStatus('error');
      }
    }

    async function maybeThumbnail(id: number) {
      const now = Date.now();
      if (now - lastThumbAt.current < THUMB_MIN_INTERVAL_MS) return;
      const strip = document.getElementById(STRIP_ID);
      if (!strip) return;
      lastThumbAt.current = now;
      try {
        if (document.fonts?.ready) await document.fonts.ready;
        const blob = await toBlob(strip, { pixelRatio: 0.2 });
        if (!blob) return;
        const file = new File([blob], 'thumbnail.png', { type: 'image/png' });
        const url = await uploadImage(file);
        await api.put(`/projects/${id}`, { thumbnailUrl: url });
      } catch (err) {
        // a failed thumbnail must never surface as a save failure
        console.error('Thumbnail update failed', err);
      }
    }

    const unsub = useEditorStore.subscribe((state) => {
      // A load (or new document) changes projectId: re-baseline, never save.
      if (state.projectId !== prevProjectId.current) {
        prevProjectId.current = state.projectId;
        lastSaved.current = JSON.stringify(state.getDocument());
        if (timer.current) clearTimeout(timer.current);
        return;
      }
      // Ignore non-document changes (e.g. saveStatus flips) so they don't loop.
      const serialized = JSON.stringify(state.getDocument());
      if (serialized === lastSaved.current) return;

      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(), DEBOUNCE_MS);
    });

    return () => {
      unsub();
      if (timer.current) {
        clearTimeout(timer.current);
        // flush a pending change on unmount so edits aren't lost on navigate-away
        void save();
      }
    };
  }, [enabled]);
}
