/** The clip is drawn and its upload is a timer: no file is read and nothing is sent. */
export const CLIP = { name: 'swim.mp4', size: '48 MB' } as const;

export const CAPTION = 'First swim of the year. Cold, but worth it.';

/** What the pretend server takes to answer Post once it has the video. */
export const REPLY_MS = 300;
/** How far an upload gets when the tray makes it fail. */
export const FAIL_AT = 0.6;
/** How long the played post leaves a failure on show before it tries again. */
export const NOTICE_MS = 900;
/** A pace a careful typist keeps, so the played caption takes about as long as a real one. */
export const TYPE_MS = 120;
/** A wait this short after Post does not read as one. */
export const SHORT_MS = 1000;
/** The least time the lanes cover, so both cards are drawn to one scale. */
export const SPAN_MS = 12000;

export const UPLOAD_SECONDS = { min: 2, max: 12, start: 5 } as const;

/** One go at sending the video. */
export interface Try {
  from: number;
  /** When it ends, done or not. */
  to: number;
  /** How long the whole video takes. */
  full: number;
  fails: boolean;
}

export const seconds = (ms: number) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`;
