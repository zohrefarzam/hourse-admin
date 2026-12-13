import type { HorseRow, PedigreeNode } from "@/lib/db/horses";

// Paths are read from the horse outward: "f" = sire, "m" = dam, "mf" = dam's sire, "fmf" = sire's dam's sire.
export type Pedigree = Map<string, PedigreeNode>;
export type PedigreeRoot = { id: string; father: string | null; mother: string | null; father_of_mother: string | null };

export const pathsAt = (g: number) =>
  Array.from({ length: 2 ** g }, (_, i) => i.toString(2).padStart(g, "0").replace(/0/g, "f").replace(/1/g, "m"));

export const side = (path: string) => (path[0] === "f" ? "paternal" : "maternal");

export type KeyRole = "sire" | "dam" | "damsire";
export const KEY_ROLES: Record<string, KeyRole> = { f: "sire", m: "dam", mf: "damsire" };

const WORD = { f: "پدر", m: "مادر" } as const;
/** "mf" -> «پدر مادر», "fmf" -> «پدر مادر پدر». */
export const relationLabel = (path: string) => [...path].reverse().map((c) => WORD[c as "f" | "m"]).join(" ");

/** Name recorded for an ancestor even when it is not linked to a horse record. */
export function knownName(nodes: Pedigree, root: PedigreeRoot, path: string): string | null {
  const n = nodes.get(path);
  if (n) return n.name;
  if (path === "f") return root.father;
  if (path === "m") return root.mother;
  const child = nodes.get(path.slice(0, -1));
  if (child) return path.endsWith("f") ? child.father : child.mother;
  if (!path.endsWith("mf")) return null;
  // The dam is missing or beyond the fetched depth, but the grandchild record still names the dam's sire.
  return path === "mf" ? root.father_of_mother : (nodes.get(path.slice(0, -2))?.father_of_mother ?? null);
}

/** The HorseTelex "(sire × dam's sire)" shorthand for an ancestor. */
export function parentage(nodes: Pedigree, root: PedigreeRoot, path: string) {
  return { sire: knownName(nodes, root, path + "f"), damsire: knownName(nodes, root, path + "mf") };
}

export type RepeatedAncestor = { node: PedigreeNode; paths: string[]; paternal: number[]; maternal: number[] };

/**
 * Ancestors that appear more than once in the pedigree (linebreeding).
 * An ancestor that repeats only because its child repeats is left out, so each duplication is listed once.
 */
export function repeatedAncestors(nodes: Pedigree): RepeatedAncestor[] {
  const byId = new Map<string, { node: PedigreeNode; paths: string[] }>();
  for (const [p, n] of nodes) {
    const e = byId.get(n.id) ?? { node: n, paths: [] };
    e.paths.push(p);
    byId.set(n.id, e);
  }
  const repeated = new Set([...byId.values()].filter((e) => e.paths.length > 1).map((e) => e.node.id));
  return [...byId.values()]
    .filter((e) => e.paths.length > 1)
    .filter((e) => !e.paths.every((p) => p.length > 1 && repeated.has(nodes.get(p.slice(0, -1))!.id)))
    .map((e) => {
      const paths = e.paths.sort((a, b) => a.length - b.length || a.localeCompare(b));
      const gens = (s: "f" | "m") => paths.filter((p) => p[0] === s).map((p) => p.length);
      return { node: e.node, paths, paternal: gens("f"), maternal: gens("m") };
    })
    .sort((a, b) => b.paths.length - a.paths.length || a.paths[0].length - b.paths[0].length);
}

export function splitSiblings(horse: { id: string; father_id: string | null }, damOffspring: HorseRow[]) {
  const others = damOffspring.filter((r) => r.id !== horse.id);
  const isFull = (r: HorseRow) => horse.father_id != null && r.father_id === horse.father_id;
  return { full: others.filter(isFull), maternalHalf: others.filter((r) => !isFull(r)) };
}

export type Brood = { rows: HorseRow[]; total: number; page?: number };
export type DamLineChild = { row: HorseRow; progeny: Brood | null };
export type DamLineLevel = {
  n: number;
  path: string;
  mother: PedigreeNode | null;
  motherName: string | null;
  lineChildId: string;
  children: DamLineChild[];
  total: number;
};

/**
 * The dam line as HorseTelex shows it: first dam, second dam, … each with her offspring.
 * Daughters off the direct line carry their own progeny; the line daughter's progeny is the level below.
 * Stops at the first dam that is not linked to a record.
 */
export function buildDamLine(
  nodes: Pedigree,
  root: PedigreeRoot,
  offspring: Map<string, Brood>,
  progeny: Map<string, Brood>,
  depth: number,
): DamLineLevel[] {
  const levels: DamLineLevel[] = [];
  for (let n = 1; n <= depth; n++) {
    const path = "m".repeat(n);
    const mother = nodes.get(path) ?? null;
    const lineChildId = n === 1 ? root.id : nodes.get(path.slice(1))!.id;
    const brood = mother ? offspring.get(mother.id) : undefined;
    levels.push({
      n,
      path,
      mother,
      motherName: knownName(nodes, root, path),
      lineChildId,
      children: (brood?.rows ?? []).map((row) => ({ row, progeny: row.id === lineChildId ? null : (progeny.get(row.id) ?? null) })),
      total: brood?.total ?? 0,
    });
    if (!mother) break;
  }
  return levels;
}

const bySex = (sex: number | null, female: string, male: string) =>
  sex === 2 ? female : sex === 0 || sex === 1 ? male : `${female} یا ${male}`;

/** Where a relative sits: a sibling of the horse, or a child of the n-th dam (n >= 2). */
export type Kinship = { type: "sibling"; full: boolean } | { type: "damline"; n: number; line: boolean };

/** «برادر ناتنی», «خاله», «دایی مادر», «مادر» … */
export function kinLabel(k: Kinship, sex: number | null): string {
  if (k.type === "sibling") return bySex(sex, k.full ? "خواهر تنی" : "خواهر ناتنی", k.full ? "برادر تنی" : "برادر ناتنی");
  if (k.line) return relationLabel("m".repeat(k.n - 1));
  const base = bySex(sex, "خاله", "دایی");
  return k.n === 2 ? base : `${base} ${relationLabel("m".repeat(k.n - 2))}`;
}

/** Label for a child of that relative: «خواهرزاده», «پسرخاله», «دختردایی», or «فرزند خاله مادر» further out. */
export function kinChildLabel(k: Kinship, parentSex: number | null, childSex: number | null): string {
  if (k.type === "sibling") return parentSex === 2 ? "خواهرزاده" : parentSex == null ? "خواهرزاده یا برادرزاده" : "برادرزاده";
  if (k.n === 2 && !k.line) {
    return parentSex === 2 ? bySex(childSex, "دخترخاله", "پسرخاله") : parentSex == null ? "فرزند خاله یا دایی" : bySex(childSex, "دختردایی", "پسردایی");
  }
  return `فرزند ${kinLabel(k, parentSex)}`;
}

/** A dam-line child at level 1 is a sibling of the horse; further up it is an aunt/uncle or the line dam. */
export function damLineKinship(level: { n: number; lineChildId: string }, row: HorseRow, horse: { father_id: string | null }): Kinship {
  if (level.n === 1) return { type: "sibling", full: horse.father_id != null && row.father_id === horse.father_id };
  return { type: "damline", n: level.n, line: row.id === level.lineChildId };
}
