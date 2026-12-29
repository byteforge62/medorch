import 'server-only';

import fs from 'node:fs';
import path from 'node:path';

import {
  DEPARTMENT_PHOTO_FILES,
  type DepartmentPhotoMap,
  type DepartmentVisualKind,
} from '@/features/departments/lib/department-visual';

/** Returns only the photos that exist on disk, so missing files never 404. */
export function getAvailableDepartmentPhotos(): DepartmentPhotoMap {
  const directory = path.join(process.cwd(), 'public', 'departments');
  const photos: DepartmentPhotoMap = {};

  for (const [kind, file] of Object.entries(DEPARTMENT_PHOTO_FILES) as [
    DepartmentVisualKind,
    string,
  ][]) {
    if (fs.existsSync(path.join(directory, file))) {
      photos[kind] = `/departments/${file}`;
    }
  }

  return photos;
}
