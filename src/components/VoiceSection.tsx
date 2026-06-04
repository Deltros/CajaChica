"use client";

import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { parseVoiceAmount } from "@/lib/parseVoiceAmount";

type Props = {
  onParsed: (amount: string, description: string) => void;
};

const LABEL: React.CSSProperties = {
  display: "block", fontSize: 11, letterSpacing: "0.14em",
  textTransform: "uppercase", color: "var(--ink-3)", marginBottom: 6,
};

export default function VoiceSection({ onParsed }: Props) {
  const { isListening, finalText, interimText, errorMsg, toggle } = useVoiceRecognition({
    onStop: (text) => {
      const { amount, description } = parseVoiceAmount(text);
      onParsed(amount !== null ? String(amount) : "", description);
    },
  });

  return (
    <div style={{ marginBottom: 4 }}>
      {/* Bars + button */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 32 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={isListening ? "voice-bar voice-bar--active" : "voice-bar"}
              style={{ animationDelay: `${i * 0.13}s` }}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={toggle}
          style={{
            width: 44, height: 44, borderRadius: 999, border: "none",
            background: isListening ? "var(--danger)" : "var(--accent)",
            color: "white", display: "flex", alignItems: "center",
            justifyContent: "center", cursor: "pointer", flexShrink: 0,
            transition: "background 0.2s",
          }}
          aria-label={isListening ? "Pausar" : "Reanudar"}
        >
          {isListening ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width={17} height={17}>
              <rect x="6" y="5" width="4" height="14" rx="1.5" />
              <rect x="14" y="5" width="4" height="14" rx="1.5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" width={17} height={17}>
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>
      </div>

      {/* Error */}
      {errorMsg && (
        <p style={{ fontSize: 12, color: "var(--danger)", textAlign: "center", margin: "0 0 10px" }}>
          {errorMsg}
        </p>
      )}

      {/* Transcription */}
      <div style={{ marginBottom: 18 }}>
        <label style={LABEL}>Transcripción</label>
        <div style={{
          padding: "11px 14px", borderRadius: 14,
          border: "1px solid var(--line)", background: "var(--bg-soft)",
          fontSize: 14, lineHeight: 1.5, minHeight: 48,
        }}>
          {finalText || interimText ? (
            <>
              <span style={{ color: "var(--ink)" }}>{finalText}</span>
              {interimText && <span style={{ color: "var(--ink-3)" }}>{interimText}</span>}
            </>
          ) : (
            <span style={{ color: "var(--ink-4)" }}>Lo que digas aparecerá aquí…</span>
          )}
        </div>
      </div>

      <div style={{ height: 1, background: "var(--line-soft)", margin: "0 0 20px" }} />
    </div>
  );
}
