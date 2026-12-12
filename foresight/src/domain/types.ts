import type { ISODate, DateFormatStyle, PeriodKey } from './dates';
import type { Minor, NumberFormatStyle } from './money';
import type { Schedule } from './schedule';

export type ID = string;
export type Timestamp = string; // ISO 8601 date-time

export type Workspace = 'demo' | 'personal';

// ─── Accounts ────────────────────────────────────────────────────────────────

export type AccountType = 'checking' | 'savings' | 'cash' | 'wallet' | 'credit_card' | 'investment' | 'other';

export interface Account {
  id: ID;
  name: string;
  type: AccountType;
  currency: string;
  institution?: string;
  color?: string;
  icon?: string;
  /**
   * Balance snapshot. Signed: assets are positive, money owed on a credit card is negative.
   * The current balance is this snapshot plus every completed transaction recorded after it
   * (see `transactionAppliesToBalance`), so history entered later is never applied twice.
   */
  openingBalance: Minor;
  openingDate: ISODate;
  openingSetAt: Timestamp;
  /** Credit cards only. Never counted as cash or wealth. */
  creditLimit?: Minor | null;
  includeInLiquid: boolean;
  includeInNetWorth: boolean;
  /** The whole balance is set aside and is not spending money. */
  earmarked: boolean;
  archived?: boolean;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Categories ──────────────────────────────────────────────────────────────

export interface Category {
  id: ID;
  name: string;
  icon: string;
  essential: boolean;
  custom: boolean;
  color?: string;
}

// ─── Transactions ────────────────────────────────────────────────────────────

export type TransactionType =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'refund'
  | 'debt_payment'
  | 'savings_transfer'
  | 'investment_contribution'
  | 'adjustment';

export type TransactionStatus = 'completed' | 'scheduled';

export type LinkKind = 'income' | 'obligation' | 'debt' | 'goal' | 'simulation';

/** Connects an actual transaction to the scheduled occurrence it settles. */
export interface OccurrenceLink {
  kind: LinkKind;
  sourceId: ID;
  occurrenceDate: ISODate;
}

export interface Transaction {
  id: ID;
  type: TransactionType;
  /** Positive amount. Adjustments are signed (the change applied to the account). */
  amount: Minor;
  date: ISODate;
  accountId: ID;
  /** Destination for transfers, savings transfers, contributions and card payments. */
  toAccountId?: ID | null;
  categoryId?: ID | null;
  description: string;
  notes?: string;
  tags: string[];
  status: TransactionStatus;
  link?: OccurrenceLink | null;
  debtId?: ID | null;
  goalId?: ID | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Income ──────────────────────────────────────────────────────────────────

export type IncomeType = 'salary' | 'freelance' | 'business' | 'bonus' | 'commission' | 'rental' | 'investment' | 'other';
export type Certainty = 'confirmed' | 'expected' | 'uncertain';

export interface AmountChange {
  effectiveDate: ISODate;
  amount: Minor;
}

export interface IncomeSource {
  id: ID;
  name: string;
  type: IncomeType;
  amount: Minor;
  accountId: ID;
  schedule: Schedule;
  certainty: Certainty;
  /** Inactive sources are excluded from forecasts (temporary scenario testing). */
  active: boolean;
  /** Future amount changes (raises, reduced hours). */
  changes: AmountChange[];
  skipped?: ISODate[];
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Recurring obligations ───────────────────────────────────────────────────

export type ObligationKind = 'bill' | 'subscription' | 'other';

export interface RecurringObligation {
  id: ID;
  name: string;
  kind: ObligationKind;
  amount: Minor;
  categoryId: ID;
  accountId: ID;
  schedule: Schedule;
  essential: boolean;
  /** Amount varies (utilities); the value is an estimate. */
  variable: boolean;
  active: boolean;
  skipped?: ISODate[];
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Debts ───────────────────────────────────────────────────────────────────

export type DebtType =
  | 'credit_card'
  | 'personal_loan'
  | 'student_loan'
  | 'vehicle_loan'
  | 'mortgage'
  | 'bnpl'
  | 'installment'
  | 'informal'
  | 'other';

/**
 * amortizing: interest accrues on the balance at `apr` (requires apr).
 * interest_free: payments reduce the principal one for one.
 * unknown: interest terms are not known; no interest is calculated or invented.
 */
export type InterestModel = 'amortizing' | 'interest_free' | 'unknown';

export interface ManualPayment {
  date: ISODate;
  amount: Minor;
}

export interface Debt {
  id: ID;
  name: string;
  type: DebtType;
  originalAmount?: Minor | null;
  /**
   * Outstanding principal (or the lender's reported balance) as of `balanceAsOf`, after any
   * payment made that day. Ignored for debts linked to a credit-card account, whose balance
   * is the account's balance.
   */
  principal: Minor;
  balanceAsOf: ISODate;
  apr?: number | null;
  interestModel: InterestModel;
  paymentAmount: Minor;
  schedule: Schedule;
  /** Known number of remaining scheduled payments, if the lender states it. */
  remainingPayments?: number | null;
  creditLimit?: Minor | null;
  /** Credit-card account that carries this balance. */
  linkedAccountId?: ID | null;
  /** Account the payments leave from. */
  paymentAccountId: ID;
  /** User-defined repayment schedule; replaces calculated payments when present. */
  manualSchedule?: ManualPayment[] | null;
  skipped?: ISODate[];
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Goals ───────────────────────────────────────────────────────────────────

export type GoalKind = 'emergency' | 'vacation' | 'car' | 'home' | 'education' | 'medical' | 'purchase' | 'custom';
export type Priority = 'high' | 'medium' | 'low';

export interface GoalContribution {
  amount: Minor;
  schedule: Schedule;
  /** Where contributions come from. Defaults to the goal's own account (an allocation). */
  sourceAccountId?: ID | null;
}

export interface SavingsGoal {
  id: ID;
  name: string;
  kind: GoalKind;
  target: Minor;
  /** Money already set aside for the goal, as of `allocatedAsOf`. */
  allocated: Minor;
  allocatedAsOf: ISODate;
  targetDate?: ISODate | null;
  priority: Priority;
  accountId: ID;
  contribution?: GoalContribution | null;
  icon?: string;
  notes?: string;
  isEmergencyFund: boolean;
  archived?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Assets ──────────────────────────────────────────────────────────────────

export type AssetType = 'cash' | 'savings' | 'stocks' | 'etfs' | 'bonds' | 'retirement' | 'crypto' | 'real_estate' | 'vehicle' | 'other';
export type Liquidity = 'liquid' | 'restricted' | 'illiquid';

export interface Valuation {
  date: ISODate;
  value: Minor;
}

export interface Asset {
  id: ID;
  name: string;
  type: AssetType;
  value: Minor;
  purchaseValue?: Minor | null;
  acquisitionDate?: ISODate | null;
  currency: string;
  liquidity: Liquidity;
  valuationDate: ISODate;
  /**
   * When set, this asset is a holding inside that account. The account balance already
   * counts it, so it is not added to net worth a second time.
   */
  accountId?: ID | null;
  valuations: Valuation[];
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

export interface BudgetPlan {
  id: ID;
  /** First period this plan applies to. Later periods inherit it until another plan starts. */
  period: PeriodKey;
  overall?: Minor | null;
  essential?: Minor | null;
  discretionary?: Minor | null;
  categories: Record<ID, Minor>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Simulations & scenarios ────────────────────────────────────────────────

export type PaymentMethod = 'upfront' | 'installments' | 'financed' | 'partial' | 'recurring' | 'custom';
export type InstallmentFrequency = 'weekly' | 'biweekly' | 'monthly';

export interface PurchaseInput {
  name: string;
  categoryId?: ID | null;
  price: Minor | null;
  date: ISODate;
  method: PaymentMethod;
  accountId?: ID | null;
  /** Down payment for partial / financed purchases. */
  upfront?: Minor | null;
  installmentCount?: number | null;
  installmentFrequency?: InstallmentFrequency;
  /** Annual percentage rate. Null means unknown, never assumed to be zero. */
  apr?: number | null;
  /** For financed purchases with unknown APR: the total interest/financing cost stated by the lender. */
  financingCostOverride?: Minor | null;
  /** One-time financing or origination fees paid on the purchase date. */
  fees?: Minor | null;
  firstPaymentDate?: ISODate | null;
  /** Other one-time costs (delivery, setup, taxes) paid on the purchase date. */
  extraCosts?: Minor | null;
  /** Ongoing ownership cost (insurance, maintenance, subscription). */
  recurringCost?: { amount: Minor; frequency: 'weekly' | 'monthly' | 'annually'; months?: number | null } | null;
  /** Recurring purchase: the subscription itself. */
  recurringMonths?: number | null;
  customSchedule?: ManualPayment[] | null;
  /** Edited installment amounts by index (generated schedules). */
  scheduleOverrides?: Record<number, Minor> | null;
  notes?: string;
}

export interface PurchaseSimulation {
  id: ID;
  name: string;
  input: PurchaseInput;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  committedAt?: Timestamp | null;
  /** Records created when the simulation was committed to the plan. */
  committedRefs?: { collection: CollectionName; id: ID }[] | null;
}

export type ScenarioCase = 'base' | 'optimistic' | 'conservative' | 'custom';

export type ScenarioChange =
  | { id: ID; kind: 'income_change'; target: 'primary' | 'all' | ID; mode: 'percent' | 'stop'; percent?: number; start: ISODate; end?: ISODate | null }
  | { id: ID; kind: 'new_income'; name: string; amount: Minor; schedule: Schedule; certainty: Certainty }
  | { id: ID; kind: 'expense_change'; target: ID | 'housing'; delta?: Minor | null; percent?: number | null; start: ISODate }
  | { id: ID; kind: 'new_expense'; name: string; amount: Minor; schedule: Schedule; essential: boolean }
  | { id: ID; kind: 'one_time_expense'; name: string; amount: Minor; date: ISODate }
  | { id: ID; kind: 'one_time_income'; name: string; amount: Minor; date: ISODate; certainty: Certainty }
  | { id: ID; kind: 'cancel_obligations'; ids: ID[]; start: ISODate }
  | { id: ID; kind: 'debt_extra'; debtId: ID; amount: Minor | 'payoff'; date: ISODate }
  | { id: ID; kind: 'new_debt'; name: string; proceeds: Minor; payment: Minor; count: number; start: ISODate; frequency: InstallmentFrequency }
  | { id: ID; kind: 'savings_change'; goalId: ID | 'all'; amount?: Minor | null; percent?: number | null; start: ISODate }
  | { id: ID; kind: 'discretionary_cut'; percent: number; start: ISODate }
  | { id: ID; kind: 'expense_stress'; percent: number; start: ISODate }
  | { id: ID; kind: 'purchase'; input: PurchaseInput };

export interface Scenario {
  id: ID;
  name: string;
  template?: string;
  caseType: ScenarioCase;
  /** Custom case only: which income certainty levels to include. */
  customMode?: ForecastMode;
  changes: ScenarioChange[];
  horizonMonths: number;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ─── Forecast snapshots, net worth history, alerts ──────────────────────────

export type ForecastMode = 'conservative' | 'base' | 'optimistic';

export interface ForecastSnapshotMonth {
  period: PeriodKey;
  income: Minor;
  expenses: Minor;
  debt: Minor;
  savings: Minor;
  closing: Minor;
  low: Minor;
  byCategory: Record<ID, Minor>;
}

export interface ForecastSnapshot {
  id: ID;
  createdAt: Timestamp;
  startDate: ISODate;
  mode: ForecastMode;
  startingLiquid: Minor;
  months: ForecastSnapshotMonth[];
  /** Planned purchases (committed simulations) known when the snapshot was taken. */
  plannedPurchases?: { id: ID; name: string; date: ISODate; amount: Minor }[];
  automatic: boolean;
}

export interface NetWorthSnapshot {
  id: ID;
  date: ISODate;
  assets: Minor;
  liabilities: Minor;
  liquid: Minor;
}

export interface DismissedAlert {
  id: ID; // alert key
  dismissedAt: Timestamp;
}

// ─── Preferences ─────────────────────────────────────────────────────────────

export type HorizonKey = '7d' | '30d' | '90d' | '6m' | '12m' | '24m';

export interface AffordabilityRules {
  /**
   * Comfortable requires the lowest remaining available cash (after the reserve) to be at least
   * this share of what it would be without the purchase…
   */
  comfortableShareOfBaseline: number;
  /** …and at least this many months of essential spending. */
  comfortableEssentialMonths: number;
  /** Months of forecast evaluated at minimum. */
  minHorizonMonths: number;
}

export interface Preferences {
  currency: string;
  numberFormat: NumberFormatStyle;
  dateFormat: DateFormatStyle;
  monthStartDay: number;
  minReserve: Minor;
  horizon: HorizonKey;
  forecastMode: ForecastMode;
  /** Conservative forecasts include "expected" income only if this is on. */
  includeExpectedInConservative: boolean;
  /** Estimated monthly spending not captured by scheduled bills (groceries, fuel, dining). */
  everydayEssential: Minor;
  everydayDiscretionary: Minor;
  /** Weekday (0–6) on which a week's everyday spending is assumed to leave. */
  everydayWeekday: number;
  hideBalances: boolean;
  reduceTransparency: boolean;
  haptics: boolean;
  notifications: { bills: boolean; lowBalance: boolean; goals: boolean; daysBefore: number };
  emergencyTarget: { mode: 'months' | 'amount'; months: number; amount: Minor };
  /** First date with complete records. Occurrences before it are never flagged as overdue. */
  trackingStart: ISODate;
  affordability: AffordabilityRules;
  onboarded: boolean;
  setupComplete: boolean;
}

// ─── Dataset ─────────────────────────────────────────────────────────────────

export interface FinanceData {
  schemaVersion: number;
  workspace: Workspace;
  meta: { generatedOn?: ISODate | null; modified?: boolean };
  prefs: Preferences;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  incomes: IncomeSource[];
  obligations: RecurringObligation[];
  debts: Debt[];
  goals: SavingsGoal[];
  assets: Asset[];
  budgets: BudgetPlan[];
  simulations: PurchaseSimulation[];
  scenarios: Scenario[];
  forecastSnapshots: ForecastSnapshot[];
  netWorthSnapshots: NetWorthSnapshot[];
  dismissedAlerts: DismissedAlert[];
}

export const COLLECTIONS = [
  'accounts',
  'categories',
  'transactions',
  'incomes',
  'obligations',
  'debts',
  'goals',
  'assets',
  'budgets',
  'simulations',
  'scenarios',
  'forecastSnapshots',
  'netWorthSnapshots',
  'dismissedAlerts',
] as const;

export type CollectionName = (typeof COLLECTIONS)[number];

export type CollectionItem<C extends CollectionName> = FinanceData[C][number];
