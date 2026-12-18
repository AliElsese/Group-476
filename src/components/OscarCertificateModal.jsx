import React, { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { Award, Download, Sparkles, X } from 'lucide-react';

export function OscarCertificateModal({ certificate, onClose }) {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  if (!certificate) return null;

  const handleDownload = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#090D16',
      });
      const link = document.createElement('a');
      link.download = `oscar-${certificate.winnerName}-${certificate.groupCode}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('PNG export failed:', err);
      alert('حصل مشكلة بسيطة أثناء تحميل الشهادة، جرب تاني.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="glass-panel rounded-3xl max-w-xl w-full p-5 sm:p-6 space-y-5 animate-fade-up my-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold text-base">
            <Sparkles className="w-5 h-5" />
            <span>شهادة الأوسكار جاهزة للمشاركة</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Exportable Dark Gold Certificate */}
        <div className="rounded-2xl overflow-hidden shadow-2xl">
          <div
            ref={cardRef}
            dir="rtl"
            className="relative p-4 sm:p-9 text-center bg-[#0B101E] border-2 border-amber-400/60"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 0%, rgba(251,191,36,0.22), transparent 58%), radial-gradient(circle at 85% 95%, rgba(99,102,241,0.2), transparent 50%)',
            }}
          >
            {/* Inner Gold Frame */}
            <div className="border border-amber-400/30 rounded-2xl p-4 sm:p-7 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold tracking-wide">
                <Award className="w-4 h-4" />
                <span className="font-brand">{certificate.groupCode} OFFICIAL AWARDS</span>
              </div>

              {/* Winner Avatar + Award Emoji */}
              <div className="relative w-24 h-24 mx-auto">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.35)] bg-slate-900 flex items-center justify-center">
                  {certificate.winnerPhoto ? (
                    <img
                      src={certificate.winnerPhoto}
                      alt={certificate.winnerName}
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-black text-amber-300">
                      {certificate.winnerName.slice(0, 2)}
                    </span>
                  )}
                </div>
                <span className="absolute -bottom-1 -left-1 w-9 h-9 rounded-full bg-slate-950 border-2 border-amber-400 flex items-center justify-center text-lg shadow-lg">
                  {certificate.awardEmoji}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-400">
                  تُمنح بكل تقدير وابتسامة إلى
                </p>
                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                  {certificate.winnerName}
                </h2>
              </div>

              <div className="py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-400/10 via-amber-300/20 to-amber-400/10 border border-amber-400/40 inline-block">
                <span className="block text-[11px] font-bold text-amber-200/80 mb-0.5">
                  لفوزه بلقب أوسكار الدفعة
                </span>
                <span className="text-xl sm:text-2xl font-black text-amber-300">
                  « {certificate.awardTitle} »
                </span>
              </div>

              {certificate.awardDescription && (
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  {certificate.awardDescription}
                </p>
              )}

              <div className="pt-4 border-t border-amber-400/20 flex items-center justify-between text-xs text-slate-400">
                <span className="font-brand font-bold text-indigo-300">
                  {certificate.groupCode}
                </span>
                <span>بتصويت الدفعة ({certificate.votesCount} صوت)</span>
                <span>{new Date().toLocaleDateString('ar-EG')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
          >
            إغلاق
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-l from-amber-400 to-amber-500 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-amber-500/20 hover:brightness-105 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? 'جاري التجهيز...' : 'تحميل شهادة الأوسكار PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
