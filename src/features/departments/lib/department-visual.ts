export type DepartmentVisualKind =
  | 'cardiology'
  | 'orthopedics'
  | 'general-surgery'
  | 'neurosurgery'
  | 'clinical-division';

export interface DepartmentVisual {
  kind: DepartmentVisualKind;
  src: string;
  label: string;
}

const DEPARTMENT_VISUALS: Record<DepartmentVisualKind, DepartmentVisual> = {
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

export function departmentVisualFor(name: string): DepartmentVisual {
  const key = name.trim().toLowerCase();

  if (/(neuro|brain|spine|spinal|nerve)/.test(key)) {
    return DEPARTMENT_VISUALS.neurosurgery;
  }

  if (/(cardio|cardiac|heart)/.test(key)) {
    return DEPARTMENT_VISUALS.cardiology;
  }

  if (/(ortho|bone|joint|musculo|fracture)/.test(key)) {
    return DEPARTMENT_VISUALS.orthopedics;
  }

  if (/(surg|operat|theatre|theater|\bot\b)/.test(key)) {
    return DEPARTMENT_VISUALS['general-surgery'];
  }

  return DEPARTMENT_VISUALS['clinical-division'];
}
