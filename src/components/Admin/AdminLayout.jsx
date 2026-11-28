import { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  checkAdminAuth,
  selectIsAdminAuthenticated,
} from "../../redux/slices/adminAuthSlice";
import AdminSidebar from "./AdminSidebar";
import AdminHeader from "./AdminHeader";
import { useDarkMode } from "../../context/DarkModeContext";
import MobileNavigation from "../common/MobileNavigation";

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);
  const { darkMode, setDarkMode } = useDarkMode();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAdminAuthenticated);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!sidebarOpen) return;
    const close = (event) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [sidebarOpen]);

  useEffect(() => {
    const verifyAdminToken = async () => {
      try {
        const token = localStorage.getItem("ffb_admin_token");
        if (token && !isAuthenticated) {
          await dispatch(checkAdminAuth()).unwrap();
        }
      } catch (error) {
        console.error("Admin auth verification failed:", error);
        navigate("/admin/login");
      }
    };

    verifyAdminToken();
  }, [dispatch, isAuthenticated, navigate]);

  useEffect(() => {
    if (!darkMode) {
      setDarkMode(true);
    }
  }, [darkMode, setDarkMode]);

  // Close sidebar on mobile when screen size changes
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 1024);
      setSidebarOpen(false);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarMinimized((prev) => !prev);
    }
  };

  return (
    <div className="admin-shell dark min-h-screen bg-gray-950 text-gray-100">
      <a href="#admin-content" className="skip-link">
        Skip to content
      </a>
      <AdminSidebar
        isOpen={sidebarOpen}
        isMinimized={!isMobile && sidebarMinimized}
        toggleSidebar={toggleSidebar}
      />
      <div
        className={`transition-all duration-300 ${
          sidebarMinimized ? "lg:pl-20" : "lg:pl-60"
        } flex flex-col flex-1`}
      >
        <AdminHeader toggleSidebar={toggleSidebar} />
        <main
          id="admin-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-4 md:p-6 lg:mb-0"
        >
          <p className="admin-page-label">
            Fidelity First Brokers / Admin workspace
          </p>
          <Outlet />
        </main>
        <MobileNavigation
          admin
          onMenu={() => setSidebarOpen((open) => !open)}
        />
      </div>
    </div>
  );
};

export default AdminLayout;
