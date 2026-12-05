import axios from "axios";
import { getApiBaseUrl } from "@/lib/api-base-url";
import type { HomeDefaults } from "@/lib/home-defaults";

const config = () => {
  const token = localStorage.getItem("token");
  if (!token) throw new Error("Vui lòng đăng nhập lại.");
  return { headers: { Authorization: `Bearer ${token}` } };
};
const endpoint = () => `${getApiBaseUrl()}/api/user/home-defaults`;

export async function getHomeDefaults(): Promise<HomeDefaults | null> {
  const response = await axios.get<{ defaults: HomeDefaults | null }>(endpoint(), config());
  return response.data.defaults;
}

export async function saveHomeDefaults(userIds: string[]): Promise<void> {
  await axios.put(endpoint(), { userIds }, config());
}

export async function resetHomeDefaults(): Promise<void> {
  await axios.delete(endpoint(), config());
}
