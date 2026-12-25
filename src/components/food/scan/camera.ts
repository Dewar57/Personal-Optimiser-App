// Opening the camera, apart from the scan screen, so that the tap on Scan can do it.
//
// iOS asks again for permission 1 minute after the camera stopped when the app
// opens it by itself, and only after 10 minutes when a tap does (WebKit,
// `UserMediaPermissionRequestManagerProxy`; M3d demo note, finding 5). The scan
// screen opens after a change of address, which no longer counts as the tap.

/** Longer than the way from the tap to the scan screen. */
export const UNUSED_AFTER_MS = 10_000;

const openCamera = (): Promise<MediaStream> =>
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });

export function stopCamera(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}

let waiting: { stream: Promise<MediaStream>; timer: ReturnType<typeof setTimeout> } | null = null;

/** Call it in the tap that leads to the scan screen. */
export function openCameraForScan(): void {
  // No camera API: the scan screen says so.
  if (waiting !== null || !('mediaDevices' in navigator)) return;
  const stream = openCamera();
  // A refusal is shown by the scan screen.
  stream.catch(() => undefined);
  const timer = setTimeout(() => {
    // The scan screen never came: no camera stays on.
    waiting = null;
    stream.then(stopCamera, () => undefined);
  }, UNUSED_AFTER_MS);
  waiting = { stream, timer };
}

/** The camera opened by the tap, or a new one. The caller stops it. */
export async function takeCamera(): Promise<MediaStream> {
  if (waiting === null) return openCamera();
  const { stream, timer } = waiting;
  waiting = null;
  clearTimeout(timer);
  return stream;
}

/** What the DOM types leave out; a browser without them says nothing about it. */
interface ExtraCapabilities {
  torch?: boolean;
  zoom?: { min: number; max: number };
}

/** The zoom that keeps a small barcode large while the package is far enough away to be in focus. */
export const SCAN_ZOOM = 2;

export function cameraExtras(track: MediaStreamTrack): { hasLight: boolean; hasZoom: boolean } {
  const read = (track as Partial<MediaStreamTrack>).getCapabilities;
  const { torch, zoom } = (read?.call(track) ?? {}) as ExtraCapabilities;
  return { hasLight: torch === true, hasZoom: zoom !== undefined && zoom.min <= 1 && zoom.max >= SCAN_ZOOM };
}

/** False when the camera refuses. */
export async function setCameraExtras(track: MediaStreamTrack, extras: { torch?: boolean; zoom?: number }): Promise<boolean> {
  try {
    await track.applyConstraints({ advanced: [extras as MediaTrackConstraintSet] });
    return true;
  } catch {
    return false;
  }
}
