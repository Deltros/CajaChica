// Browser Web Speech API — types and factory
// Declared locally because not all TypeScript DOM targets include these types.

export const SPEECH_LANG = "es-CL";

export interface SpeechRecognitionResultItem { transcript: string }
export interface SpeechRecognitionResult { isFinal: boolean; 0: SpeechRecognitionResultItem }
export interface SpeechRecognitionResultList { length: number; [i: number]: SpeechRecognitionResult }
export interface SpeechRecognitionEvent { resultIndex: number; results: SpeechRecognitionResultList }
export interface SpeechRecognitionErrorEvent { error: string }
export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onend:    (() => void) | null;
  onerror:  ((e: SpeechRecognitionErrorEvent) => void) | null;
}
export interface SpeechRecognitionConstructor { new(): SpeechRecognitionInstance }

export function getSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition ?? null;
}

export const SPEECH_ERROR_MESSAGES: Record<string, string> = {
  "not-allowed":         "Permiso de micrófono denegado. Revisa la configuración del navegador.",
  "network":             "Error de red. En Brave, desactiva Shields para este sitio.",
  "no-speech":           "No se detectó voz. Intenta de nuevo.",
  "audio-capture":       "No se encontró micrófono.",
  "service-not-allowed": "Servicio bloqueado. En Brave, desactiva Shields.",
};
