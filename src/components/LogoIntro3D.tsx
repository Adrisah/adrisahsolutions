import { useEffect, useRef, useState, type CSSProperties } from 'react';

interface LogoIntro3DProps {
  onFinish: () => void;
}

const EXTRUSION_LAYERS = Array.from({ length: 14 }, (_, i) => {
  const z = -20 + i * 2.6;
  const ratio = i / 13;
  // Bright gradient depth: deep royal navy back → electric cobalt → bright cyan-blue bevel
  const bodyColor =
    ratio < 0.35
      ? '#002466'
      : ratio < 0.7
      ? '#0047B3'
      : '#0EA5E9';
  const swooshColor =
    ratio < 0.35
      ? '#007A35'
      : ratio < 0.7
      ? '#00B552'
      : '#34D399';
  return { z, bodyColor, swooshColor, key: i };
});

const SPARKLES: Array<{
  id: number;
  left: string;
  top: string;
  size: string;
  color: string;
  delay: string;
  sx: string;
  sy: string;
}> = [
  { id: 1, left: '50%', top: '42%', size: '12px', color: '#FACC15', delay: '0.15s', sx: '-170px', sy: '-115px' },
  { id: 2, left: '50%', top: '42%', size: '10px', color: '#00D962', delay: '0.25s', sx: '180px', sy: '-100px' },
  { id: 3, left: '50%', top: '42%', size: '14px', color: '#0EA5E9', delay: '0.35s', sx: '-150px', sy: '110px' },
  { id: 4, left: '50%', top: '42%', size: '11px', color: '#F472B6', delay: '0.45s', sx: '165px', sy: '105px' },
  { id: 5, left: '50%', top: '42%', size: '9px', color: '#38BDF8', delay: '0.2s', sx: '-95px', sy: '-155px' },
  { id: 6, left: '50%', top: '42%', size: '13px', color: '#F59E0B', delay: '0.55s', sx: '110px', sy: '-150px' },
  { id: 7, left: '50%', top: '42%', size: '10px', color: '#10B981', delay: '0.4s', sx: '-215px', sy: '10px' },
  { id: 8, left: '50%', top: '42%', size: '12px', color: '#60A5FA', delay: '0.3s', sx: '220px', sy: '-12px' },
  { id: 9, left: '50%', top: '42%', size: '8px', color: '#FDE047', delay: '0.6s', sx: '-60px', sy: '145px' },
  { id: 10, left: '50%', top: '42%', size: '10px', color: '#22D3EE', delay: '0.5s', sx: '75px', sy: '150px' },
];

