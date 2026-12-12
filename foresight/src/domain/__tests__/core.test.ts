import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoneyInput, roundMinor, splitEvenly } from '../money';
import { addMonths, daysInMonth, periodOf, periodRange } from '../dates';
import { occurrences } from '../schedule';
import { accountBalance, accountBalances, cashPosition, netWorth, overAllocations, availableCredit } from '../balances';
import { periodActuals } from '../planning';
import { account, data, goal, TODAY, txn } from './fixtures';

describe('money', () => {
  it('parses user input into integer minor units', () => {
    expect(parseMoneyInput('1,234.56')).toBe(123456);
    expect(parseMoneyInput('1234,5')).toBe(123450);
    expect(parseMoneyInput('$ 99')).toBe(9900);
    expect(parseMoneyInput('0.1')).toBe(10);
    expect(parseMoneyInput('abc')).toBeNull();
    expect(parseMoneyInput('')).toBeNull();
    expect(parseMoneyInput('1500', 'JPY')).toBe(1500);
  });
  it('avoids floating point drift', () => {
    expect(parseMoneyInput('0.1')! + parseMoneyInput('0.2')!).toBe(30);
    expect(roundMinor(2.5)).toBe(3);
    expect(roundMinor(-2.5)).toBe(-3);
  });
  it('formats consistently', () => {
    expect(formatMoney(123456)).toBe('$1,234.56');
    expect(formatMoney(-5000, { cents: false })).toBe('−$50');
    expect(formatMoney(123456, { style: 'dot_comma', currency: 'EUR' })).toBe('€1.234,56');
    expect(formatMoney(1234500, { compact: true })).toBe('$12.3k');
  });
  it('installment rounding reconciles to the total: $100 in 3 parts', () => {
    const parts = splitEvenly(10000, 3);
    expect(parts).toEqual([3334, 3333, 3333]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(10000);
    for (const [total, n] of [[99999, 7], [1, 3], [123457, 12]] as const) expect(splitEvenly(total, n).reduce((a, b) => a + b, 0)).toBe(total);
  });
});

describe('calendar scheduling', () => {
  it('clamps the 31st to the end of shorter months and returns to the 31st', () => {
    const dates = occurrences({ frequency: 'monthly', start: '2027-01-31' }, '2027-01-01', '2027-05-31');
    expect(dates).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
  });
  it('handles leap years', () => {
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(occurrences({ frequency: 'monthly', start: '2028-01-30' }, '2028-02-01', '2028-02-29')).toEqual(['2028-02-29']);
    expect(occurrences({ frequency: 'annually', start: '2028-02-29' }, '2028-01-01', '2032-12-31')).toEqual(['2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29']);
  });
  it('generates biweekly paydays, giving some months three', () => {
    const dates = occurrences({ frequency: 'biweekly', start: '2027-01-01' }, '2027-01-01', '2027-12-31');
    expect(dates.length).toBe(27);
    const perMonth = new Map<string, number>();
    for (const d of dates) perMonth.set(d.slice(0, 7), (perMonth.get(d.slice(0, 7)) ?? 0) + 1);
    expect([...perMonth.values()].filter((v) => v === 3).length).toBeGreaterThanOrEqual(2);
  });
  it('supports twice-monthly with end-of-month days', () => {
    expect(occurrences({ frequency: 'twice_monthly', start: '2027-02-01', daysOfMonth: [15, 31] }, '2027-02-01', '2027-03-31')).toEqual(['2027-02-15', '2027-02-28', '2027-03-15', '2027-03-31']);
  });
  it('respects end dates, custom intervals and explicit dates', () => {
    expect(occurrences({ frequency: 'weekly', start: '2027-03-01', end: '2027-03-20' }, '2027-03-01', '2027-12-31')).toEqual(['2027-03-01', '2027-03-08', '2027-03-15']);
    expect(occurrences({ frequency: 'custom', interval: 10, unit: 'day', start: '2027-03-01' }, '2027-03-01', '2027-03-31')).toEqual(['2027-03-01', '2027-03-11', '2027-03-21', '2027-03-31']);
    expect(occurrences({ frequency: 'custom', start: '2027-03-01', dates: ['2027-05-02', '2027-04-01'] }, '2027-03-01', '2027-12-31')).toEqual(['2027-04-01', '2027-05-02']);
    expect(occurrences({ frequency: 'once', start: '2027-04-01' }, '2027-03-01', '2027-12-31')).toEqual(['2027-04-01']);
  });
  it('jumps efficiently into long schedules without drift', () => {
    expect(occurrences({ frequency: 'monthly', start: '2001-01-31' }, '2027-02-01', '2027-02-28')).toEqual(['2027-02-28']);
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
  });
  it('defines financial periods by the start day', () => {
    expect(periodOf('2027-03-24', 25)).toBe('2027-02');
    expect(periodOf('2027-03-25', 25)).toBe('2027-03');
    expect(periodRange('2027-03', 25)).toEqual({ start: '2027-03-25', end: '2027-04-24' });
  });
});

describe('balances, transfers and net worth', () => {
  it('never applies historical transactions twice to a balance snapshot', () => {
    const chk = account('chk', 100000);
    const before = txn({ type: 'expense', amount: 5000, date: '2027-03-01', accountId: 'chk' });
    const sameDayEarlier = { ...txn({ type: 'expense', amount: 700, date: TODAY, accountId: 'chk' }), createdAt: '2027-03-09T23:00:00.000Z' };
    const after = txn({ type: 'expense', amount: 2500, date: '2027-03-11', accountId: 'chk' });
    expect(accountBalance(chk, [before, sameDayEarlier, after])).toBe(97500);
  });
  it('a $300 transfer from checking to savings keeps net worth unchanged', () => {
    const d = data({ accounts: [account('chk', 100000), account('sav', 50000, { type: 'savings' })] });
    const nwBefore = netWorth(d).netWorth;
    const liquidBefore = cashPosition(d).liquid;
    d.transactions.push(txn({ type: 'savings_transfer', amount: 30000, date: '2027-03-11', accountId: 'chk', toAccountId: 'sav' }));
    const b = accountBalances(d);
    expect(b.chk).toBe(70000);
    expect(b.sav).toBe(80000);
    expect(netWorth(d).netWorth).toBe(nwBefore);
    expect(cashPosition(d).liquid).toBe(liquidBefore);
    // Allocating the transferred money to a goal reduces unallocated spending cash, not net worth
    d.goals.push(goal('g', { allocated: 30000 }));
    expect(cashPosition(d).unallocated).toBe(liquidBefore - 30000);
    expect(netWorth(d).netWorth).toBe(nwBefore);
    // and a transfer is neither income nor spending
    const p = periodActuals(d, '2027-03');
    expect(p.income).toBe(0);
    expect(p.spending).toBe(0);
  });
  it('does not double count card purchases and card repayments', () => {
    const d = data({ accounts: [account('chk', 200000), account('card', 0, { type: 'credit_card', creditLimit: 500000 })] });
    d.transactions.push(txn({ type: 'expense', amount: 12000, date: '2027-03-12', accountId: 'card', categoryId: 'dining' }));
    d.transactions.push(txn({ type: 'debt_payment', amount: 12000, date: '2027-03-20', accountId: 'chk', toAccountId: 'card' }));
    const p = periodActuals(d, '2027-03');
    expect(p.spending).toBe(12000);
    expect(p.debtPayments).toBe(0);
    const b = accountBalances(d);
    expect(b.card).toBe(0);
    expect(b.chk).toBe(188000); // repayment left the liquid account
    expect(cashPosition(d).liquid).toBe(188000);
  });
  it('never counts a credit limit as cash or wealth', () => {
    const card = account('card', -50000, { type: 'credit_card', creditLimit: 500000 });
    const d = data({ accounts: [account('chk', 100000), card] });
    expect(cashPosition(d).liquid).toBe(100000);
    expect(netWorth(d).netWorth).toBe(50000);
    expect(availableCredit(card, -50000)).toBe(450000);
  });
  it('avoids double counting holdings and card debts', () => {
    const d = data({
      accounts: [account('chk', 100000), account('inv', 300000, { type: 'investment' }), account('card', -20000, { type: 'credit_card' })],
    });
    d.assets.push({ id: 'h', name: 'ETF', type: 'etfs', value: 300000, currency: 'USD', liquidity: 'liquid', valuationDate: TODAY, accountId: 'inv', valuations: [], createdAt: '', updatedAt: '' });
    d.assets.push({ id: 'car', name: 'Car', type: 'vehicle', value: 800000, currency: 'USD', liquidity: 'illiquid', valuationDate: TODAY, valuations: [], createdAt: '', updatedAt: '' });
    d.debts.push({ id: 'cd', name: 'Card', type: 'credit_card', principal: 99999, balanceAsOf: TODAY, interestModel: 'unknown', paymentAmount: 5000, schedule: { frequency: 'monthly', start: '2027-04-01' }, linkedAccountId: 'card', paymentAccountId: 'chk', createdAt: '', updatedAt: '' });
    d.debts.push({ id: 'loan', name: 'Loan', type: 'personal_loan', principal: 150000, balanceAsOf: TODAY, interestModel: 'unknown', paymentAmount: 5000, schedule: { frequency: 'monthly', start: '2027-04-01' }, paymentAccountId: 'chk', createdAt: '', updatedAt: '' });
    const nw = netWorth(d);
    expect(nw.assets).toBe(100000 + 300000 + 800000);
    expect(nw.liabilities).toBe(20000 + 150000);
    expect(nw.netWorth).toBe(1200000 - 170000);
    expect(nw.illiquidAssets).toBe(300000 + 800000);
  });
  it('caps protected funds at the balance and flags over-allocation', () => {
    const d = data({ accounts: [account('chk', 100000), account('sav', 50000, { type: 'savings' })] });
    d.goals.push(goal('a', { allocated: 40000 }), goal('b', { allocated: 30000 }));
    const pos = cashPosition(d);
    expect(pos.protected).toBe(50000);
    expect(pos.unallocated).toBe(100000);
    expect(overAllocations(d.goals, d.accounts, accountBalances(d))[0].overAllocatedBy).toBe(20000);
  });
  it('earmarked accounts are protected as a whole', () => {
    const d = data({ accounts: [account('chk', 100000), account('fund', 70000, { type: 'savings', earmarked: true })] });
    expect(cashPosition(d).protected).toBe(70000);
    expect(cashPosition(d).unallocated).toBe(100000);
  });
});
