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

/**
 * One deterministic mapping for the whole app: the same stored equipment name
 * and category always resolve to the same illustration on every screen.
 */
export function equipmentKindFor(name: string, category: string): EquipmentKind {
  const text = `${name} ${category}`.toLowerCase();

  if (/anaesth|anesth|ventilat/.test(text)) return 'anaesthesia';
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
