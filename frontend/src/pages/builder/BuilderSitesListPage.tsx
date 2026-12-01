import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import type {
  BuilderSite,
} from "../../types/builder";
import {
  fetchBuilderSites,
  createBuilderSite,
  deleteBuilderSite,
  duplicateBuilderSite,
  getCachedBuilderSites,
} from "../../services/builderApi";
import { useAuthStore } from "../../store/authStore";
import GlassCard from "../../components/common/GlassCard";
import SEO from "../../components/common/SEO";
import {
  Plus,
  Edit,
  ExternalLink,
  Copy,
  Trash2,
  Layers,
  Sparkles,
  Search,
  Check,
  Calendar,
  X,
  FileCode2,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function BuilderSitesListPage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);

  const [sites, setSites] = useState<BuilderSite[]>(() => getCachedBuilderSites() || []);
  const [loading, setLoading] = useState(() => !getCachedBuilderSites());
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Create modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [starterMode, setStarterMode] = useState<'blank' | 'skeleton'>('blank');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Delete confirmation modal & website toast notification
  const [siteToDelete, setSiteToDelete] = useState<BuilderSite | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadSites = async (showLoading = false) => {
    if (!token) {
      setLoading(false);
      return;
    }
    if (showLoading) {
      setLoading(true);
    }
    try {
      const data = await fetchBuilderSites(token);
      setSites(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Không thể tải danh sách website");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSites(sites.length === 0);
  }, [token]);

  const openCreateModal = () => {
    if (!token) {
      navigate("/login");
      return;
    }
    setNewTitle("");
    setStarterMode("blank");
    setIsCreateOpen(true);
  };

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      const newSite = await createBuilderSite(
        {
          title: newTitle.trim(),
          data: starterMode === 'blank' ? [] : undefined, // empty array = blank canvas, undefined = default skeleton from backend
          settings: {
            metaTitle: newTitle.trim(),
            metaDescription: "Website được thiết kế tự do bằng OriginD Website Builder",
            fontFamily: "Inter, sans-serif",
            backgroundColor: "#090d16",
          },
        },
        token
      );
      setIsCreateOpen(false);
      setNewTitle("");
      navigate(`/builder/${newSite.id}`);
    } catch (err: any) {
      showToast('error', "Tạo website thất bại: " + (err?.response?.data?.message || err.message));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (site: BuilderSite) => {
    setSiteToDelete(site);
  };

  const confirmDelete = async () => {
    if (!siteToDelete) return;
    setDeleting(true);
    const target = siteToDelete;

    try {
      await deleteBuilderSite(target.id, token);
      setSites((prev) => prev.filter((s) => s.id !== target.id));
      setSiteToDelete(null);
      showToast('success', `Đã xóa website "${target.title}" thành công`);
    } catch (err: any) {
      showToast('error', "Xóa website thất bại: " + (err?.response?.data?.message || err.message));
    } finally {
      setDeleting(false);
    }
  };

  const handleDuplicate = async (site: BuilderSite) => {
    try {
      const copy = await duplicateBuilderSite(site.id, token);
      setSites((prev) => [copy, ...prev]);
      showToast('success', `Đã nhân bản website "${site.title}"`);
    } catch (err: any) {
      showToast('error', "Nhân bản website thất bại: " + (err?.response?.data?.message || err.message));
    }
  };

  const handleCopyLink = (site: BuilderSite) => {
    const url = `${window.location.origin}/site/${site.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(site.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredSites = sites.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.slug.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <SEO title="Website Builder - Thiết Kế Kéo Thả | OriginD" />

      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900/60 p-6 sm:p-8 backdrop-blur-2xl mb-8 shadow-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300 mb-3">
              <Sparkles size={12} className="text-indigo-400" />
              <span>Website Builder Kéo Thả Trực Quan</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Quản Lý & Thiết Kế Website
            </h1>
            <p className="mt-2 text-sm text-white/70 max-w-xl leading-relaxed">
              Tự tay thiết kế website theo phong cách của bạn bằng cách kéo thả 12+ thành phần chuyên nghiệp mà không cần viết mã.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/35 text-white font-semibold text-sm backdrop-blur-xl shadow-lg shadow-white/5 transition transform hover:-translate-y-0.5 active:translate-y-0 shrink-0"
          >
            <Plus size={18} />
            <span>Tạo Website Mới</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-3.5 text-white/40" />
          <input
            type="text"
            placeholder="Tìm kiếm website của bạn..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition"
          />
        </div>

        <div className="text-xs text-white/60">
          Tổng cộng: <span className="font-bold text-white">{filteredSites.length}</span> website
        </div>
      </div>

      {/* Website Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-xl animate-pulse h-60"
            />
          ))}
        </div>
      ) : error ? (
        <GlassCard>
          <div className="text-center py-10">
            <div className="text-rose-400 font-semibold mb-2">{error}</div>
            <button
              type="button"
              onClick={() => loadSites(true)}
              className="px-5 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-xl transition"
            >
              Thử lại
            </button>
          </div>
        </GlassCard>
      ) : filteredSites.length === 0 ? (
        <GlassCard>
          <div className="text-center py-14">
            <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mx-auto mb-4">
              <Layers size={32} />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Bạn chưa có website nào</h3>
            <p className="text-sm text-white/50 max-w-md mx-auto mb-6">
              Bắt đầu tạo website đầu tiên bằng trình dựng kéo thả trực quan. Chỉ mất vài phút để hoàn thành một trang web tuyệt đẹp.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="px-6 py-2.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/35 text-white text-sm font-semibold backdrop-blur-xl shadow-lg transition"
            >
              Tạo website ngay
            </button>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSites.map((site) => {
            const elementsCount = Array.isArray(site.data) ? site.data.length : 0;
            const isPublished = site.status === 'published';
            const publicUrl = `${window.location.origin}/site/${site.slug}`;

            return (
              <div
                key={site.id}
                className="group rounded-3xl border border-white/10 bg-white/5 hover:bg-white/[0.08] hover:border-indigo-500/40 p-6 backdrop-blur-xl transition duration-300 flex flex-col justify-between shadow-lg hover:shadow-2xl hover:shadow-indigo-500/10"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-center justify-between mb-4">
                    {isPublished ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Đã xuất bản
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white/60">
                        Bản nháp
                      </span>
                    )}

                    <span className="text-xs text-white/40 font-mono">
                      {elementsCount} thành phần
                    </span>
                  </div>

                  {/* Title & Slug */}
                  <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition truncate mb-1">
                    {site.title}
                  </h3>
                  <p className="text-xs text-white/50 font-mono truncate mb-4">
                    /{site.slug}
                  </p>

                  {/* Meta info */}
                  <div className="flex items-center gap-2 text-[11px] text-white/40 mb-6">
                    <Calendar size={12} />
                    <span>Cập nhật: {new Date(site.updated_at).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {isPublished && (
                      <>
                        <a
                          href={publicUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition"
                          title="Xem trang web công khai"
                        >
                          <ExternalLink size={16} />
                        </a>

                        <button
                          type="button"
                          onClick={() => handleCopyLink(site)}
                          className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition"
                          title="Sao chép liên kết"
                        >
                          {copiedId === site.id ? (
                            <Check size={16} className="text-emerald-400" />
                          ) : (
                            <Copy size={16} />
                          )}
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDuplicate(site)}
                      className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition"
                      title="Nhân bản website"
                    >
                      <Copy size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(site)}
                      className="p-2 rounded-xl text-white/60 hover:text-red-400 hover:bg-red-500/10 transition"
                      title="Xóa website"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {/* Edit button */}
                  <button
                    type="button"
                    onClick={() => navigate(`/builder/${site.id}`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/35 text-white text-xs font-semibold backdrop-blur-xl transition shadow-sm"
                  >
                    <Edit size={14} />
                    <span>Thiết kế</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Website Modal: Blank Canvas by default */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-indigo-500/30 rounded-3xl p-6 sm:p-7 shadow-[0_25px_60px_-15px_rgba(99,102,241,0.3)] relative text-white">
            <div className="flex items-start justify-between pb-3 border-b border-white/10 mb-5">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
                  <Sparkles size={12} className="text-indigo-400" />
                  <span>Website Builder Kéo Thả</span>
                </div>
                <h3 className="text-xl font-black text-white tracking-tight">
                  Khởi Tạo Website Mới
                </h3>
                <p className="text-xs text-white/60 mt-0.5">
                  Tự do thiết kế và sáng tạo giao diện theo phong cách riêng của bạn
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSite} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white/80 mb-1.5">
                  Tên website
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="VD: Landing Page Sản Phẩm, Portfolio Cá Nhân..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white/80 mb-2">
                  Chọn hình thức khởi tạo
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Blank Canvas (Default & Recommended) */}
                  <div
                    onClick={() => setStarterMode('blank')}
                    className={`p-4 rounded-2xl border cursor-pointer transition relative flex flex-col justify-between ${
                      starterMode === 'blank'
                        ? 'border-indigo-400 bg-indigo-500/15 ring-2 ring-indigo-500/30 shadow-lg shadow-indigo-500/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/[0.08] text-white/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                          <Layers size={16} />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          Khuyên dùng
                        </span>
                      </div>
                      <div className="font-bold text-sm text-white mb-1">
                        Trang Trắng Tinh
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        Bắt đầu từ con số 0. Tự do kéo thả, sắp xếp vị trí và thỏa sức sáng tạo bố cục.
                      </p>
                    </div>

                    {starterMode === 'blank' && (
                      <div className="mt-3 text-[11px] font-bold text-indigo-300 flex items-center gap-1">
                        <Check size={12} className="stroke-[3]" /> Đang chọn
                      </div>
                    )}
                  </div>

                  {/* Option 2: Starter Skeleton */}
                  <div
                    onClick={() => setStarterMode('skeleton')}
                    className={`p-4 rounded-2xl border cursor-pointer transition relative flex flex-col justify-between ${
                      starterMode === 'skeleton'
                        ? 'border-indigo-400 bg-indigo-500/15 ring-2 ring-indigo-500/30 shadow-lg shadow-indigo-500/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/[0.08] text-white/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 rounded-xl bg-white/10 text-white/70 flex items-center justify-center">
                          <FileCode2 size={16} />
                        </div>
                        <span className="text-[10px] font-medium text-white/40">
                          Mẫu sườn
                        </span>
                      </div>
                      <div className="font-bold text-sm text-white mb-1">
                        Khung Sườn Cơ Bản
                      </div>
                      <p className="text-[11px] text-white/60 leading-relaxed">
                        Bao gồm sẵn khung sườn tối giản: Header, Banner, 1 Khối nội dung và Footer để tham khảo.
                      </p>
                    </div>

                    {starterMode === 'skeleton' && (
                      <div className="mt-3 text-[11px] font-bold text-indigo-300 flex items-center gap-1">
                        <Check size={12} className="stroke-[3]" /> Đang chọn
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white/70 hover:text-white hover:bg-white/5 transition"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  className="px-6 py-2.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 hover:border-white/40 text-white text-xs font-semibold backdrop-blur-xl transition shadow-lg disabled:opacity-50"
                >
                  {creating ? 'Đang khởi tạo...' : 'Bắt Đầu Thiết Kế Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Website Confirmation Modal */}
      {siteToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-fade-in"
          onClick={() => !deleting && setSiteToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-slate-900 border border-rose-500/30 rounded-3xl p-6 sm:p-7 shadow-[0_25px_60px_-15px_rgba(244,63,94,0.3)] relative text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={deleting}
              onClick={() => setSiteToDelete(null)}
              className="absolute right-5 top-5 p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition disabled:opacity-50"
            >
              <X size={18} />
            </button>

            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div className="pr-6">
                <h3 className="text-lg font-black text-white tracking-tight">
                  Xác Nhận Xóa Website
                </h3>
                <p className="text-xs text-white/60 mt-1 leading-relaxed">
                  Bạn có chắc chắn muốn xóa website{" "}
                  <span className="font-bold text-white">"{siteToDelete.title}"</span>?
                  Mọi dữ liệu thiết kế và đường dẫn công khai của website này sẽ bị xóa vĩnh viễn.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setSiteToDelete(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white/70 hover:text-white hover:bg-white/10 transition disabled:opacity-50"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/25 transition disabled:opacity-50"
              >
                <Trash2 size={14} />
                <span>{deleting ? "Đang xóa..." : "Xóa Website"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Website Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[60] flex items-center gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl text-xs font-semibold animate-fade-in max-w-sm ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/90 border-rose-500/40 text-rose-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle size={18} className="text-rose-400 shrink-0" />
          )}
          <span className="flex-1 leading-relaxed">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
