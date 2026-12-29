export type DepartmentVisualKind =
  | 'cardiology'
  | 'orthopedics'
  | 'general-surgery'
  | 'neurosurgery'
  | 'clinical-division';

export interface DepartmentVisual {
  kind: DepartmentVisualKind;
  /** SVG background, always present as the fallback layer. */
  src: string;
  /** Photo background when the file exists in public/departments. */
  photoSrc: string | null;
  label: string;
}

export type DepartmentPhotoMap = Partial<Record<DepartmentVisualKind, string>>;

export const DEPARTMENT_PHOTO_FILES: Record<DepartmentVisualKind, string> = {
  cardiology: 'cardiology.jpg',
  orthopedics: 'orthopedics.jpg',
  'general-surgery': 'general-surgery.jpg',
  neurosurgery: 'neurosurgery.jpg',
  'clinical-division': 'clinical-division.jpg',
};

const DEPARTMENT_VISUALS: Record<
  DepartmentVisualKind,
  Omit<DepartmentVisual, 'photoSrc'>
> = {
  cardiology: {
    kind: 'cardiology',
    src: '/departments/cardiology.svg',
    label: 'Cardiac care',
  },
  orthopedics: {
    kind: 'orthopedics',
    src: '/departments/orthopedics.svg',
    label: 'Orthopedic care',
  },
  'general-surgery': {
    kind: 'general-surgery',
    src: '/departments/general-surgery.svg',
    label: 'Surgical care',
  },
  neurosurgery: {
    kind: 'neurosurgery',
    src: '/departments/neurosurgery.svg',
    label: 'Neurosurgical care',
  },
  'clinical-division': {
    kind: 'clinical-division',
    src: '/departments/clinical-division.svg',
    label: 'Clinical division',
  },
};

export function departmentVisualFor(
  name: string,
  photos: DepartmentPhotoMap = {},
): DepartmentVisual {
  const key = name.trim().toLowerCase();
  let kind: DepartmentVisualKind = 'clinical-division';

  if (/(neuro|brain|spine|spinal|nerve)/.test(key)) {
    kind = 'neurosurgery';
  } else if (/(cardio|cardiac|heart)/.test(key)) {
    kind = 'cardiology';
  } else if (/(ortho|bone|joint|musculo|fracture)/.test(key)) {
    kind = 'orthopedics';
  } else if (/(surg|operat|theatre|theater|\bot\b)/.test(key)) {
    kind = 'general-surgery';
  }

  return {
    ...DEPARTMENT_VISUALS[kind],
    photoSrc: photos[kind] ?? null,
  };
}

/**
 * Photo first, SVG underneath. If the photo fails to load the browser paints
 * the SVG layer, so the card never loses its background.
 */
export function departmentBackgroundImage(visual: DepartmentVisual) {
  return visual.photoSrc
    ? `url(${visual.photoSrc}), url(${visual.src})`
    : `url(${visual.src})`;
}
