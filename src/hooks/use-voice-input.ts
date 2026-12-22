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
  const [listening, setListening] = useState(false);
  const recognizer = useRef<SpeechRecognizer | null>(null);
  const handlers = useRef(options);
  handlers.current = options;

  useEffect(() => {
    const w = window as SpeechWindow;
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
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
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    r.onresult = (event) => {
      text = Array.from(event.results, (result) => result[0].transcript)
        .join(' ')
        .trim();
      handlers.current.onTranscript(text);
    };
    r.onerror = (event) => {
      failed = true;
      if (event.error !== 'aborted') {
        handlers.current.onError(ERRORS[event.error] ?? 'Voice input failed. Try again.');
      }
    };
    r.onend = () => {
      // Ignore a recogniser that was replaced or whose component has gone away.
      if (recognizer.current !== r) return;
      recognizer.current = null;
      setListening(false);
      if (text && !failed) handlers.current.onDone(text);
    };

    recognizer.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      recognizer.current = null;
      handlers.current.onError('Could not start the microphone. Try again.');
    }
  }, []);

  const stop = useCallback(() => recognizer.current?.stop(), []);

  return { supported, listening, start, stop };
}
