// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openCameraForScan, takeCamera, UNUSED_AFTER_MS } from './camera.ts';

const stop = vi.fn();
const stream = { getTracks: () => [{ stop }] };
const getUserMedia = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  stop.mockReset();
  getUserMedia.mockReset().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
});
afterEach(() => {
  vi.useRealTimers();
});

it('hands over the camera opened by the tap once, then opens a new one', async () => {
  openCameraForScan();
  openCameraForScan(); // a double tap
  expect(getUserMedia).toHaveBeenCalledTimes(1);
  expect(await takeCamera()).toBe(stream);
  expect(getUserMedia).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(UNUSED_AFTER_MS);
  expect(stop).not.toHaveBeenCalled();
  await takeCamera();
  expect(getUserMedia).toHaveBeenCalledTimes(2);
});

it('turns the camera off when the scan screen never comes', async () => {
  openCameraForScan();
  await vi.advanceTimersByTimeAsync(UNUSED_AFTER_MS);
  expect(stop).toHaveBeenCalledTimes(1);
});

it('passes a refusal on', async () => {
  getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
  openCameraForScan();
  await expect(takeCamera()).rejects.toThrow('denied');
});
