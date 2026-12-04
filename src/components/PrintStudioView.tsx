import React, { useState } from 'react';
import { Download, Printer, RefreshCw } from 'lucide-react';
import { calculatePrintEstimate, formatRupiah } from '../data/catalog';
import { InvitationData } from '../types/invitation';
import { exportInvitationToPng } from '../utils/shareAndExport';
import { InvitationCard } from './InvitationCard';

interface PrintStudioViewProps {
  data: InvitationData;
  onChange: (patch: Partial<InvitationData>) => void;
  onRequestRefresh?: () => void;
}

export const PrintStudioView: React.FC<PrintStudioViewProps> = ({ data, onChange, onRequestRefresh }) => {
  const [downloadingSide, setDownloadingSide] = useState<'front' | 'back' | null>(null);
  const estimate = calculatePrintEstimate(data);

  const handleDownloadPng = async (side: 'front' | 'back') => {
    setDownloadingSide(side);
    try {
      await exportInvitationToPng(data, side);
    } finally {
      setDownloadingSide(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-[#ECE8E1]">
      {/* Studio Print Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-white px-6 py-3.5">
        <div className="flex flex-wrap items-center gap-5 text-xs text-stone-700">
          <label className="flex cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={data.showCropMarks}
              onChange={(e) => onChange({ showCropMarks: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#9A7B4F]"
            />
            Garis Potong (Crop Marks)
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={data.showBleedGuide}
              onChange={(e) => onChange({ showBleedGuide: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#9A7B4F]"
            />
            Batas Aman 3 mm
          </label>
          <label className="flex cursor-pointer items-center gap-2 font-medium">
            <input
              type="checkbox"
              checked={data.showQrOnPrint}
              onChange={(e) => onChange({ showQrOnPrint: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#9A7B4F]"
            />
            Sertakan QR Website
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={downloadingSide !== null}
            onClick={() => handleDownloadPng('front')}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 whitespace-nowrap shrink-0 hover:bg-stone-50 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingSide === 'front' ? 'Memproses...' : 'Unduh Depan (PNG)'}
          </button>
          <button
            type="button"
            disabled={downloadingSide !== null}
            onClick={() => handleDownloadPng('back')}
            className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 whitespace-nowrap shrink-0 hover:bg-stone-50 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingSide === 'back' ? 'Memproses...' : 'Unduh Isi (PNG)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-stone-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
          {onRequestRefresh && (
            <button
              type="button"
              onClick={onRequestRefresh}
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 whitespace-nowrap shrink-0 hover:bg-stone-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Calibrated A4 Print Sheet Preview */}
      <div className="no-print flex flex-1 flex-col items-center px-6 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2 text-xs text-stone-600">
          <span className="font-medium text-stone-800">Lembar Siap Cetak (A4 Landscape)</span>
          <span aria-hidden="true">·</span>
          <span>{estimate.format.name} ({estimate.format.dimensionsLabel})</span>
          <span aria-hidden="true">·</span>
          <span>Bahan: {estimate.paper.name} {estimate.paper.gsm}</span>
          <span aria-hidden="true">·</span>
          <span>Finishing: {estimate.finishing.name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular font-semibold text-stone-900">
            {data.printQuantity} pcs ({formatRupiah(estimate.totalPrice)})
          </span>
        </div>

        <div className="w-full max-w-[1040px] rounded-sm bg-white p-8 shadow-[0_20px_50px_-15px_rgba(28,25,23,0.18)] sm:p-12">
          <div className="mb-6 flex items-center justify-between border-b border-stone-200 pb-3 text-[11px] text-stone-500">
            <span>Aksara Atelier Print Proof · Kalibrasi 1:1</span>
            <span className="font-mono-tabular">
              Sisi Depan &amp; Sisi Dalam · {estimate.paper.thicknessMm}
            </span>
          </div>

          <div className="flex flex-col items-center justify-center gap-10 lg:flex-row lg:gap-12">
            <div className="flex flex-col items-center gap-3">
              <span className="text-[11px] font-medium tracking-wider text-stone-500 uppercase">
                Halaman 1 — Sampul Depan
              </span>
              <InvitationCard data={data} side="front" scale={0.9} showPrintGuides />
            </div>

            <div className="flex flex-col items-center gap-3">
              <span className="text-[11px] font-medium tracking-wider text-stone-500 uppercase">
                Halaman 2 — Isi &amp; QR Lokasi
              </span>
              <InvitationCard data={data} side="back" scale={0.9} showPrintGuides />
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Hidden Print Sheet that only appears on window.print() */}
      <div className="print-only-sheet hidden items-center justify-center gap-10 bg-white p-4">
        <InvitationCard data={data} side="front" scale={0.92} showPrintGuides />
        <InvitationCard data={data} side="back" scale={0.92} showPrintGuides />
      </div>
    </div>
  );
};
