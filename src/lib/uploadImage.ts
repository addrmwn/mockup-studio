import { api } from './api';

/**
 * Uploads an image to the app's local storage folder (via the API server) and
 * returns the URL the browser can use to display it.
 */
export async function uploadImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const res = await api.post<{ url: string }>('/uploads', {
    contentType: file.type,
    dataUrl,
  });
  return res.url;
}
