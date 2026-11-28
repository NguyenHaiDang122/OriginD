import React, { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuthStore } from "../../store/authStore";
import { fetchMe } from "../../services/meApi";

function checkIsAdmin(u: any): boolean {
  if (!u) return false;
  const roleName =
    u?.role ??
    u?.roles?.[0]?.name ??
    u?.roles?.[0] ??
    u?.data?.role ??
    u?.data?.roles?.[0]?.name;
  return typeof roleName === "string" && roleName.toLowerCase().includes("admin");
}

export default function ProtectedAdminRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user) as any;

  // Nếu user trong store đã có quyền Admin -> Cho vào ngay lập tức (0ms delay)
  const isLocalAdmin = checkIsAdmin(user);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(() => (isLocalAdmin ? true : null));
  const [loading, setLoading] = useState<boolean>(() => !isLocalAdmin && !!token);

  const redirectToLogin = useMemo(
    () => <Navigate to="/admin/login" replace />,
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!token) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      // Nếu store đã xác nhận là admin, mở quyền luôn và chỉ fetch ngầm
      const currentStoreUser = useAuthStore.getState().user;
      if (checkIsAdmin(currentStoreUser)) {
        setIsAdmin(true);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const me = await fetchMe(token);
        const meUser = me?.user || me?.data || me;
        if (meUser && !cancelled) {
          useAuthStore.getState().setUser(meUser);
        }

        const validAdmin = checkIsAdmin(me);
        if (!cancelled) {
          setIsAdmin(validAdmin);
        }
      } catch (err: any) {
        if (!cancelled) {
          if (checkIsAdmin(useAuthStore.getState().user)) {
            setIsAdmin(true);
          } else {
            if (err?.response?.status === 401 || err?.response?.status === 403) {
              setIsAdmin(false);
            } else {
              setIsAdmin(true);
            }
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token) return redirectToLogin;

  // Chỉ hiện loading nếu chưa có thông tin admin từ store và đang chờ API
  if (loading && isAdmin === null) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-white/60">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        <span className="text-sm">Đang kiểm tra quyền...</span>
      </div>
    );
  }

  if (isAdmin === false) return redirectToLogin;
  return <>{children}</>;
}