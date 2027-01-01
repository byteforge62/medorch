'use client';

import { useRef, useState, type MouseEvent } from 'react';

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

type RegionShape = { slug: string; paths: string[] };

const HEAD =
  'M121 74 C121 38 136 22 155 22 C174 22 189 38 189 74 C189 100 175 116 155 116 C135 116 121 100 121 74 Z';

const MALE_FRONT: RegionShape[] = [
  { slug: 'head_face', paths: [HEAD] },
  {
    slug: 'eyes_ears',
    paths: [
      'M121 68 Q114 72 115 84 Q118 90 122 86 Q120 78 121 68 Z',
      'M189 68 Q196 72 195 84 Q192 90 188 86 Q190 78 189 68 Z',
      'M137 68 Q143 63 149 68 Q143 73 137 68 Z',
      'M161 68 Q167 63 173 68 Q167 73 161 68 Z',
    ],
  },
  {
    slug: 'throat_neck',
    paths: ['M143 112 L167 112 L169 140 Q155 147 141 140 Z'],
  },
  {
    slug: 'shoulders',
    paths: [
      'M142 140 Q112 146 96 160 Q106 172 124 170 Q136 164 142 158 Z',
      'M168 140 Q198 146 214 160 Q204 172 186 170 Q174 164 168 158 Z',
    ],
  },
  {
    slug: 'chest',
    paths: ['M124 166 L186 166 L190 240 Q155 250 120 240 Z'],
  },
  {
    slug: 'abdomen',
    paths: ['M120 240 Q155 250 190 240 L187 330 Q155 341 123 330 Z'],
  },
  {
    slug: 'pelvis',
    paths: ['M123 330 Q155 341 187 330 L184 386 Q155 400 126 386 Z'],
  },
  {
    slug: 'upper_arms',
    paths: [
      'M96 160 Q110 168 124 170 L116 270 L92 268 Z',
      'M214 160 Q200 168 186 170 L194 270 L218 268 Z',
    ],
  },
  {
    slug: 'lower_arms',
    paths: [
      'M92 268 L116 270 L109 368 L87 366 Z',
      'M218 268 L194 270 L201 368 L223 366 Z',
    ],
  },
  {
    slug: 'hands',
    paths: [
      'M87 366 L109 368 L110 396 Q98 416 86 406 Q78 388 87 366 Z',
      'M223 366 L201 368 L200 396 Q212 416 224 406 Q232 388 223 366 Z',
    ],
  },
  {
    slug: 'knee_joint',
    paths: [
      'M126 386 L154 394 L149 540 L146 662 L119 662 L122 540 Z',
      'M184 386 L156 394 L161 540 L164 662 L191 662 L188 540 Z',
    ],
  },
  {
    slug: 'feet',
    paths: [
      'M119 662 L146 662 L149 692 Q140 702 104 700 Q98 690 119 684 Z',
      'M191 662 L164 662 L161 692 Q170 702 206 700 Q212 690 191 684 Z',
    ],
  },
];

const MALE_BACK: RegionShape[] = [
  { slug: 'head_face', paths: [HEAD] },
  {
    slug: 'eyes_ears',
    paths: [
      'M121 68 Q114 72 115 84 Q118 90 122 86 Q120 78 121 68 Z',
      'M189 68 Q196 72 195 84 Q192 90 188 86 Q190 78 189 68 Z',
    ],
  },
  {
    slug: 'throat_neck',
    paths: ['M143 112 L167 112 L169 140 Q155 147 141 140 Z'],
  },
  {
    slug: 'shoulders',
    paths: [
      'M142 140 Q112 146 96 160 Q106 172 124 170 Q136 164 142 158 Z',
      'M168 140 Q198 146 214 160 Q204 172 186 170 Q174 164 168 158 Z',
    ],
  },
  { slug: 'upper_back', paths: ['M124 166 L186 166 L190 250 Q155 258 120 250 Z'] },
  { slug: 'lower_back', paths: ['M120 250 Q155 258 190 250 L187 340 Q155 348 123 340 Z'] },
  { slug: 'pelvis', paths: ['M123 340 Q155 348 187 340 L184 386 Q155 400 126 386 Z'] },
  MALE_FRONT[7],
  MALE_FRONT[8],
  MALE_FRONT[9],
  MALE_FRONT[10],
  MALE_FRONT[11],
];

