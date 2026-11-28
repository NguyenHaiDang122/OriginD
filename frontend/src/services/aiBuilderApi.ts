import axios from "axios";
import { API_BASE_URL, attachMaintenanceInterceptor } from "../config/api";
import { clearDataCache } from "../utils/dataCache";

const api = axios.create({
  baseURL: API_BASE_URL,
});

attachMaintenanceInterceptor(api);

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: number;
}

export async function chatWithAi(
  messages: { role: string; content: string }[],
  currentHtml?: string | null,
  token?: string | null
): Promise<{ success: boolean; message: string; html?: string | null }> {
  const res = await api.post(
    "/ai-builder/chat",
    {
      messages,
      current_html: currentHtml || undefined,
    },
    {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );
  return res.data;
}

export async function publishAiLandingPage(
  payload: {
    title: string;
    slug?: string;
    html: string;
  },
  token: string | null
): Promise<{
  success: boolean;
  message: string;
  page: any;
  url: string;
  slug: string;
}> {
  const res = await api.post("/ai-builder/publish", payload, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  // Xóa cache danh sách landing pages để khi chuyển sang /stats sẽ tự động tải lại trang mới
  clearDataCache("user_landing_pages_");

  return res.data;
}
