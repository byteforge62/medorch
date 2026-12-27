'use client';

import React, { useId } from 'react';

export type EquipmentKind =
  | 'anaesthesia'
  | 'light'
  | 'suction'
  | 'drill'
  | 'monitor'
  | 'defibrillator'
  | 'microscope'
  | 'ultrasound'
  | 'sterilizer'
  | 'generic';

type Palette = {
  from: string;
  to: string;
  accent: string;
  ring: string;
};

const PALETTES: Record<EquipmentKind, Palette> = {
  anaesthesia: {
    from: '#E4F5F2',
    to: '#CBE8E3',
    accent: '#0F766E',
    ring: '#99F6E4',
  },
  light: {
    from: '#ECF3FF',
    to: '#D8E5FF',
    accent: '#2563EB',
    ring: '#BFDBFE',
  },
  suction: {
    from: '#E9FCF3',
    to: '#CFF4E2',
    accent: '#059669',
    ring: '#A7F3D0',
  },
  drill: {
    from: '#FFF5EA',
    to: '#FFE4CC',
    accent: '#EA580C',
    ring: '#FED7AA',
  },
  monitor: {
    from: '#ECF7FF',
    to: '#D4E9FB',
    accent: '#0EA5E9',
    ring: '#BAE6FD',
  },
  defibrillator: {
    from: '#FEEFEF',
    to: '#FBD9D9',
    accent: '#DC2626',
    ring: '#FECACA',
  },
  microscope: {
    from: '#F3F0FF',
    to: '#E3DBFE',
    accent: '#7C3AED',
    ring: '#DDD6FE',
  },
  ultrasound: {
    from: '#E9FDFD',
    to: '#CCF5F4',
    accent: '#0D9488',
    ring: '#99F6E4',
  },
  sterilizer: {
    from: '#F7F1FF',
    to: '#EADFFE',
    accent: '#6D28D9',
    ring: '#DDD6FE',
  },
  generic: {
    from: '#F1F5F9',
    to: '#DFE7EF',
    accent: '#475569',
    ring: '#CBD5E1',
  },
};

export function equipmentKindFor(name: string, category: string): EquipmentKind {
  const text = `${name} ${category}`.toLowerCase();

  if (/anaesth|anesth/.test(text)) return 'anaesthesia';
  if (/light|lamp|luminaire/.test(text)) return 'light';
  if (/suction|aspirat/.test(text)) return 'suction';
  if (/drill|orthop/.test(text)) return 'drill';
  if (/defib|shock/.test(text)) return 'defibrillator';
  if (/microscope|neuro/.test(text)) return 'microscope';
  if (/ultrasound|sono|echo|imaging/.test(text)) return 'ultrasound';
  if (/steril|autoclave/.test(text)) return 'sterilizer';
  if (/monitor|cardiac|vital|ecg/.test(text)) return 'monitor';

  return 'generic';
}

