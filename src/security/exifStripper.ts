/**
 * Re-encodes an image File via HTMLCanvasElement to strip all EXIF / GPS / camera metadata.
 * Keeps resolution modest for low-end Android devices.
 */
export async function stripImageMetadata(
  file: File,
  maxDimension = 1024,
  quality = 0.8
): Promise<{ dataUrl: string; width: number; height: number }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Unsupported image format. Please choose JPEG, PNG, or WebP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image exceeds 10 MB limit.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, width, height);

    // JPEG export via canvas discards all EXIF/IPTC/XMP/GPS metadata.
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    return { dataUrl, width, height };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
