import {
  Box,
  Flex,
  Heading,
  IconButton,
  Input,
  Text,
} from "@chakra-ui/react";
import { HamburgerIcon, SearchIcon } from "@chakra-ui/icons";
import React from "react";
import { GLASS_SURFACE_PROPS } from "components/Layout/GlassBackdrop";
import AdminNavbarLinks from "./AdminNavbarLinks";

export default function AdminNavbar(props) {
  const { brandText, secondary, fixed, onOpen } = props;
  const pageTitle =
    brandText && brandText !== "Default Brand Text" ? brandText : "Dashboard";

  return (
    <Flex
      as="header"
      position="sticky"
      top={{ base: "12px", lg: "16px" }}
      zIndex={20}
      mt={{ base: "12px", lg: "16px" }}
      mx={{ base: "12px", lg: "24px" }}
      h="64px"
      px="20px"
      align="center"
      justify="space-between"
      gap="12px"
      {...GLASS_SURFACE_PROPS}
    >
      {/* Left: Hamburger (<1024px) + Breadcrumb & Title */}
      <Flex align="center" gap="10px" minW={0}>
        <IconButton
          aria-label="Open menu"
          icon={<HamburgerIcon boxSize="18px" />}
          display={{ base: "flex", lg: "none" }}
          bg="#f5f0ff"
          color="#7c3aed"
          borderRadius="12px"
          w="38px"
          h="38px"
          minW="38px"
          _hover={{ bg: "#ede9fe" }}
          _active={{ bg: "#ddd6fe" }}
          onClick={onOpen}
        />
        <Box minW={0}>
          <Text
            display={{ base: "none", md: "block" }}
            fontSize="12px"
            color="#a29fc4"
            lineHeight="1.2"
          >
            Admin / {pageTitle}
          </Text>
          <Heading
            as="h1"
            fontSize={{ base: "18px", md: "20px" }}
            fontWeight="700"
            color="#1e1b3a"
            letterSpacing="-0.01em"
            lineHeight="1.2"
            noOfLines={1}
          >
            {pageTitle}
          </Heading>
        </Box>
      </Flex>

      {/* Center: Decorative Search Field */}
      <Flex
        display={{ base: "none", lg: "flex" }}
        flex="1"
        maxW="340px"
        align="center"
        gap="8px"
        h="40px"
        px="14px"
        borderRadius="14px"
        bg="rgba(245, 240, 255, 0.8)"
        border="1px solid rgba(124, 58, 237, 0.12)"
        color="#6b6890"
      >
        <SearchIcon boxSize="14px" color="#6b6890" />
        <Input
          variant="unstyled"
          placeholder="Search..."
          fontSize="14px"
          color="#1e1b3a"
          _placeholder={{ color: "#a29fc4" }}
        />
      </Flex>

      {/* Right: Notification Bell + User Profile */}
      <AdminNavbarLinks
        logoText={props.logoText}
        secondary={secondary}
        fixed={fixed}
      />
    </Flex>
  );
}