function IllustrationArt({ kind }: { kind: EquipmentKind }) {
  switch (kind) {
    case 'anaesthesia':
      return (
        <>
          <rect x="72" y="46" width="58" height="50" rx="8" fill="#F8FBFC" stroke="#2B4A55" strokeWidth="2" />
          <path d="M78 65 H124 M78 75 H124 M78 85 H124" stroke="#CBD5E1" strokeWidth="1.6" />
          <rect x="94" y="68.5" width="14" height="3" rx="1.5" fill="#94A3B8" />
          <rect x="94" y="78.5" width="14" height="3" rx="1.5" fill="#94A3B8" />
          <rect x="78" y="24" width="48" height="26" rx="6" fill="#0F172A" />
          <rect x="82" y="28" width="40" height="18" rx="3" fill="#14B8A6" opacity="0.9" />
          <polyline
            points="85,38 92,38 95,32 99,43 103,35 106,38 119,38"
            fill="none"
            stroke="#F0FDFA"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="132" y="56" width="13" height="24" rx="3" fill="#F59E0B" />
          <rect x="147" y="61" width="11" height="19" rx="3" fill="#60A5FA" />
          <circle cx="138.5" cy="52" r="3" fill="#334155" />
          <rect x="68" y="50" width="4" height="34" rx="2" fill="#94A3B8" />
          <path d="M68 60 C 52 58 46 66 48 82" fill="none" stroke="#2B4A55" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="47" cy="88" rx="10" ry="13" fill="#E0F2FE" stroke="#2B4A55" strokeWidth="2" />
          <circle cx="84" cy="98" r="5" fill="#334155" />
          <circle cx="84" cy="98" r="1.8" fill="#CBD5E1" />
          <circle cx="118" cy="98" r="5" fill="#334155" />
          <circle cx="118" cy="98" r="1.8" fill="#CBD5E1" />
        </>
      );
    case 'light':
      return (
        <>
          <rect x="86" y="8" width="28" height="7" rx="3.5" fill="#64748B" />
          <path d="M100 15 V32 L124 42" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="15" r="4" fill="#94A3B8" />
          <circle cx="124" cy="42" r="5" fill="#64748B" />
          <polygon points="104,70 120,90 136,70" fill="#FDE68A" opacity="0.28" />
          <polygon points="88,68 100,92 112,68" fill="#FDE68A" opacity="0.2" />
          <ellipse cx="120" cy="58" rx="35" ry="21" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
          <ellipse cx="120" cy="58" rx="26" ry="14" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
          <ellipse cx="120" cy="58" rx="17" ry="9" fill="#FEF3C7" />
          <ellipse cx="120" cy="58" rx="7" ry="4" fill="#FFFFFF" />
          <circle cx="100" cy="49" r="2" fill="#BFDBFE" />
          <circle cx="120" cy="46" r="2" fill="#BFDBFE" />
          <circle cx="140" cy="49" r="2" fill="#BFDBFE" />
          <circle cx="94" cy="60" r="2" fill="#BFDBFE" />
          <circle cx="146" cy="60" r="2" fill="#BFDBFE" />
          <circle cx="104" cy="68" r="2" fill="#BFDBFE" />
          <circle cx="136" cy="68" r="2" fill="#BFDBFE" />
        </>
      );
    case 'suction':
      return (
        <>
          <rect x="52" y="58" width="42" height="40" rx="9" fill="#F8FAFC" stroke="#0F766E" strokeWidth="2" />
          <rect x="58" y="66" width="18" height="3" rx="1.5" fill="#CBD5E1" />
          <rect x="58" y="72" width="18" height="3" rx="1.5" fill="#CBD5E1" />
          <circle cx="82" cy="72" r="6" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.5" />
          <circle cx="82" cy="72" r="2" fill="#0F766E" />
          <circle cx="64" cy="98" r="5" fill="#334155" />
          <circle cx="82" cy="98" r="5" fill="#334155" />
          <rect x="102" y="48" width="36" height="52" rx="8" fill="#F0FDFA" stroke="#0F766E" strokeWidth="2" />
          <path
            d="M102 78 H138 V92 a8 8 0 0 1 -8 8 H110 a8 8 0 0 1 -8 -8 Z"
            fill="#38BDF8"
            opacity="0.55"
          />
          <rect x="98" y="42" width="44" height="9" rx="4" fill="#64748B" />
          <rect x="99" y="44" width="34" height="3" rx="1.5" fill="#94A3B8" />
          <circle cx="120" cy="33" r="10" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2" />
          <path d="M120 33 L126 28" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="120" cy="33" r="2" fill="#0F766E" />
          <path d="M94 64 C 102 60 98 70 102 66" fill="none" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
          <path d="M102 50 C 96 50 94 54 94 60" fill="none" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
          <rect x="110" y="56" width="20" height="8" rx="3" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.2" />
        </>
      );
    case 'drill':
      return (
        <>
          <path d="M70 46 H132 a10 10 0 0 1 10 10 v4 a10 10 0 0 1 -10 10 H70 a10 10 0 0 1 -10 -10 v-4 a10 10 0 0 1 10 -10 Z" fill="#E2E8F0" stroke="#334155" strokeWidth="2" />
          <path d="M142 51 L160 55 V61 L142 65 Z" fill="#94A3B8" stroke="#334155" strokeWidth="2" strokeLinejoin="round" />
          <path d="M160 58 H184" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
          <path d="M165 55 L169 61 M172 55 L176 61 M179 55 L182 60" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M88 70 h18 a4 4 0 0 1 4 4 v14 a6 6 0 0 1 -6 6 h-14 a6 6 0 0 1 -6 -6 v-14 a4 4 0 0 1 4 -4 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2" />
          <rect x="72" y="72" width="20" height="12" rx="4" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
          <rect x="66" y="55" width="12" height="3" rx="1.5" fill="#94A3B8" />
          <circle cx="76" cy="60" r="4" fill="#F8FAFC" stroke="#334155" strokeWidth="1.5" />
          <path d="M152 46 a12 12 0 0 1 12 3" fill="none" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          <path d="M152 70 a12 12 0 0 0 12 -3" fill="none" stroke="#F97316" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
        </>
      );
    case 'monitor':
      return (
        <>
          <rect x="50" y="22" width="100" height="62" rx="11" fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
          <rect x="58" y="30" width="84" height="40" rx="5" fill="#071824" />
          <path
            d="M62 40 H138 M62 50 H138 M62 60 H138 M74 33 V67 M90 33 V67 M106 33 V67 M122 33 V67"
            stroke="#134E4A"
            strokeWidth="0.8"
            opacity="0.8"
          />
          <polyline
            points="62,52 74,52 78,44 83,60 88,48 92,52 104,52 110,46 114,56 118,52 138,52"
            fill="none"
            stroke="#34D399"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="122" y="35" width="14" height="5" rx="2.5" fill="#FBBF24" />
          <rect x="122" y="58" width="14" height="5" rx="2.5" fill="#60A5FA" />
          <circle cx="63" cy="76" r="2" fill="#34D399" />
          <rect x="70" y="74.5" width="16" height="3" rx="1.5" fill="#334155" />
          <rect x="94" y="84" width="12" height="12" fill="#CBD5E1" />
          <path d="M72 100 H128 L120 94 H80 Z" fill="#94A3B8" />
          <circle cx="82" cy="102" r="3.5" fill="#475569" />
          <circle cx="118" cy="102" r="3.5" fill="#475569" />
        </>
      );
    case 'defibrillator':
      return (
        <>
          <path d="M74 48 H126 a6 6 0 0 1 6 6 v32 a6 6 0 0 1 -6 6 H74 a6 6 0 0 1 -6 -6 V54 a6 6 0 0 1 6 -6 Z" fill="#F8FAFC" stroke="#B91C1C" strokeWidth="2" />
          <rect x="76" y="56" width="34" height="24" rx="4" fill="#0F172A" />
          <path d="M96 58 L87 69 H94 L90 79 L101 66 H94 Z" fill="#F87171" />
          <circle cx="118" cy="63" r="4.5" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.2" />
          <circle cx="118" cy="75" r="4.5" fill="#5EEAD4" stroke="#0F766E" strokeWidth="1.2" />
          <rect x="66" y="66" width="4" height="16" rx="2" fill="#94A3B8" />
          <path d="M74 42 C 86 32 114 32 126 42" fill="none" stroke="#7F1D1D" strokeWidth="3" strokeLinecap="round" />
          <rect x="140" y="48" width="26" height="11" rx="5" fill="#E2E8F0" stroke="#7F1D1D" strokeWidth="2" />
          <rect x="140" y="64" width="26" height="11" rx="5" fill="#E2E8F0" stroke="#7F1D1D" strokeWidth="2" />
          <path d="M140 53.5 C 134 53.5 132 60 132 62" fill="none" stroke="#B91C1C" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M140 69.5 C 134 69.5 132 66 132 64" fill="none" stroke="#B91C1C" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="76" cy="98" r="5" fill="#334155" />
          <circle cx="124" cy="98" r="5" fill="#334155" />
        </>
      );
    case 'microscope':
      return (
        <>
          <rect x="56" y="88" width="90" height="11" rx="5.5" fill="#5B21B6" />
          <rect x="114" y="44" width="11" height="46" rx="3" fill="#E2E8F0" stroke="#5B21B6" strokeWidth="2" />
          <path d="M118 48 C 112 32 96 26 82 34" fill="none" stroke="#5B21B6" strokeWidth="4" strokeLinecap="round" />
          <rect x="60" y="24" width="48" height="24" rx="9" fill="#FFFFFF" stroke="#5B21B6" strokeWidth="2" />
          <path d="M70 25 L64 14" stroke="#5B21B6" strokeWidth="4" strokeLinecap="round" />
          <path d="M88 25 L94 14" stroke="#5B21B6" strokeWidth="4" strokeLinecap="round" />
          <rect x="72" y="48" width="9" height="14" rx="2.5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="1.5" />
          <rect x="86" y="48" width="9" height="14" rx="2.5" fill="#A78BFA" stroke="#5B21B6" strokeWidth="1.5" />
          <rect x="64" y="62" width="38" height="6" rx="2" fill="#DDD6FE" stroke="#5B21B6" strokeWidth="1.5" />
          <rect x="72" y="70" width="22" height="4" rx="1.5" fill="#A78BFA" />
          <ellipse cx="83" cy="80" rx="8" ry="3" fill="#FDE047" opacity="0.8" />
          <circle cx="126" cy="62" r="7" fill="#F5F3FF" stroke="#5B21B6" strokeWidth="2" />
          <circle cx="126" cy="62" r="2.5" fill="#7C3AED" />
        </>
      );
    case 'ultrasound':
      return (
        <>
          <rect x="58" y="70" width="74" height="26" rx="8" fill="#F8FAFC" stroke="#0F766E" strokeWidth="2" />
          <rect x="66" y="78" width="44" height="3" rx="1.5" fill="#CBD5E1" />
          <rect x="66" y="84" width="30" height="3" rx="1.5" fill="#CBD5E1" />
          <circle cx="72" cy="98" r="5" fill="#334155" />
          <circle cx="118" cy="98" r="5" fill="#334155" />
          <rect x="60" y="22" width="64" height="50" rx="9" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <rect x="66" y="28" width="52" height="38" rx="4" fill="#0B1F26" />
          <path d="M92 60 L74 38 A 26 26 0 0 1 110 38 Z" fill="#2DD4BF" opacity="0.4" />
          <path d="M92 60 L82 42 M92 60 L92 36 M92 60 L102 42" stroke="#5EEAD4" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          <path d="M66 34 A 32 32 0 0 1 118 34" fill="none" stroke="#99F6E4" strokeWidth="1.2" opacity="0.6" />
          <rect x="136" y="36" width="14" height="36" rx="7" fill="#E2E8F0" stroke="#0F766E" strokeWidth="2" />
          <rect x="139" y="62" width="8" height="16" rx="4" fill="#5EEAD4" />
          <path d="M143 72 C 143 82 132 82 130 74" fill="none" stroke="#0F766E" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'sterilizer':
      return (
        <>
          <rect x="52" y="42" width="96" height="58" rx="15" fill="#F8FAFC" stroke="#6D28D9" strokeWidth="2" />
          <circle cx="100" cy="71" r="24" fill="#EDE9FE" stroke="#6D28D9" strokeWidth="2" />
          <circle cx="100" cy="71" r="15" fill="#C4B5FD" opacity="0.85" />
          <circle cx="100" cy="71" r="15" fill="none" stroke="#6D28D9" strokeWidth="1.5" />
          <circle cx="100" cy="71" r="4" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2" />
          <rect x="142" y="52" width="20" height="40" rx="5" fill="#F5F3FF" stroke="#6D28D9" strokeWidth="1.8" />
          <circle cx="152" cy="62" r="3" fill="#34D399" />
          <circle cx="152" cy="72" r="3" fill="#FBBF24" />
          <rect x="146" y="80" width="12" height="4" rx="2" fill="#A78BFA" />
          <circle cx="66" cy="98" r="4.5" fill="#475569" />
          <circle cx="134" cy="98" r="4.5" fill="#475569" />
          <path d="M72 34 C 68 28 78 26 74 20 M100 34 C 96 28 106 26 102 20 M128 34 C 124 28 134 26 130 20" fill="none" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          <circle cx="62" cy="52" r="6" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="1.6" />
          <path d="M62 52 L65 49" stroke="#6D28D9" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <rect x="62" y="48" width="76" height="48" rx="10" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
          <rect x="70" y="56" width="30" height="22" rx="4" fill="#0F172A" />
          <polyline points="74,68 79,68 82,62 86,74 89,66 92,68 96,68" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="108" y="58" width="22" height="3" rx="1.5" fill="#CBD5E1" />
          <rect x="108" y="65" width="22" height="3" rx="1.5" fill="#CBD5E1" />
          <rect x="108" y="72" width="14" height="3" rx="1.5" fill="#94A3B8" />
          <path d="M84 48 V38 H116 V48" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="76" cy="98" r="5.5" fill="#334155" />
          <circle cx="124" cy="98" r="5.5" fill="#334155" />
          <circle cx="76" cy="98" r="2" fill="#CBD5E1" />
          <circle cx="124" cy="98" r="2" fill="#CBD5E1" />
          <rect x="76" y="86" width="48" height="4" rx="2" fill="#38BDF8" opacity="0.6" />
        </>
      );
  }
}

export function EquipmentVisual({
  name,
  category,
  variant = 'hero',
  className = '',
}: {
  name: string;
  category: string;
  variant?: 'hero' | 'thumb' | 'mini';
  className?: string;
}) {
  const reactId = useId();
  const uid = reactId.replace(/[^a-zA-Z0-9]/g, '');
  const kind = equipmentKindFor(name, category);
  const palette = PALETTES[kind];
  const viewBox = variant === 'hero' ? '0 0 200 120' : '24 10 152 100';

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${name} appearance`}
      className={`block ${className}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={palette.from} />
          <stop offset="1" stopColor={palette.to} />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="200" height="120" fill={`url(#bg-${uid})`} />
      <circle cx="172" cy="16" r="30" fill={palette.ring} opacity="0.45" />
      <circle cx="22" cy="104" r="34" fill="#FFFFFF" opacity="0.38" />
      <path
        d="M26 24 H36 M31 19 V29"
        stroke={palette.accent}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M168 92 H178 M173 87 V97"
        stroke={palette.accent}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.3"
      />
      <circle cx="48" cy="42" r="2" fill={palette.accent} opacity="0.25" />
      <circle cx="156" cy="34" r="2" fill={palette.accent} opacity="0.25" />
      <ellipse cx="100" cy="103" rx="52" ry="5.5" fill="#0F172A" opacity="0.09" />

      <IllustrationArt kind={kind} />
    </svg>
  );
}