const FEMALE_FRONT: RegionShape[] = [
  { slug: 'head_face', paths: ['M122 74 C122 38 137 22 155 22 C173 22 188 38 188 74 C188 100 174 116 155 116 C136 116 122 100 122 74 Z'] },
  {
    slug: 'eyes_ears',
    paths: [
      'M122 68 Q115 72 116 84 Q119 90 123 86 Q121 78 122 68 Z',
      'M188 68 Q195 72 194 84 Q191 90 187 86 Q189 78 188 68 Z',
      'M138 68 Q144 63 150 68 Q144 73 138 68 Z',
      'M160 68 Q166 63 172 68 Q166 73 160 68 Z',
    ],
  },
  {
    slug: 'throat_neck',
    paths: ['M145 112 L165 112 L167 140 Q155 146 143 140 Z'],
  },
  {
    slug: 'shoulders',
    paths: [
      'M144 140 Q120 146 106 160 Q114 171 130 170 Q138 164 144 158 Z',
      'M166 140 Q190 146 204 160 Q196 171 180 170 Q172 164 166 158 Z',
    ],
  },
  { slug: 'chest', paths: ['M130 166 L180 166 L182 236 Q155 246 128 236 Z'] },
  { slug: 'abdomen', paths: ['M128 236 Q155 246 182 236 L176 322 Q155 332 134 322 Z'] },
  { slug: 'pelvis', paths: ['M134 322 Q155 332 176 322 L192 386 Q155 402 118 386 Z'] },
  {
    slug: 'upper_arms',
    paths: [
      'M106 160 Q118 168 130 170 L122 270 L100 268 Z',
      'M204 160 Q192 168 180 170 L188 270 L210 268 Z',
    ],
  },
  {
    slug: 'lower_arms',
    paths: [
      'M100 268 L122 270 L114 368 L94 366 Z',
      'M210 268 L188 270 L196 368 L216 366 Z',
    ],
  },
  {
    slug: 'hands',
    paths: [
      'M94 366 L114 368 L115 396 Q104 416 93 406 Q86 388 94 366 Z',
      'M216 366 L196 368 L195 396 Q206 416 217 406 Q224 388 216 366 Z',
    ],
  },
  {
    slug: 'knee_joint',
    paths: [
      'M118 386 L153 394 L149 540 L146 662 L119 662 L122 540 Z',
      'M192 386 L157 394 L161 540 L164 662 L191 662 L188 540 Z',
    ],
  },
  {
    slug: 'feet',
    paths: [
      'M119 662 L146 662 L149 692 Q140 702 104 700 Q98 690 119 684 Z',
      'M191 662 L164 662 L161 692 Q170 702 206 700 Q212 690 191 684 Z',
    ],
  },
];

const FEMALE_BACK: RegionShape[] = [
  FEMALE_FRONT[0],
  { slug: 'eyes_ears', paths: FEMALE_FRONT[1].paths.slice(0, 2) },
  FEMALE_FRONT[2],
  FEMALE_FRONT[3],
  { slug: 'upper_back', paths: ['M130 166 L180 166 L182 252 Q155 260 128 252 Z'] },
  { slug: 'lower_back', paths: ['M128 252 Q155 260 182 252 L176 334 Q155 344 134 334 Z'] },
  { slug: 'pelvis', paths: ['M134 334 Q155 344 176 334 L192 386 Q155 402 118 386 Z'] },
  FEMALE_FRONT[7],
  FEMALE_FRONT[8],
  FEMALE_FRONT[9],
  FEMALE_FRONT[10],
  FEMALE_FRONT[11],
];

const ORGANS: RegionShape[] = [
  {
    slug: 'head_neuro',
    paths: [
      'M155 40 C138 40 130 52 132 66 C134 80 144 88 155 88 C166 88 176 80 178 66 C180 52 172 40 155 40 Z',
    ],
  },
  {
    slug: 'chest_lungs',
    paths: [
      'M144 170 Q124 174 122 204 Q123 228 141 232 Q147 208 146 178 Z',
      'M166 170 Q186 174 188 204 Q187 228 169 232 Q163 208 164 178 Z',
    ],
  },
  {
    slug: 'chest_heart',
    paths: [
      'M156 208 C140 196 140 180 152 178 C158 177 161 182 162 186 C163 180 168 176 174 178 C186 182 186 198 170 212 L163 218 Z',
    ],
  },
  {
    slug: 'abdomen_liver',
    paths: ['M132 238 Q160 232 174 240 L172 262 Q152 272 132 258 Z'],
  },
  {
    slug: 'abdomen_stomach',
    paths: ['M160 246 Q178 240 186 252 Q186 272 170 282 Q158 286 156 274 Q164 262 160 246 Z'],
  },
  {
    slug: 'abdomen_kidneys',
    paths: [
      'M138 272 Q128 276 130 292 Q134 302 144 300 Q148 286 144 274 Z',
      'M172 272 Q182 276 180 292 Q176 302 166 300 Q162 286 166 274 Z',
    ],
  },
  {
    slug: 'pelvis_reproductive',
    paths: ['M138 326 Q156 318 174 326 Q178 352 156 364 Q134 352 138 326 Z'],
  },
];

const BODY_FILL = '#13243a';
const BODY_STROKE = '#8fb0cf';
const BODY_SELECTED = '#0ea5e9';
const BODY_HOVER = '#164e63';
const GLOW = '#67e8f9';

