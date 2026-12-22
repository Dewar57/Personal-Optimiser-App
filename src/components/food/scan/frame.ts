// The part of a camera frame or photo that the decoder gets.

/** Width : height of the camera view on the screen; the frame is cropped to fill it. */
export const VIEW_ASPECT = 4 / 3;
/** The scan box, as a share of the camera view. */
export const BOX = { width: 0.9, height: 0.5 } as const;

/** Enough for a barcode, and far below the canvas limit of iOS. */
const MAX_PHOTO_PX = 2000;

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The scan box in pixels of a frame shown centred and cropped (`object-fit: cover`). */
export function boxArea(frameWidth: number, frameHeight: number): Area {
  const viewWidth = Math.min(frameWidth, frameHeight * VIEW_ASPECT);
  const width = Math.round(viewWidth * BOX.width);
  const height = Math.round((viewWidth / VIEW_ASPECT) * BOX.height);
  return { x: Math.round((frameWidth - width) / 2), y: Math.round((frameHeight - height) / 2), width, height };
}

function readPixels(source: CanvasImageSource, from: Area, width: number, height: number, canvas: HTMLCanvasElement): ImageData {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('No canvas.');
  context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

/** What the scan box shows now; null before the first frame. */
export function videoBox(video: HTMLVideoElement, canvas: HTMLCanvasElement): ImageData | null {
  if (video.videoWidth === 0 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return null;
  const area = boxArea(video.videoWidth, video.videoHeight);
  return readPixels(video, area, area.width, area.height, canvas);
}

/** A whole photo, made smaller if it is large. Fails when the file is no image. */
export async function photoPixels(file: Blob): Promise<ImageData> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_PHOTO_PX / Math.max(image.width, image.height));
    const whole = { x: 0, y: 0, width: image.width, height: image.height };
    const [width, height] = [image.width, image.height].map((px) => Math.max(1, Math.round(px * scale))) as [number, number];
    return readPixels(image, whole, width, height, document.createElement('canvas'));
  } finally {
    image.close();
  }
}
