import axios from "axios";
import { API_BASE_URL , attachMaintenanceInterceptor } from "../config/api";
import { useAuthStore } from "../store/authStore";
import { getDataCache, setDataCache, clearDataCache } from "../utils/dataCache";

const api = axios.create({
  baseURL: API_BASE_URL,
});

attachMaintenanceInterceptor(api);

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type SupportSettings = {
  zalo?: string;
  facebook?: string;
  email?: string;
  videos?: Array<{
    id: number;
    title: string;
    description: string;
    link: string;
  }>;
};

export const getCachedSupportSettings = (): SupportSettings | null => {
  return getDataCache<SupportSettings>("support_settings");
};

export const getSupportSettings = async () => {
  const response = await api.get<{ data: SupportSettings }>("/settings/support");
  if (response.data?.data) {
    setDataCache("support_settings", response.data.data);
  }
  return response.data.data;
};

export const updateSupportSettings = async (data: SupportSettings) => {
  const response = await api.put<{ message: string; data: SupportSettings }>("/settings/support", data);
  clearDataCache("support_settings");
  return response.data;
};

export type PopupSettings = {
  isActive: boolean;
  title: string;
  content: string;
  hideDurationHours?: number;
};

export const getCachedPopupSettings = (): PopupSettings | null => {
  return getDataCache<PopupSettings>("popup_settings");
};

export const getPopupSettings = async () => {
  const response = await api.get<{ data: PopupSettings }>("/settings/popup");
  if (response.data?.data) {
    setDataCache("popup_settings", response.data.data);
  }
  return response.data.data;
};

export const updatePopupSettings = async (data: PopupSettings) => {
  const response = await api.put<{ message: string; data: PopupSettings }>("/admin/settings/popup", data);
  clearDataCache("popup_settings");
  return response.data;
};

export type MaintenanceSettings = {
  maintenance_mode: boolean;
  maintenance_message: string;
};

export const getCachedMaintenanceSettings = (): MaintenanceSettings | null => {
  return getDataCache<MaintenanceSettings>("maintenance_settings");
};

export const getMaintenanceSettings = async () => {
  const response = await api.get<{ data: MaintenanceSettings }>("/admin/settings/maintenance");
  if (response.data?.data) {
    setDataCache("maintenance_settings", response.data.data);
  }
  return response.data.data;
};

export const updateMaintenanceSettings = async (data: MaintenanceSettings) => {
  const response = await api.put<{ message: string; data: MaintenanceSettings }>("/admin/settings/maintenance", data);
  clearDataCache("maintenance_settings");
  return response.data;
};
