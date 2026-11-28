import { useEffect, Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/common/Footer";
import PageLoader from "../components/common/PageLoader";
import { useAuthStore } from "../store/authStore";
import { fetchMe } from "../services/meApi";

export default function DashboardLayout() {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);
  const location = useLocation();

  useEffect(() => {
    if (token) {
      fetchMe(token)
        .then((res) => {
          if (res?.data) {
            setUser(res.data);
          } else if (res && typeof res === "object") {
            setUser(res as any);
          }
        })
        .catch(() => {});
    }
  }, [token, setUser]);

  const isFullScreen = location.pathname === "/web-design";
  const isAiBuilder = location.pathname === "/ai-builder";

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-white">
      <Header />

      {isAiBuilder ? (
        <main className="flex-1 w-full pt-16 relative overflow-hidden">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      ) : isFullScreen ? (
        <>
          <main className="flex-1 w-full h-full relative">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>
          <Footer />
        </>
      ) : (
        <>
          <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </main>
          <Footer />
        </>
      )}
    </div>
  );
}