import React from 'react';

const GLOBAL_PARTICLES = [
  { left: '4%', size: 4, duration: 14, delay: 0, color: 'rgba(255,255,255,0.55)' },
  { left: '11%', size: 3, duration: 18, delay: -4, color: 'rgba(34,211,238,0.55)' },
  { left: '19%', size: 5, duration: 15, delay: -9, color: 'rgba(129,140,248,0.5)' },
  { left: '26%', size: 3, duration: 20, delay: -2, color: 'rgba(255,255,255,0.45)' },
  { left: '34%', size: 4, duration: 16, delay: -11, color: 'rgba(226,232,240,0.5)' },
  { left: '42%', size: 3, duration: 22, delay: -6, color: 'rgba(34,211,238,0.45)' },
  { left: '50%', size: 5, duration: 17, delay: -13, color: 'rgba(255,255,255,0.5)' },
  { left: '58%', size: 3, duration: 19, delay: -3, color: 'rgba(129,140,248,0.5)' },
  { left: '66%', size: 4, duration: 15, delay: -8, color: 'rgba(255,255,255,0.55)' },
  { left: '74%', size: 3, duration: 21, delay: -15, color: 'rgba(244,114,182,0.42)' },
  { left: '82%', size: 5, duration: 16, delay: -5, color: 'rgba(34,211,238,0.5)' },
  { left: '89%', size: 3, duration: 19, delay: -10, color: 'rgba(255,255,255,0.5)' },
  { left: '95%', size: 4, duration: 17, delay: -1, color: 'rgba(129,140,248,0.5)' },
  { left: '15%', size: 2.5, duration: 23, delay: -14, color: 'rgba(255,255,255,0.4)' },
  { left: '46%', size: 2.5, duration: 24, delay: -7, color: 'rgba(34,211,238,0.4)' },
  { left: '71%', size: 2.5, duration: 21, delay: -12, color: 'rgba(255,255,255,0.45)' },
];

const GOLDEN_STARDUST = [
  { left: '5%', size: 4, duration: 12, delay: 0, color: 'rgba(251,191,36,0.75)' },
  { left: '12%', size: 5, duration: 15, delay: -4, color: 'rgba(254,240,138,0.7)' },
  { left: '20%', size: 3, duration: 17, delay: -8, color: 'rgba(245,158,11,0.7)' },
  { left: '28%', size: 4, duration: 14, delay: -2, color: 'rgba(251,191,36,0.65)' },
  { left: '36%', size: 5, duration: 16, delay: -10, color: 'rgba(254,240,138,0.75)' },
  { left: '45%', size: 3.5, duration: 13, delay: -6, color: 'rgba(251,191,36,0.7)' },
  { left: '53%', size: 4.5, duration: 18, delay: -12, color: 'rgba(253,224,71,0.7)' },
  { left: '61%', size: 3, duration: 14, delay: -3, color: 'rgba(245,158,11,0.65)' },
  { left: '69%', size: 5, duration: 16, delay: -9, color: 'rgba(251,191,36,0.75)' },
  { left: '77%', size: 3.5, duration: 15, delay: -1, color: 'rgba(254,240,138,0.7)' },
  { left: '85%', size: 4.5, duration: 13, delay: -7, color: 'rgba(251,191,36,0.75)' },
  { left: '92%', size: 3, duration: 17, delay: -11, color: 'rgba(253,224,71,0.65)' },
  { left: '16%', size: 3, duration: 19, delay: -5, color: 'rgba(251,191,36,0.55)' },
  { left: '40%', size: 4, duration: 16, delay: -13, color: 'rgba(254,240,138,0.6)' },
  { left: '65%', size: 3, duration: 20, delay: -4, color: 'rgba(251,191,36,0.6)' },
  { left: '88%', size: 4, duration: 15, delay: -8, color: 'rgba(254,240,138,0.65)' },
];

const DEV_SYMBOLS = [
  { text: '</>', top: '16%', left: '8%', duration: 11, delay: 0 },
  { text: '{ }', top: '26%', left: '86%', duration: 13, delay: -3 },
  { text: '=>', top: '64%', left: '10%', duration: 12, delay: -6 },
  { text: '✦', top: '76%', left: '84%', duration: 10, delay: -2 },
  { text: '( )', top: '44%', left: '91%', duration: 14, delay: -5 },
];

export function AmbientBackdrop({ screen }) {
  const isOscars = screen === 'oscars';
  const showDevSymbols = screen === 'qr' || screen === 'register';
  const particles = isOscars ? GOLDEN_STARDUST : GLOBAL_PARTICLES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden -z-10 select-none"
    >
      {/* Subtle Breathing Ambient Color Glows */}
      <div
        className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl animate-ambient ${
          isOscars ? 'bg-amber-400/14' : 'bg-indigo-500/12'
        }`}
      />
      <div
        className={`absolute bottom-16 -left-24 w-72 h-72 rounded-full blur-3xl animate-ambient ${
          isOscars ? 'bg-orange-400/10' : 'bg-cyan-500/10'
        }`}
        style={{ animationDelay: '3s' }}
      />

      {/* Falling Snowlight / Golden Stardust Particles */}
      {particles.map((p, idx) => (
        <span
          key={`${isOscars ? 'gold' : 'snow'}-${idx}`}
          className="ambient-particle"
          style={{
            left: p.left,
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 2.6}px ${p.color}`,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}

      {/* Subtle Floating Front-End Dev Symbols on QR & Registration screens */}
      {showDevSymbols &&
        DEV_SYMBOLS.map((sym, idx) => (
          <span
            key={idx}
            className="dev-symbol-float font-brand font-bold text-indigo-300/[0.11] text-xl sm:text-3xl"
            style={{
              top: sym.top,
              left: sym.left,
              animationDuration: `${sym.duration}s`,
              animationDelay: `${sym.delay}s`,
            }}
          >
            {sym.text}
          </span>
        ))}
    </div>
  );
}
