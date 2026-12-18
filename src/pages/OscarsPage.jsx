import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Crown,
  Download,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  Play,
  Plus,
  Radio,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Users,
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

function getStudentPhoto(st) {
  if (!st) return '';
  return st.caricature_mode === 'ai'
    ? st.caricature_photo_url
    : st.original_photo_url || st.caricature_photo_url || '';
}

const PODIUM_STYLES = [
  {
    medal: '🥇',
    label: 'المركز الأول',
    barGradient: 'from-amber-400 via-yellow-300 to-amber-500',
    border: 'border-amber-400/60',
    bg: 'bg-amber-400/10',
    text: 'text-amber-300',
  },
  {
    medal: '🥈',
    label: 'المركز الثاني',
    barGradient: 'from-slate-300 via-slate-200 to-slate-400',
    border: 'border-slate-400/40',
    bg: 'bg-slate-400/10',
    text: 'text-slate-200',
  },
  {
    medal: '🥉',
    label: 'المركز الثالث',
    barGradient: 'from-orange-400 via-amber-500 to-orange-600',
    border: 'border-orange-400/40',
    bg: 'bg-orange-400/10',
    text: 'text-orange-300',
  },
];

export function OscarsPage({ groupCode, currentMember }) {
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [votes, setVotes] = useState([]);
  const [ceremony, setCeremony] = useState({
    voting_open: true,
    host_pin: '10496',
    active_category_id: null,
    display_mode: 'race',
  });
  const [onlineMembers, setOnlineMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbWarning, setDbWarning] = useState('');

  // Voting state
  const [busyVoting, setBusyVoting] = useState(false);

  // Certificate modal
  const [certificate, setCertificate] = useState(null);

  // Live 3.. 2.. 1 Victory Overlay (supports single winner OR co-winners!)
  const [liveReveal, setLiveReveal] = useState(null);
  // { phase: 'countdown' | 'winner', count: 3|2|1, title, emoji, description, winners: [{name, photo, count}] }

  // Host Controls (PIN protected — zero hints!)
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
            'تأكد من تشغيل تحديث جداول الأوسكار في Supabase SQL Editor عشان العرض اللايف يشتغل بكامل ميزاته.'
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

  const fireVictoryConfetti = useCallback(() => {
    confetti({
      particleCount: 110,
      spread: 95,
      origin: { y: 0.55 },
      colors: ['#FBBF24', '#F59E0B', '#FEF08A', '#818CF8', '#22D3EE'],
    });
    setTimeout(() => {
      confetti({
        particleCount: 70,
        spread: 115,
        origin: { y: 0.45 },
        colors: ['#FBBF24', '#FB7185', '#34D399', '#818CF8'],
      });
    }, 350);
  }, []);

  const triggerCountdownOverlay = useCallback(
    (payload) => {
      setLiveReveal({ ...payload, phase: 'countdown', count: 3 });

      setTimeout(() => {
        setLiveReveal((prev) => (prev ? { ...prev, count: 2 } : null));
      }, 850);

      setTimeout(() => {
        setLiveReveal((prev) => (prev ? { ...prev, count: 1 } : null));
      }, 1700);

      setTimeout(() => {
        setLiveReveal((prev) => (prev ? { ...prev, phase: 'winner' } : null));
        fireVictoryConfetti();
      }, 2550);
    },
    [fireVictoryConfetti]
  );

  useEffect(() => {
    loadAll();

    const room = oscarsService.connectCeremonyRoom(displayGroup, {
      selfMember: currentMember,
      voterIdentifier,
      onDbChange: () => {
        loadAll();
      },
      onPresenceChange: (members) => {
        setOnlineMembers(members);
      },
      onBroadcastEvent: (evt) => {
        if (evt.type === 'reveal_countdown') {
          triggerCountdownOverlay(evt);
          setTimeout(() => loadAll(), 2600);
        } else if (evt.type === 'stage_change') {
          setCeremony((prev) => ({
            ...prev,
            active_category_id: evt.activeCategoryId,
            display_mode: evt.displayMode || prev.display_mode,
            voting_open: evt.votingOpen ?? prev.voting_open,
          }));
          loadAll();
        }
      },
    });

    roomRef.current = room;
    return () => room.disconnect();
  }, [displayGroup, currentMember, voterIdentifier, loadAll, triggerCountdownOverlay]);

  // Compute leaderboard + Co-Winners (if tied for 1st!) for any category
  const getCategoryStats = useCallback(
    (categoryId) => {
      const catVotes = votes.filter((v) => v.category_id === categoryId);
      const counts = new Map();
      for (const v of catVotes) {
        counts.set(v.nominee_student_id, (counts.get(v.nominee_student_id) || 0) + 1);
      }
      const leaderboard = Array.from(counts.entries())
        .map(([studentId, count]) => ({
          student: students.find((s) => s.id === studentId),
          count,
        }))
        .filter((x) => Boolean(x.student))
        .sort((a, b) => b.count - a.count);

      const topCount = leaderboard[0]?.count || 0;
      const winners =
        topCount > 0 ? leaderboard.filter((entry) => entry.count === topCount) : [];

      const voterSet = new Set(catVotes.map((v) => v.voter_identifier));

      return {
        totalVotes: catVotes.length,
        leaderboard,
        top3: leaderboard.slice(0, 3),
        winners,
        topCount,
        voterSet,
      };
    },
    [votes, students]
  );

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === ceremony.active_category_id) || null,
    [categories, ceremony.active_category_id]
  );

  const activeStats = useMemo(
    () => (activeCategory ? getCategoryStats(activeCategory.id) : null),
    [activeCategory, getCategoryStats]
  );

  const myActiveVote = useMemo(() => {
    if (!activeCategory) return null;
    return (
      votes.find(
        (v) => v.category_id === activeCategory.id && v.voter_identifier === voterIdentifier
      ) || null
    );
  }, [activeCategory, votes, voterIdentifier]);

  const revealedCategories = useMemo(
    () => categories.filter((c) => c.is_revealed),
    [categories]
  );

  // Count how many online members have already voted for the active live award
  const onlineVotedCount = useMemo(() => {
    if (!activeStats) return 0;
    return onlineMembers.filter(
      (m) =>
        activeStats.voterSet.has(m.voterIdentifier) ||
        activeStats.voterSet.has(`member:${m.id}`)
    ).length;
  }, [onlineMembers, activeStats]);

  const handleCastVote = async (studentId) => {
    if (!activeCategory || !ceremony.voting_open || activeCategory.is_revealed) return;
    setBusyVoting(true);
    try {
      await oscarsService.castVote({
        groupCode: displayGroup,
        categoryId: activeCategory.id,
        nomineeStudentId: studentId,
        voterIdentifier,
      });
      await loadAll();
    } catch (err) {
      alert(err?.message || 'تعذر تسجيل الصوت.');
    } finally {
      setBusyVoting(false);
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

  // Host: Launch a specific award onto the Live Stage in chosen mode ('race' or 'suspense')
  const handleLaunchAward = async (categoryId, mode = ceremony.display_mode || 'race') => {
    const nextState = {
      active_category_id: categoryId,
      display_mode: mode,
      voting_open: true,
      host_pin: ceremony.host_pin || '10496',
    };
    setCeremony((prev) => ({ ...prev, ...nextState }));
    roomRef.current?.broadcast({
      type: 'stage_change',
      activeCategoryId: categoryId,
      displayMode: mode,
      votingOpen: true,
    });
    try {
      await oscarsService.updateCeremony(displayGroup, nextState);
      await loadAll();
    } catch (err) {
      console.warn('Update ceremony error:', err);
      setDbWarning(
        'تأكد من إضافة أعمدة active_category_id و display_mode في جدول award_ceremony على Supabase.'
      );
    }
  };

  const handleSwitchMode = async (mode) => {
    const nextState = {
      active_category_id: ceremony.active_category_id,
      display_mode: mode,
      voting_open: ceremony.voting_open,
      host_pin: ceremony.host_pin || '10496',
    };
    setCeremony((prev) => ({ ...prev, display_mode: mode }));
    roomRef.current?.broadcast({
      type: 'stage_change',
      activeCategoryId: ceremony.active_category_id,
      displayMode: mode,
      votingOpen: ceremony.voting_open,
    });
    try {
      await oscarsService.updateCeremony(displayGroup, nextState);
    } catch {
      // handled gracefully
    }
  };

  const handleToggleVoting = async () => {
    const nextOpen = !ceremony.voting_open;
    const nextState = {
      active_category_id: ceremony.active_category_id,
      display_mode: ceremony.display_mode || 'race',
      voting_open: nextOpen,
      host_pin: ceremony.host_pin || '10496',
    };
    setCeremony((prev) => ({ ...prev, voting_open: nextOpen }));
    roomRef.current?.broadcast({
      type: 'stage_change',
      activeCategoryId: ceremony.active_category_id,
      displayMode: ceremony.display_mode || 'race',
      votingOpen: nextOpen,
    });
    await oscarsService.updateCeremony(displayGroup, nextState);
    await loadAll();
  };

  // Host: Close voting for active award & trigger synchronized 3..2..1 Victory Reveal!
  const handleAnnounceActiveWinner = async () => {
    if (!activeCategory || !activeStats) return;
    if (activeStats.winners.length === 0) {
      alert('لسه مفيش أي أصوات اتسجلت في الجائزة دي!');
      return;
    }

    const winnersPayload = activeStats.winners.map((w) => ({
      id: w.student.id,
      name: w.student.name,
      photo: getStudentPhoto(w.student),
      count: w.count,
    }));

    const payload = {
      type: 'reveal_countdown',
      categoryId: activeCategory.id,
      title: activeCategory.title,
      emoji: activeCategory.emoji,
      description: activeCategory.description,
      winners: winnersPayload,
    };

    // Close voting + mark category revealed in Supabase
    await Promise.all([
      oscarsService.updateCategory(displayGroup, activeCategory.id, { is_revealed: true }),
      oscarsService.updateCeremony(displayGroup, {
        active_category_id: activeCategory.id,
        display_mode: ceremony.display_mode || 'race',
        voting_open: false,
        host_pin: ceremony.host_pin || '10496',
      }),
    ]);

    triggerCountdownOverlay(payload);
    roomRef.current?.broadcast(payload);
    setTimeout(() => loadAll(), 2600);
  };

  const handleReopenCategory = async (cat) => {
    await oscarsService.updateCategory(displayGroup, cat.id, { is_revealed: false });
    await handleLaunchAward(cat.id, ceremony.display_mode || 'race');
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
    if (ceremony.active_category_id === cat.id) {
      await oscarsService.updateCeremony(displayGroup, {
        active_category_id: null,
        display_mode: ceremony.display_mode || 'race',
        voting_open: true,
        host_pin: ceremony.host_pin || '10496',
      });
    }
    await oscarsService.deleteCategory(displayGroup, cat.id);
    await loadAll();
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
        <p className="text-sm font-semibold">جاري دخول قاعة حفل الأوسكار...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6 pb-4">
      {/* TOP BAR: Ceremony Room Header + Host Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] sm:text-xs font-extrabold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>قاعة حفل الأوسكار لايف</span>
            </span>
            <span className="px-2.5 sm:px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 text-[11px] sm:text-xs font-brand font-bold">
              {displayGroup}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white">
            جوائز أوسكار الدفعة 🏆
          </h1>
        </div>

        <button
          type="button"
          onClick={() => (hostUnlocked ? setHostUnlocked(false) : setShowHostModal(true))}
          className={`w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold active:scale-95 transition cursor-pointer ${
            hostUnlocked
              ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
              : 'bg-slate-900/90 hover:bg-slate-800 border-slate-700 text-slate-300'
          }`}
        >
          {hostUnlocked ? <Unlock className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
          <span>{hostUnlocked ? 'إغلاق لوحة الإدارة' : 'إدارة الحفلة'}</span>
        </button>
      </div>

      {dbWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{dbWarning}</span>
        </div>
      )}

      {/* LIVE CEREMONY ROOM PRESENCE BAR (with green ✓ voted indicator — without revealing who they voted for!) */}
      <section className="glass-panel rounded-2xl px-4 py-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-200">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
            <Users className="w-4 h-4 text-amber-400" />
            <span>الموجودين في قاعة الحفل الآن ({onlineMembers.length})</span>
          </div>

          {activeCategory && activeStats && !activeCategory.is_revealed && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-extrabold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                صوّت {onlineVotedCount} من {onlineMembers.length} في القاعة (إجمالي الأصوات: {activeStats.totalVotes})
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
          {onlineMembers.map((m) => {
            const hasVotedActive = Boolean(
              activeStats &&
                (activeStats.voterSet.has(m.voterIdentifier) ||
                  activeStats.voterSet.has(`member:${m.id}`))
            );
            return (
              <div
                key={m.id}
                className={`shrink-0 flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border transition ${
                  hasVotedActive
                    ? 'bg-emerald-500/15 border-emerald-400/45'
                    : 'bg-slate-900/80 border-slate-700/80'
                }`}
              >
                <div className="relative w-7 h-7 rounded-full overflow-hidden bg-slate-800 border border-slate-600 shrink-0 flex items-center justify-center">
                  {m.photo ? (
                    <img src={m.photo} alt={m.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[10px] font-black text-indigo-300">
                      {(m.name || '؟').slice(0, 2)}
                    </span>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-100 max-w-[110px] truncate">
                  {m.name}
                </span>
                {hasVotedActive && (
                  <span
                    title="صوّت للجائزة الحالية"
                    className="w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center shrink-0"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* HOST CONTROL PANEL (When unlocked with PIN) */}
      {hostUnlocked && (
        <section className="glass-panel rounded-3xl p-5 sm:p-6 border border-amber-400/45 space-y-5 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
              <Crown className="w-4 h-4" />
              <span>لوحة تحكم إدارة الحفل</span>
            </div>

            {/* Live Mode Switcher (Race vs Suspense) */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('race')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    ceremony.display_mode === 'race'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>سباق لايف (Top 3)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('suspense')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    ceremony.display_mode === 'suspense'
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>سري بالتشويق</span>
                </button>
              </div>

              {activeCategory && !activeCategory.is_revealed && (
                <>
                  <button
                    type="button"
                    onClick={handleToggleVoting}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      ceremony.voting_open
                        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25'
                        : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                    }`}
                  >
                    {ceremony.voting_open ? 'غلق التصويت 🔒' : 'فتح التصويت 🗳️'}
                  </button>

                  <button
                    type="button"
                    onClick={handleAnnounceActiveWinner}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 text-xs font-black shadow-lg shadow-amber-500/25 hover:brightness-105 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>إعلان الفائز الآن (3..2..1) 🏆</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Award Queue Selector — Click any award to put it LIVE on the Main Stage! */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-400">
              اختار الجائزة اللي عاوز تعرضها على المسرح دلوقتي:
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {categories.map((cat) => {
                const isLive = ceremony.active_category_id === cat.id;
                const stats = getCategoryStats(cat.id);
                return (
                  <div
                    key={cat.id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2 transition ${
                      isLive
                        ? 'bg-amber-400/15 border-amber-400'
                        : cat.is_revealed
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-900/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xl shrink-0">{cat.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {cat.title}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {stats.totalVotes} صوت ·{' '}
                          {cat.is_revealed ? 'تم الإعلان ✓' : isLive ? 'معروضة الآن 🔴' : 'في الانتظار'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {cat.is_revealed ? (
                        <button
                          type="button"
                          onClick={() => handleReopenCategory(cat)}
                          title="إعادة عرضها على المسرح"
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-slate-200 cursor-pointer"
                        >
                          إعادة
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleLaunchAward(cat.id, ceremony.display_mode || 'race')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                            isLive
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                          }`}
                        >
                          <Play className="w-3 h-3" />
                          <span>{isLive ? 'لايف' : 'اعرضها'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add New Award Form */}
          <form
            onSubmit={handleAddCategory}
            className="grid sm:grid-cols-12 gap-2.5 pt-3 border-t border-slate-800"
          >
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
              placeholder="إضافة لقب جديد (مثلاً: ملك الـ CSS)"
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

      {/* MAIN LIVE CEREMONY STAGE */}
      <section className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-48 rounded-full bg-amber-400/12 blur-3xl" />

        {!activeCategory ? (
          <div className="relative py-14 text-center space-y-4">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-400/15 border border-amber-400/35 text-amber-300 flex items-center justify-center text-4xl">
              🏆
            </div>
            <div className="space-y-1.5">
              <h2 className="text-2xl font-black text-white">
                قاعة حفل أوسكار {displayGroup} جاهزة!
              </h2>
              <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                في انتظار إدارة الحفلة تختار أول جائزة وتبدأ العرض اللايف على المسرح — خلّيكم مستعدين للتصويت! 🎬✨
              </p>
            </div>
          </div>
        ) : (
          <div className="relative space-y-7">
            {/* Active Award Title & Mode Badges */}
            <div className="text-center space-y-3">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-300 text-xs font-extrabold">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  <span>الجائزة المعروضة الآن</span>
                </span>

                {!activeCategory.is_revealed && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-200 text-xs font-bold">
                    {ceremony.display_mode === 'race' ? (
                      <>
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                        <span>وضع السباق التنافسي لايف (Top 3)</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-cyan-300" />
                        <span>وضع التصويت السري</span>
                      </>
                    )}
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                    activeCategory.is_revealed
                      ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                      : ceremony.voting_open
                        ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {activeCategory.is_revealed
                    ? 'تم إعلان الفائز 🏆'
                    : ceremony.voting_open
                      ? 'التصويت مفتوح الآن 🗳️'
                      : 'التصويت مغلق — لحظة الإعلان! 🔒'}
                </span>
              </div>

              <div className="text-4xl sm:text-5xl animate-gentle-float">{activeCategory.emoji}</div>
              <h2 className="text-2xl sm:text-4xl font-black text-white">
                {activeCategory.title}
              </h2>
              {activeCategory.description && (
                <p className="text-sm text-slate-400 max-w-xl mx-auto">
                  {activeCategory.description}
                </p>
              )}
            </div>

            {/* CASE 1: VICTORY STAGE (Award Revealed — supports Single Winner OR Co-Winners!) */}
            {activeCategory.is_revealed && activeStats && activeStats.winners.length > 0 && (
              <div className="rounded-3xl bg-gradient-to-b from-amber-400/15 via-slate-900/90 to-slate-950/90 border-2 border-amber-400/60 p-6 sm:p-8 text-center space-y-6 animate-card-unfold">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                  <Crown className="w-4 h-4" />
                  <span>
                    {activeStats.winners.length > 1
                      ? `فوز مشترك بالتعادل! (${activeStats.winners.length} فائزين) 🏆`
                      : 'الفائز بالأوسكار 🏆'}
                  </span>
                </div>

                <div
                  className={`grid gap-5 justify-center ${
                    activeStats.winners.length > 1 ? 'sm:grid-cols-2 max-w-2xl mx-auto' : 'max-w-sm mx-auto'
                  }`}
                >
                  {activeStats.winners.map((w) => {
                    const photo = getStudentPhoto(w.student);
                    return (
                      <div
                        key={w.student.id}
                        className="rounded-2xl bg-slate-950/70 border border-amber-400/40 p-5 flex flex-col items-center gap-3"
                      >
                        <div className="relative w-24 h-24">
                          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.35)] bg-slate-900 flex items-center justify-center">
                            {photo ? (
                              <img
                                src={photo}
                                alt={w.student.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-2xl font-black text-amber-300">
                                {w.student.name.slice(0, 2)}
                              </span>
                            )}
                          </div>
                          <span className="absolute -top-2 -right-2 w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                            <Crown className="w-5 h-5" />
                          </span>
                        </div>

                        <div>
                          <h3 className="text-2xl font-black text-white">{w.student.name}</h3>
                          <p className="text-xs font-bold text-amber-300 mt-0.5">
                            {w.count} صوت
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setCertificate({
                              groupCode: displayGroup,
                              awardTitle: activeCategory.title,
                              awardEmoji: activeCategory.emoji,
                              awardDescription: activeCategory.description,
                              winnerName: w.student.name,
                              winnerPhoto: photo,
                              votesCount: w.count,
                            })
                          }
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>تحميل شهادة الأوسكار PNG</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CASE 2: LIVE TOP-3 RACE TRACK (When display_mode === 'race' & not yet revealed) */}
            {!activeCategory.is_revealed && ceremony.display_mode === 'race' && activeStats && (
              <div className="rounded-3xl bg-slate-950/65 border border-slate-800 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-amber-300 flex items-center gap-1.5">
                    <Flame className="w-4 h-4" />
                    <span>سباق الصدارة اللايف — أعلى 3 مرشحين</span>
                  </span>
                  <span className="text-slate-400 font-bold">
                    {activeStats.totalVotes} صوت حتى الآن
                  </span>
                </div>

                {activeStats.top3.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-400">
                    السباق لسه هيبدأ — اختار مرشحك تحت وشوف مين هيتصدّر الأول! 🏎️🔥
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {activeStats.top3.map((entry, idx) => {
                      const style = PODIUM_STYLES[idx] || PODIUM_STYLES[2];
                      const pct =
                        activeStats.totalVotes > 0
                          ? Math.round((entry.count / activeStats.totalVotes) * 100)
                          : 0;
                      // Scale bar relative to leader so the race feels dramatic & clear
                      const relWidth =
                        activeStats.topCount > 0
                          ? Math.max(18, Math.round((entry.count / activeStats.topCount) * 100))
                          : 18;
                      const photo = getStudentPhoto(entry.student);

                      return (
                        <div
                          key={entry.student.id}
                          className={`rounded-2xl border p-3.5 space-y-2.5 transition-all duration-500 ${style.bg} ${style.border}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="text-2xl shrink-0">{style.medal}</span>
                              <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-white/20 shrink-0 flex items-center justify-center">
                                {photo ? (
                                  <img
                                    src={photo}
                                    alt={entry.student.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-xs font-black text-indigo-300">
                                    {entry.student.name.slice(0, 2)}
                                  </span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm sm:text-base font-black text-white truncate">
                                  {entry.student.name}
                                </div>
                                <div className={`text-[11px] font-bold ${style.text}`}>
                                  {style.label}
                                </div>
                              </div>
                            </div>

                            <div className="text-left shrink-0">
                              <span className={`text-lg font-black ${style.text}`}>
                                {entry.count}
                              </span>
                              <span className="text-xs text-slate-400 mr-1">صوت ({pct}%)</span>
                            </div>
                          </div>

                          {/* Animated Race Track Bar */}
                          <div className="h-3 rounded-full bg-slate-900/90 overflow-hidden p-0.5">
                            <div
                              className={`h-full rounded-full bg-gradient-to-l ${style.barGradient} transition-all duration-700 ease-out`}
                              style={{ width: `${relWidth}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* CASE 3: SUSPENSE MODE (Hidden votes until Host announces) */}
            {!activeCategory.is_revealed && ceremony.display_mode === 'suspense' && activeStats && (
              <div className="rounded-3xl bg-slate-950/65 border border-indigo-500/30 p-6 text-center space-y-3">
                <Award className="w-10 h-10 text-indigo-400 mx-auto" />
                <h3 className="text-base font-extrabold text-white">
                  النتائج سرية لحد ما الإدمن يضغط «إعلان الفائز»! 🎭
                </h3>
                <p className="text-xs text-slate-400">
                  تم تسجيل <strong className="text-cyan-300">{activeStats.totalVotes}</strong> صوت حتى الآن — استعدوا لعدّاد 3.. 2.. 1!
                </p>
              </div>
            )}

            {/* LIVE VOTING PICKER FOR EVERYONE (When voting_open & not revealed) */}
            {!activeCategory.is_revealed && ceremony.voting_open && (
              <div className="space-y-3 pt-2 border-t border-slate-800/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Vote className="w-4 h-4 text-indigo-400" />
                    <span>صوّت لمرشحك في «{activeCategory.title}»:</span>
                  </h3>
                  {myActiveVote && (
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تم تسجيل صوتك (تقدر تغيّره قبل غلق التصويت)</span>
                    </span>
                  )}
                </div>

                {students.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    لسه مفيش أعضاء مسجلين في {displayGroup}.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {students.map((st) => {
                      const isMyPick = myActiveVote?.nominee_student_id === st.id;
                      const photo = getStudentPhoto(st);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          disabled={busyVoting}
                          onClick={() => handleCastVote(st.id)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-2xl border text-right transition cursor-pointer ${
                            isMyPick
                              ? 'bg-indigo-500/25 border-indigo-400 ring-1 ring-indigo-400 text-white'
                              : 'bg-slate-900/75 border-slate-800 text-slate-200 hover:bg-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
                            {photo ? (
                              <img src={photo} alt={st.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-xs font-black text-indigo-300">
                                {st.name.slice(0, 2)}
                              </span>
                            )}
                          </div>
                          <span className="text-xs sm:text-sm font-bold truncate flex-1">
                            {st.name}
                          </span>
                          {isMyPick && (
                            <CheckCircle2 className="w-4 h-4 text-indigo-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* HALL OF FAME (Previously Announced Winners + Download PNG Certificates) */}
      {revealedCategories.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-amber-300">
            <Trophy className="w-5 h-5" />
            <h2 className="text-lg font-extrabold text-white">
              قاعة الفائزين ({revealedCategories.length})
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {revealedCategories.map((cat, idx) => {
              const stats = getCategoryStats(cat.id);
              return (
                <div
                  key={cat.id}
                  style={{ '--i': idx }}
                  className="glass-card animate-stagger rounded-2xl p-4 border-amber-400/35 space-y-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{cat.emoji}</span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-white truncate">{cat.title}</h3>
                      <p className="text-[11px] text-amber-300 font-bold">
                        {stats.winners.length > 1 ? 'فوز مشترك 🏆' : 'الفائز بالأوسكار'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {stats.winners.map((w) => {
                      const photo = getStudentPhoto(w.student);
                      return (
                        <div
                          key={w.student.id}
                          className="flex items-center justify-between gap-2 bg-slate-950/60 border border-slate-800 rounded-xl p-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-900 border border-amber-400/50 shrink-0 flex items-center justify-center">
                              {photo ? (
                                <img
                                  src={photo}
                                  alt={w.student.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span className="text-xs font-black text-amber-300">
                                  {w.student.name.slice(0, 2)}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-white truncate">
                                {w.student.name}
                              </div>
                              <div className="text-[10px] text-slate-400">{w.count} صوت</div>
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
                                winnerName: w.student.name,
                                winnerPhoto: photo,
                                votesCount: w.count,
                              })
                            }
                            className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>PNG</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* HOST PIN UNLOCK MODAL (Zero hints!) */}
      {showHostModal && (
        <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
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
                ادخل الكود السري للتحكم في عرض الجوائز وإعلان الفائزين لايف.
              </p>
            </div>

            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="•••••"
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

      {/* LIVE 3.. 2.. 1 VICTORY CELEBRATION OVERLAY (Single Winner OR Co-Winners!) */}
      {liveReveal && (
        <div className="fixed inset-0 z-[60] bg-[#050811]/95 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
          {liveReveal.phase === 'countdown' ? (
            <div className="text-center space-y-5 animate-fade-up">
              <div className="text-6xl">{liveReveal.emoji}</div>
              <p className="text-lg sm:text-2xl font-extrabold text-amber-300">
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
            <div className="glass-panel rounded-3xl max-w-lg w-full p-7 sm:p-8 text-center space-y-5 border-2 border-amber-400/60 shadow-[0_0_90px_rgba(251,191,36,0.3)] animate-card-unfold my-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black">
                <Crown className="w-4 h-4" />
                <span>
                  {liveReveal.winners.length > 1
                    ? `فوز مشترك بالتعادل! 🏆`
                    : `أوسكار ${displayGroup} 🏆`}
                </span>
              </div>

              <p className="text-lg font-extrabold text-amber-300">
                {liveReveal.emoji} « {liveReveal.title} »
              </p>

              <div
                className={`grid gap-4 ${
                  liveReveal.winners.length > 1 ? 'sm:grid-cols-2' : ''
                }`}
              >
                {liveReveal.winners.map((w) => (
                  <div
                    key={w.id || w.name}
                    className="rounded-2xl bg-slate-950/70 border border-amber-400/40 p-4 flex flex-col items-center gap-3"
                  >
                    <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-2xl bg-slate-900 flex items-center justify-center">
                      {w.photo ? (
                        <img src={w.photo} alt={w.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-2xl font-black text-amber-300">
                          {w.name.slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-white">{w.name}</h2>
                      <p className="text-xs font-bold text-slate-400 mt-0.5">
                        {w.count} صوت 🎉
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCertificate({
                          groupCode: displayGroup,
                          awardTitle: liveReveal.title,
                          awardEmoji: liveReveal.emoji,
                          awardDescription: liveReveal.description,
                          winnerName: w.name,
                          winnerPhoto: w.photo,
                          votesCount: w.count,
                        });
                        setLiveReveal(null);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>شهادة PNG</span>
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLiveReveal(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                العودة لقاعة الحفل
              </button>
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
