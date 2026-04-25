export type TransactionType = 'income' | 'expense';
export type Currency = 'INR';

export interface Transaction {
  id: string;
  date: Date;
  account: string;
  category: string;
  subcategory: string;
  note: string;
  amount: number;
  type: TransactionType;
  currency: Currency;
  originalAmount: number;
}
