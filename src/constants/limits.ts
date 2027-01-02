export const MB = 1024 * 1024;
export const attachmentLimitMB = 25;
export const recordingLimitMs = 60000;
export const minuteMs = 60000;
export const dayMs = 24 * 60 * minuteMs;
export const storageLimitMB = (plus: boolean) => (plus ? 500 : 100);
export const defaultUnlock = (now: number) =>
  Math.floor((now + dayMs) / minuteMs) * minuteMs;
