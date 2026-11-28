import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Send,
  Monitor,
  Smartphone,
  ExternalLink,
  Download,
  RotateCcw,
  Check,
  X,
  AlertCircle,
  Copy,
  Globe,
  Eye,
  ArrowLeft,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { chatWithAi, publishAiLandingPage, type ChatMessage } from "../../services/aiBuilderApi";
import SEO from "../../components/common/SEO";

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome-1",
  role: "assistant",
  content:
    "Xin chào! Hãy mô tả trang Landing Page bạn muốn tạo (ngành nghề, nội dung, sản phẩm, phong cách tối giản hay màu sắc ưa thích), tôi sẽ lập trình và tạo giao diện hoàn chỉnh cho bạn.",
  timestamp: Date.now(),
};

const SUGGESTIONS = [
  "Tạo landing page quán cà phê phong cách tối giản, tông nâu ấm",
  "Trang giới thiệu công ty dịch vụ thiết kế thi công nội thất",
  "Landing page bán mỹ phẩm thiên nhiên, phong cách thanh lịch",
  "Trang giới thiệu khóa học lập trình thực chiến cho người mới",
];

export default function AiBuilderPage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);

  // Chế độ xem: "chat" (khung chat ở giữa là chính) | "preview" (hiển thị khi click xem trước)
  const [viewState, setViewState] = useState<"chat" | "preview">("chat");

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentHtml, setCurrentHtml] = useState<string>("");
  const [deviceMode, setDeviceMode] = useState<"desktop" | "mobile">("desktop");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Publish Modal State
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [publishTitle, setPublishTitle] = useState("");
  const [publishSlug, setPublishSlug] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishSuccess, setPublishSuccess] = useState<{ url: string; slug: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (viewState === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isGenerating, viewState]);

  // Gửi tin nhắn đến AI
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isGenerating) return;

    setErrorMsg(null);
    setInput("");

    const newUserMsg: ChatMessage = {
      id: "user-" + Date.now(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, newUserMsg];
    setMessages(nextMessages);
    setIsGenerating(true);

    try {
      const payloadMessages = nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await chatWithAi(payloadMessages, currentHtml || null, token);

      if (res.success) {
        const newAssistantMsg: ChatMessage = {
          id: "ai-" + Date.now(),
          role: "assistant",
          content: res.message,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, newAssistantMsg]);

        if (res.html && res.html.trim().length > 0) {
          setCurrentHtml(res.html);
          if (!publishTitle) {
            setPublishTitle(text.slice(0, 50));
          }
        }
      } else {
        setErrorMsg(res.message || "Không thể kết nối với AI. Vui lòng thử lại!");
      }
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || "Lỗi giao tiếp với máy chủ"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Làm mới cuộc trò chuyện
  const handleResetChat = () => {
    if (currentHtml && !confirm("Bạn có chắc muốn xóa và bắt đầu lại từ đầu không?")) {
      return;
    }
    setMessages([INITIAL_MESSAGE]);
    setCurrentHtml("");
    setInput("");
    setErrorMsg(null);
    setPublishTitle("");
    setPublishSlug("");
    setViewState("chat");
  };

  // Mở tab mới xem trước
  const handleOpenPreviewTab = () => {
    if (!currentHtml) return;
    const blob = new Blob([safePreviewHtml || currentHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  // Xử lý mã HTML an toàn cho iframe: Ngăn chặn tuyệt đối việc click button/link làm reload hoặc lồng trang web OriginD
  const safePreviewHtml = useMemo(() => {
    if (!currentHtml) return "";

    const previewProtectionScript = `
      <script>
        (function() {
          // 1. Chặn submit của mọi form, hiển thị trạng thái Demo thay vì tải lại trang
          document.addEventListener('submit', function(e) {
            e.preventDefault();
            e.stopPropagation();
            var form = e.target;
            var submitBtn = form.querySelector('button[type="submit"], input[type="submit"], button:not([type="button"])');
            if (submitBtn) {
              var oldText = submitBtn.innerHTML;
              submitBtn.innerHTML = '✓ Đã nhận thông tin (Demo)';
              submitBtn.style.opacity = '0.85';
              setTimeout(function() {
                submitBtn.innerHTML = oldText;
                submitBtn.style.opacity = '1';
              }, 2500);
            }
            return false;
          }, true);

          // 2. Chặn tất cả link điều hướng, chỉ cho phép cuộn trang nội bộ
          document.addEventListener('click', function(e) {
            var target = e.target.closest('a');
            if (target) {
              var href = target.getAttribute('href');
              if (!href || href === '#' || href === '' || href.startsWith('javascript:')) {
                e.preventDefault();
                e.stopPropagation();
                return false;
              }
              // Link neo cuộn trong trang (#features, #contact...)
              if (href.startsWith('#')) {
                e.preventDefault();
                e.stopPropagation();
                var el = document.querySelector(href);
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                }
                return false;
              }
              // Link ngoại bộ mở sang tab mới
              if (href.startsWith('http://') || href.startsWith('https://')) {
                e.preventDefault();
                e.stopPropagation();
                window.open(href, '_blank');
                return false;
              }
              // Bất kỳ link tương đối nào khác: chặn hoàn toàn để không tải đè ứng dụng
              e.preventDefault();
              e.stopPropagation();
              return false;
            }
          }, true);

          // 3. Tự động dự phòng nếu bất kỳ ảnh nào bị lỗi tải (404 / hỏng link)
          document.addEventListener('error', function(e) {
            if (e.target && e.target.tagName === 'IMG') {
              e.target.onerror = null;
              e.target.src = 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80';
            }
          }, true);
        })();
      </script>
    `;

    if (currentHtml.includes("</body>")) {
      return currentHtml.replace("</body>", `${previewProtectionScript}</body>`);
    }
    return currentHtml + previewProtectionScript;
  }, [currentHtml]);

  // Tải file HTML về máy
  const handleDownloadHtml = () => {
    if (!currentHtml) return;
    const blob = new Blob([currentHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (publishTitle ? publishTitle.replace(/\s+/g, "-") : "landing-page") + ".html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Bắt đầu quy trình xuất bản
  const handleOpenPublish = () => {
    if (!token) {
      alert("Vui lòng đăng nhập để xuất bản và quản lý website của bạn!");
      navigate("/login");
      return;
    }
    if (!currentHtml) {
      alert("Vui lòng nhập yêu cầu để tạo trang web trước khi xuất bản!");
      return;
    }
    setPublishSuccess(null);
    setIsPublishModalOpen(true);
  };

  // Xác nhận xuất bản lên server
  const handleConfirmPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishTitle.trim() || !currentHtml) return;

    setIsPublishing(true);
    try {
      const res = await publishAiLandingPage(
        {
          title: publishTitle.trim(),
          slug: publishSlug.trim() || undefined,
          html: currentHtml,
        },
        token
      );

      if (res.success) {
        setPublishSuccess({ url: res.url, slug: res.slug });
      }
    } catch (err: any) {
      alert("Xuất bản thất bại: " + (err?.response?.data?.message || err.message));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyLink = () => {
    if (publishSuccess?.url) {
      navigator.clipboard.writeText(publishSuccess.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] w-full overflow-hidden bg-slate-950 text-white">
      <SEO title="AI Website Builder | OriginD" />

      {/* ============================================================== */}
      {/* 1. CHỈ HIỆN THANH CÔNG CỤ KHI Ở CHẾ ĐỘ XEM TRƯỚC (PREVIEW)     */}
      {/* ============================================================== */}
      {viewState === "preview" && (
        <div className="h-14 border-b border-white/10 bg-slate-900/70 px-4 sm:px-6 flex items-center justify-between shrink-0 relative backdrop-blur-md">
          {/* Cột trái: Nút quay lại chat */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewState("chat")}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition"
            >
              <ArrowLeft size={14} />
              <span>Quay lại khung chat</span>
            </button>
          </div>

          {/* Cột giữa: Chuyển đổi Desktop / Mobile căn giữa tuyệt đối */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center rounded-lg border border-white/10 bg-white/5 p-1 gap-1">
            <button
              type="button"
              onClick={() => setDeviceMode("desktop")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-md font-medium transition ${
                deviceMode === "desktop"
                  ? "bg-white/15 text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <Monitor size={14} />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode("mobile")}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-md font-medium transition ${
                deviceMode === "mobile"
                  ? "bg-white/15 text-white"
                  : "text-white/50 hover:text-white"
              }`}
            >
              <Smartphone size={14} />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          {/* Cột phải: Các nút hành động */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPreviewTab}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-transparent hover:bg-white/5 text-xs text-white/70 hover:text-white transition"
              title="Mở tab mới"
            >
              <ExternalLink size={13} />
              <span>Tab mới</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-transparent hover:bg-white/5 text-xs text-white/70 hover:text-white transition"
              title="Tải tệp HTML"
            >
              <Download size={13} />
              <span>Tải HTML</span>
            </button>

            <button
              type="button"
              onClick={handleOpenPublish}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition"
            >
              <Globe size={13} />
              <span>Xuất bản</span>
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. MAIN WORKSPACE CONTENT                                      */}
      {/* ============================================================== */}
      <div className="flex-1 overflow-hidden relative flex flex-col">
        {/* CHẾ ĐỘ 1: KHUNG CHAT Ở GIỮA LÀ TRỌNG TÂM */}
        {viewState === "chat" ? (
          <div className="flex-1 max-w-3xl w-full mx-auto flex flex-col h-full px-4 pt-3 pb-4">
            {/* Header tích hợp gọn gàng ngay đầu khung chat, cân đối với nội dung */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10 shrink-0 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-sm font-semibold text-white tracking-wide">AI Builder</span>
                {currentHtml && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Đã tạo xong trang</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {currentHtml && (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewState("preview")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition shadow-sm"
                    >
                      <Eye size={13} />
                      <span>Xem trước</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleOpenPublish}
                      disabled={isGenerating}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition disabled:opacity-40"
                    >
                      <Globe size={13} />
                      <span>Xuất bản</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleResetChat}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 hover:border-white/20 hover:bg-white/5 text-xs text-white/50 hover:text-white transition"
                  title="Bắt đầu lại cuộc trò chuyện mới"
                >
                  <RotateCcw size={12} />
                  <span>Bắt đầu lại</span>
                </button>
              </div>
            </div>
            {/* Danh sách tin nhắn chat */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {messages.map((m) => {
                const isAi = m.role === "assistant";
                return (
                  <div
                    key={m.id}
                    className={`flex gap-3 text-xs ${
                      isAi ? "items-start" : "items-end justify-end"
                    }`}
                  >
                    {isAi && (
                      <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 text-white/70 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                        AI
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 leading-relaxed ${
                        isAi
                          ? "bg-white/5 border border-white/10 text-white/90"
                          : "bg-white/15 text-white border border-white/20"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>

                      {/* CARD XEM TRƯỚC: NẰM NGAY TRONG DÒNG CHAT CỰC KỲ DỄ THẤY */}
                      {isAi && currentHtml && m.id !== "welcome-1" && (
                        <div className="mt-3.5 pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/[0.03] p-3 rounded-xl border border-white/10">
                          <div>
                            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>Giao diện website đã sẵn sàng!</span>
                            </div>
                            <p className="text-[11px] text-white/50 mt-0.5">
                              Bấm nút bên cạnh để mở xem giao diện chi tiết.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setViewState("preview")}
                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold shrink-0 transition"
                          >
                            <Eye size={13} />
                            <span>Mở bản xem trước</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Trạng thái AI đang suy nghĩ / viết mã */}
              {isGenerating && (
                <div className="flex gap-3 items-center text-xs text-white/50 pl-1">
                  <div className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 text-white/50 flex items-center justify-center font-bold text-[10px] shrink-0">
                    AI
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse" />
                    <span>Đang suy nghĩ và thiết kế giao diện...</span>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Gợi ý mẫu nhanh khi bắt đầu */}
            {!currentHtml && messages.length <= 1 && (
              <div className="py-2.5">
                <div className="text-[11px] text-white/40 mb-2 font-medium">
                  Gợi ý yêu cầu nhanh:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTIONS.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSendMessage(s)}
                      className="text-left text-xs text-white/70 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-3.5 py-2.5 transition truncate"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ô nhập tin nhắn căn giữa */}
            <div className="pt-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="relative flex items-center rounded-2xl border border-white/10 bg-white/5 focus-within:border-white/30 transition p-2"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  disabled={isGenerating}
                  placeholder={
                    currentHtml
                      ? "Nhập yêu cầu sửa (VD: đổi nền sang nâu, thêm form đặt hàng...)"
                      : "Mô tả trang web muốn tạo... (Nhấn Enter để gửi)"
                  }
                  rows={1}
                  className="w-full resize-none bg-transparent px-3 py-1.5 text-xs text-white placeholder:text-white/30 outline-none leading-relaxed"
                />

                <button
                  type="submit"
                  disabled={isGenerating || !input.trim()}
                  className="shrink-0 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition disabled:opacity-20"
                  title="Gửi"
                >
                  <Send size={14} />
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* CHẾ ĐỘ 2: BẢN XEM TRƯỚC RỘNG RÃI TOÀN MÀN HÌNH */
          <div className="flex-1 w-full h-full bg-slate-950 flex flex-col items-center justify-center p-3 sm:p-5 overflow-hidden">
            {deviceMode === "desktop" ? (
              <div className="w-full h-full rounded-xl overflow-hidden border border-white/10 shadow-2xl bg-white">
                <iframe
                  title="Live Preview Desktop"
                  srcDoc={safePreviewHtml}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-popups"
                />
              </div>
            ) : (
              <div className="h-[96%] max-w-[375px] w-full rounded-2xl border border-white/20 shadow-2xl overflow-hidden bg-white">
                <iframe
                  title="Live Preview Mobile"
                  srcDoc={safePreviewHtml}
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-popups"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 3. MODAL XUẤT BẢN WEBSITE                                       */}
      {/* ============================================================== */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border border-white/15 rounded-2xl p-5 shadow-2xl relative text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <h3 className="text-sm font-semibold text-white">Xuất bản trang web</h3>
              <button
                type="button"
                onClick={() => setIsPublishModalOpen(false)}
                className="text-white/50 hover:text-white p-1"
              >
                <X size={15} />
              </button>
            </div>

            {publishSuccess ? (
              <div className="text-center py-2 space-y-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <Check size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">Xuất bản thành công</h4>
                  <p className="text-xs text-white/50 mt-0.5">
                    Trang đã được lưu vào danh sách quản lý (Trang Của Tôi).
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-2 text-xs font-mono">
                  <input
                    type="text"
                    readOnly
                    value={publishSuccess.url}
                    className="w-full bg-transparent outline-none text-white truncate"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="p-1 rounded bg-white/10 hover:bg-white/20 text-white shrink-0"
                    title="Sao chép"
                  >
                    {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  </button>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2">
                  <a
                    href={publishSuccess.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition flex items-center gap-1.5"
                  >
                    <ExternalLink size={12} />
                    <span>Xem trang</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPublishModalOpen(false);
                      navigate("/stats");
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition"
                  >
                    Vào Trang Của Tôi
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmPublish} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-white/70 mb-1">
                    Tên trang web
                  </label>
                  <input
                    type="text"
                    required
                    value={publishTitle}
                    onChange={(e) => setPublishTitle(e.target.value)}
                    placeholder="VD: Cà phê Mộc..."
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-white/30 focus:outline-none focus:border-white/30 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/70 mb-1">
                    Đường dẫn (slug)
                  </label>
                  <div className="flex items-center rounded-lg border border-white/10 bg-white/5 overflow-hidden">
                    <span className="bg-white/5 px-2.5 py-2 text-xs font-mono text-white/30 border-r border-white/10 select-none">
                      /page/
                    </span>
                    <input
                      type="text"
                      value={publishSlug}
                      onChange={(e) => setPublishSlug(e.target.value)}
                      placeholder="tuy-chon"
                      className="w-full bg-transparent px-2.5 py-2 text-xs text-white placeholder-white/30 font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPublishModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-white transition"
                  >
                    Hủy
                  </button>

                  <button
                    type="submit"
                    disabled={isPublishing || !publishTitle.trim()}
                    className="px-4 py-1.5 rounded-lg border border-white/20 bg-white/15 hover:bg-white/25 text-xs font-medium text-white transition disabled:opacity-30"
                  >
                    {isPublishing ? "Đang lưu..." : "Xác nhận xuất bản"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
