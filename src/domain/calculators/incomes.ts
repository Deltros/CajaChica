import { IncomeStatus } from "../enums";

export function isPendingIncome(income: { status?: IncomeStatus }): boolean {
  return income.status === IncomeStatus.PENDING;
}
