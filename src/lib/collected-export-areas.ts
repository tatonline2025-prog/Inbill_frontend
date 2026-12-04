import {
  AreaPrefixEntry,
  compareAreaPrefixEntries,
  ensureAreaPrefixes,
  getAreaPrefixKey,
  isFlexibleAreaEntry,
} from "@/lib/area-prefix";

type AreaUser = { _id: string; areaPrefixes?: AreaPrefixEntry[] };
export type CollectedExportAreaOption = [string, AreaPrefixEntry];
export type CollectedExportAreaScope = { prefixes: string[]; unrestrictedUserIds: string[] };
export type CollectedExportDefaults = { areaKeys: string[]; userIds: string[] };

// Stable account IDs: Hai, Trang, Trien, Tam, Nam, Hieu; renaming an account keeps its default selection.
export const DEFAULT_COLLECTED_EXPORT_USER_IDS = [
  "68f1c079b470d48c90642b49",
  "69cc2033397298f26e25b01b",
  "69cc1f99397298f26e25aff8",
  "691ebb388da8d3898e137ff9",
  "68ea8e66ed6a3b551e1dae8a",
  "6ae585cac83b3aaff8ecbd26",
] as const;

export function getCollectedExportAreaOptions(users: AreaUser[]): CollectedExportAreaOption[] {
  const options = new Map<string, AreaPrefixEntry>();
  users.forEach((user) => ensureAreaPrefixes(user.areaPrefixes).forEach((entry) => {
    options.set(getAreaPrefixKey(entry), entry);
  }));
  return [...options.entries()].sort(([, left], [, right]) => compareAreaPrefixEntries(left, right));
}

export function getDefaultCollectedExportAreaKeys(options: CollectedExportAreaOption[]): string[] {
  const defaults = options.filter(([, entry]) => ["Lấp Vò", "Lai Vung"].some((name) =>
    entry.area.localeCompare(name, "vi", { sensitivity: "base" }) === 0
  )).map(([key]) => key);
  return defaults.length > 0 ? defaults : options.map(([key]) => key);
}

export function filterCollectedExportUsers<T extends AreaUser>(users: T[], selectedKeys: string[]): T[] {
  const selected = new Set(selectedKeys);
  return users.filter((user) => ensureAreaPrefixes(user.areaPrefixes).some((entry) => selected.has(getAreaPrefixKey(entry))));
}

export function resolveCollectedExportDefaults(
  users: AreaUser[], options: CollectedExportAreaOption[], saved: CollectedExportDefaults | null
): CollectedExportDefaults {
  const availableKeys = new Set(options.map(([key]) => key));
  const areaKeys = [...new Set(saved ? saved.areaKeys : getDefaultCollectedExportAreaKeys(options))]
    .filter((key) => availableKeys.has(key));
  const eligibleIds = new Set(filterCollectedExportUsers(users, areaKeys).map((user) => user._id));
  const userIds = [...new Set(saved ? saved.userIds : DEFAULT_COLLECTED_EXPORT_USER_IDS)]
    .filter((userId) => eligibleIds.has(userId));
  return { areaKeys, userIds };
}

export function getCollectedExportAreaScope(
  users: AreaUser[], options: CollectedExportAreaOption[], selectedKeys: string[]
): CollectedExportAreaScope | undefined {
  if (options.length > 0 && options.every(([key]) => selectedKeys.includes(key))) return undefined;
  const selected = new Set(selectedKeys);
  return {
    prefixes: [...new Set(options.filter(([key]) => selected.has(key)).map(([, entry]) => entry.prefix).filter(Boolean))],
    unrestrictedUserIds: users.filter((user) => ensureAreaPrefixes(user.areaPrefixes).some((entry) =>
      isFlexibleAreaEntry(entry) && selected.has(getAreaPrefixKey(entry))
    )).map((user) => user._id),
  };
}
