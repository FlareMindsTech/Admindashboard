import React, { useCallback } from "react";
import { Box, Flex, Icon, Text, useToast as useChakraToast, keyframes } from "@chakra-ui/react";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimes,
  FaTimesCircle,
} from "react-icons/fa";

const progressShrink = keyframes`
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
`;

const STATUS_META = {
  success: {
    icon: FaCheckCircle,
    accent: "#10b981",
    accentEnd: "#059669",
    iconBg: "linear-gradient(135deg, rgba(16, 185, 129, 0.16), rgba(5, 150, 105, 0.08))",
    borderColor: "rgba(16, 185, 129, 0.28)",
    shadow: "rgba(16, 185, 129, 0.16)",
    badgeLabel: "Success",
  },
  error: {
    icon: FaTimesCircle,
    accent: "#ef4444",
    accentEnd: "#dc2626",
    iconBg: "linear-gradient(135deg, rgba(239, 68, 68, 0.16), rgba(220, 38, 38, 0.08))",
    borderColor: "rgba(239, 68, 68, 0.28)",
    shadow: "rgba(239, 68, 68, 0.16)",
    badgeLabel: "Action Failed",
  },
  warning: {
    icon: FaExclamationTriangle,
    accent: "#f59e0b",
    accentEnd: "#d97706",
    iconBg: "linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(217, 119, 6, 0.08))",
    borderColor: "rgba(245, 158, 11, 0.30)",
    shadow: "rgba(245, 158, 11, 0.16)",
    badgeLabel: "Notice",
  },
  info: {
    icon: FaInfoCircle,
    accent: "#7c3aed",
    accentEnd: "#5b21b6",
    iconBg: "linear-gradient(135deg, rgba(124, 58, 237, 0.16), rgba(91, 33, 182, 0.08))",
    borderColor: "rgba(124, 58, 237, 0.28)",
    shadow: "rgba(124, 58, 237, 0.18)",
    badgeLabel: "Update",
  },
};

export const useAppToast = (defaultOptions = {}) => {
  const chakraToast = useChakraToast(defaultOptions);

  const showToast = useCallback(
    (options = {}) => {
      const {
        title,
        description,
        status = "info",
        duration = 3800,
        isClosable = true,
        position = "top-right",
        render,
        ...rest
      } = options;

      if (typeof render === "function") {
        return chakraToast({
          title,
          description,
          status,
          duration,
          isClosable,
          position,
          render,
          ...rest,
        });
      }

      const meta = STATUS_META[status] || STATUS_META.info;
      const safeDuration = typeof duration === "number" && duration > 0 ? duration : 3800;

      return chakraToast({
        position,
        duration,
        isClosable,
        ...rest,
        render: ({ onClose }) => (
          <Box
            role="status"
            aria-live="polite"
            position="relative"
            minW={{ base: "290px", sm: "340px" }}
            maxW="430px"
            bg="rgba(255, 255, 255, 0.94)"
            backdropFilter="blur(20px) saturate(160%)"
            sx={{ WebkitBackdropFilter: "blur(20px) saturate(160%)" }}
            border="1px solid"
            borderColor={meta.borderColor}
            borderRadius="16px"
            boxShadow={`0 18px 42px rgba(30, 27, 58, 0.14), 0 6px 18px ${meta.shadow}, inset 0 1px 0 rgba(255, 255, 255, 0.95)`}
            overflow="hidden"
            color="#1e1b3a"
            mt={1}
          >
            {/* Left vertical gradient accent stripe */}
            <Box
              position="absolute"
              left={0}
              top={0}
              bottom={0}
              w="4px"
              bgGradient={`linear(to-b, ${meta.accent}, ${meta.accentEnd})`}
            />

            <Flex align="flex-start" gap={3} pl={4} pr={3} pt={3.5} pb={3.5}>
              {/* Tinted icon pill */}
              <Flex
                align="center"
                justify="center"
                w="36px"
                h="36px"
                borderRadius="11px"
                bg={meta.iconBg}
                border="1px solid"
                borderColor={meta.borderColor}
                flexShrink={0}
                mt="1px"
              >
                <Icon as={meta.icon} color={meta.accent} fontSize="16px" />
              </Flex>

              {/* Content */}
              <Box flex="1" minW={0} pr={1}>
                <Flex align="center" gap={2} mb={description ? 0.5 : 0}>
                  <Text
                    fontSize="sm"
                    fontWeight="700"
                    color="#1e1b3a"
                    letterSpacing="-0.01em"
                    lineHeight="1.3"
                  >
                    {title || meta.badgeLabel}
                  </Text>
                </Flex>
                {description && (
                  <Text
                    fontSize="xs"
                    color="#4a4668"
                    lineHeight="1.45"
                    fontWeight="500"
                    wordBreak="break-word"
                  >
                    {description}
                  </Text>
                )}
              </Box>

              {/* Close button */}
              {isClosable && (
                <Flex
                  as="button"
                  type="button"
                  aria-label="Close notification"
                  onClick={onClose}
                  align="center"
                  justify="center"
                  w="24px"
                  h="24px"
                  borderRadius="8px"
                  color="#6b6890"
                  bg="transparent"
                  _hover={{ bg: "rgba(30, 27, 58, 0.06)", color: "#1e1b3a" }}
                  _active={{ transform: "scale(0.92)" }}
                  transition="all 0.15s ease"
                  flexShrink={0}
                  cursor="pointer"
                >
                  <Icon as={FaTimes} fontSize="11px" />
                </Flex>
              )}
            </Flex>

            {/* Animated time-remaining progress bar */}
            {duration !== null && (
              <Box
                h="2.5px"
                w="100%"
                bg="rgba(30, 27, 58, 0.06)"
                overflow="hidden"
              >
                <Box
                  h="100%"
                  w="100%"
                  bgGradient={`linear(to-r, ${meta.accent}, ${meta.accentEnd})`}
                  transformOrigin="left center"
                  animation={`${progressShrink} ${safeDuration}ms linear forwards`}
                />
              </Box>
            )}
          </Box>
        ),
      });
    },
    [chakraToast]
  );

  showToast.close = chakraToast.close;
  showToast.closeAll = chakraToast.closeAll;
  showToast.update = chakraToast.update;
  showToast.isActive = chakraToast.isActive;

  return showToast;
};

export default useAppToast;