function renderRegionPaths(
  region: RegionShape,
  options: { organ?: boolean; dim?: boolean },
  state: { selected: boolean; hover: boolean },
) {
  const { organ = false, dim = false } = options;
  const { selected, hover } = state;

  let fill: string;
  let stroke: string;
  let strokeWidth: number;
  let opacity = 1;
  let filter: string | undefined;

  if (organ) {
    fill = selected ? '#22d3ee' : hover ? '#38bdf8' : '#0ea5e9';
    stroke = selected ? '#ecfeff' : '#7dd3fc';
    strokeWidth = selected ? 1.8 : 1.2;
    opacity = dim ? 0.34 : selected ? 0.95 : hover ? 0.8 : 0.62;
    filter = selected || hover || !dim ? 'url(#organ-glow)' : undefined;
  } else {
    fill = selected ? BODY_SELECTED : hover ? BODY_HOVER : BODY_FILL;
    stroke = selected || hover ? GLOW : BODY_STROKE;
    strokeWidth = selected || hover ? 1.7 : 1.1;
    opacity = dim ? 0.55 : 1;
    filter = selected ? 'url(#region-glow)' : undefined;
  }

  return region.paths.map((d, index) => (
    <path
      key={index}
      d={d}
      fill={fill}
      fillOpacity={organ ? opacity : 1}
      stroke={stroke}
      strokeOpacity={organ ? Math.min(1, opacity + 0.25) : dim ? 0.5 : 0.78}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      filter={filter}
      style={organ && dim ? { pointerEvents: 'none' } : undefined}
    />
  ));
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

  function renderFigureRegions(
    shapes: RegionShape[],
    interactive: boolean,
    figureKey: string,
    options: { organ?: boolean; dim?: boolean } = {},
  ) {
    return shapes.map((region) => {
      const info = BODY_REGIONS[region.slug];
      const selected = selectedRegion === region.slug;
      const hover = interactive && hovered === region.slug;
      return (
        <g
          key={`${figureKey}-${region.slug}`}
          data-region={interactive ? region.slug : undefined}
          data-figure={interactive ? figureKey : undefined}
          role={interactive ? 'button' : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-label={interactive ? info.label : undefined}
          aria-pressed={interactive ? selected : undefined}
          onClick={interactive ? () => pick(region.slug) : undefined}
          onMouseEnter={interactive ? () => setHovered(region.slug) : undefined}
          onMouseLeave={interactive ? () => setHovered(null) : undefined}
          onFocus={interactive ? () => setHovered(region.slug) : undefined}
          onBlur={interactive ? () => setHovered(null) : undefined}
          onKeyDown={
            interactive
              ? (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    pick(region.slug);
                  }
                }
              : undefined
          }
          className={
            interactive
              ? 'cursor-pointer outline-none focus-visible:opacity-80'
              : undefined
          }
          style={interactive ? undefined : { pointerEvents: 'none' }}
        >
          <title>{`${info.label}: ${info.hint}`}</title>
          {renderRegionPaths(region, options, { selected, hover })}
        </g>
      );
    });
  }

  function renderFigure(gender: BodyGender, offsetX: number) {
    const isMale = gender === 'male';
    const externalShapes =
      view === 'front'
        ? isMale
          ? MALE_FRONT
          : FEMALE_FRONT
        : isMale
          ? MALE_BACK
          : FEMALE_BACK;

    const externalInteractive = layer === 'external';
    const organInteractive = layer === 'internal' && view === 'front';
    const organDim = layer !== 'internal';

    return (
      <g transform={`translate(${offsetX},8)`}>
        <g
          style={{
            pointerEvents: externalInteractive ? 'auto' : 'none',
          }}
        >
          {renderFigureRegions(
            externalShapes,
            externalInteractive,
            `${gender}-external`,
            { dim: layer === 'internal' },
          )}
        </g>

        {view === 'front' ? (
          <g
            style={{ pointerEvents: organInteractive ? 'auto' : 'none' }}
            transform={
              isMale ? undefined : 'translate(155 0) scale(0.88 1) translate(-155 0)'
            }
          >
            {renderFigureRegions(
              ORGANS,
              organInteractive,
              `${gender}-internal`,
              { organ: true, dim: organDim },
            )}
          </g>
        ) : null}

        <text
          x="155"
          y="726"
          textAnchor="middle"
          className="fill-slate-400 text-[12px] font-semibold tracking-[0.04em] uppercase"
          pointerEvents="none"
        >
          {isMale ? 'Male' : 'Female'} · {view}
        </text>
      </g>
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
        <svg
          viewBox="0 0 660 740"
          role="img"
          aria-label={`${view === 'front' ? 'Front' : 'Back'} view of male and female body map, ${
            layer === 'internal' ? 'internal organs' : 'body parts'
          }`}
          className="h-auto w-full select-none"
        >
          <defs>
            <filter
              id="organ-glow"
              x="-60%"
              y="-60%"
              width="220%"
              height="220%"
            >
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter
              id="region-glow"
              x="-40%"
              y="-40%"
              width="180%"
              height="180%"
            >
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {renderFigure('male', 0)}
          {renderFigure('female', 330)}
        </svg>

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
            className="pointer-events-none absolute z-10 max-w-[220px] rounded-[8px] border border-cyan-400/30 bg-[#0b1b2e]/95 px-2.5 py-1.5 text-white shadow-[0_0_24px_rgba(34,211,238,0.18)]"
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
