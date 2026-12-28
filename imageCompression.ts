const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|heic|heif|avif|bmp)$/i;
const MAX_DATA_URL_LENGTH = 420000;

export function isSupportedImageFile(file: File): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return IMAGE_EXT_REGEX.test(file.name);
}

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode selected image.'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Unable to encode compressed photo.'));
      },
      'image/jpeg',
      quality
    );
  });
}

export interface PreparedChatImage {
  blob: Blob;
  contentType: string;
  dataUrl: string | null;
}

/**
 * Normalizes and compresses mobile/desktop gallery photos into compact JPEG
 * blobs + optional fallback data URLs so uploads stay fast and reliable.
 */
export async function prepareChatImage(file: File): Promise<PreparedChatImage> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 1024, quality: 0.8 },
      { maxDim: 800, quality: 0.7 },
      { maxDim: 640, quality: 0.6 },
    ];

    let lastBlob: Blob = file;
    let lastDataUrl: string | null = null;

    for (const attempt of attempts) {
      const scale = Math.min(1, attempt.maxDim / Math.max(width, height, 1));
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) break;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const jpegBlob = await canvasToBlob(canvas, attempt.quality);
      const dataUrl = await readAsDataUrl(jpegBlob);
      lastBlob = jpegBlob;
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        lastDataUrl = dataUrl;
        return {
          blob: jpegBlob,
          contentType: 'image/jpeg',
          dataUrl,
        };
      }
    }

    return {
      blob: lastBlob,
      contentType: lastBlob.type || 'image/jpeg',
      dataUrl: lastDataUrl,
    };
  } catch {
    // Fallback if browser cannot decode format into canvas directly
    let dataUrl: string | null = null;
    if (
      file.size <= 300 * 1024 &&
      /^image\/(jpeg|jpg|png|webp)$/i.test(file.type)
    ) {
      try {
        const rawUrl = await readAsDataUrl(file);
        if (rawUrl.length <= MAX_DATA_URL_LENGTH) {
          dataUrl = rawUrl;
        }
      } catch {
        dataUrl = null;
      }
    }
    return {
      blob: file,
      contentType: file.type || 'image/jpeg',
      dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
