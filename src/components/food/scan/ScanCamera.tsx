import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { loadDecoder } from './decoder.ts';
import { BOX, photoPixels, VIEW_ASPECT, videoBox } from './frame.ts';

/** Pause between two reads, so the phone stays cool. */
const READ_EVERY_MS = 100;

/** Why there is no camera view. A photo needs the decoder too. */
type Problem = { text: string; canUsePhoto: boolean };

const pause = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

function cameraProblem(error: unknown): Problem {
  const name = error instanceof DOMException ? error.name : '';
  let text = 'The camera could not be started.';
  if (name === 'NotAllowedError') text = 'No access to the camera. You can allow it in the browser or phone settings.';
  if (name === 'NotFoundError') text = 'No camera found.';
  return { text, canUsePhoto: true };
}

const DECODER_PROBLEM: Problem = { text: 'The scanner could not be loaded.', canUsePhoto: false };

interface ViewProps {
  onCode: (code: string) => void;
  onProblem: (problem: Problem) => void;
}

/** The camera is on while this is on the screen, until the first barcode. */
function CameraView({ onCode, onProblem }: ViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const report = useEffectEvent(onCode);
  const fail = useEffectEvent(onProblem);

  useEffect(() => {
    const video = videoRef.current;
    if (video === null) return;
    const closed = new AbortController();
    const { signal } = closed;
    const isClosed = () => signal.aborted;

    const openCamera = async () => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      const tracks = stream.getTracks();
      const stop = () => {
        for (const track of tracks) track.stop();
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
            fail({ text: 'The camera stopped.', canUsePhoto: true });
          },
          { signal },
        );
      }
      video.srcObject = stream;
      await video.play();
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
      <p className="muted">Hold the barcode inside the box.</p>
    </>
  );
}

function PhotoField({ onCode }: { onCode: (code: string) => void }) {
  const [status, setStatus] = useState('');
  const read = async (file: File) => {
    setStatus('Reading the photo…');
    try {
      const image = await photoPixels(file);
      const code = await (await loadDecoder())(image);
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

/** The camera view; without a camera, a photo from a file input (M3d plan §6). */
export function ScanCamera({ onCode }: { onCode: (code: string) => void }) {
  const [problem, setProblem] = useState<Problem | null>(null);
  if (problem === null) return <CameraView onCode={onCode} onProblem={setProblem} />;
  return (
    <>
      <p role="alert">{problem.text}</p>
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
      {problem.canUsePhoto && <PhotoField onCode={onCode} />}
    </>
  );
}