function AdrisahEmblemLayer({
  bodyColor,
  swooshColor,
  frontFace = false,
}: {
  bodyColor: string;
  swooshColor: string;
  frontFace?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 80 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      {frontFace && (
        <defs>
          <linearGradient id="adrisah3dBlue" x1="10" y1="6" x2="66" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="50%" stopColor="#003B95" />
            <stop offset="100%" stopColor="#00A6FF" />
          </linearGradient>
          <linearGradient id="adrisah3dGreen" x1="2" y1="54" x2="76" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#009A44" />
            <stop offset="55%" stopColor="#00E066" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
          <linearGradient id="adrisah3dGreenAlt" x1="16" y1="58" x2="76" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00B552" />
            <stop offset="60%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#A3E635" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M8 58L31 8H45L68 58H55.5L47.8 40.5H28.2L20.5 58H8Z"
        fill={frontFace ? 'url(#adrisah3dBlue)' : bodyColor}
      />
      <path d="M31.5 32.5L38 17.5L44.5 32.5H31.5Z" fill={frontFace ? '#FFFFFF' : '#E0F2FE'} />
      {frontFace && (
        <>
          <path
            d="M27.5 47C31.5 42.5 35.5 43 38 46C40.5 43 44.5 42.5 48.5 47"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32 50.5L36.5 53.5C37.4 54.1 38.6 54.1 39.5 53.5L44 50.5"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </>
      )}
      <path
        d="M2 53C12 31 35 19 64 17C51 22 33 30 13 55C9.5 59.5 4.5 57.5 2 53Z"
        fill={frontFace ? 'url(#adrisah3dGreen)' : swooshColor}
      />
      <path
        d="M17 58C31 36 52 24 76 19C65 24 44 33 27 58H17Z"
        fill={frontFace ? 'url(#adrisah3dGreenAlt)' : swooshColor}
        opacity={frontFace ? 0.94 : 0.85}
      />
    </svg>
  );
}

export function LogoIntro3D({ onFinish }: LogoIntro3DProps) {
  const [leaving, setLeaving] = useState(false);
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);
  const skipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  function finishOnce() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current();
  }

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReduced ? 600 : 2850;
    const fadeMs = 600;

    const startExit = window.setTimeout(() => {
      setLeaving(true);
    }, holdMs);

    const complete = window.setTimeout(() => {
      finishOnce();
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(startExit);
      window.clearTimeout(complete);
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
      }
    };
  }, []);

  function handleSkip() {
    setLeaving(true);
    if (skipTimerRef.current !== null) {
      window.clearTimeout(skipTimerRef.current);
    }
    skipTimerRef.current = window.setTimeout(finishOnce, 320);
  }

  return (
    <div
      role="status"
      aria-label="Welcome to Adrisah Solutions"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFF6FF] via-[#FFFFFF] to-[#ECFDF5] transition-all duration-500 ease-out ${
        leaving ? 'pointer-events-none scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      {/* Colourful bright ambient aurora blobs */}
      <div
        aria-hidden="true"
        className="animate-intro-aura pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-[#38BDF8]/45 via-[#0EA5E9]/25 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-intro-aura pointer-events-none absolute -right-24 -bottom-24 h-[460px] w-[460px] rounded-full bg-gradient-to-tl from-[#00E066]/45 via-[#10B981]/25 to-transparent blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-intro-aura pointer-events-none absolute top-1/4 right-1/5 h-[260px] w-[260px] rounded-full bg-gradient-to-bl from-[#FACC15]/35 via-[#F97316]/15 to-transparent blur-3xl"
      />

      {/* Soft rotating sunburst halo behind logo */}
      <div
        aria-hidden="true"
        className="animate-intro-halo pointer-events-none absolute h-[560px] w-[560px] rounded-full opacity-35"
        style={{
          background:
            'conic-gradient(from 0deg, transparent 0deg, #00B552 18deg, transparent 42deg, #0EA5E9 88deg, transparent 118deg, #FACC15 162deg, transparent 192deg, #2563EB 238deg, transparent 268deg, #10B981 312deg, transparent 342deg)',
          maskImage: 'radial-gradient(circle, black 10%, transparent 68%)',
          WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 68%)',
        }}
      />

      {/* Bursting colourful sparkles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {SPARKLES.map((sp) => (
          <span
            key={sp.id}
            className="animate-intro-sparkle absolute rounded-full shadow-sm"
            style={
              {
                left: sp.left,
                top: sp.top,
                width: sp.size,
                height: sp.size,
                backgroundColor: sp.color,
                boxShadow: `0 0 14px ${sp.color}`,
                animationDelay: sp.delay,
                '--sx': sp.sx,
                '--sy': sp.sy,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Skip button */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 right-5 z-20 rounded-full border border-[#003580]/20 bg-white/85 px-4 py-1.5 text-xs font-bold text-[#003580] shadow-xs backdrop-blur-sm transition-colors hover:bg-[#003580] hover:text-white"
      >
        Skip Intro
      </button>

      {/* Main 3D Stage */}
      <div className="intro-scene-3d relative z-10 flex flex-col items-center px-6">
        <div className="intro-preserve-3d relative flex h-52 w-64 items-center justify-center sm:h-60 sm:w-76">
          {/* Colourful glowing 3D orbital rings */}
          <div
            aria-hidden="true"
            className="animate-intro-orbit-a pointer-events-none absolute h-56 w-56 rounded-full border-[3.5px] border-[#00C853]/85 shadow-[0_0_24px_rgba(0,200,83,0.45)] sm:h-68 sm:w-68"
          />
          <div
            aria-hidden="true"
            className="animate-intro-orbit-b pointer-events-none absolute h-52 w-52 rounded-full border-[3px] border-[#0EA5E9]/80 shadow-[0_0_22px_rgba(14,165,233,0.45)] sm:h-64 sm:w-64"
          />
          <div
            aria-hidden="true"
            className="animate-intro-orbit-c pointer-events-none absolute h-48 w-48 rounded-full border-[2.5px] border-[#FACC15]/90 shadow-[0_0_20px_rgba(250,204,21,0.5)] sm:h-60 sm:w-60"
          />

          {/* Extruded 3D stacked Adrisah "A" Emblem */}
          <div className="intro-preserve-3d animate-intro-spin3d relative h-40 w-50 sm:h-48 sm:w-60">
            {EXTRUSION_LAYERS.map((layer) => (
              <div
                key={layer.key}
                className="pointer-events-none absolute inset-0"
                style={{ transform: `translateZ(${layer.z}px)` }}
              >
                <AdrisahEmblemLayer
                  bodyColor={layer.bodyColor}
                  swooshColor={layer.swooshColor}
                />
              </div>
            ))}

            {/* Bright front glossy face with animated light sheen */}
            <div
              className="relative h-full w-full drop-shadow-[0_18px_28px_rgba(0,53,128,0.28)]"
              style={{ transform: 'translateZ(17px)' }}
            >
              <AdrisahEmblemLayer
                bodyColor="#003580"
                swooshColor="#009A44"
                frontFace
              />
              {/* Glossy sweeping highlight overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
              >
                <div className="animate-intro-sheen h-full w-1/3 bg-gradient-to-r from-transparent via-white/80 to-transparent" />
              </div>
            </div>
          </div>
        </div>

        {/* Colourful bright 3D layered Brand Wordmark */}
        <div className="animate-intro-wordmark mt-3 text-center">
          <h1
            className="font-display text-4xl font-black tracking-tight sm:text-6xl"
            style={{
              backgroundImage: 'linear-gradient(90deg, #003580 0%, #0284C7 48%, #009A44 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 4px 0 rgba(0, 53, 128, 0.14)) drop-shadow(0 12px 24px rgba(2, 132, 199, 0.22))',
            }}
          >
            ADRISAH
          </h1>
          <p
            className="mt-0.5 font-display text-2xl font-extrabold tracking-[0.18em] sm:text-3xl"
            style={{
              backgroundImage: 'linear-gradient(90deg, #009A44 0%, #10B981 55%, #0EA5E9 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 3px 0 rgba(0, 154, 68, 0.14))',
            }}
          >
            SOLUTIONS
          </p>
        </div>

        <p className="animate-intro-slogan mt-3 font-display text-sm font-bold tracking-wide text-[#062559]/85 sm:text-base">
          Innovative Solutions… Better Tomorrow
        </p>

        {/* Colourful animated progress rail */}
        <div className="mt-6 h-1.5 w-52 overflow-hidden rounded-full bg-slate-200/80 shadow-inner sm:w-64">
          <div className="animate-intro-bar h-full w-full rounded-full" />
        </div>
      </div>
    </div>
  );
}
