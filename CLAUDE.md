# HorseTelex admin panel

- **Read `DESIGN.md` before any UI change.** It is the design system: tokens, components, motion, data-viz and RTL rules. Update it in the same change if you add or alter a token or component.

- The whole UI is **Persian (fa), right-to-left**. Every user-facing string must follow `.claude/skills/persian-ui-copy/SKILL.md`
  (formal-but-human register, glossary terms, Persian digits via `src/lib/format.ts`, Jalali dates, ZWNJ).
- Use logical Tailwind utilities (`ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/rounded-e`), never `left/right`.
- Database data (horse names, IDs, studbook names) stays Latin: wrap in `<bdi>` or `dir="ltr"`.
- Terms: horse «اسب»، sire «پدر»، dam «مادر»، stallion «نریان»، gelding «اخته»، mare «مادیان»، studbook «دفتر نژاد»، pedigree «شجره‌نامه»، offspring «فرزندان».
- Data is read-only (see `src/lib/db/connection.ts`). Heavy aggregates use `"use cache"`.
