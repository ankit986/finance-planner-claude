import * as XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import type { Transaction, TransactionType } from '@/types';

export interface ParseResult<T> {
  data: T[];
  errors: string[];
}

export interface FileParser<T> {
  parse(file: File): Promise<ParseResult<T>>;
  validate(headers: string[]): boolean;
}

const REQUIRED_COLUMNS = ['Date', 'Account', 'Category', 'Subcategory', 'Note', 'INR', 'Income/Expense'];

/**
 * Parses a "DD-MM-YYYY HH:mm:ss" string into a Date object.
 */
function parseDate(raw: string): Date {
  const trimmed = String(raw).trim();
  // Handle "DD-MM-YYYY HH:mm:ss" format
  const match = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}):(\d{2}))?$/);
  if (match) {
    const [, dd, mm, yyyy, hh = '00', min = '00', ss = '00'] = match;
    return new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`);
  }
  // Fallback: try native parse (handles Excel serial numbers via SheetJS pre-formatting)
  const d = new Date(trimmed);
  if (!isNaN(d.getTime())) return d;
  throw new Error(`Cannot parse date: "${raw}"`);
}

/**
 * Normalizes "Income/Expense" column value to TransactionType.
 */
function parseType(raw: string): TransactionType {
  const lower = String(raw).trim().toLowerCase();
  if (lower === 'income') return 'income';
  if (lower === 'expense') return 'expense';
  throw new Error(`Unknown transaction type: "${raw}"`);
}

class ExcelTransactionParser implements FileParser<Transaction> {
  /** Validates that all required column headers are present. */
  validate(headers: string[]): boolean {
    return REQUIRED_COLUMNS.every((col) => headers.includes(col));
  }

  /** Parses an .xlsx/.xls File and returns transactions with row-level errors. */
  async parse(file: File): Promise<ParseResult<Transaction>> {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return { data: [], errors: ['The workbook contains no sheets.'] };
    }
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
      raw: false,
    });

    if (rows.length === 0) {
      return { data: [], errors: ['The sheet is empty.'] };
    }

    const headers = Object.keys(rows[0] ?? {});
    if (!this.validate(headers)) {
      const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
      return {
        data: [],
        errors: [
          `Missing required columns: ${missing.join(', ')}. ` +
            `Expected: ${REQUIRED_COLUMNS.join(', ')}`,
        ],
      };
    }

    const data: Transaction[] = [];
    const errors: string[] = [];

    rows.forEach((row, index) => {
      const rowNum = index + 2; // 1-based + header row
      try {
        const dateRaw = String(row['Date'] ?? '').trim();
        const account = String(row['Account'] ?? '').trim();
        const category = String(row['Category'] ?? '').trim();
        const subcategory = String(row['Subcategory'] ?? '').trim();
        const note = String(row['Note'] ?? '').trim();
        const inrRaw = String(row['INR'] ?? '').trim();
        const typeRaw = String(row['Income/Expense'] ?? '').trim();

        // Skip fully empty rows
        if (!dateRaw && !account && !category && !inrRaw && !typeRaw) return;

        if (!dateRaw) throw new Error('Date is missing');
        if (!typeRaw) throw new Error('Income/Expense is missing');
        if (!inrRaw) throw new Error('INR amount is missing');

        const amount = parseFloat(inrRaw);
        if (isNaN(amount)) throw new Error(`Invalid amount: "${inrRaw}"`);

        data.push({
          id: uuidv4(),
          date: parseDate(dateRaw),
          account,
          category,
          subcategory,
          note,
          amount: Math.abs(amount),
          type: parseType(typeRaw),
          currency: 'INR',
          originalAmount: amount,
        });
      } catch (err) {
        errors.push(`Row ${rowNum}: ${err instanceof Error ? err.message : String(err)}`);
      }
    });

    return { data, errors };
  }
}

export const excelParser = new ExcelTransactionParser();
