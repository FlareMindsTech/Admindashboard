import React from "react";
import {
  Badge,
  Box,
  Button,
  Divider,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerOverlay,
  Flex,
  Icon,
  IconButton,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverFooter,
  PopoverHeader,
  PopoverTrigger,
  Spinner,
  Text,
  useBreakpointValue,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiBell, FiCheck, FiSettings } from "react-icons/fi";
import { useNotifications } from "views/utils/NotificationContext";
import {
  PRIORITY_STYLE,
  formatRelativeTime,
  getNotificationVisual,
  resolveNotificationRoute,
} from "views/utils/notificationRouting";
import useAppToast from "components/Toast/AppToast";

function NotificationRow({ item, onSelect }) {
  const { Icon: CatIcon, iconBg, iconColor } = getNotificationVisual(item);
  const priorityInfo = PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.NORMAL;
  const isUnread = !item.isRead;
  const showPriorityBadge = item.priority === "HIGH" || item.priority === "CRITICAL";

  return (
    <Flex
      as="button"
      type="button"
      w="100%"
      textAlign="left"
      align="flex-start"
      gap="12px"
      px="16px"
      py="12px"
      minH="60px"
      bg={isUnread ? "rgba(245, 240, 255, 0.72)" : "#ffffff"}
      borderBottom="1px solid rgba(124, 58, 237, 0.1)"
      _hover={{ bg: "#ede9fe" }}
      _active={{ bg: "#ddd6fe" }}
      transition="background 0.16s ease"
      onClick={() => onSelect(item)}
    >
      <Flex
        w="36px"
        h="36px"
        borderRadius="10px"
        bg={iconBg}
        color={iconColor}
        border="1px solid rgba(124, 58, 237, 0.12)"
        align="center"
        justify="center"
        flexShrink={0}
        mt="2px"
      >
        <Icon as={CatIcon} boxSize="16px" />
      </Flex>

      <Box flex="1" minW={0}>
        <Flex align="center" justify="space-between" gap="8px" mb="2px">
          <Flex align="center" gap="6px" minW={0}>
            {isUnread && (
              <Box
                w="7px"
                h="7px"
                borderRadius="full"
                bg="#7c3aed"
                flexShrink={0}
                aria-label="Unread"
              />
            )}
            <Text
              fontSize="13px"
              fontWeight={isUnread ? "700" : "500"}
              color="#1e1b3a"
              noOfLines={1}
            >
              {item.title}
            </Text>
          </Flex>
          {showPriorityBadge && (
            <Badge
              fontSize="9px"
              px="6px"
              py="1px"
              borderRadius="full"
              bg={priorityInfo.bg}
              color={priorityInfo.color}
              border="1px solid"
              borderColor={priorityInfo.border}
              textTransform="uppercase"
              flexShrink={0}
            >
              {priorityInfo.label}
            </Badge>
          )}
        </Flex>

        <Text
          fontSize="12px"
          color="#524a6e"
          lineHeight="1.4"
          noOfLines={2}
          wordBreak="break-word"
        >
          {item.message}
        </Text>

        <Text fontSize="11px" color="#a29fc4" mt="4px" fontWeight="500">
          {formatRelativeTime(item.createdAt)}
        </Text>
      </Box>
    </Flex>
  );
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const toast = useAppToast();
  const { isOpen, onOpen, onClose, onToggle } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });

  const {
    notifications,
    unreadCount,
    loading,
    refreshRecent,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const handleOpen = () => {
    refreshRecent();
    onOpen();
  };

  const handleToggle = () => {
    if (!isOpen) refreshRecent();
    onToggle();
  };

  const handleItemClick = async (item) => {
    onClose();
    if (!item.isRead) {
      await markAsRead(item);
    }
    const targetRoute = resolveNotificationRoute(item);
    navigate(targetRoute);
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead("all");
    } catch (err) {
      toast({
        title: "Could not mark all as read",
        description: err?.message,
        status: "error",
        duration: 3000,
      });
    }
  };

  const handleViewAll = () => {
    onClose();
    navigate("/admin/notifications");
  };

  const handleOpenSettings = () => {
    onClose();
    navigate("/admin/notifications?tab=settings");
  };

  const bellButton = (
    <Box position="relative" display="inline-flex">
      <IconButton
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        icon={<FiBell size={18} />}
        w="40px"
        h="40px"
        minW="40px"
        borderRadius="12px"
        bg={isOpen ? "#ede9fe" : "#f5f0ff"}
        color="#7c3aed"
        _hover={{ bg: "#ede9fe" }}
        _active={{ bg: "#ddd6fe" }}
        onClick={isMobile ? handleOpen : handleToggle}
      />
      {unreadCount > 0 && (
        <Flex
          position="absolute"
          top="-4px"
          right="-4px"
          minW="18px"
          h="18px"
          px="5px"
          borderRadius="full"
          bg="#7c3aed"
          color="#ffffff"
          fontSize="10px"
          fontWeight="700"
          align="center"
          justify="center"
          border="2px solid #ffffff"
          boxShadow="0 2px 6px rgba(124, 58, 237, 0.4)"
          pointerEvents="none"
          data-testid="notification-unread-badge"
        >
          {unreadCount > 99 ? "99+" : unreadCount}
        </Flex>
      )}
    </Box>
  );

  const listContent =
    loading && notifications.length === 0 ? (
      <Flex py="36px" justify="center" align="center" gap="10px">
        <Spinner size="sm" color="#7c3aed" />
        <Text fontSize="13px" color="#6b6890">
          Loading notifications...
        </Text>
      </Flex>
    ) : notifications.length === 0 ? (
      <Flex
        direction="column"
        align="center"
        justify="center"
        py="36px"
        px="20px"
        textAlign="center"
        bg="#ffffff"
      >
        <Flex
          w="44px"
          h="44px"
          borderRadius="full"
          bg="#f5f0ff"
          color="#7c3aed"
          border="1px solid rgba(124, 58, 237, 0.2)"
          align="center"
          justify="center"
          mb="10px"
        >
          <FiBell size={18} />
        </Flex>
        <Text fontSize="13px" fontWeight="600" color="#1e1b3a">
          You’re all caught up
        </Text>
        <Text fontSize="12px" color="#6b6890" mt="2px">
          New orders, stock alerts, and payment updates will appear here.
        </Text>
      </Flex>
    ) : (
      <VStack spacing={0} align="stretch">
        {notifications.map((item) => (
          <NotificationRow key={item._id} item={item} onSelect={handleItemClick} />
        ))}
      </VStack>
    );

  if (isMobile) {
    return (
      <>
        {bellButton}
        <Drawer isOpen={isOpen} placement="right" onClose={onClose} size={{ base: "full", sm: "sm" }}>
          <DrawerOverlay bg="rgba(30, 27, 58, 0.35)" backdropFilter="blur(4px)" />
          <DrawerContent bg="#ffffff" maxW="100vw" overflowX="hidden">
            <DrawerHeader
              px="16px"
              py="14px"
              borderBottom="1px solid rgba(124, 58, 237, 0.14)"
              bg="rgba(245, 240, 255, 0.75)"
            >
              <Flex align="center" justify="space-between" pr="28px" gap="8px">
                <Flex align="center" gap="8px">
                  <Text fontSize="16px" fontWeight="700" color="#1e1b3a">
                    Notifications
                  </Text>
                  {unreadCount > 0 && (
                    <Badge
                      borderRadius="full"
                      px="7px"
                      py="1px"
                      fontSize="11px"
                      bg="#7c3aed"
                      color="#ffffff"
                    >
                      {unreadCount}
                    </Badge>
                  )}
                </Flex>
                <Flex align="center" gap="6px">
                  <Button
                    size="xs"
                    variant="ghost"
                    leftIcon={<FiCheck size={12} />}
                    color="#7c3aed"
                    isDisabled={unreadCount === 0}
                    onClick={handleMarkAllRead}
                  >
                    Mark all as read
                  </Button>
                  <IconButton
                    size="xs"
                    variant="ghost"
                    aria-label="Notification settings"
                    icon={<FiSettings size={14} />}
                    color="#6b6890"
                    onClick={handleOpenSettings}
                  />
                </Flex>
              </Flex>
              <DrawerCloseButton top="14px" right="12px" />
            </DrawerHeader>

            <DrawerBody p={0} overflowY="auto">
              {listContent}
            </DrawerBody>

            <DrawerFooter
              px="16px"
              py="12px"
              borderTop="1px solid rgba(124, 58, 237, 0.14)"
              bg="rgba(245, 240, 255, 0.75)"
            >
              <Button
                w="100%"
                size="sm"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                color="#ffffff"
                rightIcon={<FiArrowRight />}
                _hover={{ opacity: 0.92 }}
                onClick={handleViewAll}
              >
                View All Notifications
              </Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  return (
    <Popover isOpen={isOpen} onClose={onClose} placement="bottom-end" isLazy>
      <PopoverTrigger>{bellButton}</PopoverTrigger>
      <PopoverContent
        w="390px"
        maxW="calc(100vw - 24px)"
        bg="rgba(255, 255, 255, 0.96)"
        backdropFilter="blur(18px) saturate(160%)"
        border="1px solid rgba(124, 58, 237, 0.18)"
        borderRadius="18px"
        boxShadow="0 18px 42px rgba(124, 58, 237, 0.16)"
        overflow="hidden"
        zIndex={1500}
      >
        <PopoverHeader
          px="16px"
          py="12px"
          bg="rgba(245, 240, 255, 0.85)"
          borderBottom="1px solid rgba(124, 58, 237, 0.14)"
        >
          <Flex align="center" justify="space-between" gap="8px">
            <Flex align="center" gap="8px">
              <Text fontSize="14px" fontWeight="700" color="#1e1b3a">
                Notifications
              </Text>
              {unreadCount > 0 && (
                <Badge
                  borderRadius="full"
                  px="7px"
                  py="1px"
                  fontSize="10px"
                  bg="#7c3aed"
                  color="#ffffff"
                >
                  {unreadCount} unread
                </Badge>
              )}
            </Flex>
            <Flex align="center" gap="4px">
              <Button
                size="xs"
                variant="ghost"
                color="#7c3aed"
                _hover={{ bg: "#ede9fe" }}
                isDisabled={unreadCount === 0}
                onClick={handleMarkAllRead}
              >
                Mark all as read
              </Button>
              <IconButton
                size="xs"
                variant="ghost"
                aria-label="Notification settings"
                icon={<FiSettings size={14} />}
                color="#6b6890"
                _hover={{ bg: "#ede9fe", color: "#5b21b6" }}
                onClick={handleOpenSettings}
              />
            </Flex>
          </Flex>
        </PopoverHeader>

        <PopoverBody p={0} maxH="410px" overflowY="auto">
          {listContent}
        </PopoverBody>

        <Divider borderColor="rgba(124, 58, 237, 0.14)" />
        <PopoverFooter px="14px" py="10px" bg="rgba(245, 240, 255, 0.75)" border="none">
          <Button
            w="100%"
            size="sm"
            variant="ghost"
            color="#7c3aed"
            fontWeight="600"
            rightIcon={<FiArrowRight />}
            _hover={{ bg: "#ede9fe", color: "#5b21b6" }}
            onClick={handleViewAll}
          >
            View All Notifications
          </Button>
        </PopoverFooter>
      </PopoverContent>
    </Popover>
  );
}
