"use client";

import { useState } from "react";
import { Modal } from "./ExpenseModal";
import CategoryPicker from "./CategoryPicker";
import NumericInput from "./NumericInput";
import * as apiClient from "@/apiClient";
import { IncomeStatus } from "@/domain/enums";

type Account = { id: string; name: string; type: string; isCreditCard: boolean };

export type EditIncome = {
  id: string;
  amount: number;
  label: string | null;
  accountId: string;
  status: IncomeStatus;
  categories: { category: { id: string; name: string } }[];
};

type Props = {
  periodId: string;
  accounts: Account[];
  editIncome?: EditIncome;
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

export default function IncomeModal({ periodId, accounts, editIncome, onClose, onSaved }: Props) {
  const isEditing = !!editIncome;
  const debitAccounts = accounts.filter((a) => !a.isCreditCard);
  const [accountId, setAccountId] = useState(editIncome?.accountId ?? debitAccounts[0]?.id ?? "");
  const [amount, setAmount] = useState(editIncome ? String(editIncome.amount) : "");
  const [label, setLabel] = useState(editIncome?.label ?? "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    editIncome?.categories.map((c) => c.category.id) ?? []
  );
  const [status, setStatus] = useState<IncomeStatus>(editIncome?.status ?? IncomeStatus.RECEIVED);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accountId) { setError("Selecciona una cuenta"); return; }
    setLoading(true);
    setError("");

    try {
      if (isEditing) {
        await apiClient.updateIncome({
          id: editIncome!.id,
          amount: parseInt(amount),
          label: label || null,
          accountId,
          status,
          categoryIds: selectedCategories,
        });
      } else {
        await apiClient.createIncome({
          periodId,
          accountId,
          amount: parseInt(amount),
          label: label || undefined,
          status,
          categoryIds: selectedCategories.length > 0 ? selectedCategories : undefined,
        });
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title={isEditing ? "Editar ingreso" : "Nuevo ingreso"} onClose={onClose}>
      <form onSubmit={handleSubmit}>

        {/* Cuenta */}
        <div style={{ marginBottom: 14 }}>
          <label style={FIELD_LABEL}>Cuenta</label>
          {debitAccounts.length > 0 ? (
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              style={{ ...FIELD_INPUT, appearance: "auto" }}
            >
              {debitAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.type === "BANK" ? "banco" : "efectivo"}
                </option>
              ))}
            </select>
          ) : (
            <p style={{ fontSize: 13, color: "var(--ink-4)", margin: 0 }}>
              No hay cuentas de débito disponibles.
            </p>
          )}
        </div>

        {/* Monto */}
        <div style={{ marginBottom: 14 }}>
          <label style={FIELD_LABEL}>Monto · CLP</label>
          <NumericInput
            value={amount}
            onChange={setAmount}
            placeholder="0"
            style={{
              ...FIELD_INPUT,
              fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
              fontVariantNumeric: "tabular-nums",
            }}
          />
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
            placeholder="ej: Sueldo, sobra mes anterior"
            style={FIELD_INPUT}
          />
        </div>

        {/* Categorías */}
        <div style={{ marginBottom: 14 }}>
          <label style={FIELD_LABEL}>
            Categorías{" "}
            <span style={{ textTransform: "none", letterSpacing: 0, color: "var(--ink-4)", fontSize: 11 }}>opcional · múltiples</span>
          </label>
          <CategoryPicker selected={selectedCategories} onChange={setSelectedCategories} />
        </div>

        {/* Pendiente */}
        <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", fontSize: 14, color: "var(--ink-2)", marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={status === IncomeStatus.PENDING}
            onChange={(e) => setStatus(e.target.checked ? IncomeStatus.PENDING : IncomeStatus.RECEIVED)}
            style={{ marginTop: 2 }}
          />
          <div>
            <p style={{ margin: "0 0 2px", fontWeight: 500, color: "var(--ink)" }}>Dejar como pendiente</p>
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-3)" }}>
              {status === IncomeStatus.PENDING
                ? "No suma al saldo hasta pasarlo a ingreso normal"
                : "El ingreso suma al saldo de inmediato"}
            </p>
          </div>
        </label>

        {error && (
          <p style={{ fontSize: 13, color: "var(--danger)", marginBottom: 12 }}>{error}</p>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button
            type="button"
            onClick={onClose}
            style={{ flex: 1, padding: 13, borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink-2)", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 500 }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            style={{ flex: 1, padding: 13, borderRadius: 14, border: "none", background: "var(--ink)", color: "var(--bg)", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 500, opacity: loading ? 0.5 : 1 }}
          >
            {loading ? (isEditing ? "Actualizando…" : "Guardando…") : (isEditing ? "Actualizar" : "Guardar")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
