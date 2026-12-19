import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  PERSONALITY_QUESTIONS,
  buildPersonalityProfile,
} from '../data/personalityQuestions';
import {
  compressImageFile,
  generateCaricature,
} from '../services/caricatureService';
import { studentService } from '../services/studentService';

const DEVICE_ACCOUNT_LOCK_KEY = 'front476_device_account_lock_v1';

function getDeviceLock() {
  try {
    const raw = localStorage.getItem(DEVICE_ACCOUNT_LOCK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setDeviceLock(profile) {
  try {
    localStorage.setItem(
      DEVICE_ACCOUNT_LOCK_KEY,
      JSON.stringify({
        id: profile.id,
        name: profile.name,
        email: (profile.email || '').trim().toLowerCase(),
        group_code: (profile.group_code || '').trim().toUpperCase(),
      })
    );
  } catch {
    // ignore
  }
}

const LOADING_MESSAGES = [
  'بنحلل إجاباتك وبنجهز بروفايلك...',
  'بنضبط تفاصيل الصورة والملامح...',
  'ثواني وبروفايلك يكون جاهز وسط الجروب...',
];

export function StudentRegisterPage({
  initialGroupCode = 'Front-476',
  onMemberAuthenticated,
  onGoToAutograph,
}) {
  const [step, setStep] = useState('register');
  const [deviceLock, setDeviceLockState] = useState(() => getDeviceLock());

  // Step 1: Registration fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [groupCode, setGroupCode] = useState(initialGroupCode || 'Front-476');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [checkingExisting, setCheckingExisting] = useState(false);
  const [welcomeBackNotice, setWelcomeBackNotice] = useState(false);

  // Step 2: Personality quiz + optional custom detail
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [customDetail, setCustomDetail] = useState('');

  // Step 3: Generating animation
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  // Step 4: Result profile
  const [savedProfile, setSavedProfile] = useState(null);
  const [showOriginalCompare, setShowOriginalCompare] = useState(false);

  useEffect(() => {
    if (initialGroupCode) {
      setGroupCode(initialGroupCode);
    }
  }, [initialGroupCode]);

  useEffect(() => {
    if (step !== 'generating') return;
    const timer = setInterval(() => {
      setLoadingMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [step]);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setPhotoLoading(true);
    try {
      const compressed = await compressImageFile(file, 768, 0.85);
      setPhotoDataUrl(compressed);
    } catch {
      setFormError('تعذر قراءة الصورة، جرب صورة تانية واضحة.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleContinueToQuiz = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('من فضلك اكتب اسمك.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setFormError('من فضلك اكتب إيميل صحيح.');
      return;
    }
    if (!passcode.trim() || passcode.trim().length < 4) {
      setFormError('من فضلك اكتب رقم سري أو كلمة سر (4 حروف أو أرقام على الأقل) لحماية رسائلك الخاصة.');
      return;
    }
    if (!groupCode.trim()) {
      setFormError('من فضلك اكتب كود الجروب.');
      return;
    }

    setCheckingExisting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanGroup = groupCode.trim().toUpperCase();

      // Check if this email already exists in Supabase
      const check = await studentService.verifyLogin(email, groupCode, passcode);
      if (check.status === 'wrong_passcode') {
        setFormError('الإيميل ده مسجل بالفعل، بس الرقم السري غير صحيح. اكتب الرقم السري الصحيح للدخول لحسابك.');
        return;
      }
      if (check.status === 'ok' && check.student) {
        setSavedProfile(check.student);
        setName(check.student.name);
        setPhotoDataUrl(check.student.original_photo_url || '');
        setAnswers(check.student.personality_answers || {});
        setWelcomeBackNotice(true);
        setDeviceLock(check.student);
        setDeviceLockState(getDeviceLock());
        onMemberAuthenticated?.(check.student);
        setStep('result');
        return;
      }

      // Enforce 1 account per device (blocks creating a 2nd account with a different email!)
      const activeLock = getDeviceLock();
      if (
        activeLock &&
        activeLock.group_code === cleanGroup &&
        activeLock.email !== cleanEmail
      ) {
        // Verify the locked account still exists in DB (in case admin cleared DB!)
        const lockedStillExists = await studentService.findByEmailAndGroup(
          activeLock.email,
          activeLock.group_code
        );
        if (lockedStillExists) {
          setFormError(
            `مسموح بحساب واحد وصورة كاريكاتير واحدة فقط لكل جهاز! هذا الجهاز مسجل بالفعل باسم "${activeLock.name}" (${activeLock.email}) — ادخل بنفس الإيميل والرقم السري بتاعك.`
          );
          return;
        } else {
          // Admin cleared the DB, so clear stale local device lock
          localStorage.removeItem(DEVICE_ACCOUNT_LOCK_KEY);
          setDeviceLockState(null);
        }
      }
    } catch (err) {
      console.warn('Lookup existing student skipped:', err);
    } finally {
      setCheckingExisting(false);
    }

    if (!photoDataUrl) {
      setFormError('من فضلك ارفع أو صوّر صورة واضحة لبروفايلك.');
      return;
    }

    setWelcomeBackNotice(false);
    setQuestionIndex(0);
    setStep('quiz');
  };

  const handleSelectOption = (questionId, optionId) => {
    const nextAnswers = { ...answers, [questionId]: optionId };
    setAnswers(nextAnswers);

    if (questionIndex < PERSONALITY_QUESTIONS.length - 1) {
      setTimeout(() => {
        setQuestionIndex((idx) => idx + 1);
      }, 200);
    }
  };

  const runGeneration = async (finalAnswers) => {
    setStep('generating');
    setLoadingMsgIdx(0);
    setFormError('');

    try {
      const personality = buildPersonalityProfile(finalAnswers, customDetail);
      const sourcePhoto = photoDataUrl || savedProfile?.original_photo_url;

      const { dataUrl: caricatureUrl, mode } = await generateCaricature({
        photoDataUrl: sourcePhoto,
        studentName: name,
        email: email.trim().toLowerCase(),
        groupCode: groupCode.trim().toUpperCase(),
        personality,
      });

      const saved = await studentService.saveStudentProfile({
        name,
        email,
        groupCode,
        passcode,
        originalPhotoDataUrl: sourcePhoto,
        caricaturePhotoDataUrl: caricatureUrl,
        personalityAnswers: { ...finalAnswers, custom_detail: customDetail.trim() },
        personalityTitle: personality.title,
        personalitySummary: personality.summary,
        caricatureMode: mode,
      });

      setSavedProfile(saved);
      setDeviceLock(saved);
      setDeviceLockState(getDeviceLock());
      onMemberAuthenticated?.(saved);
      setStep('result');
      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366F1', '#06B6D4', '#F43F5E', '#FBBF24'],
      });
    } catch (err) {
      console.error('Generation failed:', err);
      const detail = err?.message ? ` (${err.message})` : '';
      setFormError(`حصل مشكلة أثناء الحفظ في قاعدة البيانات${detail}`);
      setStep('quiz');
    }
  };

  const handleDownloadPhoto = () => {
    const src =
      savedProfile?.caricature_mode === 'ai'
        ? savedProfile.caricature_photo_url
        : savedProfile?.original_photo_url || savedProfile?.caricature_photo_url;
    if (!src) return;
    const link = document.createElement('a');
    link.href = src;
    link.download = `${savedProfile.name || 'member'}.png`;
    link.target = '_blank';
    link.click();
  };

  const currentQuestion = PERSONALITY_QUESTIONS[questionIndex];
  const allQuestionsAnswered = PERSONALITY_QUESTIONS.every((q) => Boolean(answers[q.id]));

  return (
    <div className="max-w-xl mx-auto pb-4">
      {/* Clean Minimal Stepper */}
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-5">
        {[
          { id: 'register', label: '1. البيانات' },
          { id: 'quiz', label: '2. شخصيتك' },
          { id: 'result', label: '3. جاهز' },
        ].map((item, idx) => {
          const stepOrder = { register: 0, quiz: 1, generating: 2, result: 2 }[step];
          const active = idx === stepOrder;
          const done = idx < stepOrder;
          return (
            <div
              key={item.id}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold border transition-all ${
                active
                  ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50 scale-105'
                  : done
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                    : 'bg-slate-900/60 text-slate-500 border-slate-800'
              }`}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      {/* STEP 1: Registration Form */}
      {step === 'register' && (
        <form
          onSubmit={handleContinueToQuiz}
          className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-5 animate-fade-up"
        >
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              سجّل حسابك في <span className="font-brand text-indigo-400">{groupCode || 'Front-476'}</span>
            </h1>
            <p className="text-sm text-slate-400">
              اعمل بروفايلك وسط الدفعة عشان تكتب وتستقبل ذكريات في دفتر الأوتوجراف.
            </p>
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold leading-relaxed">
              {formError}
            </div>
          )}

          {deviceLock && !formError && (
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-400/30 text-indigo-200 text-xs font-semibold flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                الجهاز ده مسجل عليه حساب <strong>{deviceLock.name}</strong> — مسموح بحساب واحد وصورة كاريكاتير واحدة لكل شخص. ادخل بنفس إيميلك والرقم السري لفتح حسابك.
              </span>
            </div>
          )}

          {/* Profile Photo Upload */}
          <div className="rounded-2xl bg-slate-900/60 border border-dashed border-slate-700 p-5 text-center space-y-4">
            <div className="relative w-32 h-32 mx-auto rounded-full overflow-hidden bg-slate-950 border-2 border-indigo-400/50 shadow-lg flex items-center justify-center">
              {photoLoading ? (
                <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
              ) : photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt="صورتك"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-3 space-y-1">
                  <Camera className="w-8 h-8 text-slate-500 mx-auto" />
                  <span className="block text-[11px] font-semibold text-slate-400">
                    صورة واضحة
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex items-center justify-center gap-2.5">
              <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold active:scale-95 transition cursor-pointer">
                <Camera className="w-4 h-4 shrink-0" />
                <span>تصوير سيلفي</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>

              <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold active:scale-95 transition cursor-pointer">
                <ImagePlus className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>من الجهاز</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Form Inputs */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-indigo-400" />
                <span>الاسم *</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اكتب اسمك..."
                className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span>الإيميل *</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                dir="ltr"
                className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700/80 text-sm text-white text-left placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                لو سجلت قبل كده بنفس الإيميل هتدخل على حسابك مباشرة بدون تكرار.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                <span>الرقم السري / كلمة السر الخاصة بيك *</span>
              </label>
              <div className="relative">
                <input
                  type={showPasscode ? 'text' : 'password'}
                  required
                  minLength={4}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="مثلاً 4 أرقام أو كلمة سر تفتكرها..."
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                عشان محدش يقدر يفتح «رسائلك الخاصة» غيرك أنت حتى لو عارف إيميلك.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-rose-400" />
                <span>كود الجروب *</span>
              </label>
              <input
                type="text"
                required
                value={groupCode}
                onChange={(e) => setGroupCode(e.target.value)}
                placeholder="Front-476"
                dir="ltr"
                className="w-full px-4 py-3 rounded-xl bg-slate-950/70 border border-slate-700/80 text-sm font-brand font-bold text-white text-left focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={photoLoading || checkingExisting}
            className="w-full py-3.5 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 hover:brightness-110 text-white text-sm font-bold shadow-lg shadow-indigo-500/20 disabled:opacity-60 transition cursor-pointer flex items-center justify-center gap-2"
          >
            {checkingExisting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التحقق...</span>
              </>
            ) : (
              <>
                <span>التالي: أسئلة سريعة عن شخصيتك</span>
                <ArrowLeft className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* STEP 2: Personality Quiz */}
      {step === 'quiz' && currentQuestion && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 animate-fade-up">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>
                سؤال {questionIndex + 1} من {PERSONALITY_QUESTIONS.length}
              </span>
              <span className="text-cyan-300">
                {Math.round(((questionIndex + 1) / PERSONALITY_QUESTIONS.length) * 100)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-indigo-500 to-cyan-400 transition-all duration-300"
                style={{
                  width: `${((questionIndex + 1) / PERSONALITY_QUESTIONS.length) * 100}%`,
                }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
              {currentQuestion.question}
            </h2>
            <p className="text-xs text-slate-400">{currentQuestion.subtitle}</p>
          </div>

          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs font-bold leading-relaxed">
              {formError}
            </div>
          )}

          {deviceLock && !formError && (
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-400/30 text-indigo-200 text-xs font-semibold flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                الجهاز ده مسجل عليه حساب <strong>{deviceLock.name}</strong> — مسموح بحساب واحد وصورة كاريكاتير واحدة لكل شخص. ادخل بنفس إيميلك والرقم السري لفتح حسابك.
              </span>
            </div>
          )}

          <div
            className={
              currentQuestion.options.length > 4
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
                : 'space-y-2.5'
            }
          >
            {currentQuestion.options.map((opt) => {
              const selected = answers[currentQuestion.id] === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectOption(currentQuestion.id, opt.id)}
                  className={`w-full p-3.5 sm:p-4 rounded-2xl border text-right flex items-center gap-3 transition active:scale-[0.98] cursor-pointer ${
                    selected
                      ? 'bg-indigo-500/20 border-indigo-400 text-white'
                      : 'bg-slate-900/60 border-slate-800 text-slate-200 hover:bg-slate-800/70 hover:border-slate-600'
                  }`}
                >
                  <span className="text-xl shrink-0">{opt.emoji}</span>
                  <span className="text-xs sm:text-sm font-semibold flex-1 leading-relaxed">
                    {opt.label}
                  </span>
                  {selected && <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Optional Custom Personal Detail on the Final Question */}
          {questionIndex === PERSONALITY_QUESTIONS.length - 1 && (
            <div className="rounded-2xl bg-slate-900/70 border border-indigo-400/25 p-3.5 sm:p-4 space-y-2 animate-fade-up">
              <label className="block text-xs font-extrabold text-indigo-200">
                ✨ تفصيلة شخصية من عندك تحب تبان في الكاريكاتير؟ (اختياري)
              </label>
              <input
                type="text"
                maxLength={120}
                value={customDetail}
                onChange={(e) => setCustomDetail(e.target.value)}
                placeholder="مثلاً: قطة صغيرة جنبي، جيتار، تيشيرت الأهلي/الزمالك، كورة، زرع..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/75 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                if (questionIndex === 0) setStep('register');
                else setQuestionIndex((i) => i - 1);
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white text-xs font-bold cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>السابق</span>
            </button>

            {questionIndex === PERSONALITY_QUESTIONS.length - 1 ? (
              <button
                type="button"
                disabled={!allQuestionsAnswered}
                onClick={() => runGeneration(answers)}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>تأكيد وإنشاء البروفايل</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!answers[currentQuestion.id]}
                onClick={() => setQuestionIndex((i) => i + 1)}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                <span>التالي</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: Generating */}
      {step === 'generating' && (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-5 animate-fade-up">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-300 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-white">ثواني يا {name}...</h2>
            <p className="text-sm text-cyan-300 min-h-[22px]">
              {LOADING_MESSAGES[loadingMsgIdx]}
            </p>
          </div>
        </div>
      )}

      {/* STEP 4: Profile Ready */}
      {step === 'result' && savedProfile && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6 animate-fade-up">
          {welcomeBackNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-bold text-center">
              أهلاً بيك من تاني يا {savedProfile.name} — تم تسجيل دخولك بنجاح!
            </div>
          )}

          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>تم التسجيل في {savedProfile.group_code}</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white">{savedProfile.name}</h1>
            {savedProfile.personality_title && (
              <p className="text-sm font-bold text-cyan-300">{savedProfile.personality_title}</p>
            )}
          </div>

          {/* Profile Image */}
          <div className="relative max-w-xs mx-auto">
            <div className="aspect-square rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-xl">
              <img
                src={
                  showOriginalCompare
                    ? savedProfile.original_photo_url
                    : savedProfile.caricature_mode === 'ai'
                      ? savedProfile.caricature_photo_url
                      : savedProfile.original_photo_url || savedProfile.caricature_photo_url
                }
                alt={savedProfile.name}
                className="w-full h-full object-cover"
              />
            </div>

            {savedProfile.caricature_mode === 'ai' && savedProfile.original_photo_url && (
              <button
                type="button"
                onClick={() => setShowOriginalCompare((v) => !v)}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-950/85 border border-slate-700 text-slate-100 text-xs font-bold backdrop-blur-md cursor-pointer"
              >
                {showOriginalCompare ? 'عرض الكاريكاتير' : 'مقارنة بالأصلية'}
              </button>
            )}
          </div>

          {savedProfile.personality_summary && (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 text-center">
              <p className="text-sm text-slate-300 leading-relaxed">
                {savedProfile.personality_summary}
              </p>
            </div>
          )}

          {/* Primary CTA: Enter Autograph Book */}
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onGoToAutograph?.()}
              className="w-full py-3.5 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 hover:brightness-110 text-white text-sm font-extrabold shadow-lg shadow-indigo-500/25 transition cursor-pointer flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>ادخل دفتر الأوتوجراف الآن</span>
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleDownloadPhoto}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>تحميل صورتي الكاريكاتيرية</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
