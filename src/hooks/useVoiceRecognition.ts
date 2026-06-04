"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getSpeechRecognition,
  SPEECH_LANG,
  SPEECH_ERROR_MESSAGES,
  type SpeechRecognitionEvent,
  type SpeechRecognitionErrorEvent,
  type SpeechRecognitionInstance,
} from "@/lib/speechRecognition";

type Options = {
  /** Called with the accumulated final text when recognition stops. */
  onStop?: (finalText: string) => void;
  /** Milliseconds to wait before auto-starting (avoids audio pipeline race). */
  autoStartDelay?: number;
};

export type VoiceRecognitionState = {
  isListening: boolean;
  finalText: string;
  interimText: string;
  errorMsg: string | null;
  toggle: () => void;
};

export function useVoiceRecognition({
  onStop,
  autoStartDelay = 350,
}: Options = {}): VoiceRecognitionState {
  const [isListening, setIsListening]   = useState(false);
  const [finalText, setFinalText]       = useState("");
  const [interimText, setInterimText]   = useState("");
  const [errorMsg, setErrorMsg]         = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const finalTextRef   = useRef("");
  const onStopRef      = useRef(onStop);
  onStopRef.current = onStop;

  const start = useCallback(() => {
    setErrorMsg(null);
    const SR = getSpeechRecognition();
    if (!SR) {
      setErrorMsg("Tu navegador no soporta reconocimiento de voz.");
      return;
    }

    const r = new SR();
    r.continuous      = true;
    r.interimResults  = true;
    r.lang            = SPEECH_LANG;

    r.onresult = (e: SpeechRecognitionEvent) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) {
          finalTextRef.current += e.results[i][0].transcript + " ";
        } else {
          interim += e.results[i][0].transcript;
        }
      }
      setFinalText(finalTextRef.current);
      setInterimText(interim);
    };

    r.onend = () => {
      setIsListening(false);
      setInterimText("");
      onStopRef.current?.(finalTextRef.current.trim());
    };

    r.onerror = (e: SpeechRecognitionErrorEvent) => {
      if (e.error === "aborted") return; // caused by our own abort() in cleanup
      setIsListening(false);
      setErrorMsg(SPEECH_ERROR_MESSAGES[e.error] ?? `Error: ${e.error}`);
    };

    recognitionRef.current = r;
    r.start();
    setIsListening(true);
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    if (isListening) stop(); else start();
  }, [isListening, start, stop]);

  useEffect(() => {
    const timer = setTimeout(start, autoStartDelay);
    return () => {
      clearTimeout(timer);
      recognitionRef.current?.abort();
    };
  }, [start, autoStartDelay]);

  return { isListening, finalText, interimText, errorMsg, toggle };
}
