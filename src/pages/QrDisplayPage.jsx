import React, { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowUpLeft,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  RefreshCw,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { studentService } from '../services/studentService';

export function QrDisplayPage({
  groupCode,
  onGroupCodeChange,
  onOpenStudentView,
  onOpenAutographForStudent,
}) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const displayGroup = (groupCode || 'Front-476').trim() || 'Front-476';
  const registrationUrl = `${window.location.origin}/?mode=register&group=${encodeURIComponent(displayGroup)}`;

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const list = await studentService.listByGroup(displayGroup);
      setStudents(list);
    } catch (err) {
      console.error('Failed to load group students:', err);
    } finally {
      setLoading(false);
    }
  }, [displayGroup]);

  useEffect(() => {
    loadStudents();
    const unsub = studentService.subscribeGroup(displayGroup, () => {
      loadStudents();
    });
    return unsub;
  }, [displayGroup, loadStudents]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 pb-4">
      {/* Modern Hero Projector Panel */}
      <section className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Info & Controls */}
          <div className="min-w-0 lg:col-span-7 space-y-4 sm:space-y-5 text-right">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" />
                <span>شاشة التسجيل السريع</span>
              </span>

              {studentService.isOnlineMode ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                  <Wifi className="w-3.5 h-3.5" />
                  <span>متصل أونلاين · Realtime</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>وضع المعاينة المحلي</span>
                </span>
              )}
            </div>

            <div>
              <h1 className="text-2xl sm:text-5xl font-black tracking-tight text-white leading-tight">
                امسح الكود وانضم لـ{' '}
                <span className="font-brand whitespace-nowrap text-transparent bg-clip-text bg-gradient-to-l from-indigo-400 via-cyan-300 to-rose-400">
                  {displayGroup}
                </span>
              </h1>
              <p className="text-xs sm:text-base text-slate-400 mt-2.5 leading-relaxed max-w-xl">
                اعرض الـ QR Code على الشاشة عشان أعضاء الجروب يسجلوا حساباتهم في ثواني، ويدخلوا بعدها مباشرة على دفتر الأوتوجراف يكتبوا ذكرياتهم لبعض.
              </p>
            </div>

            {/* Group Code Input & Actions */}
            <div className="min-w-0 rounded-2xl bg-slate-900/70 border border-slate-700/60 p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 min-w-0">
                <div className="flex-1 min-w-0">
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">
                    كود الجروب (Group Code)
                  </label>
                  <input
                    type="text"
                    value={groupCode}
                    onChange={(e) => onGroupCodeChange(e.target.value)}
                    placeholder="Front-476"
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-sm sm:text-base font-brand font-bold text-white text-left focus:outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                  />
                </div>

                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-xs font-bold text-slate-100 active:scale-95 transition cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span className="text-emerald-300">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-cyan-400" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenStudentView(displayGroup)}
                    className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-lg shadow-indigo-500/25 active:scale-95 transition cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>شاشة التسجيل</span>
                  </button>
                </div>
              </div>

              <div
                className="w-full max-w-full text-[11px] font-mono text-slate-400 truncate bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800 text-left overflow-hidden"
                dir="ltr"
              >
                {registrationUrl}
              </div>
            </div>
          </div>

          {/* Crisp Modern QR Card */}
          <div className="min-w-0 lg:col-span-5 flex flex-col items-center justify-center">
            <div className="p-4 sm:p-6 rounded-3xl bg-white shadow-2xl shadow-indigo-500/15 flex flex-col items-center gap-3 animate-gentle-float max-w-full">
              <QRCodeSVG
                value={registrationUrl}
                size={200}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
                level="M"
                className="w-44 h-44 sm:w-52 sm:h-52"
              />
              <div className="px-4 py-1 rounded-full bg-slate-900 text-white font-brand font-bold text-xs tracking-wider">
                {displayGroup}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Members Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                أعضاء <span className="font-brand text-indigo-300">{displayGroup}</span> ({students.length})
              </h2>
              <p className="text-xs text-slate-400">
                كل عضو يسجل بيظهر هنا لحظيًا — اضغط على أي كارت عشان تدخل صفحته في الأوتوجراف
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadStudents}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>

        {students.length === 0 ? (
          <div className="glass-panel rounded-3xl py-14 px-6 text-center space-y-2">
            <p className="font-bold text-slate-200">
              لسه مفيش أعضاء مسجلين في <span className="font-brand text-indigo-300">{displayGroup}</span>
            </p>
            <p className="text-xs text-slate-400">
              امسح الـ QR Code أو اضغط «افتح شاشة التسجيل» عشان تبدأ تسجيل أول حساب.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {students.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onOpenAutographForStudent(st.id)}
                style={{ '--i': idx }}
                className="glass-card animate-stagger rounded-2xl p-3 sm:p-4 text-right cursor-pointer group flex flex-col justify-between gap-2.5 sm:gap-3"
              >
                <div className="space-y-3">
                  <div className="relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-700/60">
                    {st.original_photo_url || st.caricature_photo_url ? (
                      <img
                        src={st.caricature_mode === 'ai' ? st.caricature_photo_url : (st.original_photo_url || st.caricature_photo_url)}
                        alt={st.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl font-black text-indigo-300 bg-gradient-to-br from-indigo-500/20 to-cyan-500/10">
                        {st.name.slice(0, 2)}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-base text-white truncate">{st.name}</h3>
                      <ArrowUpLeft className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition shrink-0" />
                    </div>
                    {st.personality_title && (
                      <span className="inline-block text-[11px] font-bold text-cyan-300">
                        {st.personality_title}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
