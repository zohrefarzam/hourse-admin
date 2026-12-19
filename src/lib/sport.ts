// HorseTelex stores the highest jumping level as a code. These pairs were checked against HorseTelex pages
// (UNITED TOUCH S dam line); codes 0, 1, 3, 6, 7, 14, 15, 16 have not been matched to a height yet.
export const JUMP_HEIGHT: Record<number, number> = { 2: 1.1, 18: 1.25, 4: 1.3, 5: 1.35, 8: 1.4, 11: 1.45, 9: 1.5, 12: 1.55, 10: 1.6, 17: 1.7 };

const height = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const jumpHeight = (code: number | null) => (code == null ? null : (JUMP_HEIGHT[code] ?? null));

/** "Jumping 1.70 m", "Jumping" when the code is not mapped, "Dressage" for dressage-only horses. */
export function sportLevel(h: { jumpscore: number | null; dressagescore: number | null }) {
  if (h.jumpscore != null) {
    const m = jumpHeight(h.jumpscore);
    return m ? `Jumping ${height.format(m)} m` : "Jumping";
  }
  return h.dressagescore != null ? "Dressage" : null;
}

/** SQL expression for the jump height in metres; unmapped codes sort just above horses without a level. */
export const JUMP_HEIGHT_SQL = `(case when jumpscore is null then null ${Object.entries(JUMP_HEIGHT).map(([c, m]) => `when jumpscore = ${c} then ${m}`).join(" ")} else 0 end)`;
