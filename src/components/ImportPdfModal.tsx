import React, { useState } from 'react';
import { FileUp, X, Check, Loader2, AlertCircle, FileText } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { loadPdfDocument } from '../lib/pdfUtils';
import { savePdfBuffer } from '../lib/db';

interface ImportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (
    pdfId: string,
    pdfFilename: string,
    pageCount: number,
    insertAtIndex?: number
  ) => void;
  targetInsertIndex?: number;
}

export const ImportPdfModal: React.FC<ImportPdfModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
  targetInsertIndex,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progressStatus, setProgressStatus] = useState<string>('');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (selected.type !== 'application/pdf' && !selected.name.endsWith('.pdf')) {
        setError('Please select a valid PDF file.');
        return;
      }
      setFile(selected);
      setError(null);
    }
  };

  const handleProcessPdf = async () => {
    if (!file) return;

    setIsLoading(true);
    setError(null);
    setProgressStatus('Reading PDF file bytes...');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfId = `pdf_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      setProgressStatus('Parsing PDF structure and pages...');
      const pdfDoc = await loadPdfDocument(pdfId, arrayBuffer);
      const pageCount = pdfDoc.numPages;

      if (pageCount === 0) {
        throw new Error('This PDF has 0 pages or is unreadable.');
      }

      setProgressStatus(`Saving PDF (${pageCount} pages) to storage...`);
      await savePdfBuffer(pdfId, file.name, arrayBuffer, pageCount);

      setProgressStatus('PDF loaded successfully!');
      onImportSuccess(pdfId, file.name, pageCount, targetInsertIndex);
      setIsLoading(false);
      onClose();
    } catch (err: any) {
      console.error('Failed to import PDF:', err);
      setError(err?.message || 'Failed to parse PDF file. Please try another PDF.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md text-slate-100 shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          disabled={isLoading}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 rounded-xl bg-purple-950/80 border border-purple-800 text-purple-400">
            <FileUp className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Import PDF Document</h3>
            <p className="text-xs text-slate-400">
              {targetInsertIndex !== undefined
                ? `Inserting pages at position ${targetInsertIndex + 1}`
                : 'Appends PDF pages directly into section'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-950/80 border border-red-800/80 rounded-xl text-red-200 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Drop Zone / File Input */}
        <div className="mb-5">
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-700 hover:border-purple-500 rounded-2xl p-6 cursor-pointer bg-slate-950/40 hover:bg-purple-950/20 transition-all text-center">
            <FileText className="w-10 h-10 text-slate-500 mb-2" />
            <span className="text-sm font-semibold text-slate-200">
              {file ? file.name : 'Click or Drag PDF file here'}
            </span>
            <span className="text-xs text-slate-500 mt-1">
              {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'Supports PDFs of any size'}
            </span>
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              disabled={isLoading}
              className="hidden"
            />
          </label>
        </div>

        {isLoading && (
          <div className="mb-5 p-3 bg-slate-800/80 rounded-xl text-xs text-purple-300 flex items-center space-x-2">
            <Loader2 className="w-4 h-4 animate-spin text-purple-400 shrink-0" />
            <span>{progressStatus}</span>
          </div>
        )}

        <div className="flex justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProcessPdf}
            disabled={!file || isLoading}
            className="px-5 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition-colors flex items-center space-x-2"
          >
            <span>Import Document</span>
          </button>
        </div>
      </div>
    </div>
  );
};
