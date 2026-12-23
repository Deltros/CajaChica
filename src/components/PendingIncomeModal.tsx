"use client";

import { useState } from "react";
import { Modal } from "./ExpenseModal";
import { formatCLP } from "@/lib/format";
import CategoryPicker from "./CategoryPicker";
import NumericInput from "./NumericInput";
import * as apiClient from "@/apiClient";
import { IncomeStatus } from "@/domain/enums";
import type { IncomeDTO } from "@/domain/types";

type Account = { id: string; name: string; isCreditCard: boolean };

type Props = {
  income: IncomeDTO;
  accounts: Account[];
  onClose: () => void;
  onSaved: () => void;
};

const FIELD_LABEL: React.CSSProperties = {
  display: "block", fontSize: 11, letterSpacing: "0.14em",
  textTransform: "uppercase", color: "var(--ink-3)", marginBottom: 6,
};
const FIELD_INPUT: React.CSSProperties = {
  width: "100%", fontFamily: "inherit", fontSize: 15,
  background: "var(--bg)", color: "var(--ink)",
  border: "1px solid var(--line)", borderRadius: 14,
  padding: "12px 14px", outline: "none", boxSizing: "border-box",
};

export default function PendingIncomeModal({ income, accounts, onClose, onSaved }: Props) {
  const debitAccounts = accounts.filter((a) => !a.isCreditCard);
  const [label, setLabel] = useState(income.label ?? "");
  const [amount, setAmount] = useState(String(income.amount));
  const [accountId, setAccountId] = useState(income.accountId);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    income.categories.map((c) => c.category.id)
  );
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setLoading(true);
    setError("");
    try {
      await action();
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setLoading(false);
    }
  }

  function save(status: IncomeStatus) {
    const parsedAmount = parseInt(amount);
    if (!(parsedAmount > 0)) { setError("Ingresa un monto mayor a 0"); return; }
    run(() => apiClient.updateIncome({
      id: income.id,
      label: label || null,
      amount: parsedAmount,
      accountId,
      status,
      categoryIds: selectedCategories,
    }));
  }

  const handleSave = () => save(IncomeStatus.PENDING);
  const handleConvert = () => save(IncomeStatus.RECEIVED);
  const handleDelete = () => run(() => apiClient.deleteIncome(income.id));

  return (
    <Modal title={income.label || income.account.name} eyebrow="Ingreso pendiente" onClose={onClose}>
      {/* Chip monto actual */}
      <div style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: "var(--pending-soft)", color: "var(--pending)",
        borderRadius: 99, padding: "4px 12px", fontSize: 12,
        fontWeight: 500, marginBottom: 18,
      }}>
        <span style={{ width: 6, height: 6, borderRadius: 99, background: "var(--pending)", display: "block" }} />
        + {formatCLP(income.amount)}
      </div>

      {/* Descripción */}
      <div style={{ marginBottom: 14 }}>
        <label style={FIELD_LABEL}>
          Descripción{" "}
          <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--ink-4)", fontSize: 11 }}>opcional</span>
        </label>
        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          style={FIELD_INPUT}
        />
      </div>

      {/* Monto */}
      <div style={{ marginBottom: 14 }}>
        <label style={FIELD_LABEL}>Monto · CLP</label>
        <NumericInput
          value={amount}
          onChange={setAmount}
          style={{
            ...FIELD_INPUT,
            fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
            fontVariantNumeric: "tabular-nums",
          }}
        />
      </div>

      {/* Cuenta */}
      {debitAccounts.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <label style={FIELD_LABEL}>Cuenta</label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            style={{ ...FIELD_INPUT, appearance: "auto" }}
          >
            {debitAccounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Categorías */}
      <div style={{ marginBottom: 20 }}>
        <label style={FIELD_LABEL}>
          Categorías{" "}
          <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--ink-4)", fontSize: 11 }}>opcional · múltiples</span>
        </label>
        <CategoryPicker selected={selectedCategories} onChange={setSelectedCategories} />
      </div>

      {error && (
        <p style={{ fontSize: 13, color: "var(--danger)", marginBottom: 12 }}>{error}</p>
      )}

      {/* Pasar a ingreso normal */}
      <button
        type="button"
        onClick={handleConvert}
        disabled={loading}
        style={{
          width: "100%", padding: "13px", borderRadius: 14, border: "none",
          background: "var(--pending)", color: "#fff",
          cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 500,
          marginBottom: 10, opacity: loading ? 0.5 : 1,
        }}
      >
        Pasar a ingreso normal
      </button>

      <div style={{ display: "flex", gap: 10 }}>
        {confirmDelete ? (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              style={{ flex: 1, padding: 13, borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink-2)", cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              style={{ flex: 1, padding: 13, borderRadius: 14, border: "none", background: "var(--danger)", color: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 500 }}
            >
              Sí, eliminar
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              style={{ flex: 1, padding: 13, borderRadius: 14, border: "1px solid var(--danger-soft)", background: "transparent", color: "var(--danger)", cursor: "pointer", fontFamily: "inherit", fontSize: 14 }}
            >
              Eliminar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              style={{ flex: 1, padding: 13, borderRadius: 14, border: "none", background: "var(--ink)", color: "var(--bg)", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 500, opacity: loading ? 0.5 : 1 }}
            >
              {loading ? "Guardando…" : "Guardar"}
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
