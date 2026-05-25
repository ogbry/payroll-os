// Philippine payroll computation engine

export interface PayrollInputs {
  basicSalary: number;    // monthly
  dailyRate: number;
  hourlyRate: number;
  daysWorked: number;
  overtimeHours: number;
  allowances: number;
  loanDeductions: number;
  cashAdvanceDeductions: number;
  settings: {
    overtimeRatePercentage: number;
    nightDifferentialPercentage: number;
    sssEnabled: boolean;
    philhealthEnabled: boolean;
    pagibigEnabled: boolean;
    taxEnabled: boolean;
  };
}

export interface PayrollResult {
  daysWorked: number;
  basePay: number;
  overtimePay: number;
  nightDifferential: number;
  allowances: number;
  grossPay: number;
  sssDeduction: number;
  philhealthDeduction: number;
  pagibigDeduction: number;
  taxDeduction: number;
  loanDeductions: number;
  cashAdvanceDeductions: number;
  totalDeductions: number;
  netPay: number;
}

// SSS employee contribution table (2024 rates, simplified)
function computeSSS(monthlyPay: number): number {
  const msc = Math.min(Math.max(monthlyPay, 4000), 30000);
  // Employee share is 4.5% of MSC
  return Math.round(msc * 0.045);
}

// PhilHealth: 5% of basic salary, employee pays 2.5%
// Minimum ₱250/month applies only when salary >= ₱10,000 (below that, use actual rate)
function computePhilHealth(monthlyPay: number): number {
  const contribution = monthlyPay * 0.025;
  const max = 5000;
  return Math.min(contribution, max);
}

// Pag-IBIG: 2% of salary up to ₱5,000, capped at ₱100
function computePagIbig(monthlyPay: number): number {
  return Math.min(monthlyPay * 0.02, 100);
}

// BIR withholding tax — TRAIN Law monthly brackets
function computeTax(taxableIncome: number): number {
  if (taxableIncome <= 20833) return 0;
  if (taxableIncome <= 33332) return (taxableIncome - 20833) * 0.20;
  if (taxableIncome <= 66666) return 2500 + (taxableIncome - 33333) * 0.25;
  if (taxableIncome <= 166666) return 10833 + (taxableIncome - 66667) * 0.30;
  if (taxableIncome <= 666666) return 40833.33 + (taxableIncome - 166667) * 0.32;
  return 200833.33 + (taxableIncome - 666667) * 0.35;
}

export function computePayroll(inputs: PayrollInputs): PayrollResult {
  const {
    dailyRate, hourlyRate, daysWorked, overtimeHours,
    allowances, loanDeductions, cashAdvanceDeductions, settings,
  } = inputs;

  const basePay = dailyRate * daysWorked;
  const overtimePay = overtimeHours * hourlyRate * (settings.overtimeRatePercentage / 100);
  const nightDifferential = 0; // requires separate night-hours tracking; placeholder
  const grossPay = basePay + overtimePay + nightDifferential + allowances;

  // Mandatory deductions based on monthly equivalent
  // For semi-monthly, multiply gross by 2 to get monthly equivalent for contribution base
  // Only compute if the employee actually has earnings this period
  const monthlyEquivalent = inputs.basicSalary > 0 ? inputs.basicSalary : grossPay * 2;
  const hasEarnings = grossPay > 0;

  const sssDeduction = (settings.sssEnabled && hasEarnings) ? computeSSS(monthlyEquivalent) / 2 : 0;
  const philhealthDeduction = (settings.philhealthEnabled && hasEarnings) ? computePhilHealth(monthlyEquivalent) / 2 : 0;
  const pagibigDeduction = (settings.pagibigEnabled && hasEarnings) ? computePagIbig(monthlyEquivalent) / 2 : 0;

  const mandatoryDeductions = sssDeduction + philhealthDeduction + pagibigDeduction;
  const taxableIncome = grossPay - mandatoryDeductions;
  // Tax computed on monthly basis then halved for semi-monthly
  const taxDeduction = settings.taxEnabled ? computeTax(taxableIncome * 2) / 2 : 0;

  const totalDeductions = sssDeduction + philhealthDeduction + pagibigDeduction + taxDeduction + loanDeductions + cashAdvanceDeductions;
  const netPay = Math.max(0, grossPay - totalDeductions);

  return {
    daysWorked,
    basePay: round2(basePay),
    overtimePay: round2(overtimePay),
    nightDifferential: round2(nightDifferential),
    allowances: round2(allowances),
    grossPay: round2(grossPay),
    sssDeduction: round2(sssDeduction),
    philhealthDeduction: round2(philhealthDeduction),
    pagibigDeduction: round2(pagibigDeduction),
    taxDeduction: round2(taxDeduction),
    loanDeductions: round2(loanDeductions),
    cashAdvanceDeductions: round2(cashAdvanceDeductions),
    totalDeductions: round2(totalDeductions),
    netPay: round2(netPay),
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
