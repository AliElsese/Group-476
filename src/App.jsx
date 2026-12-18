import React, { useMemo, useState } from 'react';
import { BookOpen, Flame, LogOut, QrCode, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { QrDisplayPage } from './pages/QrDisplayPage';
import { StudentRegisterPage } from './pages/StudentRegisterPage';
import { AutographPage } from './pages/AutographPage';
import { GratitudeJarPage } from './pages/GratitudeJarPage';
import { OscarsPage } from './pages/OscarsPage';

const CURRENT_MEMBER_KEY = 'front476_current_member';

function getInitialRouteFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const group = params.get('group') || 'Front-476';
  let initialScreen = 'qr';
  if (mode === 'register' || params.has('group')) initialScreen = 'register';
  if (mode === 'autograph') initialScreen = 'autograph';
  if (mode === 'jar') initialScreen = 'jar';
  if (mode === 'oscars') initialScreen = 'oscars';
  return {
    initialScreen,
    initialGroup: group.trim() || 'Front-476',
  };
}

function loadSavedMember() {
  try {
    const raw = localStorage.getItem(CURRENT_MEMBER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const NAV_TABS = [
  { id: 'qr', label: 'شاشة الـ QR', shortLabel: 'QR', icon: QrCode, activeClass: 'bg-indigo-500 text-white' },
  { id: 'register', label: 'التسجيل', shortLabel: 'تسجيل', icon: UserPlus, activeClass: 'bg-indigo-500 text-white' },
  { id: 'autograph', label: 'الأوتوجراف', shortLabel: 'أوتوجراف', icon: BookOpen, activeClass: 'bg-indigo-500 text-white' },
  { id: 'jar', label: 'البرطمان', shortLabel: 'البرطمان', icon: Flame, activeClass: 'bg-cyan-500 text-slate-950' },
  { id: 'oscars', label: 'الأوسكار', shortLabel: 'الأوسكار', icon: Trophy, activeClass: 'bg-amber-400 text-slate-950' },
];

export function App() {
  const initial = useMemo(() => getInitialRouteFromUrl(), []);
  const [screen, setScreen] = useState(initial.initialScreen);
  const [groupCode, setGroupCode] = useState(initial.initialGroup);
  const [currentMember, setCurrentMember] = useState(loadSavedMember);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const navigate = (nextScreen) => {
    setScreen(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMemberAuthenticated = (member) => {
    setCurrentMember(member);
    try {
      localStorage.setItem(CURRENT_MEMBER_KEY, JSON.stringify(member));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    setCurrentMember(null);
    try {
      localStorage.removeItem(CURRENT_MEMBER_KEY);
    } catch {
      // ignore
    }
  };

  const handleOpenStudentView = (code) => {
    setGroupCode(code);
    navigate('register');
  };

  const handleOpenAutographForStudent = (studentId) => {
    setSelectedStudentId(studentId);
    navigate('autograph');
  };

  return (
    <div className="min-h-dvh flex flex-col relative overflow-x-hidden">
      {/* Subtle Breathing Ambient Glows */}
      <div className="pointer-events-none fixed -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/12 blur-3xl -z-10 animate-ambient" />
      <div
        className="pointer-events-none fixed bottom-16 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl -z-10 animate-ambient"
        style={{ animationDelay: '3s' }}
      />

      {/* Sleek Top Header (Clean on Mobile, Full Nav on Desktop) */}
      <header className="sticky top-0 z-40 bg-[#090D16]/85 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-5 h-15 sm:h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigate('autograph')}
            className="flex items-center gap-2.5 cursor-pointer text-right group active:scale-95 transition-transform"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 group-hover:rotate-6 transition-transform">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-brand text-base sm:text-lg font-bold text-white block leading-none tracking-tight">
                {groupCode || 'Front-476'}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400">
                Memories Hub
              </span>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = screen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigate(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                    active
                      ? `${tab.activeClass} shadow-sm`
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Current Member Pill (Visible on both Mobile & Desktop!) */}
          {currentMember ? (
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-900/90 border border-slate-800 pl-1.5 pr-2.5 py-1 rounded-xl">
              <span className="text-[11px] sm:text-xs font-bold text-slate-200 max-w-[95px] sm:max-w-[120px] truncate">
                {currentMember.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="تبديل الحساب / تسجيل خروج"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 active:scale-90 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('register')}
              className="md:hidden px-3 py-1.5 rounded-xl bg-indigo-500/20 border border-indigo-400/35 text-indigo-300 text-xs font-bold active:scale-95 transition cursor-pointer"
            >
              سجّل الآن
            </button>
          )}
        </div>
      </header>

      {/* Main Content with Smooth Page Enter Animation & Mobile Bottom Bar Clearance */}
      <main
        key={screen}
        className="flex-1 max-w-6xl w-full mx-auto px-3.5 sm:px-5 pt-5 sm:pt-7 pb-24 md:pb-10 animate-page-enter"
      >
        {screen === 'qr' && (
          <QrDisplayPage
            groupCode={groupCode}
            onGroupCodeChange={setGroupCode}
            onOpenStudentView={handleOpenStudentView}
            onOpenAutographForStudent={handleOpenAutographForStudent}
          />
        )}

        {screen === 'register' && (
          <StudentRegisterPage
            initialGroupCode={groupCode}
            onMemberAuthenticated={handleMemberAuthenticated}
            onGoToAutograph={() => navigate('autograph')}
          />
        )}

        {screen === 'autograph' && (
          <AutographPage
            groupCode={groupCode}
            currentMember={currentMember}
            onMemberAuthenticated={handleMemberAuthenticated}
            onLogout={handleLogout}
            onGoToRegister={() => navigate('register')}
            initialSelectedStudentId={selectedStudentId}
            onClearInitialStudent={() => setSelectedStudentId(null)}
          />
        )}

        {screen === 'jar' && (
          <GratitudeJarPage
            groupCode={groupCode}
            currentMember={currentMember}
          />
        )}

        {screen === 'oscars' && (
          <OscarsPage
            groupCode={groupCode}
            currentMember={currentMember}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B101E]/95 backdrop-blur-xl border-t border-slate-800/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        <div className="grid grid-cols-5 gap-1">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl transition-all active:scale-90 cursor-pointer ${
                  active
                    ? `${tab.activeClass} shadow-md`
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-extrabold leading-none">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
