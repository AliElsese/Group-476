import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Crown,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Plus,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Vote,
  X,
} from 'lucide-react';
import { studentService } from '../services/studentService';
import { oscarsService } from '../services/oscarsService';
import { OscarCertificateModal } from '../components/OscarCertificateModal';

const DEVICE_VOTER_KEY = 'front476_oscar_voter_id';

function getOrCreateVoterId() {
  const existing = localStorage.getItem(DEVICE_VOTER_KEY);
  if (existing) return existing;
  const created = `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  localStorage.setItem(DEVICE_VOTER_KEY, created);
  return created;
}

export function OscarsPage({ groupCode, currentMember }) {
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [votes, setVotes] = useState([]);
  const [ceremony, setCeremony] = useState({ voting_open: true, host_pin: '10496' });
  const [loading, setLoading] = useState(true);
  const [dbWarning, setDbWarning] = useState('');

  // Voting UI state
  const [pickingCategoryId, setPickingCategoryId] = useState(null);
  const [busyVoteCatId, setBusyVoteCatId] = useState(null);

  // Certificate modal state
  const [certificate, setCertificate] = useState(null);

  // Live 3.. 2.. 1 Reveal Ceremony Overlay
  const [liveReveal, setLiveReveal] = useState(null);
  // { phase: 'countdown' | 'winner', count: 3|2|1, title, emoji, description, winnerName, winnerPhoto, votesCount }

  // Host Controls (PIN protected)
  const [showHostModal, setShowHostModal] = useState(false);
  const [hostUnlocked, setHostUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [newEmoji, setNewEmoji] = useState('🏆');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [addingCat, setAddingCat] = useState(false);

  const roomRef = useRef(null);
  const displayGroup = (groupCode || 'Front-476').trim() || 'Front-476';

  const voterIdentifier = useMemo(() => {
    if (currentMember?.id) return `member:${currentMember.id}`;
    return getOrCreateVoterId();
  }, [currentMember?.id]);

  const loadAll = useCallback(async () => {
    setDbWarning('');
    try {
      const [studentsList, oscarsData] = await Promise.all([
        studentService.listByGroup(displayGroup),
        oscarsService.fetchAll(displayGroup).catch((err) => {
          console.warn('Oscars tables warning:', err);
          setDbWarning(
            'جداول الأوسكار (award_categories / award_votes / award_ceremony) لسه متعملتش في Supabase — شغّل كود SQL الخاص بيها في SQL Editor.'
          );
          return null;
        }),
      ]);
      setStudents(studentsList);
      if (oscarsData) {
        setCategories(oscarsData.categories);
        setVotes(oscarsData.votes);
        setCeremony(oscarsData.ceremony);
      }
    } catch (err) {
      console.error('Error loading Oscars:', err);
    } finally {
      setLoading(false);
    }
  }, [displayGroup]);

  const triggerCountdownOverlay = useCallback((payload) => {
    setLiveReveal({ ...payload, phase: 'countdown', count: 3 });

    setTimeout(() => {
      setLiveReveal((prev) => (prev ? { ...prev, count: 2 } : null));
    }, 850);

    setTimeout(() => {
      setLiveReveal((prev) => (prev ? { ...prev, count: 1 } : null));
    }, 1700);

    setTimeout(() => {
      setLiveReveal((prev) => (prev ? { ...prev, phase: 'winner' } : null));
      confetti({
        particleCount: 110,
        spread: 95,
        origin: { y: 0.55 },
        colors: ['#FBBF24', '#F59E0B', '#FEF08A', '#818CF8', '#22D3EE'],
      });
    }, 2550);
  }, []);

  useEffect(() => {
    loadAll();

    const room = oscarsService.connectCeremonyRoom(displayGroup, {
      onDbChange: () => {
        loadAll();
      },
      onBroadcastEvent: (evt) => {
        if (evt.type === 'reveal_countdown') {
          triggerCountdownOverlay(evt);
          setTimeout(() => loadAll(), 2600);
        }
      },
    });

    roomRef.current = room;
    return () => room.disconnect();
  }, [displayGroup, loadAll, triggerCountdownOverlay]);

  const getLeaderboard = useCallback(
    (categoryId) => {
      const catVotes = votes.filter((v) => v.category_id === categoryId);
      const counts = new Map();
      for (const v of catVotes) {
        counts.set(v.nominee_student_id, (counts.get(v.nominee_student_id) || 0) + 1);
      }
      const list = Array.from(counts.entries())
        .map(([studentId, count]) => ({
          student: students.find((s) => s.id === studentId),
          count,
        }))
        .filter((x) => Boolean(x.student))
        .sort((a, b) => b.count - a.count);

      return { totalVotes: catVotes.length, leaderboard: list, winner: list[0] || null };
    },
    [votes, students]
  );

  const handleCastVote = async (categoryId, studentId) => {
    if (!ceremony.voting_open) return;
    setBusyVoteCatId(categoryId);
    try {
      await oscarsService.castVote({
        groupCode: displayGroup,
        categoryId,
        nomineeStudentId: studentId,
        voterIdentifier,
      });
      setPickingCategoryId(null);
      await loadAll();
    } catch (err) {
      alert(err?.message || 'تعذر تسجيل الصوت.');
    } finally {
      setBusyVoteCatId(null);
    }
  };

  const handleUnlockHost = (e) => {
    e.preventDefault();
    if (pinInput.trim() === String(ceremony.host_pin || '10496').trim()) {
      setHostUnlocked(true);
      setShowHostModal(false);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('الكود السري غير صحيح.');
    }
  };

  const handleToggleVoting = async () => {
    const next = !ceremony.voting_open;
    await oscarsService.updateCeremony(displayGroup, {
      voting_open: next,
      host_pin: ceremony.host_pin || '10496',
    });
    await loadAll();
  };

  const handleLiveRevealCategory = async (cat) => {
    const { winner } = getLeaderboard(cat.id);
    if (!winner) {
      alert('لسه مفيش أصوات في اللقب ده عشان نكشف الفائز!');
      return;
    }

    const winnerPhoto =
      winner.student.caricature_mode === 'ai'
        ? winner.student.caricature_photo_url
        : winner.student.original_photo_url || winner.student.caricature_photo_url || '';

    const payload = {
      type: 'reveal_countdown',
      categoryId: cat.id,
      title: cat.title,
      emoji: cat.emoji,
      description: cat.description,
      winnerName: winner.student.name,
      winnerPhoto,
      votesCount: winner.count,
    };

    // Update DB so it stays revealed for everyone
    await oscarsService.updateCategory(displayGroup, cat.id, { is_revealed: true });
    // Trigger synchronized 3..2..1 countdown on everyone's screens!
    triggerCountdownOverlay(payload);
    roomRef.current?.broadcast(payload);
    setTimeout(() => loadAll(), 2600);
  };

  const handleHideCategory = async (cat) => {
    await oscarsService.updateCategory(displayGroup, cat.id, { is_revealed: false });
    await loadAll();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAddingCat(true);
    try {
      await oscarsService.addCategory({
        groupCode: displayGroup,
        title: newTitle,
        emoji: newEmoji || '🏆',
        description: newDesc,
        sortOrder: categories.length + 1,
      });
      setNewTitle('');
      setNewEmoji('🏆');
      setNewDesc('');
      await loadAll();
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!confirm(`حذف لقب "${cat.title}"؟`)) return;
    await oscarsService.deleteCategory(displayGroup, cat.id);
    await loadAll();
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm font-semibold">جاري تجهيز حفل جوائز الأوسكار...</p>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-16">
      {/* Header Banner */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
                <Trophy className="w-3.5 h-3.5" />
                <span className="font-brand">{displayGroup} AWARDS</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  ceremony.voting_open
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                }`}
              >
                {ceremony.voting_open ? (
                  <>
                    <Vote className="w-3.5 h-3.5" />
                    <span>التصويت السري مفتوح الآن</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>تم غلق التصويت</span>
                  </>
                )}
              </span>

              <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-xs font-semibold">
                {votes.length} صوت إجمالي
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white">
              جوائز أوسكار الدفعة 🏆
            </h1>
            <p className="text-sm text-slate-400 max-w-2xl">
              صوّت بسريّة تامة لزملائك في كل لقب — والنتائج هتفضل مخفية لحد لحظة الإعلان اللايف بعدّاد <strong className="text-amber-300">3.. 2.. 1</strong> وشهادة أوسكار PNG لكل فائز!
            </p>
          </div>

          <button
            type="button"
            onClick={() => (hostUnlocked ? setHostUnlocked(false) : setShowHostModal(true))}
            className={`self-start md:self-auto flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
              hostUnlocked
                ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {hostUnlocked ? <Unlock className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
            <span>{hostUnlocked ? 'إغلاق لوحة الإدارة' : 'إدارة الحفلة'}</span>
          </button>
        </div>
      </section>

      {dbWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{dbWarning}</span>
        </div>
      )}

      {/* HOST CONTROL PANEL (When unlocked with PIN) */}
      {hostUnlocked && (
        <section className="glass-panel rounded-3xl p-5 sm:p-6 border border-amber-400/40 space-y-5 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
              <Crown className="w-4 h-4" />
              <span>لوحة إدارة حفل الأوسكار (تظهر ليك أنت بس)</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleVoting}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  ceremony.voting_open
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                    : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                {ceremony.voting_open ? 'غلق التصويت الآن 🔒' : 'فتح التصويت 🗳️'}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await oscarsService.setAllRevealed(displayGroup, true);
                  await loadAll();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-200 text-xs font-bold hover:bg-amber-400/25 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>كشف الكل</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await oscarsService.setAllRevealed(displayGroup, false);
                  await loadAll();
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-700 cursor-pointer"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>إخفاء الكل</span>
              </button>
            </div>
          </div>

          {/* Add New Award Form */}
          <form onSubmit={handleAddCategory} className="grid sm:grid-cols-12 gap-2.5 pt-2 border-t border-slate-800">
            <input
              type="text"
              value={newEmoji}
              onChange={(e) => setNewEmoji(e.target.value)}
              placeholder="🏆"
              className="sm:col-span-1 text-center text-lg px-2 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-white"
            />
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="اسم لقب جديد (مثلاً: ملك الـ CSS)"
              className="sm:col-span-4 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-xs text-white placeholder:text-slate-500"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="وصف قصير للقب..."
              className="sm:col-span-5 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-xs text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={addingCat}
              className="sm:col-span-2 flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة لقب</span>
            </button>
          </form>
        </section>
      )}

      {/* AWARD CATEGORIES GRID */}
      <div className="grid md:grid-cols-2 gap-5">
        {categories.map((cat) => {
          const { totalVotes, leaderboard, winner } = getLeaderboard(cat.id);
          const myVote = votes.find(
            (v) => v.category_id === cat.id && v.voter_identifier === voterIdentifier
          );
          const myVotedStudent = students.find((s) => s.id === myVote?.nominee_student_id);
          const isPicking = pickingCategoryId === cat.id;

          const winnerPhoto = winner
            ? winner.student.caricature_mode === 'ai'
              ? winner.student.caricature_photo_url
              : winner.student.original_photo_url || winner.student.caricature_photo_url
            : '';

          return (
            <div
              key={cat.id}
              className={`glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5 ${
                cat.is_revealed ? 'border-amber-400/45 shadow-[0_12px_36px_-15px_rgba(251,191,36,0.2)]' : ''
              }`}
            >
              <div className="space-y-4">
                {/* Category Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                      {cat.emoji}
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-white leading-snug">
                        {cat.title}
                      </h2>
                      {cat.description && (
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                          {cat.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-400 shrink-0">
                    {totalVotes} صوت
                  </span>
                </div>

                {/* REVEALED WINNER SPOTLIGHT */}
                {cat.is_revealed && winner ? (
                  <div className="rounded-2xl bg-gradient-to-br from-amber-400/15 via-slate-900/90 to-indigo-500/10 border border-amber-400/40 p-4 space-y-3.5 animate-fade-up">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-amber-400 bg-slate-900 shrink-0 flex items-center justify-center">
                          {winnerPhoto ? (
                            <img
                              src={winnerPhoto}
                              alt={winner.student.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm font-black text-amber-300">
                              {winner.student.name.slice(0, 2)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-300">
                            <Crown className="w-3.5 h-3.5" />
                            <span>الفائز بالأوسكار</span>
                          </div>
                          <div className="text-lg font-black text-white truncate">
                            {winner.student.name}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCertificate({
                            groupCode: displayGroup,
                            awardTitle: cat.title,
                            awardEmoji: cat.emoji,
                            awardDescription: cat.description,
                            winnerName: winner.student.name,
                            winnerPhoto,
                            votesCount: winner.count,
                          })
                        }
                        className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>شهادة PNG</span>
                      </button>
                    </div>

                    {/* Top 3 Percentage Bars */}
                    {leaderboard.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-amber-400/20">
                        {leaderboard.slice(0, 3).map((entry, idx) => {
                          const pct = totalVotes > 0 ? Math.round((entry.count / totalVotes) * 100) : 0;
                          return (
                            <div key={entry.student.id} className="space-y-1">
                              <div className="flex justify-between text-[11px] font-bold text-slate-300">
                                <span>
                                  {idx + 1}. {entry.student.name}
                                </span>
                                <span className="text-amber-300">
                                  {entry.count} ({pct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    idx === 0 ? 'bg-amber-400' : 'bg-indigo-400/70'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-3.5 text-center text-xs font-semibold text-slate-400 flex items-center justify-center gap-2">
                    <Award className="w-4 h-4 text-amber-400/80" />
                    <span>
                      {cat.is_revealed
                        ? 'لسه مفيش أصوات مسجلة للقب ده.'
                        : 'الفائز مخفي لحد لحظة الإعلان اللايف في الحفلة! 🎬'}
                    </span>
                  </div>
                )}

                {/* Secret Nominee Picker */}
                {ceremony.voting_open && isPicking && (
                  <div className="rounded-2xl bg-slate-950/75 border border-indigo-400/40 p-3.5 space-y-2.5 animate-fade-up">
                    <div className="text-xs font-bold text-indigo-300">
                      اختار مرشحك (صوتك سري تمامًا):
                    </div>
                    {students.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2">
                        لسه مفيش أعضاء مسجلين في الجروب.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto">
                        {students.map((st) => {
                          const selected = myVote?.nominee_student_id === st.id;
                          const photo =
                            st.caricature_mode === 'ai'
                              ? st.caricature_photo_url
                              : st.original_photo_url || st.caricature_photo_url;
                          return (
                            <button
                              key={st.id}
                              type="button"
                              disabled={busyVoteCatId === cat.id}
                              onClick={() => handleCastVote(cat.id, st.id)}
                              className={`flex items-center gap-2 p-2 rounded-xl border text-right transition cursor-pointer ${
                                selected
                                  ? 'bg-indigo-500/25 border-indigo-400 text-white'
                                  : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-600'
                              }`}
                            >
                              <div className="w-7 h-7 rounded-lg overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
                                {photo ? (
                                  <img src={photo} alt={st.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-[10px] font-bold text-indigo-300">
                                    {st.name.slice(0, 2)}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-bold truncate">{st.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer Actions (Member Voting + Host Live Reveal) */}
              <div className="pt-3.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                {myVotedStudent ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>صوتك لـ: {myVotedStudent.name}</span>
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 font-semibold">لسه مصوّتش هنا</span>
                )}

                <div className="flex items-center gap-2">
                  {hostUnlocked && (
                    <>
                      {!cat.is_revealed ? (
                        <button
                          type="button"
                          onClick={() => handleLiveRevealCategory(cat)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>كشف لايف 3..2..1</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleHideCategory(cat)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                        >
                          إخفاء
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 rounded-xl bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}

                  {ceremony.voting_open && (
                    <button
                      type="button"
                      onClick={() => setPickingCategoryId(isPicking ? null : cat.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        isPicking
                          ? 'bg-slate-800 text-slate-300'
                          : myVotedStudent
                            ? 'bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 hover:bg-indigo-500/30'
                            : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                      }`}
                    >
                      {isPicking ? 'إغلاق' : myVotedStudent ? 'تغيير صوتي' : 'صوّت الآن'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* HOST PIN UNLOCK MODAL */}
      {showHostModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleUnlockHost}
            className="glass-panel rounded-3xl max-w-sm w-full p-6 space-y-4 animate-fade-up text-center"
          >
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowHostModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-white">إدارة حفل الأوسكار</h3>
              <p className="text-xs text-slate-400 mt-1">
                ادخل الكود السري للتحكم في فتح التصويت وكشف الفائزين لايف.
              </p>
            </div>

            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full text-center tracking-[0.5em] text-lg font-black px-4 py-3 rounded-xl bg-slate-950/80 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
            />
            {pinError && <p className="text-xs font-bold text-rose-400">{pinError}</p>}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-black cursor-pointer"
            >
              دخول لوحة الإدارة
            </button>
          </form>
        </div>
      )}

      {/* LIVE 3.. 2.. 1 CEREMONY REVEAL OVERLAY (Synced for Everyone!) */}
      {liveReveal && (
        <div className="fixed inset-0 z-50 bg-[#050811]/95 backdrop-blur-xl flex items-center justify-center p-4">
          {liveReveal.phase === 'countdown' ? (
            <div className="text-center space-y-5 animate-fade-up">
              <div className="text-5xl">{liveReveal.emoji}</div>
              <p className="text-lg sm:text-xl font-bold text-amber-300">
                والفائز بلقب «{liveReveal.title}» هو...
              </p>
              <div
                key={liveReveal.count}
                className="text-8xl sm:text-9xl font-black font-brand text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 animate-fade-up"
              >
                {liveReveal.count}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl max-w-md w-full p-7 sm:p-8 text-center space-y-5 border-2 border-amber-400/60 shadow-[0_0_80px_rgba(251,191,36,0.28)] animate-card-unfold">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-xs font-black">
                <Crown className="w-4 h-4" />
                <span>أوسكار {displayGroup}</span>
              </div>

              <div className="relative w-28 h-28 mx-auto">
                <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-amber-400 shadow-2xl bg-slate-900 flex items-center justify-center">
                  {liveReveal.winnerPhoto ? (
                    <img
                      src={liveReveal.winnerPhoto}
                      alt={liveReveal.winnerName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-black text-amber-300">
                      {liveReveal.winnerName.slice(0, 2)}
                    </span>
                  )}
                </div>
                <span className="absolute -bottom-1 -left-1 w-10 h-10 rounded-full bg-slate-950 border-2 border-amber-400 flex items-center justify-center text-xl">
                  {liveReveal.emoji}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-3xl font-black text-white">{liveReveal.winnerName}</h2>
                <p className="text-base font-extrabold text-amber-300">
                  « {liveReveal.title} »
                </p>
                <p className="text-xs text-slate-400 pt-1">
                  بتصويت الدفعة ({liveReveal.votesCount} صوت) 🎉
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCertificate({
                      groupCode: displayGroup,
                      awardTitle: liveReveal.title,
                      awardEmoji: liveReveal.emoji,
                      awardDescription: liveReveal.description,
                      winnerName: liveReveal.winnerName,
                      winnerPhoto: liveReveal.winnerPhoto,
                      votesCount: liveReveal.votesCount,
                    });
                    setLiveReveal(null);
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل الشهادة PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLiveReveal(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Downloadable Dark Gold PNG Certificate Modal */}
      <OscarCertificateModal
        certificate={certificate}
        onClose={() => setCertificate(null)}
      />
    </div>
  );
}
