// dashRoutes.js - Updated with role-based access
import React from "react";
import Dashboard from "views/Dashboard/Dashboard.js";
import Billing from "views/Dashboard/Billing.js";
import Profile from "views/Dashboard/Profile.js";
import SignIn from "views/Pages/SignIn.js";
import AdminManagement from "views/Dashboard/AdminManagement.js"; 
import UserManagement from "views/Dashboard/UserManagement.js"; 
import { MdLogout } from "react-icons/md";

import {
  HomeIcon,
  StatsIcon,
  CreditIcon,

} from "components/Icons/Icons";

import ProductManagement from "views/Dashboard/ProductManagement";
import { removeAuthStorage } from "views/utils/axiosInstance";

const ICON_COLOR = "#7c3aed";

// ✅ Added: Logout component
const Logout = () => {
  removeAuthStorage();
  const base = window.location.origin + window.location.pathname;
  window.location.replace(`${base}#/auth/signin`);
  return <div>Logging out...</div>;
};

// Get current user role
const getCurrentUserRole = () => {
  const userString = localStorage.getItem("user");
  if (userString) {
    try {
      const userData = JSON.parse(userString);
      return userData?.role?.toLowerCase() || null;
    } catch (error) {
      return null;
    }
  }
  return null;
};

const userRole = getCurrentUserRole();
const isSuperAdmin = userRole === 'super admin' || userRole === 'super admin';

var dashRoutes = [
  {
    path: "/dashboard",
    name: "Dashboard",
    rtlName: "لوحة القيادة",
    icon: <HomeIcon color={ICON_COLOR} />,
    element: <Dashboard />,
    layout: "/admin",
  },
  // Show Admin Management only for super admin
  ...(isSuperAdmin ? [{
    path: "/admin-management",
    name: "Admin Management",
    rtlName: "إدارة المسؤول",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <AdminManagement />,
    layout: "/admin",
  }] : []),
  {
    path: "/ProductManagement",
    name: "Product Management",
    rtlName: "إدارة المستخدمين",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <ProductManagement />,     
    layout: "/admin",
  },
  {
    path: "/user-management",
    name: "User Management",
    rtlName: "إدارة المستخدمين",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <UserManagement />,
    layout: "/admin",
  },
  {
    path: "/billing",
    name: "Billing",
    rtlName: "الفواتير",
    icon: <CreditIcon color={ICON_COLOR} />,
    element: <Billing />,
    layout: "/admin",
  },
  { 
    path: "/profile", 
    name: "Profile", 
    element: <Profile />, 
    layout: "/admin", 
  },
  {
    path: "/signin",
    name: "Logout",
    rtlName: "تسجيل الدخول",
    icon: <MdLogout color={ICON_COLOR} />,
    element: <SignIn />,
    layout: "/auth",
  },
  {
    path: "/logout",
    name: "Logout",
    rtlName: "تسجيل الخروج",
    icon: <MdLogout color={ICON_COLOR} />,
    element: <Logout />,
    layout: "/admin",
  },
];

export default dashRoutes;