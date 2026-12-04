import axios from "axios";
import { getApiBaseUrl } from "@/lib/api-base-url";
import type { CollectedExportDefaults } from "@/lib/collected-export-areas";

const config = () => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Vui lòng đăng nhập lại.");
  return { headers: { Authorization: `Bearer ${token}` } };
};
const endpoint = () => `${getApiBaseUrl()}/api/user/export-defaults`;

export async function getCollectedExportDefaults(): Promise<CollectedExportDefaults | null> {
  const response = await axios.get<{ defaults: CollectedExportDefaults | null }>(endpoint(), config());
  return response.data.defaults;
}

export async function saveCollectedExportDefaults(defaults: CollectedExportDefaults): Promise<void> {
  await axios.put(endpoint(), defaults, config());
}

export async function resetCollectedExportDefaults(): Promise<void> {
  await axios.delete(endpoint(), config());
}
