/*
 * next-env.d.ts carries this reference in a working copy, but it is generated
 * by `next dev`/`next build` and gitignored, so a clean checkout that only runs
 * `tsc --noEmit` has no declarations for `import logo from './x.webp'`.
 * Referencing Next's own image types here keeps that offline check working
 * without duplicating the module declarations.
 */
/// <reference types="next/image-types/global" />
