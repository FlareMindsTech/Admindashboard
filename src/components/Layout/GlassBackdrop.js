import React from "react";
import { Box } from "@chakra-ui/react";

export const GLASS_SURFACE_PROPS = {
  bg: "rgba(255, 255, 255, 0.62)",
  backdropFilter: "blur(18px) saturate(160%)",
  sx: { WebkitBackdropFilter: "blur(18px) saturate(160%)" },
  border: "1px solid rgba(255, 255, 255, 0.85)",
  boxShadow: "0 8px 30px rgba(124, 58, 237, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
  borderRadius: "20px",
};

export default function GlassBackdrop() {
  return (
    <>
      <Box
        position="fixed"
        borderRadius="full"
        filter="blur(80px)"
        zIndex={0}
        pointerEvents="none"
        w="420px"
        h="420px"
        bg="rgba(168, 85, 247, 0.22)"
        top="-120px"
        right="-80px"
      />
      <Box
        position="fixed"
        borderRadius="full"
        filter="blur(80px)"
        zIndex={0}
        pointerEvents="none"
        w="380px"
        h="380px"
        bg="rgba(124, 58, 237, 0.14)"
        bottom="-140px"
        left="200px"
      />
      <Box
        position="fixed"
        borderRadius="full"
        filter="blur(80px)"
        zIndex={0}
        pointerEvents="none"
        w="260px"
        h="260px"
        bg="rgba(196, 181, 253, 0.35)"
        top="40%"
        left="-60px"
      />
    </>
  );
}
