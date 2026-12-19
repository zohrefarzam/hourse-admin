# HorseTelex admin panel

- **Read `DESIGN.md` before any UI change.** It is the design system: tokens, components, motion, data-viz and layout rules. Update it in the same change if you add or alter a token or component.

- The whole UI is **English, left-to-right**. Use HorseTelex's horse terminology; numbers and dates go through `src/lib/format.ts` (`en-US` numbers, Gregorian dates).
- Use logical Tailwind utilities (`ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/rounded-e`), never `left/right`.
- Database data (horse names, IDs, studbook names) stays Latin: wrap in `<bdi>` or `dir="ltr"`.
- Terms: horse, sire, dam, damsire, stallion, gelding, mare, foal, studbook, pedigree, offspring.
- Data is read-only (see `src/lib/db/connection.ts`). Heavy aggregates use `"use cache"`.
