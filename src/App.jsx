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

export function App() {
  const initial = useMemo(() => getInitialRouteFromUrl(), []);
  const [screen, setScreen] = useState(initial.initialScreen);
  const [groupCode, setGroupCode] = useState(initial.initialGroup);
  const [currentMember, setCurrentMember] = useState(loadSavedMember);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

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
    setScreen('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAutographForStudent = (studentId) => {
    setSelectedStudentId(studentId);
    setScreen('autograph');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sleek Modern Dark Glass Navigation */}
      <header className="sticky top-0 z-40 bg-[#090D16]/80 backdrop-blur-xl border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setScreen('autograph')}
            className="flex items-center gap-2.5 cursor-pointer text-right"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-brand text-base sm:text-lg font-bold text-white block leading-none tracking-tight">
                {groupCode || 'Front-476'}
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                Memories Hub
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setScreen('qr')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                screen === 'qr'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">شاشة الـ QR</span>
              <span className="sm:hidden">QR</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('register')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                screen === 'register'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>التسجيل</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('autograph')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                screen === 'autograph'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>الأوتوجراف</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('jar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                screen === 'jar'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>البرطمان</span>
            </button>

            <button
              type="button"
              onClick={() => setScreen('oscars')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                screen === 'oscars'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>الأوسكار</span>
            </button>
          </nav>

          {currentMember && (
            <div className="hidden md:flex items-center gap-2 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-xl">
              <span className="text-xs font-bold text-slate-200 max-w-[110px] truncate">
                {currentMember.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="تبديل الحساب / تسجيل خروج"
                className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-7">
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
            onGoToAutograph={() => {
              setScreen('autograph');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {screen === 'autograph' && (
          <AutographPage
            groupCode={groupCode}
            currentMember={currentMember}
            onMemberAuthenticated={handleMemberAuthenticated}
            onLogout={handleLogout}
            onGoToRegister={() => {
              setScreen('register');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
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
    </div>
  );
}

export default App;
