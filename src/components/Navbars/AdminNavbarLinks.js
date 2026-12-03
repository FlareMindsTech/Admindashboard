import {
  Avatar,
  Box,
  Flex,
  Text,
} from "@chakra-ui/react";
import React from "react";
import { NavLink } from "react-router-dom";
import { FiBell } from "react-icons/fi";

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem("user") || sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function HeaderLinks() {
  const user = readStoredUser();
  const displayName =
    user?.name ||
    (user?.firstName || user?.lastName
      ? `${user?.firstName || ""} ${user?.lastName || ""}`.trim()
      : "") ||
    "—";
  const displayRole = user?.role || "—";
  const avatarInitial =
    displayName !== "—" ? displayName.charAt(0).toUpperCase() : "—";
  const avatarSrc = user?.profileImage || user?.avatar || undefined;

  return (
    <Flex align="center" gap="12px" flexShrink={0}>
      {/* Visual-only Notification Bell */}
      <Flex
        w="40px"
        h="40px"
        borderRadius="12px"
        align="center"
        justify="center"
        bg="#f5f0ff"
        color="#7c3aed"
        position="relative"
        aria-label="Notifications"
      >
        <FiBell size={18} />
        <Box
          position="absolute"
          top="9px"
          right="10px"
          w="8px"
          h="8px"
          borderRadius="full"
          bg="#f43f5e"
          border="2px solid #ffffff"
        />
      </Flex>

      {/* User Avatar + Name + Role (links to Profile) */}
      <Flex
        as={NavLink}
        to="/admin/profile"
        align="center"
        gap="10px"
        borderRadius="14px"
        py="4px"
        px="4px"
        _hover={{ bg: "rgba(245, 240, 255, 0.7)" }}
        transition="background 0.2s ease"
      >
        <Avatar
          size="sm"
          w="38px"
          h="38px"
          name={displayName !== "—" ? displayName : undefined}
          src={avatarSrc}
          bg="linear-gradient(135deg, #7c3aed, #a855f7)"
          color="#ffffff"
          fontWeight="700"
          getInitials={() => avatarInitial}
          boxShadow="0 0 0 3px #ffffff, 0 0 0 5px rgba(124, 58, 237, 0.25)"
        />
        <Box display={{ base: "none", md: "block" }} lineHeight="1.2">
          <Text fontSize="13px" fontWeight="700" color="#1e1b3a">
            {displayName}
          </Text>
          <Text
            fontSize="11px"
            color="#6b6890"
            textTransform="capitalize"
          >
            {displayRole}
          </Text>
        </Box>
      </Flex>
    </Flex>
  );
}
