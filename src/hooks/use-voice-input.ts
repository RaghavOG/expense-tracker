'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Speech-to-text through the browser's built-in Web Speech API: no key, no cost, nothing sent
 * to our server. Available in Chrome, Edge and Safari; Firefox has no support, so callers must
 * check `supported`. (Chrome and Safari may use their vendor's speech service to transcribe.)
 */

type SpeechResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;

type SpeechRecognizer = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: SpeechResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognizer;
  webkitSpeechRecognition?: new () => SpeechRecognizer;
};

/** If the browser goes this long without a word or an error, treat the recogniser as dead. */
const SILENCE_MS = 8000;

export const KEYBOARD_VOICE_HINT =
  'Now tap the mic on your keyboard and speak. No mic there? Turn on Dictation in Settings › General › Keyboard.';

/**
 * iPhone and iPad apps opened from the Home Screen expose speech recognition, but it can listen
 * forever without returning a result (https://bugs.webkit.org/show_bug.cgi?id=321436).
 * Keyboard dictation works there, so we use that instead.
 */
export function needsKeyboardDictation(nav: Navigator): boolean {
  return (nav as Navigator & { standalone?: boolean }).standalone === true && nav.maxTouchPoints > 0;
}

/** Must run directly inside the tap handler, or iOS will not open the keyboard. */
export function openKeyboard(input: HTMLInputElement | null) {
  // An input that already has focus only reopens the keyboard after a blur.
  input?.blur();
  input?.focus();
}

export type VoiceLang = 'en-IN' | 'hi-IN';

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone is blocked. Allow it in your browser’s site settings.',
  'service-not-allowed': 'Voice input is turned off in this browser.',
  'audio-capture': 'No microphone found.',
  'no-speech': 'Didn’t hear anything. Tap the mic and try again.',
  network: 'Voice input needs an internet connection.',
  'language-not-supported': 'This language isn’t supported by your browser.',
};

type Options = {
  onTranscript: (text: string) => void;
  /** Called once with the full sentence when the speaker stops. */
  onDone: (text: string) => void;
  onError: (message: string) => void;
};

export function useVoiceInput(options: Options) {
  const [supported, setSupported] = useState(false);
  const [viaKeyboard, setViaKeyboard] = useState(false);
  const [listening, setListening] = useState(false);
  const recognizer = useRef<SpeechRecognizer | null>(null);
  const handlers = useRef(options);
  handlers.current = options;

  useEffect(() => {
    const w = window as SpeechWindow;
    const keyboard = needsKeyboardDictation(navigator);
    setViaKeyboard(keyboard);
    setSupported(keyboard || Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    return () => {
      const active = recognizer.current;
      recognizer.current = null;
      active?.abort();
    };
  }, []);

  const start = useCallback((lang: VoiceLang) => {
    const w = window as SpeechWindow;
    const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Recognition || recognizer.current) return;

    const r = new Recognition();
    let text = '';
    let failed = false;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      clearTimeout(watchdog);
      // Ignore a recogniser that was replaced or whose component has gone away.
      if (recognizer.current !== r) return;
      recognizer.current = null;
      setListening(false);
      if (text && !failed) handlers.current.onDone(text);
    };
    const restartWatchdog = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => {
        if (recognizer.current !== r) return;
        if (!text) handlers.current.onError(ERRORS['no-speech']);
        finish();
        r.abort();
      }, SILENCE_MS);
    };
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (event) => {
      if (recognizer.current !== r) return;
      restartWatchdog();
      text = Array.from(event.results, (result) => result[0].transcript)
        .join(' ')
        .trim();
      handlers.current.onTranscript(text);
    };
    r.onerror = (event) => {
      if (recognizer.current !== r) return;
      failed = true;
      if (event.error !== 'aborted') {
        handlers.current.onError(ERRORS[event.error] ?? 'Voice input failed. Try again.');
      }
    };
    r.onend = finish;

    recognizer.current = r;
    try {
      r.start();
      setListening(true);
      restartWatchdog();
    } catch {
      recognizer.current = null;
      handlers.current.onError('Could not start the microphone. Try again.');
    }
  }, []);

  const stop = useCallback(() => recognizer.current?.stop(), []);

  return { supported, viaKeyboard, listening, start, stop };
}
