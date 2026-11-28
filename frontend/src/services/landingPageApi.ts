import axios from "axios";
import { API_BASE_URL, attachMaintenanceInterceptor } from "../config/api";
import { getDataCache, setDataCache, clearDataCache } from "../utils/dataCache";

const api = axios.create({
  baseURL: API_BASE_URL,
});

attachMaintenanceInterceptor(api);

export type CreateLandingPagePayload = {
  title: string;
  slug?: string;
  data: Record<string, any>;
};

const LANDING_PAGES_KEY = "user_landing_pages_data";

export function getCachedMyLandingPages(): any[] | null {
  return getDataCache<any[]>(LANDING_PAGES_KEY);
}

export async function createLandingPage(
  templateId: number,
  payload: CreateLandingPagePayload,
  token: string | null
) {
  const res = await api.post(`/templates/${templateId}/landing-pages`, payload, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  clearDataCache("user_landing_pages_");
  return res.data;
}

export async function fetchMyLandingPages(token: string | null) {
  const res = await api.get('/landing-pages', {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = res.data;
  const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
  if (Array.isArray(list)) {
    setDataCache(LANDING_PAGES_KEY, list);
  }
  return data;
}

export async function fetchLandingPage(id: number, token: string | null) {
  const res = await api.get(`/landing-pages/${id}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  return res.data;
}

export async function updateLandingPage(
  id: number,
  payload: { title?: string; slug?: string; data?: Record<string, any>; status?: string },
  token: string | null
) {
  const res = await api.put(`/landing-pages/${id}`, payload, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  clearDataCache("user_landing_pages_");
  return res.data;
}

export async function deleteLandingPage(id: number, token: string | null) {
  const res = await api.delete(`/landing-pages/${id}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  clearDataCache("user_landing_pages_");
  return res.data;
}
