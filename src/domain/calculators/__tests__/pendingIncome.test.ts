import { describe, it, expect } from "vitest";
import { computeAccountBalance } from "../accountBalance";
import { computePeriodSummary } from "../periodSummary";
import { EntrySource, ExpenseType, IncomeStatus } from "../../enums";
import type { ExpenseEntry, IncomeEntry } from "../../types";

const DEBIT = { id: "debit", isCreditCard: false };
const CREDIT = { id: "credit", isCreditCard: true };
const YEAR = 2026;
const MONTH = 5;
const TODAY = new Date("2026-05-21T12:00:00Z"); // 10 days left
const DATE = "2026-05-01T00:00:00Z";

const income = (amount: number, status?: IncomeStatus, accountId = DEBIT.id): IncomeEntry => ({
  accountId, amount, source: EntrySource.USER, status, date: DATE,
});
const expense = (amount: number, type: ExpenseType): ExpenseEntry => ({
  accountId: DEBIT.id, amount, type, source: EntrySource.USER, date: DATE,
});

const expenses = [expense(30_000, ExpenseType.VARIABLE), expense(20_000, ExpenseType.PENDING)];

describe("Ingresos pendientes", () => {
  it("no suman al saldo de la cuenta, solo al saldo con pendientes", () => {
    const r = computeAccountBalance(
      DEBIT, [income(100_000, IncomeStatus.RECEIVED), income(50_000, IncomeStatus.PENDING)], expenses, [], [], YEAR, MONTH,
    );
    expect(r.balance).toBe(70_000);
    expect(r.pendingIncome).toBe(50_000);
    expect(r.balanceWithPending).toBe(100_000);
  });

  it("quedan fuera de totalIncome y suman al gasto diario con pendientes", () => {
    const s = computePeriodSummary(
      [DEBIT], [income(100_000), income(50_000, IncomeStatus.PENDING)], expenses, [], [], YEAR, MONTH, TODAY,
    );
    expect(s.totalIncome).toBe(100_000);
    expect(s.totalPendingIncome).toBe(50_000);
    expect(s.remaining).toBe(70_000);
    expect(s.dailyBudget).toBe(7_000);
    expect(s.dailyBudgetWithPending).toBe(10_000);
    expect(s.effectiveTotalVariable).toBe(30_000);
  });

  it("al pasar a recibido el saldo coincide con el proyectado", () => {
    const before = computeAccountBalance(DEBIT, [income(50_000, IncomeStatus.PENDING)], [], [], [], YEAR, MONTH);
    const after = computeAccountBalance(DEBIT, [income(50_000, IncomeStatus.RECEIVED)], [], [], [], YEAR, MONTH);
    expect(before.balance).toBe(0);
    expect(after.balance).toBe(before.balanceWithPending);
    expect(after.pendingIncome).toBe(0);
  });

  it("no alteran el saldo de una tarjeta de crédito", () => {
    const r = computeAccountBalance(CREDIT, [income(50_000, IncomeStatus.PENDING, CREDIT.id)], [], [], [], YEAR, MONTH);
    expect(r.balance).toBeCloseTo(0);
    expect(r.pendingIncome).toBe(0);
    expect(r.balanceWithPending).toBeCloseTo(0);
  });
});
