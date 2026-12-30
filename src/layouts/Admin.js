// Admin.js
import {
  Portal,
  useDisclosure,
  Stack,
  Box,
  useColorMode,
} from "@chakra-ui/react";
import { Image } from "@chakra-ui/react";
import FlareLogo from "assets/img/Aadvi-logo.391cb09fed9e3ccf27bb.png";

// Layout components
import Sidebar, { SidebarResponsive } from "components/Sidebar/Sidebar.js";
import AdminNavbar from "components/Navbars/AdminNavbar.js";
import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import routes from "routes.js";
// Custom Chakra theme
import FixedPlugin from "components/FixedPlugin/FixedPlugin";
// Custom components
import MainPanel from "components/Layout/MainPanel";
import PanelContainer from "components/Layout/PanelContainer";
import PanelContent from "components/Layout/PanelContent";
import GlassBackdrop from "components/Layout/GlassBackdrop";
import Footer from "components/Footer/Footer";
import { getAdminMe, getAdminById, removeAuthStorage } from "views/utils/axiosInstance";
import { NotificationProvider } from "views/utils/NotificationContext";
import { isRouteAllowedForUser, getFirstAllowedAdminPath } from "views/utils/adminPermissions";

export default function Dashboard(props) {
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/auth/signin");
    }
  }, [navigate]);

  const { ...rest } = props;
  const [fixed, setFixed] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [currentAdminUser, setCurrentAdminUser] = useState(null);
  const { colorMode } = useColorMode();

  // Separate drawer states to prevent conflicts
  const { isOpen: isSidebarOpen, onOpen: onSidebarOpen, onClose: onSidebarClose } = useDisclosure();
  const { isOpen: isPluginOpen, onOpen: onPluginOpen, onClose: onPluginClose } = useDisclosure();

  document.documentElement.dir = "ltr";

  // Verify admin identity & role via backend /api/admins/me (with graceful 404 fallback to /api/admins/byId/:id)
  useEffect(() => {
    let active = true;
    const token =
      localStorage.getItem("adminToken") ||
      sessionStorage.getItem("adminToken") ||
      localStorage.getItem("token") ||
      sessionStorage.getItem("token");

    if (!token) {
      navigate("/auth/signin");
      return () => {
        active = false;
      };
    }

    let cachedUser = null;
    const userString = localStorage.getItem("user");
    if (userString) {
      try {
        cachedUser = JSON.parse(userString);
        const cachedRole = cachedUser?.role?.toLowerCase();
        if (cachedRole === "admin" || cachedRole === "super admin") {
          setUserRole(cachedRole);
          setCurrentAdminUser(cachedUser);
        }
      } catch {
        // ignore stale cached JSON
      }
    }

    const applyVerifiedAdmin = (profile) => {
      if (!active) return;
      const admin = profile?.admin || profile;
      const serverRole = admin?.role?.toLowerCase();
      if (!serverRole || (serverRole !== "admin" && serverRole !== "super admin")) {
        removeAuthStorage();
        navigate("/auth/signin");
        return;
      }
      setUserRole(serverRole);
      setCurrentAdminUser(admin);
      try {
        localStorage.setItem("user", JSON.stringify(admin));
      } catch {
        // ignore storage quota errors
      }
    };

    const parseTokenAdminId = (jwtStr) => {
      try {
        const parts = String(jwtStr).split(".");
        if (parts.length < 2) return null;
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));
        return payload?.id || null;
      } catch {
        return null;
      }
    };

    const cachedId = cachedUser?._id || cachedUser?.id || parseTokenAdminId(token);
    const handleVerificationError = async (err) => {
      if (!active) return;
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        removeAuthStorage();
        navigate("/auth/signin");
        return;
      }

      if (status === 404 && !cachedId) {
        // Fallback when neither /admins/me nor cached ID succeeded
      }

      if (!cachedUser?.role) {
        removeAuthStorage();
        navigate("/auth/signin");
      }
    };

    const syncAdminProfile = () => {
      const verifyPromise = cachedId
        ? getAdminById(cachedId).catch((err) => {
            if (err?.response?.status === 404) {
              return getAdminMe();
            }
            throw err;
          })
        : getAdminMe();
      verifyPromise.then(applyVerifiedAdmin).catch(handleVerificationError);
    };

    syncAdminProfile();
    const handleWindowFocus = () => syncAdminProfile();
    window.addEventListener("focus", handleWindowFocus);

    return () => {
      active = false;
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [navigate, location.pathname]);

  // Filter routes based on verified user role and module permissions
  const getFilteredRoutes = (routeList) => {
    const effectiveUser =
      currentAdminUser || (userRole ? { role: userRole } : null);
    if (!effectiveUser) return [];

    return routeList
      .filter((route) => {
        if (route.collapse) {
          return getFilteredRoutes(route.views || []).length > 0;
        }
        return isRouteAllowedForUser(effectiveUser, route);
      })
      .map((route) => {
        if (route.collapse) {
          return {
            ...route,
            views: getFilteredRoutes(route.views || []),
          };
        }
        return route;
      });
  };

  // ✅ Only include routes with layout "/admin" — skip auth routes
  const getRoutes = (routes) => {
    return routes.map((prop, key) => {
      if (prop.collapse) return getRoutes(prop.views);
      if (prop.category === "account") return getRoutes(prop.views);
      if (prop.layout === "/auth") return null;
      if (prop.layout === "/admin") {
        return <Route path={prop.path} element={prop.element} key={key} />;
      }
      return null;
    });
  };

  const getRoute = () => {
    return window.location.pathname !== "/admin/full-screen-maps";
  };

  const getActiveRoute = (routes) => {
    let activeRoute = "Default Brand Text";
    for (let i = 0; i < routes.length; i++) {
      if (routes[i].collapse) {
        let collapseActiveRoute = getActiveRoute(routes[i].views);
        if (collapseActiveRoute !== activeRoute) return collapseActiveRoute;
      } else if (routes[i].category) {
        let categoryActiveRoute = getActiveRoute(routes[i].views);
        if (categoryActiveRoute !== activeRoute) return categoryActiveRoute;
      } else if (
        window.location.href.indexOf(routes[i].layout + routes[i].path) !== -1
      ) {
        return routes[i].name;
      }
    }
    return activeRoute;
  };

  const getActiveNavbar = (routes) => {
    let activeNavbar = false;
    for (let i = 0; i < routes.length; i++) {
      if (routes[i].category) {
        let categoryActiveNavbar = getActiveNavbar(routes[i].views);
        if (categoryActiveNavbar !== activeNavbar) return categoryActiveNavbar;
      } else if (
        window.location.href.indexOf(routes[i].layout + routes[i].path) !== -1
      ) {
        if (routes[i].secondaryNavbar) return routes[i].secondaryNavbar;
      }
    }
    return activeNavbar;
  };

  const filteredRoutes = getFilteredRoutes(routes);
  const effectiveUser =
    currentAdminUser || (userRole ? { role: userRole } : null);
  const defaultAllowedPath = effectiveUser
    ? getFirstAllowedAdminPath(effectiveUser, routes)
    : "/admin/dashboard";

  return (
    <NotificationProvider>
      <Box bg="#ffffff" minH="100vh" position="relative" overflowX="hidden">
      <GlassBackdrop />

      {/* Mobile Sidebar - Show on smaller screens (<1024px) */}
      <SidebarResponsive
        logo={
          <Image
            src={FlareLogo}
            alt="Label Aadvi Logo"
            w="100%"
            h="100%"
            objectFit="contain"
          />
        }
        routes={filteredRoutes.filter(
          (r) => !(r.layout === "/auth" && r.path === "/signin") && r.name !== "Profile"
        )}
        hamburgerColor="#7c3aed"
        isOpen={isSidebarOpen}
        onOpen={onSidebarOpen}
        onClose={onSidebarClose}
      />

      {/* Desktop Sidebar - Show on larger screens (>=1024px) */}
      <Sidebar
        routes={filteredRoutes.filter(
          (r) => !(r.layout === "/auth" && r.path === "/signin")
        )}
        logo={
          <Image
            src={FlareLogo}
            alt="Label Aadvi Logo"
            w="100%"
            h="100%"
            objectFit="contain"
          />
        }
        {...rest}
      />

      <MainPanel
        ml={{ base: "0px", lg: "280px" }}
        w={{ base: "100%", lg: "calc(100% - 280px)" }}
        minH="100vh"
        display="flex"
        flexDirection="column"
        minW={0}
        position="relative"
        zIndex={1}
      >
        <AdminNavbar
          onOpen={onSidebarOpen}
          brandText={getActiveRoute(routes)}
          secondary={getActiveNavbar(routes)}
          fixed={fixed}
          {...rest}
        />
        {getRoute() ? (
          <PanelContent>
            <PanelContainer>
              <Routes>
                {getRoutes(filteredRoutes)}
                <Route
                  path="/admin"
                  element={<Navigate to={defaultAllowedPath} replace />}
                />
                {filteredRoutes.length > 0 && (
                  <Route
                    path="*"
                    element={<Navigate to={defaultAllowedPath} replace />}
                  />
                )}
              </Routes>
            </PanelContainer>
          </PanelContent>
        ) : null}
        <Footer />
        <Portal>
          <FixedPlugin
            secondary={getActiveNavbar(routes)}
            fixed={fixed}
            onOpen={onPluginOpen}
          />
        </Portal>
      </MainPanel>
    </Box>
    </NotificationProvider>
  );
}