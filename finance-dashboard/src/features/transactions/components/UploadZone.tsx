import { useRef, useState, type DragEvent } from 'react';
import { Upload, FileSpreadsheet, Loader2 } from 'lucide-react';
import { excelParser } from '@/lib/parsers/excelParser';
import { useTransactionStore } from '@/stores/transactionStore';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

interface UploadState {
  status: 'idle' | 'parsing' | 'success' | 'partial' | 'error';
  message: string;
  errors: string[];
  importedCount: number;
}

export function UploadZone() {
  const addTransactions = useTransactionStore((s) => s.addTransactions);
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>({
    status: 'idle',
    message: '',
    errors: [],
    importedCount: 0,
  });

  function handleFile(file: File) {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setUploadState({
        status: 'error',
        message: 'Invalid file type. Please upload an .xlsx or .xls file.',
        errors: [],
        importedCount: 0,
      });
      return;
    }
    setSelectedFile(file);
    setUploadState({ status: 'idle', message: '', errors: [], importedCount: 0 });
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  async function handleImport() {
    if (!selectedFile) return;
    setUploadState({ status: 'parsing', message: '', errors: [], importedCount: 0 });

    try {
      const result = await excelParser.parse(selectedFile);

      if (result.data.length === 0 && result.errors.length > 0) {
        setUploadState({
          status: 'error',
          message: result.errors[0] ?? 'Failed to parse file.',
          errors: result.errors.slice(1),
          importedCount: 0,
        });
        return;
      }

      addTransactions(result.data);

      if (result.errors.length > 0) {
        setUploadState({
          status: 'partial',
          message: `Imported ${result.data.length} transaction(s) with ${result.errors.length} row error(s).`,
          errors: result.errors,
          importedCount: result.data.length,
        });
      } else {
        setUploadState({
          status: 'success',
          message: `Successfully imported ${result.data.length} transaction(s).`,
          errors: [],
          importedCount: result.data.length,
        });
        setSelectedFile(null);
      }
    } catch (err) {
      setUploadState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unexpected error during parsing.',
        errors: [],
        importedCount: 0,
      });
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="Upload Excel file"
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-10 cursor-pointer transition-colors',
          dragging
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50 hover:bg-muted/50'
        )}
      >
        <Upload className="h-10 w-10 text-muted-foreground" />
        <div className="text-center">
          <p className="font-medium">Drag & drop your Excel file here</p>
          <p className="text-sm text-muted-foreground">or click to browse (.xlsx, .xls)</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
      </div>

      {/* Selected file info */}
      {selectedFile && (
        <div className="flex items-center gap-3 rounded-md border bg-muted/30 px-4 py-3">
          <FileSpreadsheet className="h-5 w-5 text-green-600 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(selectedFile.size)}</p>
          </div>
          <Button
            onClick={() => { void handleImport(); }}
            disabled={uploadState.status === 'parsing'}
            size="sm"
          >
            {uploadState.status === 'parsing' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Parsing…
              </>
            ) : (
              'Import'
            )}
          </Button>
        </div>
      )}

      {/* Result alerts */}
      {uploadState.status === 'success' && (
        <Alert className="border-green-500/50 text-green-700 dark:text-green-400">
          <AlertTitle>Import successful</AlertTitle>
          <AlertDescription>{uploadState.message}</AlertDescription>
        </Alert>
      )}

      {uploadState.status === 'partial' && (
        <Alert variant="warning">
          <AlertTitle>Partial import</AlertTitle>
          <AlertDescription>
            <p>{uploadState.message}</p>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs">View row errors</summary>
              <ul className="mt-1 space-y-1">
                {uploadState.errors.map((e, i) => (
                  <li key={i} className="text-xs font-mono">{e}</li>
                ))}
              </ul>
            </details>
          </AlertDescription>
        </Alert>
      )}

      {uploadState.status === 'error' && (
        <Alert variant="destructive">
          <AlertTitle>Import failed</AlertTitle>
          <AlertDescription>
            <p>{uploadState.message}</p>
            <p className="mt-1 text-xs">
              Expected columns: Date, Account, Category, Subcategory, Note, INR, Income/Expense
            </p>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
