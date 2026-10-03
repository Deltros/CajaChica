import { formatCLP } from "@/lib/format";

type Props = {
  label: string;
  total: number;
  barColor: string;
  open: boolean;
  onToggle: () => void;
};

export default function CategoryHeader({ label, total, barColor, open, onToggle }: Props) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      style={{
        width: "100%", boxSizing: "border-box", border: "none", font: "inherit", textAlign: "left",
        padding: "10px 18px", display: "flex", alignItems: "center",
        justifyContent: "space-between", fontSize: 11, letterSpacing: "0.14em",
        textTransform: "uppercase", color: "var(--ink-3)", cursor: "pointer", userSelect: "none",
        background: "var(--bg-soft)", borderTop: "1px solid var(--line-soft)",
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, color: "var(--ink-2)" }}>
        <span style={{
          display: "block", width: 10, fontSize: 14, lineHeight: 1, letterSpacing: 0, color: "var(--ink-3)",
          transition: "transform 0.25s", transform: open ? "rotate(90deg)" : "none", textAlign: "center",
        }}>›</span>
        <span style={{ width: 3, height: 12, borderRadius: 99, background: barColor, display: "block", flexShrink: 0 }} />
        {label}
      </span>
      <span style={{ fontFamily: "var(--font-geist-mono), ui-monospace, monospace", fontWeight: 500, color: "var(--ink-2)" }}>
        {formatCLP(total)}
      </span>
    </button>
  );
}
