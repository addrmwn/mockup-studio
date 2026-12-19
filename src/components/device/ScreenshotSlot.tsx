import { useCallback, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { uploadImage } from '../../lib/uploadImage';
import { useEditorStore } from '../../store/useEditorStore';

interface Props {
  deviceId: string;
  screenshot: string | null;
  radius: number;
  /** px reserved at the top for the status bar, so content sits below it (not under it) */
  insetTop?: number;
}

/** The interactive screen area of a device: shows the screenshot or an upload prompt. */
export function ScreenshotSlot({ deviceId, screenshot, radius, insetTop = 0 }: Props) {
  const setDeviceScreenshot = useEditorStore((s) => s.setDeviceScreenshot);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(false);

  const upload = useCallback(
    async (file: File) => {
      setUploading(true);
      setError(false);
      try {
        const url = await uploadImage(file);
        setDeviceScreenshot(deviceId, url);
      } catch (err) {
        console.error('Screenshot upload failed', err);
        setError(true);
      } finally {
        setUploading(false);
      }
    },
    [deviceId, setDeviceScreenshot],
  );

  const pick = useCallback(() => {
    if (uploading) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (file) await upload(file);
    };
    input.click();
  }, [upload, uploading]);

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (uploading) return;
      const file = e.dataTransfer.files?.[0];
      if (file?.type.startsWith('image/')) {
        await upload(file);
      }
    },
    [upload, uploading],
  );

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-white"
      style={{ borderRadius: radius, paddingTop: insetTop }}
      onClick={(e) => {
        e.stopPropagation();
        pick();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      {screenshot ? (
        <img
          src={screenshot}
          alt="screenshot"
          crossOrigin="anonymous"
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col items-center justify-center gap-2 text-center transition-colors ${
            dragOver ? 'bg-indigo-50' : 'bg-neutral-100'
          }`}
        >
          <ImagePlus className="h-8 w-8 text-neutral-400" />
          <p className="px-4 text-xs text-neutral-400">
            {error ? 'Upload failed — click to retry' : 'Click or drop a screenshot'}
          </p>
        </div>
      )}

      {uploading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      )}
    </div>
  );
}
