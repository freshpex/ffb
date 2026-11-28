import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  toggleSidebar,
  selectSidebarOpen,
} from "../../../redux/slices/layoutSlice";

import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";
import AccountSuspensionModal from "../../common/AccountSuspensionModal";
import MobileNavigation from "../../common/MobileNavigation";
import { fetchUserProfile } from "../../../redux/slices/userSlice";

const DashboardLayout = ({ children }) => {
  const location = useLocation();
  const dispatch = useDispatch();

  const isSidebarOpen = useSelector(selectSidebarOpen);
  useEffect(() => {
    dispatch(fetchUserProfile());
  }, [dispatch]);

  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);

  useEffect(() => {
    if (window.innerWidth < 1024) dispatch(toggleSidebar(false));
  }, [location.pathname, dispatch]);

  useEffect(() => {
    if (!isMobile || !isSidebarOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") dispatch(toggleSidebar(false));
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMobile, isSidebarOpen, dispatch]);

  // Handle responsive behavior
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Handle click outside sidebar to close it on mobile
  useEffect(() => {
    const handleClickOutside = (event) => {
      // Only apply this on mobile
      if (isMobile && isSidebarOpen) {
        // Check if click is outside sidebar
        const sidebar = document.getElementById("dashboard-sidebar");
        if (
          sidebar &&
          !sidebar.contains(event.target) &&
          !event.target.closest("[data-sidebar-toggle]")
        ) {
          dispatch(toggleSidebar(false));
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMobile, isSidebarOpen, dispatch]);

  // Toggle sidebar handler
  const handleToggleSidebar = () => {
    dispatch(toggleSidebar());
  };

  return (
    <div className="app-shell flex h-screen bg-gray-900 text-gray-100 overflow-hidden">
      <a href="#dashboard-content" className="skip-link">
        Skip to content
      </a>
      {/* Account Suspension/Inactive Modal - highest priority */}
      <AccountSuspensionModal />

      {/* Sidebar Backdrop (Mobile) */}
      {isMobile && (
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-20 lg:hidden"
              onClick={() => dispatch(toggleSidebar(false))}
            />
          )}
        </AnimatePresence>
      )}

      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <div id="dashboard-sidebar">
            <DashboardSidebar isMobile={isMobile} />
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="min-w-0 flex-grow flex flex-col h-full overflow-hidden">
        {/* Header */}
        <DashboardHeader
          isMobile={isMobile}
          onToggleSidebar={handleToggleSidebar}
          isSidebarOpen={isSidebarOpen}
        />

        {/* Main content area */}
        <main
          id="dashboard-content"
          tabIndex={-1}
          className="flex-grow overflow-auto bg-gray-900 relative"
        >
          {/* Content container */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </main>
        <MobileNavigation onMenu={handleToggleSidebar} />
      </div>
    </div>
  );
};

export default DashboardLayout;
