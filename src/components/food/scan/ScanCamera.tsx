import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { row } from '../format.ts';
import { cameraExtras, SCAN_ZOOM, setCameraExtras, stopCamera, takeCamera } from './camera.ts';
import { loadDecoder } from './decoder.ts';
import { BOX, photoPixels, VIEW_ASPECT, videoBox } from './frame.ts';

/** Pause between two reads, so the phone stays cool. */
const READ_EVERY_MS = 100;

const pause = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Why there is no camera view. */
function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  let text = 'The camera could not be started.';
  if (name === 'NotAllowedError') text = 'No access to the camera. You can allow it in the browser or phone settings.';
  if (name === 'NotFoundError') text = 'No camera found.';
  return text;
}

const DECODER_PROBLEM = 'The scanner could not be loaded.';

function onVisibility(changed: () => void) {
  document.addEventListener('visibilitychange', changed);
  return () => {
    document.removeEventListener('visibilitychange', changed);
  };
}
const isPageVisible = () => document.visibilityState === 'visible';

interface OpenCamera {
  track: MediaStreamTrack;
  hasLight: boolean;
  hasZoom: boolean;
  /** Zoomed in from the start, if the camera can. */
  isZoomed: boolean;
}

/** Light and zoom, each only where the camera offers it. */
function CameraControls({ camera: { track, hasLight, hasZoom, isZoomed } }: { camera: OpenCamera }) {
  const [light, setLight] = useState(false);
  const [zoomed, setZoomed] = useState(isZoomed);
  // Together, because constraints replace the ones set before.
  const set = async (nextLight: boolean, nextZoomed: boolean) => {
    const extras = { ...(hasLight && { torch: nextLight }), ...(hasZoom && { zoom: nextZoomed ? SCAN_ZOOM : 1 }) };
    if (await setCameraExtras(track, extras)) {
      setLight(nextLight);
      setZoomed(nextZoomed);
    }
  };
  if (!hasLight && !hasZoom) return null;
  return (
    <p style={row}>
      {hasLight && (
        <button type="button" className="chip" aria-pressed={light} onClick={() => void set(!light, zoomed)}>
          Light
        </button>
      )}
      {hasZoom && (
        <button type="button" className="chip" aria-pressed={zoomed} onClick={() => void set(light, !zoomed)}>
          Zoom {SCAN_ZOOM}×
        </button>
      )}
    </p>
  );
}

interface ViewProps {
  onCode: (code: string) => void;
  onProblem: (problem: string) => void;
}

/** The camera is on while this is on the screen, until the first barcode. */
function CameraView({ onCode, onProblem }: ViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<OpenCamera | null>(null);
  const report = useEffectEvent(onCode);
  const fail = useEffectEvent(onProblem);

  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;
    const closed = new AbortController();
    const { signal } = closed;
    const isClosed = () => signal.aborted;

    const openCamera = async () => {
      const stream = await takeCamera();
      const tracks = stream.getTracks();
      const stop = () => {
        stopCamera(stream);
      };
      // The answer to the permission prompt can come after leaving the screen.
      if (isClosed()) {
        stop();
        return;
      }
      signal.addEventListener('abort', stop);
      for (const track of tracks) {
        track.addEventListener(
          'ended',
          () => {
            fail('The camera stopped.');
          },
          { signal },
        );
      }
      video.srcObject = stream;
      await video.play();
      const [track] = tracks;
      if (track === undefined || isClosed()) return;
      const extras = cameraExtras(track);
      const isZoomed = extras.hasZoom && (await setCameraExtras(track, { zoom: SCAN_ZOOM }));
      if (!isClosed()) setCamera({ track, ...extras, isZoomed });
    };

    const scan = async () => {
      const decoder = loadDecoder();
      // Reported below; the camera is awaited first.
      decoder.catch(() => undefined);
      try {
        await openCamera();
      } catch (error) {
        if (!isClosed()) fail(cameraProblem(error));
        return;
      }
      try {
        const decode = await decoder;
        const canvas = document.createElement('canvas');
        while (!isClosed()) {
          const image = videoBox(video, canvas);
          const code = image === null ? null : await decode(image);
          if (isClosed()) return;
          if (code !== null) {
            closed.abort();
            report(code);
            return;
          }
          await pause(READ_EVERY_MS);
        }
      } catch {
        if (!isClosed()) fail(DECODER_PROBLEM);
      }
    };
    void scan();
    return () => {
      closed.abort();
      video.srcObject = null;
    };
  }, []);

  return (
    <>
      <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: VIEW_ASPECT, maxWidth: '32rem', background: '#000' }}>
        <video
          ref={videoRef}
          aria-label="Camera"
          muted
          playsInline
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            boxSizing: 'border-box',
            left: `${String(((1 - BOX.width) / 2) * 100)}%`,
            top: `${String(((1 - BOX.height) / 2) * 100)}%`,
            width: `${String(BOX.width * 100)}%`,
            height: `${String(BOX.height * 100)}%`,
            border: '2px solid #fff',
            borderRadius: '8px',
            boxShadow: '0 0 0 100vmax rgb(0 0 0 / 45%)',
          }}
        />
      </div>
      {camera !== null && <CameraControls camera={camera} />}
      <p className="muted">Hold the barcode inside the box. If it is blurred, move the package away a little.</p>
    </>
  );
}

function PhotoField({ onCode }: { onCode: (code: string) => void }) {
  const [status, setStatus] = useState('');
  const read = async (file: File) => {
    setStatus('Reading the photo…');
    try {
      const image = await photoPixels(file);
      const decode = await loadDecoder().catch(() => null);
      if (decode === null) {
        setStatus(`${DECODER_PROBLEM} Pick the photo again, or type the number.`);
        return;
      }
      const code = await decode(image);
      if (code !== null) {
        onCode(code);
        return;
      }
      setStatus('No barcode found in the photo. Try a closer, sharper one, or type the number.');
    } catch {
      setStatus('The photo could not be read. Type the number instead.');
    }
  };
  return (
    <>
      <label style={{ display: 'block' }}>
        Photo of the barcode
        <input
          type="file"
          accept="image/*"
          style={{ display: 'block', maxWidth: '100%' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Cleared, so that the same photo can be picked again.
            if (file !== undefined) void read(file);
            e.target.value = '';
          }}
        />
      </label>
      <p role="status">{status}</p>
    </>
  );
}

/**
 * The camera view and a photo from a file input (M3d plan §6, Q85). The camera
 * is off while the page is hidden.
 */
export function ScanCamera({ onCode }: { onCode: (code: string) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const isVisible = useSyncExternalStore(onVisibility, isPageVisible);
  return (
    <>
      {problem === null ? (
        isVisible && <CameraView onCode={onCode} onProblem={setProblem} />
      ) : (
        <>
          <p role="alert">{problem}</p>
          <p>
            <button
              type="button"
              onClick={() => {
                setProblem(null);
              }}
            >
              Try again
            </button>
          </p>
        </>
      )}
      <PhotoField onCode={onCode} />
    </>
  );
}
