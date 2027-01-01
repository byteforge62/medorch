'use client';

import {
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';

import {
  ANATOMY_ICONS,
  BODY_FIGURES,
  type FigureKey,
} from './bodyMapPaths';

export type BodyLayer = 'external' | 'internal';
export type BodyGender = 'male' | 'female';
export type BodyView = 'front' | 'back';

type RegionInfo = {
  label: string;
  hint: string;
  layer: BodyLayer;
};

/// Every clickable data-region slug and its tooltip text. The slugs match the
/// regionSlug column on SymptomTag.
export const BODY_REGIONS: Record<string, RegionInfo> = {
  head_face: {
    label: 'Head and face',
    hint: 'Headache, face rash, hair loss',
    layer: 'external',
  },
  eyes_ears: {
    label: 'Eyes and ears',
    hint: 'Blurred vision, eye pain, ear pain',
    layer: 'external',
  },
  throat_neck: {
    label: 'Throat and neck',
    hint: 'Sore throat, neck pain, blocked nose',
    layer: 'external',
  },
  shoulders: {
    label: 'Shoulders',
    hint: 'Shoulder pain, stiffness, injury',
    layer: 'external',
  },
  chest: {
    label: 'Chest',
    hint: 'Chest pain, tightness, breast lump',
    layer: 'external',
  },
  upper_arms: {
    label: 'Upper arms',
    hint: 'Arm pain, swelling, muscle pull',
    layer: 'external',
  },
  lower_arms: {
    label: 'Lower arms',
    hint: 'Elbow, forearm and wrist pain',
    layer: 'external',
  },
  hands: {
    label: 'Hands',
    hint: 'Hand pain, numbness, nail infection',
    layer: 'external',
  },
  abdomen: {
    label: 'Abdomen',
    hint: 'Stomach pain, bloating, nausea',
    layer: 'external',
  },
  upper_back: {
    label: 'Upper back',
    hint: 'Upper back pain, muscle strain',
    layer: 'external',
  },
  lower_back: {
    label: 'Lower back',
    hint: 'Lower back pain, sciatica, stiffness',
    layer: 'external',
  },
  pelvis: {
    label: 'Pelvis and hips',
    hint: 'Hip pain, pelvic pain, urinary problems',
    layer: 'external',
  },
  knee_joint: {
    label: 'Legs and knees',
    hint: 'Knee pain, swelling, leg pain',
    layer: 'external',
  },
  feet: {
    label: 'Feet',
    hint: 'Foot pain, ankle sprain, heel pain',
    layer: 'external',
  },
  head_neuro: {
    label: 'Brain and nerves',
    hint: 'Headache, dizziness, numbness',
    layer: 'internal',
  },
  chest_heart: {
    label: 'Heart',
    hint: 'Chest pain, palpitations, high blood pressure',
    layer: 'internal',
  },
  chest_lungs: {
    label: 'Lungs',
    hint: 'Cough, wheezing, shortness of breath',
    layer: 'internal',
  },
  abdomen_stomach: {
    label: 'Stomach and gut',
    hint: 'Stomach pain, acidity, diarrhea',
    layer: 'internal',
  },
  abdomen_liver: {
    label: 'Liver',
    hint: 'Liver pain, jaundice, fatty liver',
    layer: 'internal',
  },
  abdomen_kidneys: {
    label: 'Kidneys and urinary',
    hint: 'Kidney pain, urine infection, burning',
    layer: 'internal',
  },
  pelvis_reproductive: {
    label: 'Reproductive and pelvic',
    hint: 'Periods, pelvic pain, genital symptoms',
    layer: 'internal',
  },
};

/// Placement of one anatomical icon inside a figure's viewBox coordinates.
/// `size` is the icon width and height in figure units. The icon artwork uses a
/// 48 x 48 viewBox.
type Placement = {
  slug: string;
  icon: string;
  cx: number;
  cy: number;
  size: number;
};

const ORGAN_LAYOUT: Record<FigureKey, Placement[]> = {
  'male-front': [
    { slug: 'head_neuro', icon: 'brain', cx: 364, cy: 186, size: 108 },
    { slug: 'chest_lungs', icon: 'lungs', cx: 364, cy: 372, size: 130 },
    { slug: 'chest_heart', icon: 'heart', cx: 380, cy: 384, size: 66 },
    { slug: 'abdomen_liver', icon: 'liver', cx: 324, cy: 478, size: 96 },
    { slug: 'abdomen_stomach', icon: 'stomach', cx: 406, cy: 490, size: 78 },
    { slug: 'abdomen_kidneys', icon: 'kidneys', cx: 364, cy: 558, size: 106 },
    { slug: 'abdomen_stomach', icon: 'intestines', cx: 364, cy: 640, size: 100 },
    { slug: 'abdomen_kidneys', icon: 'bladder', cx: 364, cy: 706, size: 54 },
    { slug: 'pelvis_reproductive', icon: 'reproductiveMale', cx: 364, cy: 748, size: 48 },
  ],
  'female-front': [
    { slug: 'head_neuro', icon: 'brain', cx: 320, cy: 162, size: 108 },
    { slug: 'chest_lungs', icon: 'lungs', cx: 320, cy: 372, size: 130 },
    { slug: 'chest_heart', icon: 'heart', cx: 336, cy: 384, size: 66 },
    { slug: 'abdomen_liver', icon: 'liver', cx: 282, cy: 472, size: 94 },
    { slug: 'abdomen_stomach', icon: 'stomach', cx: 360, cy: 484, size: 76 },
    { slug: 'abdomen_kidneys', icon: 'kidneys', cx: 320, cy: 550, size: 104 },
    { slug: 'abdomen_stomach', icon: 'intestines', cx: 320, cy: 630, size: 98 },
    { slug: 'abdomen_kidneys', icon: 'bladder', cx: 320, cy: 694, size: 52 },
    { slug: 'pelvis_reproductive', icon: 'reproductiveFemale', cx: 320, cy: 734, size: 84 },
  ],
  'male-back': [],
  'female-back': [],
};

const FACE_LAYOUT: Partial<Record<FigureKey, Placement[]>> = {
  'male-front': [
    { slug: 'eyes_ears', icon: 'eye', cx: 364, cy: 192, size: 30 },
    { slug: 'eyes_ears', icon: 'ear', cx: 308, cy: 196, size: 22 },
    { slug: 'eyes_ears', icon: 'ear', cx: 420, cy: 196, size: 22 },
  ],
  'female-front': [
    { slug: 'eyes_ears', icon: 'eye', cx: 320, cy: 168, size: 30 },
    { slug: 'eyes_ears', icon: 'ear', cx: 256, cy: 172, size: 22 },
    { slug: 'eyes_ears', icon: 'ear', cx: 386, cy: 172, size: 22 },
  ],
};

const FIGURE_ORDER: Record<BodyView, FigureKey[]> = {
  front: ['male-front', 'female-front'],
  back: ['male-back', 'female-back'],
};

const FIGURE_LABEL: Record<FigureKey, string> = {
  'male-front': 'Male, front',
  'male-back': 'Male, back',
  'female-front': 'Female, front',
  'female-back': 'Female, back',
};

const BODY_FILL = '#1E293B';
const BODY_STROKE = '#94A3B8';
const CYAN = '#06B6D4';
const CYAN_LIGHT = '#22D3EE';
const CYAN_DARK = '#0E7490';

function iconTransform(p: Placement) {
  const s = p.size / 48;
  return `translate(${p.cx - s * 24} ${p.cy - s * 24}) scale(${s})`;
}

export function BodySymptomSelector({
  selectedRegion,
  onSelectRegion,
}: {
  selectedRegion: string | null;
  onSelectRegion: (slug: string | null) => void;
}) {
  const [view, setView] = useState<BodyView>('front');
  const [layer, setLayer] = useState<BodyLayer>('external');
  const [hovered, setHovered] = useState<string | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; w: number } | null>(
    null,
  );
  const canvasRef = useRef<HTMLDivElement>(null);

  function pick(slug: string) {
    onSelectRegion(selectedRegion === slug ? null : slug);
  }

  function changeLayer(next: BodyLayer) {
    setLayer(next);
    if (next === 'internal') setView('front');
    if (selectedRegion && BODY_REGIONS[selectedRegion]?.layer !== next) {
      onSelectRegion(null);
    }
  }

  function changeView(next: BodyView) {
    setView(next);
    if (
      next === 'back' &&
      selectedRegion &&
      BODY_REGIONS[selectedRegion]?.layer === 'internal'
    ) {
      onSelectRegion(null);
    }
  }

  function handleMove(event: MouseEvent<HTMLDivElement>) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTip({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      w: rect.width,
    });
  }

  function interactiveProps(slug: string, interactive: boolean) {
    const info = BODY_REGIONS[slug];
    const selected = selectedRegion === slug;
    return {
      'data-region': interactive ? slug : undefined,
      role: interactive ? 'button' : undefined,
      tabIndex: interactive ? 0 : undefined,
      'aria-label': interactive ? info.label : undefined,
      'aria-pressed': interactive ? selected : undefined,
      onClick: interactive ? () => pick(slug) : undefined,
      onMouseEnter: interactive ? () => setHovered(slug) : undefined,
      onMouseLeave: interactive ? () => setHovered(null) : undefined,
      onFocus: interactive ? () => setHovered(slug) : undefined,
      onBlur: interactive ? () => setHovered(null) : undefined,
      onKeyDown: interactive
        ? (event: KeyboardEvent<SVGGElement>) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              pick(slug);
            }
          }
        : undefined,
      className: interactive
        ? 'cursor-pointer outline-none focus-visible:opacity-80'
        : undefined,
      style: interactive ? undefined : { pointerEvents: 'none' as const },
    };
  }

  function renderFigure(figKey: FigureKey) {
    const fig = BODY_FIGURES[figKey];
    const [, , vbW, vbH] = fig.viewBox.split(' ').map(Number);
    const externalInteractive = layer === 'external';
    const organInteractive = layer === 'internal' && view === 'front';
    const organDim = layer !== 'internal';

    const bodyStyle = (slug: string) => {
      const selected = selectedRegion === slug;
      const hover = externalInteractive && hovered === slug;
      return {
        fill: selected ? CYAN : hover ? CYAN_DARK : BODY_FILL,
        fillOpacity: selected ? 0.55 : 1,
        stroke: selected || hover ? CYAN : BODY_STROKE,
        strokeOpacity: selected || hover ? 0.95 : 0.5,
        strokeWidth: selected || hover ? 1.6 : 0.9,
        filter: selected ? `url(#body-glow-${figKey})` : undefined,
      };
    };

    const organStyle = (slug: string) => {
      const selected = selectedRegion === slug;
      const hover = organInteractive && hovered === slug;
      return {
        fill: selected ? CYAN : hover ? CYAN_LIGHT : CYAN,
        fillOpacity: organDim ? 0.22 : selected ? 0.8 : hover ? 0.65 : 0.45,
        stroke: selected ? '#CFFAFE' : CYAN_LIGHT,
        strokeOpacity: organDim ? 0.3 : selected ? 1 : 0.85,
        strokeWidth: selected ? 1.4 : 0.8,
        filter: organDim ? undefined : `url(#organ-glow-${figKey})`,
      };
    };

    return (
      <svg
        key={figKey}
        data-figure={figKey}
        viewBox={fig.viewBox}
        preserveAspectRatio="xMidYMid meet"
        style={{ aspectRatio: `${vbW} / ${vbH}` }}
        role="img"
        aria-label={`${FIGURE_LABEL[figKey]} body map, ${
          layer === 'internal' ? 'internal organs' : 'body parts'
        }`}
        className="h-[min(620px,66vh)] w-auto max-w-full select-none"
      >
        <defs>
          <filter
            id={`organ-glow-${figKey}`}
            x="-60%"
            y="-60%"
            width="220%"
            height="220%"
          >
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter
            id={`body-glow-${figKey}`}
            x="-40%"
            y="-40%"
            width="180%"
            height="180%"
          >
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g
          opacity={layer === 'internal' ? 0.35 : 1}
          style={{ pointerEvents: externalInteractive ? 'auto' : 'none' }}
        >
          {fig.regions.map((region) => (
            <g
              key={`${figKey}-${region.slug}`}
              {...interactiveProps(region.slug, externalInteractive)}
            >
              <title>
                {`${BODY_REGIONS[region.slug].label}: ${BODY_REGIONS[region.slug].hint}`}
              </title>
              {region.paths.map((d, index) => (
                <path
                  key={index}
                  d={d}
                  {...bodyStyle(region.slug)}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          ))}

          {(FACE_LAYOUT[figKey] ?? []).map((detail, index) => {
            const icon = ANATOMY_ICONS[detail.icon];
            if (!icon) return null;
            const style = bodyStyle(detail.slug);
            return (
              <g
                key={`${figKey}-${detail.slug}-${index}`}
                {...interactiveProps(detail.slug, externalInteractive)}
              >
                <title>
                  {`${BODY_REGIONS[detail.slug].label}: ${BODY_REGIONS[detail.slug].hint}`}
                </title>
                <g transform={iconTransform(detail)}>
                  {icon.paths.map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      fill={style.fill}
                      fillOpacity={selectedRegion === detail.slug ? 0.8 : 0.6}
                      stroke={style.stroke}
                      strokeOpacity={0.7}
                      strokeWidth={1.2}
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </g>
              </g>
            );
          })}

          <path
            d={fig.outline}
            fill="none"
            stroke={BODY_STROKE}
            strokeOpacity={0.55}
            strokeWidth={1}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />
        </g>

        {view === 'front'
          ? ORGAN_LAYOUT[figKey].map((organ, index) => {
              const icon = ANATOMY_ICONS[organ.icon];
              if (!icon) return null;
              return (
                <g
                  key={`${figKey}-${organ.slug}-${organ.icon}-${index}`}
                  {...interactiveProps(organ.slug, organInteractive)}
                >
                  <title>
                    {`${BODY_REGIONS[organ.slug].label}: ${BODY_REGIONS[organ.slug].hint}`}
                  </title>
                  <g transform={iconTransform(organ)}>
                    {icon.paths.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        {...organStyle(organ.slug)}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                  </g>
                </g>
              );
            })
          : null}
      </svg>
    );
  }

  const hoveredInfo = hovered ? BODY_REGIONS[hovered] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Body view"
          className="border-border inline-flex overflow-hidden rounded-full border"
        >
          {(['front', 'back'] as BodyView[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              disabled={layer === 'internal' && option === 'back'}
              onClick={() => changeView(option)}
              className={`px-3 py-1.5 text-[11.5px] font-semibold capitalize transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                view === option
                  ? 'bg-primary text-white'
                  : 'text-ink-secondary hover:bg-surface-subtle'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        <div
          role="group"
          aria-label="Body layer"
          className="border-border inline-flex overflow-hidden rounded-full border"
        >
          <button
            type="button"
            aria-pressed={layer === 'external'}
            onClick={() => changeLayer('external')}
            className={`px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              layer === 'external'
                ? 'bg-primary text-white'
                : 'text-ink-secondary hover:bg-surface-subtle'
            }`}
          >
            Body parts
          </button>
          <button
            type="button"
            aria-pressed={layer === 'internal'}
            onClick={() => changeLayer('internal')}
            className={`px-3 py-1.5 text-[11.5px] font-semibold transition-colors ${
              layer === 'internal'
                ? 'bg-primary text-white'
                : 'text-ink-secondary hover:bg-surface-subtle'
            }`}
          >
            Internal organs
          </button>
        </div>
      </div>

      <div
        ref={canvasRef}
        onMouseMove={handleMove}
        onMouseLeave={() => {
          setTip(null);
          setHovered(null);
        }}
        className="relative overflow-hidden rounded-[var(--radius-panel)] border border-white/10"
        style={{
          background:
            'radial-gradient(120% 90% at 50% 0%, #14253d 0%, #0a1424 62%, #081120 100%)',
        }}
      >
        <div className="flex items-start justify-center gap-1 px-2 py-4 sm:gap-4">
          {FIGURE_ORDER[view].map((figKey) => renderFigure(figKey))}
        </div>

        {hoveredInfo && tip ? (
          <div
            role="tooltip"
            style={{
              left: Math.min(
                Math.max(tip.x + 14, 8),
                Math.max(8, tip.w - 230),
              ),
              top: Math.max(tip.y - 46, 8),
            }}
            className="pointer-events-none absolute z-10 max-w-[220px] rounded-[8px] border border-cyan-400/30 bg-[#0b1b2e]/95 px-2.5 py-1.5 text-white shadow-[0_0_24px_rgba(6,182,212,0.25)]"
          >
            <p className="text-[11.5px] font-semibold">{hoveredInfo.label}</p>
            <p className="text-[10.5px] text-cyan-100/70">{hoveredInfo.hint}</p>
          </div>
        ) : null}
      </div>

      {layer === 'internal' ? (
        <p className="text-ink-muted text-[11px]">
          Organs are shown on the front view. Pick Body parts for back pain.
        </p>
      ) : (
        <p className="text-ink-muted text-[11px]">
          Tap a body part on the male or female figure. Switch to Internal
          organs to pick an organ.
        </p>
      )}
    </div>
  );
}
