import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  Inbox,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Search,
  Send,
  StickyNote,
  User,
  Users,
  X,
} from 'lucide-react';
import { studentService } from '../services/studentService';
import {
  STICKY_COLORS,
  autographService,
  getStickyColor,
} from '../services/autographService';

export function AutographPage({
  groupCode,
  currentMember,
  onMemberAuthenticated,
  onLogout,
  onGoToRegister,
  initialSelectedStudentId,
  onClearInitialStudent,
}) {
  const [students, setStudents] = useState([]);
  const [myNotes, setMyNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbWarning, setDbWarning] = useState('');
  const [search, setSearch] = useState('');
  const [activeView, setActiveView] = useState('members'); // 'members' | 'inbox'

  // Quick email + passcode sign-in for returning members
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPasscode, setLoginPasscode] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Selected recipient modal (ONLY for sending a Sticky Note to another member)
  const [selectedRecipientId, setSelectedRecipientId] = useState(null);
  const [message, setMessage] = useState('');
  const [noteColor, setNoteColor] = useState('amber');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [authorName, setAuthorName] = useState(currentMember?.name || '');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [sentSuccessToast, setSentSuccessToast] = useState('');

  const displayGroup = (groupCode || 'Front-476').trim() || 'Front-476';

  const loadData = useCallback(async () => {
    setDbWarning('');
    try {
      const studentsList = await studentService.listByGroup(displayGroup);
      setStudents(studentsList);

      if (currentMember?.id) {
        const inboxNotes = await autographService
          .listForRecipient(currentMember.id)
          .catch((err) => {
            console.warn('autograph_notes table warning:', err);
            setDbWarning(
              'جدول autograph_notes لسه متعملش في Supabase — شغّل كود SQL الخاص بيه في SQL Editor عشان الرسائل تتحفظ أونلاين.'
            );
            return [];
          });
        setMyNotes(inboxNotes);
      } else {
        setMyNotes([]);
      }
    } catch (err) {
      console.error('Error loading autograph page:', err);
    } finally {
      setLoading(false);
    }
  }, [displayGroup, currentMember?.id]);

  useEffect(() => {
    loadData();
    const unsubStudents = studentService.subscribeGroup(displayGroup, loadData);
    const unsubMyNotes = currentMember?.id
      ? autographService.subscribeForRecipient(currentMember.id, loadData)
      : () => {};
    return () => {
      unsubStudents();
      unsubMyNotes();
    };
  }, [displayGroup, currentMember?.id, loadData]);

  useEffect(() => {
    if (initialSelectedStudentId) {
      if (currentMember?.id && initialSelectedStudentId === currentMember.id) {
        setActiveView('inbox');
      } else {
        setSelectedRecipientId(initialSelectedStudentId);
      }
      onClearInitialStudent?.();
    }
  }, [initialSelectedStudentId, currentMember?.id, onClearInitialStudent]);

  useEffect(() => {
    if (currentMember?.name) {
      setAuthorName(currentMember.name);
    }
  }, [currentMember?.name]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.personality_title || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const selectedRecipient = useMemo(
    () => students.find((s) => s.id === selectedRecipientId) || null,
    [students, selectedRecipientId]
  );

  const handleQuickLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!loginEmail.trim() || !loginPasscode.trim()) return;
    setLoginLoading(true);
    try {
      const res = await studentService.verifyLogin(loginEmail, displayGroup, loginPasscode);
      if (res.status === 'not_found') {
        setLoginError('الإيميل ده مش مسجل في الجروب لسه — سجّل حساب جديد من تبويب «التسجيل».');
      } else if (res.status === 'wrong_passcode') {
        setLoginError('الرقم السري غير صحيح، جرب تاني.');
      } else if (res.student) {
        onMemberAuthenticated?.(res.student);
        setLoginEmail('');
        setLoginPasscode('');
      }
    } catch {
      setLoginError('تعذر التحقق من البيانات، جرب تاني.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleCardClick = (st) => {
    if (currentMember?.id && st.id === currentMember.id) {
      setActiveView('inbox');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSelectedRecipientId(st.id);
    setMessage('');
    setSubmitError('');
    setIsAnonymous(false);
    setAuthorName(currentMember?.name || '');
    setNoteColor('amber');
  };

  const handleSendStickyNote = async (e) => {
    e.preventDefault();
    if (!selectedRecipient || !message.trim()) return;
    setSubmitError('');

    if (!isAnonymous && !authorName.trim()) {
      setSubmitError('اكتب اسمك أو اختار «مجهول».');
      return;
    }

    setSubmitting(true);
    try {
      await autographService.addNote({
        groupCode: displayGroup,
        recipientStudentId: selectedRecipient.id,
        authorName: isAnonymous ? 'مجهول' : authorName.trim(),
        isAnonymous,
        message: message.trim(),
        noteColor,
      });

      const recipientName = selectedRecipient.name;
      setSelectedRecipientId(null);
      setMessage('');
      setSentSuccessToast(`تم إرسال الـ Sticky Note الخاصة بيك لـ ${recipientName} بنجاح!`);
      setTimeout(() => setSentSuccessToast(''), 4000);

      confetti({
        particleCount: 35,
        spread: 55,
        origin: { y: 0.65 },
        colors: ['#6366F1', '#06B6D4', '#FBBF24', '#FB7185'],
      });
    } catch (err) {
      setSubmitError(
        err?.message || 'تعذر إرسال الرسالة، تأكد من تشغيل جدول autograph_notes في Supabase.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
        <p className="text-sm font-semibold">جاري تحميل دفتر الأوتوجراف...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6 pb-4">
      {/* Header + Sub-tabs (Send to Group vs My Private Inbox) */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-300">
            <StickyNote className="w-4 h-4 shrink-0" />
            <span className="font-brand">{displayGroup}</span>
            <span className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Lock className="w-3 h-3" />
              <span>رسائل كل شخص خاصة بيه هو بس</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white">دفتر الأوتوجراف</h1>
        </div>

        {/* View Switcher (Full width segmented control on mobile!) */}
        <div className="grid grid-cols-2 md:flex items-center gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-800 w-full md:w-auto">
          <button
            type="button"
            onClick={() => setActiveView('members')}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold active:scale-95 transition cursor-pointer ${
              activeView === 'members'
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>أعضاء الجروب ({students.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('inbox')}
            className={`flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs font-bold active:scale-95 transition cursor-pointer ${
              activeView === 'inbox'
                ? 'bg-indigo-500 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>رسائلي الخاصة</span>
            {currentMember && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/15 text-[10px] font-black">
                {myNotes.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Sent Success Toast */}
      {sentSuccessToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fade-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{sentSuccessToast}</span>
        </div>
      )}

      {dbWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{dbWarning}</span>
        </div>
      )}

      {/* VIEW 1: MY PRIVATE INBOX */}
      {activeView === 'inbox' && (
        <section className="space-y-5 animate-fade-up">
          {!currentMember ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-8 max-w-md mx-auto text-center space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-extrabold text-white">افتح رسائلك الخاصة</h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  اكتب الإيميل والرقم السري اللي سجلت بيهم في <span className="font-brand text-indigo-300">{displayGroup}</span> عشان تشوف الـ Sticky Notes اللي اتبعتتلك أنت بس.
                </p>
              </div>

              <form onSubmit={handleQuickLogin} className="space-y-3 text-right">
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white text-left placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
                <input
                  type="password"
                  required
                  value={loginPasscode}
                  onChange={(e) => setLoginPasscode(e.target.value)}
                  placeholder="الرقم السري / كلمة السر..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
                {loginError && (
                  <p className="text-xs font-bold text-rose-300">{loginError}</p>
                )}
                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{loginLoading ? 'جاري التحقق...' : 'دخول وعرض رسائلي'}</span>
                </button>
              </form>

              <div className="pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => onGoToRegister?.()}
                  className="text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
                >
                  لسه مسجّلتش حساب؟ سجّل الآن ←
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0">
                    {currentMember.original_photo_url || currentMember.caricature_photo_url ? (
                      <img
                        src={
                          currentMember.caricature_mode === 'ai'
                            ? currentMember.caricature_photo_url
                            : currentMember.original_photo_url || currentMember.caricature_photo_url
                        }
                        alt={currentMember.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm font-bold text-indigo-300">
                        {currentMember.name.slice(0, 2)}
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-white">
                      رسائلك الخاصة يا {currentMember.name}
                    </h2>
                    <p className="text-xs text-slate-400">
                      مافيش أي حد تاني في الجروب يقدر يشوف الرسائل دي غيرك ({myNotes.length} Sticky Note)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveView('members')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                  >
                    ابعت ذكرى لزميلك ←
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogout?.()}
                    title="تسجيل خروج / تبديل الحساب"
                    className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {myNotes.length === 0 ? (
                <div className="glass-panel rounded-3xl py-16 px-6 text-center space-y-2">
                  <Inbox className="w-9 h-9 text-slate-500 mx-auto" />
                  <p className="text-slate-200 font-bold">
                    لسه مفيش Sticky Notes وصلتلك — أول ما حد يكتبلك هتظهرلك هنا فورًا!
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                  {myNotes.map((note, idx) => {
                    const style = getStickyColor(note.note_color);
                    return (
                      <div
                        key={note.id}
                        style={{ '--i': idx }}
                        className={`sticky-modern glass-sheen animate-stagger rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 ${style.cardClass}`}
                      >
                        <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line font-medium">
                          {note.message}
                        </p>

                        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold ${style.badgeClass}`}
                          >
                            {note.is_anonymous ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>مجهول</span>
                              </>
                            ) : (
                              <>
                                <User className="w-3 h-3" />
                                <span>{note.author_name}</span>
                              </>
                            )}
                          </span>

                          <span className="text-[11px] opacity-65">
                            {new Date(note.created_at).toLocaleDateString('ar-EG')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* VIEW 2: ALL GROUP MEMBERS (Click to Send a Private Sticky Note) */}
      {activeView === 'members' && (
        <section className="space-y-5 animate-fade-up">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-400">
              اضغط على أي شخص من الجروب عشان تبعتله Sticky Note خاصة توصله في صفحته هو بس.
            </p>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث بالاسم..."
                className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="glass-panel rounded-3xl py-16 px-6 text-center space-y-2">
              <p className="text-slate-200 font-bold">
                {students.length === 0
                  ? `لسه مفيش أعضاء مسجلين في ${displayGroup} — ابدأ بالتسجيل الأول.`
                  : 'مفيش عضو بالاسم ده.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5">
              {filteredStudents.map((st, idx) => {
                const isMe = Boolean(currentMember?.id && st.id === currentMember.id);
                const photo =
                  st.caricature_mode === 'ai'
                    ? st.caricature_photo_url
                    : st.original_photo_url || st.caricature_photo_url;

                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleCardClick(st)}
                    style={{ '--i': idx }}
                    className="glass-card glass-sheen animate-stagger rounded-2xl p-4 sm:p-5 text-right cursor-pointer group flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 shrink-0">
                        {photo ? (
                          <img
                            src={photo}
                            alt={st.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg font-black text-indigo-300 bg-indigo-500/15">
                            {st.name.slice(0, 2)}
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-extrabold text-white truncate">{st.name}</h3>
                          {isMe && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/35 text-indigo-300 text-[10px] font-bold shrink-0">
                              أنت
                            </span>
                          )}
                        </div>
                        {st.personality_title && (
                          <p className="text-xs font-semibold text-cyan-300 truncate">
                            {st.personality_title}
                          </p>
                        )}
                      </div>
                    </div>

                    {st.personality_summary && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {st.personality_summary}
                      </p>
                    )}

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                      {isMe ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                            <Lock className="w-3.5 h-3.5" />
                            <span>{myNotes.length} رسالة خاصة</span>
                          </span>
                          <span className="text-indigo-400 font-bold">اعرض رسائلي ←</span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                            <Lock className="w-3.5 h-3.5 text-slate-500" />
                            <span>رسائله خاصة بيه</span>
                          </span>
                          <span className="text-indigo-400 font-bold group-hover:translate-x-[-3px] transition-transform">
                            ابعت Sticky Note ←
                          </span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SEND-ONLY MODAL FOR OTHER MEMBERS (Never shows their received notes!) */}
      {selectedRecipient && (
        <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleSendStickyNote}
            className="glass-panel rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 sm:space-y-5 animate-fade-up my-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0">
                  {selectedRecipient.original_photo_url || selectedRecipient.caricature_photo_url ? (
                    <img
                      src={
                        selectedRecipient.caricature_mode === 'ai'
                          ? selectedRecipient.caricature_photo_url
                          : selectedRecipient.original_photo_url ||
                            selectedRecipient.caricature_photo_url
                      }
                      alt={selectedRecipient.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm font-bold text-indigo-300">
                      {selectedRecipient.name.slice(0, 2)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    ابعت Sticky Note لـ {selectedRecipient.name}
                  </h2>
                  <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                    <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>الرسالة هتظهر لـ {selectedRecipient.name} هو بس</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRecipientId(null)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs font-bold">
                {submitError}
              </div>
            )}

            {/* Colored Sticky Note Preview Container */}
            <div
              className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                getStickyColor(noteColor).cardClass
              }`}
            >
              <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-bold text-slate-200">اختار لون الـ Sticky Note</span>
                <div className="flex items-center gap-2.5">
                  {STICKY_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => setNoteColor(c.id)}
                      className={`w-6 h-6 rounded-full transition cursor-pointer ${
                        noteColor === c.id
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.swatch }}
                    />
                  ))}
                </div>
              </div>

              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`اكتب كلمة حلوة أو ذكرى لـ ${selectedRecipient.name}...`}
                className="w-full px-4 py-3 rounded-xl bg-slate-950/60 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-white/40 resize-none"
              />
            </div>

            {/* Named vs Anonymous Toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAnonymous(false)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    !isAnonymous
                      ? 'bg-indigo-500 text-white border-indigo-400'
                      : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>باسمي</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAnonymous(true)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    isAnonymous
                      ? 'bg-indigo-500 text-white border-indigo-400'
                      : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>مجهول</span>
                </button>
              </div>

              {!isAnonymous && (
                <input
                  type="text"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="اكتب اسمك..."
                  className="sm:w-52 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedRecipientId(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 text-white text-xs font-extrabold hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'جاري الإرسال...' : 'إرسال الـ Sticky Note'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
