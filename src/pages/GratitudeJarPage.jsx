import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  EyeOff,
  History,
  Loader2,
  Plus,
  Radio,
  Send,
  Shuffle,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { jarService } from '../services/jarService';

const REACTION_BUTTONS = [
  { key: 'heart', emoji: '❤️', label: 'حب' },
  { key: 'laugh', emoji: '😂', label: 'ضحك' },
  { key: 'fire', emoji: '🔥', label: 'جامد' },
];

export function GratitudeJarPage({ groupCode, currentMember }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbWarning, setDbWarning] = useState('');

  // Live animations & room presence state
  const [onlineMembers, setOnlineMembers] = useState([]);
  const [launchingMemberId, setLaunchingMemberId] = useState(null);
  const [arcThrow, setArcThrow] = useState(null); // { id, startX, startY, dx, dy, color, label }
  const [jarAnim, setJarAnim] = useState(''); // '' | 'shake' | 'pulse'
  const [flyingPaper, setFlyingPaper] = useState(null); // { type: 'drop' | 'draw', color: string }
  const [liveActivity, setLiveActivity] = useState('');
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [revealKey, setRevealKey] = useState(0);

  // Cooldown (4 seconds) to prevent accidental double-draws
  const [cooldown, setCooldown] = useState(0);
  const [drawing, setDrawing] = useState(false);

  // Drop Note Modal (unified clean input, no tags, named or anonymous)
  const [showDropModal, setShowDropModal] = useState(false);
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [authorName, setAuthorName] = useState(currentMember?.name || '');
  const [dropping, setDropping] = useState(false);
  const [dropError, setDropError] = useState('');

  const roomRef = useRef(null);
  const activityTimerRef = useRef(null);
  const memberNodeRefs = useRef({});
  const jarMouthRef = useRef(null);

  const displayGroup = (groupCode || 'Front-476').trim() || 'Front-476';

  const showToastActivity = useCallback((text) => {
    setLiveActivity(text);
    if (activityTimerRef.current) clearTimeout(activityTimerRef.current);
    activityTimerRef.current = setTimeout(() => setLiveActivity(''), 3800);
  }, []);

  const spawnFloatingEmoji = useCallback((emoji) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const leftPct = 18 + Math.random() * 64;
    setFloatingReactions((prev) => [...prev.slice(-18), { id, emoji, leftPct }]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== id));
    }, 1750);
  }, []);

  const playDropAnimation = useCallback(
    (color, actorLabel, actorId = null, isAnon = false) => {
      const noteColor = color || '#22D3EE';
      showToastActivity(`${actorLabel} بيرمي ورقة جديدة في البرطمان ✨`);

      // Compute exact arc trajectory from sender's avatar chip -> jar mouth!
      const jarEl = jarMouthRef.current;
      const memberEl = !isAnon && actorId ? memberNodeRefs.current[actorId] : null;

      if (jarEl) {
        const jarRect = jarEl.getBoundingClientRect();
        const endX = jarRect.left + jarRect.width / 2;
        const endY = jarRect.top + 36;

        let startX = endX + (Math.random() > 0.5 ? 160 : -160);
        let startY = Math.max(85, jarRect.top - 110);

        if (memberEl) {
          const mRect = memberEl.getBoundingClientRect();
          startX = mRect.left + mRect.width / 2;
          startY = mRect.top + mRect.height / 2;
          setLaunchingMemberId(actorId);
          setTimeout(() => setLaunchingMemberId(null), 1500);
        }

        const throwId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        setArcThrow({
          id: throwId,
          startX,
          startY,
          dx: endX - startX,
          dy: endY - startY,
          color: noteColor,
          label: isAnon ? 'مجهول' : actorLabel,
        });

        // Pulse the jar right as the paper lands inside (~1.65s)
        setTimeout(() => {
          setJarAnim('pulse');
        }, 1620);

        setTimeout(() => {
          setArcThrow((prev) => (prev?.id === throwId ? null : prev));
          setJarAnim('');
        }, 2150);
      } else {
        setFlyingPaper({ type: 'drop', color: noteColor });
        setJarAnim('pulse');
        setTimeout(() => {
          setFlyingPaper(null);
          setJarAnim('');
        }, 1500);
      }
    },
    [showToastActivity]
  );

  const playDrawAnimation = useCallback(
    (color, drawerLabel) => {
      setJarAnim('shake');
      setFlyingPaper({ type: 'draw', color: color || '#818CF8' });
      showToastActivity(`${drawerLabel} سحب ورقة من البرطمان 🎲`);
      setTimeout(() => {
        setJarAnim('');
        setFlyingPaper(null);
        setRevealKey((k) => k + 1);
      }, 780);
    },
    [showToastActivity]
  );

  const loadNotes = useCallback(async () => {
    setDbWarning('');
    try {
      const list = await jarService.listByGroup(displayGroup);
      setNotes(list);
    } catch (err) {
      console.warn('jar_notes load error:', err);
      setDbWarning(
        'جدول jar_notes لسه متعملش في Supabase — شغّل كود SQL الخاص بيه في SQL Editor عشان البرطمان اللايف يشتغل أونلاين.'
      );
    } finally {
      setLoading(false);
    }
  }, [displayGroup]);

  useEffect(() => {
    loadNotes();

    const room = jarService.connectLiveRoom(displayGroup, {
      selfMember: currentMember,
      onDbChange: () => {
        loadNotes();
      },
      onPresenceChange: (members) => {
        setOnlineMembers(members);
      },
      onBroadcastEvent: (evt) => {
        if (evt.type === 'drop') {
          playDropAnimation(
            evt.color,
            evt.actor || 'عضو من الجروب',
            evt.actorId || null,
            Boolean(evt.isAnonymous)
          );
          setTimeout(() => loadNotes(), 1650);
        } else if (evt.type === 'draw') {
          playDrawAnimation(evt.color, evt.drawer || 'عضو من الجروب');
          setCooldown(4);
          setTimeout(() => {
            loadNotes();
            confetti({
              particleCount: 40,
              spread: 60,
              origin: { y: 0.6 },
              colors: ['#6366F1', '#22D3EE', '#FB7185', '#FBBF24'],
            });
          }, 760);
        } else if (evt.type === 'react') {
          const btn = REACTION_BUTTONS.find((b) => b.key === evt.reactionKey);
          if (btn) spawnFloatingEmoji(btn.emoji);
          loadNotes();
        }
      },
    });

    roomRef.current = room;
    return () => {
      room.disconnect();
      if (activityTimerRef.current) clearTimeout(activityTimerRef.current);
    };
  }, [displayGroup, currentMember, loadNotes, playDropAnimation, playDrawAnimation, spawnFloatingEmoji]);

  // Cooldown countdown ticker
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (currentMember?.name && !authorName) {
      setAuthorName(currentMember.name);
    }
  }, [currentMember?.name, authorName]);

  const remainingNotes = useMemo(() => notes.filter((n) => !n.is_drawn), [notes]);

  const drawnNotes = useMemo(
    () =>
      notes
        .filter((n) => n.is_drawn)
        .sort((a, b) => new Date(b.drawn_at || b.created_at) - new Date(a.drawn_at || a.created_at)),
    [notes]
  );

  // The latest drawn note is shown live on everyone's screen!
  const currentDrawnNote = drawnNotes[0] || null;
  const pastArchiveNotes = drawnNotes.slice(1);

  const handleOpenDrop = () => {
    setDropError('');
    setMessage('');
    setIsAnonymous(false);
    setAuthorName(currentMember?.name || '');
    setShowDropModal(true);
  };

  const handleDropSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    setDropError('');

    if (!isAnonymous && !authorName.trim()) {
      setDropError('اكتب اسمك أو اختار «مجهول».');
      return;
    }

    setDropping(true);
    try {
      const created = await jarService.dropNote({
        groupCode: displayGroup,
        authorName: isAnonymous ? 'مجهول' : authorName.trim(),
        isAnonymous,
        message: message.trim(),
      });

      const actorLabel = created.is_anonymous ? 'مجهول' : created.author_name;
      const senderPresenceId = roomRef.current?.presenceId || currentMember?.id || null;
      setShowDropModal(false);
      setMessage('');
      playDropAnimation(created.jar_color, actorLabel, senderPresenceId, created.is_anonymous);
      roomRef.current?.broadcast({
        type: 'drop',
        color: created.jar_color,
        actor: actorLabel,
        actorId: created.is_anonymous ? null : senderPresenceId,
        isAnonymous: created.is_anonymous,
      });
      setTimeout(() => loadNotes(), 1650);
    } catch (err) {
      setDropError(
        err?.message || 'تعذر رمي الورقة — تأكد من تشغيل جدول jar_notes في Supabase.'
      );
    } finally {
      setDropping(false);
    }
  };

  const handleDrawLive = async () => {
    if (drawing || cooldown > 0 || remainingNotes.length === 0) return;
    setDrawing(true);
    const drawerName = currentMember?.name || 'عضو من الجروب';

    try {
      const drawn = await jarService.drawRandomNote({
        groupCode: displayGroup,
        drawnBy: drawerName,
      });

      if (!drawn) {
        await loadNotes();
        return;
      }

      setCooldown(4);
      playDrawAnimation(drawn.jar_color, drawerName);
      roomRef.current?.broadcast({
        type: 'draw',
        color: drawn.jar_color,
        drawer: drawerName,
        noteId: drawn.id,
      });

      setTimeout(async () => {
        await loadNotes();
        confetti({
          particleCount: 55,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366F1', '#22D3EE', '#FB7185', '#FBBF24', '#34D399'],
        });
      }, 760);
    } catch (err) {
      console.error('Draw failed:', err);
    } finally {
      setDrawing(false);
    }
  };

  const handleReact = async (noteId, reactionKey, emoji) => {
    // Immediate local floating emoji + broadcast to everyone in the room!
    spawnFloatingEmoji(emoji);
    roomRef.current?.broadcast({
      type: 'react',
      noteId,
      reactionKey,
    });

    // Optimistic counter update
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const r = n.reactions || { heart: 0, laugh: 0, fire: 0 };
        return { ...n, reactions: { ...r, [reactionKey]: Number(r[reactionKey] || 0) + 1 } };
      })
    );

    try {
      await jarService.addReaction({ noteId, reactionKey });
    } catch (err) {
      console.warn('Reaction save failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
        <p className="text-sm font-semibold">جاري الاتصال بغرفة البرطمان اللايف...</p>
      </div>
    );
  }

  const jarVisualCapsules = remainingNotes.slice(0, 22);

  return (
    <div className="space-y-5 sm:space-y-7 pb-4">
      {/* Live Room Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-300 text-[11px] sm:text-xs font-extrabold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>غرفة لايف للجميع</span>
            </span>
            <span className="px-2.5 sm:px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300 text-[11px] sm:text-xs font-bold">
              متبقي <strong className="text-cyan-300">{remainingNotes.length}</strong> ورقة
            </span>
            <span className="px-2.5 sm:px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-[11px] sm:text-xs font-semibold">
              اتسحبت {drawnNotes.length}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white">
            برطمان الكلمات الحلوة
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            أي ورقة بتترمي أو تتسحب بتظهر لايف على شاشات <span className="font-brand text-indigo-300">{displayGroup}</span> كلها في نفس اللحظة — واللي بتطلع مش بتتكرر تاني!
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenDrop}
          className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 hover:brightness-110 active:scale-95 text-white text-sm font-extrabold shadow-lg shadow-indigo-500/25 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ارمي ورقة في البرطمان</span>
        </button>
      </div>

      {dbWarning && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs font-semibold flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <span>{dbWarning}</span>
        </div>
      )}

      {/* LIVE ROOM PRESENCE BAR: Shows everyone currently in the room */}
      <section className="glass-panel rounded-2xl px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-slate-200">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
            </span>
            <Users className="w-4 h-4 text-cyan-400" />
            <span>الموجودين في الأوضة الآن ({onlineMembers.length})</span>
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            أي حد يرمي ورقة باسمه هتطير من مكانه هنا وتدخل البرطمان لايف!
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap sm:overflow-visible">
          {onlineMembers.map((m) => {
            const isSelf =
              (roomRef.current?.presenceId && m.id === roomRef.current.presenceId) ||
              (currentMember?.id && m.id === currentMember.id);
            const isLaunching = launchingMemberId === m.id;
            return (
              <div
                key={m.id}
                ref={(el) => {
                  if (el) memberNodeRefs.current[m.id] = el;
                  else delete memberNodeRefs.current[m.id];
                }}
                className={`shrink-0 flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border transition ${
                  isLaunching
                    ? 'bg-cyan-500/20 border-cyan-400 animate-avatar-launch'
                    : isSelf
                      ? 'bg-indigo-500/15 border-indigo-400/45'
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
                  <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-slate-950" />
                </div>
                <span className="text-xs font-bold text-slate-100 max-w-[110px] truncate">
                  {m.name}
                </span>
                {isSelf && (
                  <span className="text-[10px] font-bold text-indigo-300">(أنت)</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Fixed-Viewport Arc-Flying Paper Projectile (Avatar -> Jar Mouth, 1.85s) */}
      {arcThrow && (
        <div
          key={arcThrow.id}
          style={{
            left: `${arcThrow.startX}px`,
            top: `${arcThrow.startY}px`,
            '--dx': `${arcThrow.dx}px`,
            '--dy': `${arcThrow.dy}px`,
          }}
          className="pointer-events-none fixed z-50 animate-note-arc"
        >
          <div
            className="px-3 py-2 rounded-xl border-2 border-white/80 shadow-2xl flex items-center gap-1.5"
            style={{
              backgroundColor: arcThrow.color,
              boxShadow: `0 0 28px ${arcThrow.color}`,
            }}
          >
            <Sparkles className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span className="text-[11px] font-black text-slate-950 whitespace-nowrap max-w-[110px] truncate">
              {arcThrow.label}
            </span>
          </div>
        </div>
      )}

      {/* MAIN LIVE STAGE: Glowing Jar + Currently Revealed Note */}
      <section className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-8 relative overflow-hidden">
        {/* Ambient stage glow */}
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-96 h-48 bg-indigo-500/15 blur-3xl rounded-full" />

        {/* Floating Live Reactions Overlay */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          {floatingReactions.map((r) => (
            <span
              key={r.id}
              style={{ left: `${r.leftPct}%` }}
              className="absolute bottom-10 text-3xl animate-reaction-float select-none"
            >
              {r.emoji}
            </span>
          ))}
        </div>

        {/* Live Activity Banner */}
        <div className="min-h-[34px] flex justify-center mb-4">
          {liveActivity && (
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-bold animate-fade-up">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>{liveActivity}</span>
            </div>
          )}
        </div>

        <div className="relative grid lg:grid-cols-12 gap-8 items-center">
          {/* LEFT/CENTER: Interactive Glowing Glass Jar */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-5">
            <div className="relative flex items-center justify-center pt-4">
              {/* Rising Firefly Magic Sparks around the Jar */}
              {[
                { left: '16%', bottom: '32%', color: '#22D3EE', size: 5, dur: 3.6, delay: 0, sway: '-14px' },
                { left: '28%', bottom: '24%', color: '#818CF8', size: 4, dur: 4.2, delay: -1.4, sway: '12px' },
                { left: '42%', bottom: '38%', color: '#FBBF24', size: 5, dur: 3.8, delay: -2.1, sway: '-10px' },
                { left: '60%', bottom: '28%', color: '#FB7185', size: 4, dur: 4.5, delay: -0.7, sway: '15px' },
                { left: '74%', bottom: '34%', color: '#34D399', size: 5, dur: 3.9, delay: -2.8, sway: '-12px' },
                { left: '84%', bottom: '26%', color: '#E879F9', size: 4, dur: 4.1, delay: -1.9, sway: '10px' },
                { left: '50%', bottom: '22%', color: '#22D3EE', size: 3.5, dur: 4.6, delay: -3.2, sway: '8px' },
              ].map((sp, i) => (
                <span
                  key={i}
                  className="jar-firefly"
                  style={{
                    left: sp.left,
                    bottom: sp.bottom,
                    width: `${sp.size}px`,
                    height: `${sp.size}px`,
                    backgroundColor: sp.color,
                    boxShadow: `0 0 12px ${sp.color}`,
                    animationDuration: `${sp.dur}s`,
                    animationDelay: `${sp.delay}s`,
                    '--sway': sp.sway,
                  }}
                />
              ))}

              {/* Flying Paper Animation (Drop-In or Fly-Out) */}
              {flyingPaper && (
                <div
                  className={`pointer-events-none absolute top-10 left-1/2 z-20 w-12 h-8 rounded-lg border border-white/60 shadow-lg ${
                    flyingPaper.type === 'drop' ? 'animate-note-drop' : 'animate-note-fly-out'
                  }`}
                  style={{
                    backgroundColor: flyingPaper.color,
                    boxShadow: `0 0 22px ${flyingPaper.color}`,
                  }}
                />
              )}

              <button
                ref={jarMouthRef}
                type="button"
                onClick={handleDrawLive}
                disabled={drawing || cooldown > 0 || remainingNotes.length === 0}
                title="اضغط لسحب ورقة لايف للجميع"
                className={`relative focus:outline-none cursor-pointer disabled:cursor-not-allowed group ${
                  jarAnim === 'shake'
                    ? 'animate-jar-shake'
                    : jarAnim === 'pulse'
                      ? 'animate-jar-pulse'
                      : ''
                }`}
              >
                <svg
                  viewBox="0 0 240 280"
                  className="w-44 h-52 sm:w-64 sm:h-72 drop-shadow-[0_18px_35px_rgba(99,102,241,0.22)] animate-gentle-float"
                >
                  <defs>
                    <linearGradient id="jarGlassGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="rgba(148,163,184,0.22)" />
                      <stop offset="50%" stopColor="rgba(30,41,59,0.38)" />
                      <stop offset="100%" stopColor="rgba(99,102,241,0.18)" />
                    </linearGradient>
                    <linearGradient id="lidGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#334155" />
                      <stop offset="50%" stopColor="#64748B" />
                      <stop offset="100%" stopColor="#1E293B" />
                    </linearGradient>
                  </defs>

                  {/* Metallic Modern Lid */}
                  <rect x="74" y="14" width="92" height="20" rx="7" fill="url(#lidGrad)" stroke="rgba(226,232,240,0.35)" strokeWidth="1.5" />
                  <rect x="64" y="34" width="112" height="12" rx="5" fill="#1E293B" stroke="rgba(148,163,184,0.45)" strokeWidth="1.5" />

                  {/* Glass Jar Body */}
                  <path
                    d="M66 48 C46 58, 32 78, 32 108 L32 224 C32 246, 50 262, 74 262 L166 262 C190 262, 208 246, 208 224 L208 108 C208 78, 194 58, 174 48 Z"
                    fill="url(#jarGlassGrad)"
                    stroke="rgba(148,163,184,0.42)"
                    strokeWidth="2.5"
                  />

                  {/* Glowing Random-Colored Folded Capsules Inside Jar */}
                  {jarVisualCapsules.map((note, idx) => {
                    const col = idx % 4;
                    const row = Math.floor(idx / 4);
                    const x = 52 + col * 34 + (row % 2) * 7;
                    const y = 224 - row * 26;
                    const rot = ((idx * 29) % 40) - 20;
                    const c = note.jar_color || '#818CF8';
                    return (
                      <g
                        key={note.id}
                        className="animate-capsule-float"
                        style={{ animationDelay: `${(idx % 5) * 0.45}s` }}
                      >
                        <g transform={`translate(${x}, ${y}) rotate(${rot})`}>
                          <rect
                            width="30"
                            height="18"
                            rx="5"
                            fill={c}
                            fillOpacity="0.88"
                            stroke="rgba(255,255,255,0.5)"
                            strokeWidth="1.2"
                          />
                          <line
                            x1="5"
                            y1="9"
                            x2="25"
                            y2="9"
                            stroke="rgba(15,23,42,0.35)"
                            strokeWidth="1.2"
                          />
                        </g>
                      </g>
                    );
                  })}

                  {/* Empty state hint inside glass */}
                  {remainingNotes.length === 0 && (
                    <text
                      x="120"
                      y="165"
                      textAnchor="middle"
                      fill="rgba(148,163,184,0.6)"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="Cairo, sans-serif"
                    >
                      البرطمان فاضي حاليًا
                    </text>
                  )}

                  {/* Crisp Glass Shine */}
                  <path
                    d="M50 100 L50 218"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <circle cx="50" cy="82" r="3" fill="rgba(255,255,255,0.45)" />

                  {/* Sleek Group Tag on Jar */}
                  <rect
                    x="74"
                    y="112"
                    width="92"
                    height="36"
                    rx="10"
                    fill="rgba(15,23,42,0.78)"
                    stroke="rgba(129,140,248,0.55)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="120"
                    y="135"
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Space Grotesk, Cairo, sans-serif"
                  >
                    {displayGroup}
                  </text>
                </svg>
              </button>
            </div>

            {/* Draw Button with 4s Cooldown */}
            <button
              type="button"
              onClick={handleDrawLive}
              disabled={drawing || cooldown > 0 || remainingNotes.length === 0}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-sm font-extrabold shadow-xl disabled:opacity-45 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-indigo-600" />
              <span>
                {remainingNotes.length === 0
                  ? 'كل الأوراق اتسحبت! ارمي ورق جديد'
                  : cooldown > 0
                    ? `استنى ${cooldown} ثواني قبل السحب الجاي...`
                    : drawing
                      ? 'جاري السحب...'
                      : 'اسحب ورقة لايف للجميع'}
              </span>
            </button>
          </div>

          {/* RIGHT: Live Synced Revealed Note (3D Unfold Card) */}
          <div className="lg:col-span-7">
            {currentDrawnNote ? (
              <div
                key={`${currentDrawnNote.id}-${revealKey}`}
                className="animate-card-unfold rounded-3xl border p-6 sm:p-8 space-y-6 relative overflow-hidden"
                style={{
                  backgroundColor: 'rgba(15, 23, 42, 0.82)',
                  borderColor: `${currentDrawnNote.jar_color || '#818CF8'}66`,
                  boxShadow: `0 20px 50px -18px ${currentDrawnNote.jar_color || '#818CF8'}40`,
                }}
              >
                {/* Colored top glow bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-1.5"
                  style={{ backgroundColor: currentDrawnNote.jar_color || '#818CF8' }}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold text-slate-950"
                    style={{ backgroundColor: currentDrawnNote.jar_color || '#818CF8' }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>الورقة المعروضة الآن للجميع</span>
                  </span>

                  {currentDrawnNote.drawn_by && (
                    <span className="text-slate-400 font-semibold">
                      سحبها: <strong className="text-slate-200">{currentDrawnNote.drawn_by}</strong>
                    </span>
                  )}
                </div>

                {/* Message Text */}
                <p className="text-xl sm:text-2xl font-bold text-white leading-relaxed whitespace-pre-line py-2">
                  “{currentDrawnNote.message}”
                </p>

                {/* Author + Live Quick Reactions */}
                <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-300">
                    {currentDrawnNote.is_anonymous ? (
                      <>
                        <EyeOff className="w-4 h-4 text-slate-400" />
                        <span>مرسل مجهول</span>
                      </>
                    ) : (
                      <>
                        <User className="w-4 h-4 text-cyan-400" />
                        <span>من: {currentDrawnNote.author_name}</span>
                      </>
                    )}
                  </div>

                  {/* Quick Live Reactions */}
                  <div className="flex items-center gap-2">
                    {REACTION_BUTTONS.map((btn) => {
                      const count = Number(currentDrawnNote.reactions?.[btn.key] || 0);
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => handleReact(currentDrawnNote.id, btn.key, btn.emoji)}
                          title={btn.label}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 active:scale-95 transition cursor-pointer"
                        >
                          <span className="text-base leading-none">{btn.emoji}</span>
                          <span className="text-xs font-extrabold text-slate-200">{count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl bg-slate-900/50 border border-dashed border-slate-700/80 p-10 text-center space-y-3">
                <Sparkles className="w-9 h-9 text-indigo-400 mx-auto" />
                <h2 className="text-lg font-extrabold text-white">
                  جاهزين نبدأ سحب الأوراق؟
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  {remainingNotes.length > 0
                    ? `فيه ${remainingNotes.length} ورقة مستنية جوا البرطمان! اضغط على البرطمان أو زرار «اسحب ورقة لايف» وهتتفتح على شاشاتكم كلكم سوا.`
                    : 'ارموا كلماتكم الحلوة والمواقف المضحكة في البرطمان الأول، وبعدها اسحبوا منها لايف سوا!'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Drawn Notes Archive (Previously pulled — never drawn again) */}
      {pastArchiveNotes.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-slate-300">
            <History className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-extrabold">
              أوراق اتسحبت قبل كده ({pastArchiveNotes.length})
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {pastArchiveNotes.map((note, idx) => (
              <div
                key={note.id}
                style={{ '--i': idx, borderTop: `3px solid ${note.jar_color || '#818CF8'}` }}
                className="glass-card animate-stagger rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {note.message}
                </p>

                <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-semibold">
                    {note.is_anonymous ? 'مجهول' : note.author_name}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {REACTION_BUTTONS.map((btn) => (
                      <button
                        key={btn.key}
                        type="button"
                        onClick={() => handleReact(note.id, btn.key, btn.emoji)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-[11px] font-bold text-slate-300 cursor-pointer"
                      >
                        <span>{btn.emoji}</span>
                        <span>{Number(note.reactions?.[btn.key] || 0)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Drop Note Modal (Unified Clean Input — Random Color Assigned in Jar!) */}
      {showDropModal && (
        <div className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleDropSubmit}
            className="glass-panel rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 sm:space-y-5 animate-fade-up my-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-white">ارمي ورقة في البرطمان</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  أول ما ترميها هتاخد لون عشوائي مضيء وتنزل قدام الكل لايف!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDropModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {dropError && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-xs font-bold">
                {dropError}
              </div>
            )}

            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="اكتب كلمة حلوة، موقف مضحك، أو ذكرى للدفعة كلها..."
              className="w-full px-4 py-3 rounded-2xl bg-slate-950/70 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 resize-none"
            />

            {/* Named vs Anonymous */}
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
                  className="sm:w-44 px-3.5 py-2 rounded-xl bg-slate-950/70 border border-slate-700 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowDropModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={dropping}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-l from-indigo-500 to-cyan-500 text-white text-xs font-extrabold hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{dropping ? 'جاري الرمي...' : 'ارمي في البرطمان'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
