import { useState, useEffect, useRef } from "react";
import {
  LogOut,
  ChevronDown,
  LayoutTemplate,
  Layers,
  Sparkles,
  User,
  ShieldCheck,
  Menu,
  X,
  Bot,
} from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { fetchDeposits, checkSepayDeposit } from "../../services/depositApi";
import DepositModal from "../common/DepositModal";

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user) as any;
  const logout = useAuthStore((s) => s.logout);

  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const createMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (createMenuRef.current && !createMenuRef.current.contains(target)) {
        setIsCreateMenuOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Đóng dropdown khi chuyển trang
  useEffect(() => {
    setIsCreateMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const refreshHeaderBalance = () => {
    if (token) {
      fetchDeposits(token)
        .then((res) => {
          const newBal = Number(res.balance || 0);
          useAuthStore.getState().updateBalance(newBal);
        })
        .catch(() => {});
    }
  };

  const checkHeaderSepayOrders = () => {
    if (!token) return;
    const nowTime = Date.now();
    const lastTime = Number(sessionStorage.getItem("last_sepay_check") || 0);
    const isPaymentRedirect = window.location.search.includes("payment=");

    if (!isPaymentRedirect && nowTime - lastTime < 60000) {
      return;
    }
    sessionStorage.setItem("last_sepay_check", String(nowTime));

    fetchDeposits(token)
      .then(async (res) => {
        const list = res.deposits || [];
        const pendingList = list.filter((d: any) => d.status === "pending");
        if (pendingList.length === 0) return;

        const latestPending = pendingList[0];
        if (!latestPending) return;

        try {
          const checkRes = await checkSepayDeposit(token, latestPending.id);
          if (checkRes.status === "approved" || isPaymentRedirect) {
            refreshHeaderBalance();
          }
        } catch (e) {}
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshHeaderBalance();
    const handleFocus = () => {
      refreshHeaderBalance();
      checkHeaderSepayOrders();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [token]);

  const roleName = user?.role ?? user?.roles?.[0]?.name;
  const isAdmin = typeof roleName === "string" && roleName.toLowerCase().includes("admin");

  function onLogout() {
    logout();
    navigate("/login");
  }

  // Kiểm tra active cho mục "Tạo Website"
  const isCreateActive = ["/ai-builder", "/templates", "/builder", "/web-design"].some(
    (p) => location.pathname === p || location.pathname.startsWith(p + "/")
  );

  const userInitial = (user?.name || user?.email || "U").charAt(0).toUpperCase();

  return (
    <>
      <header className="fixed top-0 left-0 z-50 w-full border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <NavLink to="/" className="flex items-center gap-2">
            <span className="text-2xl sm:text-3xl font-black tracking-tighter text-white">
              OriginD
            </span>
          </NavLink>

          {/* Menu chính (5 mục gọn gàng, basic) */}
          <nav className="hidden lg:flex items-center gap-8 text-[14px] font-medium">
            {/* 1. Trang Chủ */}
            <NavLink to="/">
              {({ isActive }) => (
                <div
                  className={`group relative py-5 transition-all duration-300 ${
                    isActive ? "text-white" : "text-white/70 hover:text-white"
                  }`}
                >
                  Trang Chủ
                  <span
                    className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </div>
              )}
            </NavLink>

            {/* 2. Tạo Website (Dropdown phẳng, basic) */}
            <div ref={createMenuRef} className="relative py-5">
              <button
                type="button"
                onClick={() => setIsCreateMenuOpen(!isCreateMenuOpen)}
                className={`group flex items-center gap-1.5 transition-all duration-300 outline-none ${
                  isCreateActive || isCreateMenuOpen ? "text-white" : "text-white/70 hover:text-white"
                }`}
              >
                <span>Tạo Website</span>
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${
                    isCreateMenuOpen ? "rotate-180 text-white" : "text-white/60 group-hover:text-white"
                  }`}
                />
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${
                    isCreateActive ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </button>

              {/* Menu Dropdown Tạo Website */}
              {isCreateMenuOpen && (
                <div className="absolute top-full left-0 mt-1 w-56 rounded-xl border border-white/10 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-xl animate-in fade-in duration-100 z-50">
                  <NavLink
                    to="/ai-builder"
                    onClick={() => setIsCreateMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                        isActive
                          ? "bg-white/10 text-white font-medium"
                          : "text-white/80 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Bot size={14} className="text-indigo-400" />
                    <span className="flex items-center justify-between w-full">
                      <span>AI Builder (Chat)</span>
                      <span className="rounded-full bg-indigo-500/25 px-1.5 py-0.2 text-[9px] font-bold text-indigo-300 border border-indigo-500/30">Mới</span>
                    </span>
                  </NavLink>

                  <NavLink
                    to="/templates"
                    onClick={() => setIsCreateMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-white/75 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <LayoutTemplate size={14} className="text-white/50" />
                    <span>Kho Mẫu Template</span>
                  </NavLink>

                  <NavLink
                    to="/builder"
                    onClick={() => setIsCreateMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-white/75 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Layers size={14} className="text-white/50" />
                    <span>Website Builder</span>
                  </NavLink>

                  <NavLink
                    to="/web-design"
                    onClick={() => setIsCreateMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-white/75 hover:bg-white/5 hover:text-white"
                      }`
                    }
                  >
                    <Sparkles size={14} className="text-white/50" />
                    <span>Dịch Vụ Thiết Kế</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* 3. Trang Của Tôi */}
            <NavLink to="/stats">
              {({ isActive }) => (
                <div
                  className={`group relative py-5 transition-all duration-300 ${
                    isActive ? "text-white" : "text-white/70 hover:text-white"
                  }`}
                >
                  Trang Của Tôi
                  <span
                    className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </div>
              )}
            </NavLink>

            {/* 4. Nâng Hạng */}
            <NavLink to="/upgrade">
              {({ isActive }) => (
                <div
                  className={`group relative py-5 transition-all duration-300 ${
                    isActive ? "text-white" : "text-white/70 hover:text-white"
                  }`}
                >
                  Nâng Hạng
                  <span
                    className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </div>
              )}
            </NavLink>

            {/* 5. Hỗ Trợ */}
            <NavLink to="/support">
              {({ isActive }) => (
                <div
                  className={`group relative py-5 transition-all duration-300 ${
                    isActive ? "text-white" : "text-white/70 hover:text-white"
                  }`}
                >
                  Hỗ Trợ
                  <span
                    className={`absolute bottom-0 left-0 h-0.5 bg-white transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </div>
              )}
            </NavLink>
          </nav>

          {/* Cụm góc phải: Basic, tối giản, không màu mè */}
          <div className="hidden lg:flex items-center gap-3">
            {!token ? (
              <NavLink
                to="/login"
                className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-semibold text-white/90 backdrop-blur-md transition"
              >
                Đăng nhập
              </NavLink>
            ) : (
              <div className="flex items-center gap-2.5">
                {/* Nút Nạp tiền basic */}
                <button
                  type="button"
                  onClick={() => setIsDepositOpen(true)}
                  className="rounded-xl border border-white/10 bg-transparent hover:bg-white/5 px-3.5 py-2 text-xs font-medium text-white/90 transition flex items-center gap-1.5"
                  title="Nạp tiền vào tài khoản"
                >
                  <span>Nạp tiền:</span>
                  <span className="font-semibold text-emerald-400">
                    {Number(user?.balance || 0).toLocaleString("vi-VN")} đ
                  </span>
                </button>

                {/* User Dropdown basic: Avatar tròn xám kính + Tên + Mũi tên */}
                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-transparent hover:bg-white/5 px-2.5 py-1.5 transition outline-none"
                  >
                    <div className="w-7 h-7 rounded-full bg-white/10 border border-white/15 text-white/90 font-semibold text-xs flex items-center justify-center shrink-0">
                      {userInitial}
                    </div>
                    <span className="text-xs font-medium text-white/90 max-w-[90px] truncate">
                      {user?.name || "Tài khoản"}
                    </span>
                    <ChevronDown
                      size={13}
                      className={`text-white/40 transition-transform duration-200 ${
                        isUserMenuOpen ? "rotate-180 text-white/80" : ""
                      }`}
                    />
                  </button>

                  {/* Dropdown Menu phẳng, tối giản */}
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-white/10 bg-slate-900/95 p-1.5 shadow-xl backdrop-blur-xl animate-in fade-in duration-100 z-50">
                      <div className="px-3 py-2 border-b border-white/10 mb-1">
                        <div className="text-xs font-semibold text-white truncate">
                          {user?.name || "Tài khoản"}
                        </div>
                        <div className="text-[11px] text-white/45 truncate">
                          {user?.email}
                        </div>
                      </div>

                      <div className="space-y-0.5 text-xs">
                        <NavLink
                          to="/profile"
                          onClick={() => setIsUserMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2 rounded-lg px-3 py-2 transition ${
                              isActive
                                ? "bg-white/10 text-white font-medium"
                                : "text-white/70 hover:bg-white/5 hover:text-white"
                            }`
                          }
                        >
                          <User size={14} className="text-white/40" />
                          <span>Hồ sơ cá nhân</span>
                        </NavLink>

                        {isAdmin && (
                          <NavLink
                            to="/admin"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-violet-300 hover:bg-white/5 transition"
                          >
                            <ShieldCheck size={14} className="text-violet-400" />
                            <span>Trang Quản Trị</span>
                          </NavLink>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-white/70 hover:bg-white/5 hover:text-rose-400 transition"
                        >
                          <LogOut size={14} className="text-white/40" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Nút Menu Mobile */}
          <button
            onClick={() => setIsMobileMenuOpen(true)}
            className="lg:hidden p-2 text-white/80 hover:text-white transition"
          >
            <Menu size={22} />
          </button>
        </div>
      </header>

      {/* Drawer Menu Mobile */}
      <div
        className={`fixed inset-0 z-[100] transition-opacity duration-300 lg:hidden ${
          isMobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />

        <div
          className={`absolute top-0 right-0 w-64 h-full bg-slate-900 border-l border-white/10 shadow-2xl transition-transform duration-300 transform ${
            isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
          } flex flex-col p-5`}
        >
          {/* Header Drawer */}
          <div className="flex justify-between items-center mb-5 pb-3 border-b border-white/10">
            <span className="font-bold text-white text-base tracking-wide">Menu</span>
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="text-white/60 hover:text-white p-1"
            >
              <X size={18} />
            </button>
          </div>

          {/* Danh sách mục Mobile */}
          <div className="flex-1 flex flex-col gap-1.5 overflow-y-auto">
            <NavLink
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2 rounded-lg text-xs font-medium transition ${
                  isActive ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              Trang Chủ
            </NavLink>

            <div className="mt-2 mb-1">
              <div className="text-[10px] font-semibold text-white/40 uppercase tracking-wider px-3 mb-1">
                Tạo Website
              </div>
              <div className="space-y-0.5 pl-2">
                <NavLink
                  to="/ai-builder"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/80 hover:bg-white/5 hover:text-white transition"
                >
                  <Bot size={13} className="text-indigo-400" />
                  <span>AI Builder (Chat)</span>
                </NavLink>

                <NavLink
                  to="/templates"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  <LayoutTemplate size={13} className="text-white/40" />
                  <span>Kho Mẫu Template</span>
                </NavLink>

                <NavLink
                  to="/builder"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  <Layers size={13} className="text-white/40" />
                  <span>Website Builder</span>
                </NavLink>

                <NavLink
                  to="/web-design"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  <Sparkles size={13} className="text-white/40" />
                  <span>Dịch Vụ Thiết Kế</span>
                </NavLink>
              </div>
            </div>

            <div className="mt-2 mb-1">
              <div className="text-[10px] font-semibold text-white/40 uppercase tracking-wider px-3 mb-1">
                Quản Lý
              </div>
              <div className="space-y-0.5 pl-2">
                <NavLink
                  to="/stats"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  Trang Của Tôi
                </NavLink>

                <NavLink
                  to="/upgrade"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  Nâng Hạng
                </NavLink>

                <NavLink
                  to="/support"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white transition"
                >
                  Hỗ Trợ
                </NavLink>
              </div>
            </div>

            {/* Tài khoản cá nhân Mobile */}
            <div className="mt-auto pt-4 border-t border-white/10">
              {!token ? (
                <NavLink
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full justify-center px-4 py-2 rounded-lg text-xs font-semibold text-white bg-white/10 hover:bg-white/15 flex items-center transition"
                >
                  Đăng nhập
                </NavLink>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 px-1 mb-1">
                    <div className="w-7 h-7 rounded-full bg-white/10 border border-white/15 text-white font-medium text-xs flex items-center justify-center">
                      {userInitial}
                    </div>
                    <div className="flex flex-col truncate">
                      <span className="text-xs font-semibold text-white truncate">
                        {user?.name || "Tài khoản"}
                      </span>
                      <span className="text-[10px] text-white/40 truncate">{user?.email}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      setIsDepositOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-xs font-medium text-white transition hover:bg-white/10 flex items-center justify-between"
                  >
                    <span>Nạp tiền</span>
                    {user?.balance !== undefined && (
                      <span className="font-semibold text-emerald-400 text-xs">
                        {Number(user.balance).toLocaleString("vi-VN")} đ
                      </span>
                    )}
                  </button>

                  <NavLink
                    to="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-white/70 hover:bg-white/5 hover:text-white flex items-center gap-2 transition"
                  >
                    <User size={13} />
                    <span>Hồ sơ</span>
                  </NavLink>

                  {isAdmin && (
                    <NavLink
                      to="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-violet-300 bg-violet-500/10 border border-violet-500/20 flex items-center gap-2 transition"
                    >
                      <ShieldCheck size={13} />
                      <span>Admin</span>
                    </NavLink>
                  )}

                  <button
                    onClick={() => {
                      onLogout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-white/60 hover:text-rose-400 flex items-center gap-2 transition"
                  >
                    <LogOut size={13} />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <DepositModal
        isOpen={isDepositOpen}
        onClose={() => {
          setIsDepositOpen(false);
          checkHeaderSepayOrders();
          refreshHeaderBalance();
        }}
        onSuccess={() => {
          checkHeaderSepayOrders();
          refreshHeaderBalance();
        }}
      />
    </>
  );
}
