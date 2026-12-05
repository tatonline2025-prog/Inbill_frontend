import { DEFAULT_COLLECTED_EXPORT_USER_IDS } from "@/lib/collected-export-areas";

export type HomeDefaults = { userIds: string[] };

export function resolveHomeDefaultUserIds(users: Array<{ _id: string }>, saved: HomeDefaults | null): string[] {
  const available = new Set(users.map((user) => user._id));
  return [...new Set(saved ? saved.userIds : DEFAULT_COLLECTED_EXPORT_USER_IDS)]
    .filter((userId) => available.has(userId));
}
