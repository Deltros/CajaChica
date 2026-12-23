import { EntrySource, ExpenseType } from "../enums";
import type {
  AccountRef,
  AccountBalanceSummary,
  ExpenseEntry,
  IncomeEntry,
  InstallmentEntry,
  PlanEntry,
} from "../types";
import { isPendingIncome } from "./incomes";
import { installmentNumberForPeriod, isPendingPlan } from "./installments";

export function computeAccountBalance(
  account: AccountRef,
  incomes: IncomeEntry[],
  expenses: ExpenseEntry[],
  installments: InstallmentEntry[],
  allPlans: PlanEntry[],
  year: number,
  month: number,
): AccountBalanceSummary {
  const accountIncomes = incomes.filter((i) => i.accountId === account.id);
  const receivedIncomes = accountIncomes.filter((i) => !isPendingIncome(i));

  const inc = receivedIncomes.reduce((s, i) => s + i.amount, 0);

  const spent = expenses
    .filter((e) => e.accountId === account.id && e.type !== ExpenseType.PENDING)
    .reduce((s, e) => s + e.amount, 0);

  const accountInstallments = installments.filter((i) => !i.isPaid && i.plan.accountId === account.id);

  const instSpent = accountInstallments
    .filter((i) => !isPendingPlan(i.plan))
    .reduce((s, i) => s + i.amount, 0);

  // Installments of a not-yet-confirmed plan behave like PENDING expenses: shown, but not deducted.
  const pendingInstSpent = accountInstallments
    .filter((i) => isPendingPlan(i.plan))
    .reduce((s, i) => s + i.amount, 0);

  const pendingSpent = expenses
    .filter((e) => e.accountId === account.id && e.type === ExpenseType.PENDING)
    .reduce((s, e) => s + e.amount, 0) + pendingInstSpent;

  // Uses time-based offset because paidInstallments is never incremented (no payment confirmation
  // module exists yet). When a "mark as paid" module is added, replace installmentNumberForPeriod
  // with (totalInstallments - paidInstallments) so remaining debt reflects actual payments.
  const plansDebt = allPlans
    .filter((p) => p.accountId === account.id && !isPendingPlan(p))
    .reduce((s, p) => {
      const currentInstallment = installmentNumberForPeriod(p, year, month);
      const remaining = Math.max(0, p.totalInstallments - currentInstallment + 1);
      return s + remaining * p.installmentAmount;
    }, 0);

  const adjExpenses = expenses
    .filter((e) => e.accountId === account.id && e.source === EntrySource.BALANCE_ADJUST_TOTAL)
    .reduce((s, e) => s + e.amount, 0);

  const adjIncomes = receivedIncomes
    .filter((i) => i.source === EntrySource.BALANCE_ADJUST_TOTAL)
    .reduce((s, i) => s + i.amount, 0);

  const totalRemainingDebt = plansDebt + adjExpenses - adjIncomes;

  if (account.isCreditCard) {
    const postAdjUserSpent = expenses
      .filter(
        (e) =>
          e.accountId === account.id &&
          e.type !== ExpenseType.PENDING &&
          e.source === EntrySource.USER,
      )
      .reduce((s, e) => s + e.amount, 0);

    const balance = -(instSpent + adjExpenses - adjIncomes + postAdjUserSpent);

    return {
      accountId: account.id,
      balance,
      pendingSpent,
      // User incomes never affect a credit card balance, so there is nothing pending to project.
      pendingIncome: 0,
      balanceWithPending: balance - pendingSpent,
      totalRemainingDebt: totalRemainingDebt + postAdjUserSpent,
      postAdjUserSpent: 0,
    };
  }

  const balance = inc - spent - instSpent;
  const pendingIncome = accountIncomes
    .filter(isPendingIncome)
    .reduce((s, i) => s + i.amount, 0);

  return {
    accountId: account.id,
    balance,
    pendingSpent,
    pendingIncome,
    balanceWithPending: balance - pendingSpent + pendingIncome,
    totalRemainingDebt: 0,
    postAdjUserSpent: 0,
  };
}
