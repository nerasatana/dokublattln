// Prepares a photo for OCR in the browser (canvas): fix rotation, scale down to MAX_EDGE, grayscale.
// The original stays untouched.

const MAX_EDGE = 2000;

/** PNG blob, or null if the browser cannot process the image. */
export async function prepareImageForOcr(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return null; // Then the server simply recognizes the original.
  }

  const factor = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const targetWidth = Math.round(bitmap.width * factor);
  const targetHeight = Math.round(bitmap.height * factor);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  bitmap.close();

  // Grayscale via a pixel loop (not every browser supports ctx.filter).
  const image = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const p = image.data;
  for (let i = 0; i < p.length; i += 4) {
    const gray = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    p[i] = p[i + 1] = p[i + 2] = gray;
  }
  ctx.putImageData(image, 0, 0);

  // PNG is lossless – JPEG artifacts would hurt recognition.
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
