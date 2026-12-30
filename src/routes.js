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
  DocumentIcon,
} from "components/Icons/Icons";

import ProductManagement from "views/Dashboard/ProductManagement";
import CarouselManagement from "views/Dashboard/CarouselManagement";
import AboutManagement from "views/Dashboard/AboutManagement";
import EnquiryFaqManagement from "views/Dashboard/EnquiryFaqManagement";
import PricingSettings from "views/Dashboard/PricingSettings";
import Notifications from "views/Dashboard/Notifications";
import { FiBell } from "react-icons/fi";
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
    permissionKey: "dashboard",
  },
  {
    path: "/ProductManagement",
    name: "Product Management",
    rtlName: "إدارة المستخدمين",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <ProductManagement initialView="categories" />,
    layout: "/admin",
    permissionKey: "products",
  },
  {
    path: "/user-management",
    name: "User Management",
    rtlName: "إدارة المستخدمين",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <UserManagement />,
    layout: "/admin",
    permissionKey: "users",
  },
  // Show Admin Management only for super admin
  {
    path: "/admin-management",
    name: "Admin Management",
    rtlName: "إدارة المسؤول",
    icon: <StatsIcon color={ICON_COLOR} />,
    element: <AdminManagement />,
    layout: "/admin",
    superAdminOnly: true,
  },
  {
    path: "/carousel-management",
    name: "Carousel Management",
    rtlName: "إدارة العروض",
    icon: <DocumentIcon color={ICON_COLOR} />,
    element: <CarouselManagement />,
    layout: "/admin",
    permissionKey: "carousel",
  },
  {
    path: "/coupons",
    name: "Coupons & Offers",
    rtlName: "الكوبونات والعروض",
    icon: <CreditIcon color={ICON_COLOR} />,
    element: <ProductManagement initialView="offers" />,
    layout: "/admin",
    permissionKey: "coupons",
  },
  {
    path: "/pricing-settings",
    name: "Shipping & Tax",
    rtlName: "الشحن والضرائب",
    icon: <CreditIcon color={ICON_COLOR} />,
    element: <PricingSettings />,
    layout: "/admin",
    permissionKey: ["pricing", "tax_rules"],
  },
  {
    path: "/tax-rules",
    name: "Shipping & Tax",
    rtlName: "الشحن والضرائب",
    element: <PricingSettings initialTab="rules" />,
    layout: "/admin",
    permissionKey: "tax_rules",
  },
  {
    path: "/about-management",
    name: "About",
    rtlName: "معلومات عنا",
    icon: <DocumentIcon color={ICON_COLOR} />,
    element: <AboutManagement />,
    layout: "/admin",
    permissionKey: "about",
  },
  {
    path: "/inquiries",
    name: "Enquiry & FAQs",
    rtlName: "الاستفسارات والأسئلة الشائعة",
    icon: <DocumentIcon color={ICON_COLOR} />,
    element: <EnquiryFaqManagement initialTab="enquiry" />,
    layout: "/admin",
    permissionKey: ["inquiries", "faqs"],
  },
  {
    path: "/faq-management",
    name: "Enquiry & FAQs",
    rtlName: "الاستفسارات والأسئلة الشائعة",
    element: <EnquiryFaqManagement initialTab="faqs" />,
    layout: "/admin",
    permissionKey: "faqs",
  },
  {
    path: "/billing",
    name: "Billing",
    rtlName: "الفواتير",
    icon: <CreditIcon color={ICON_COLOR} />,
    element: <Billing />,
    layout: "/admin",
    permissionKey: "billing",
  },
  {
    path: "/notifications",
    name: "Notifications",
    rtlName: "الإشعارات",
    icon: <FiBell color={ICON_COLOR} />,
    element: <Notifications />,
    layout: "/admin",
  },
  {
    path: "/notification-settings",
    name: "Notification Settings",
    element: <Notifications initialTab="settings" />,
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