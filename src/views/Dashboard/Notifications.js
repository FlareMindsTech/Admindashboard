import React, { useCallback, useEffect, useState } from "react";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Divider,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Switch,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiLock,
  FiSettings,
  FiTrash2,
  FiVolume2,
} from "react-icons/fi";
import { GLASS_SURFACE_PROPS } from "components/Layout/GlassBackdrop";
import useAppToast from "components/Toast/AppToast";
import { getAdminNotifications } from "views/utils/axiosInstance";
import { useNotifications } from "views/utils/NotificationContext";
import {
  PRIORITY_STYLE,
  formatRelativeTime,
  getNotificationVisual,
  resolveNotificationRoute,
} from "views/utils/notificationRouting";

const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "orders", label: "Orders" },
  { key: "payments", label: "Payments" },
  { key: "products", label: "Products" },
  { key: "shipping", label: "Shipping" },
  { key: "customers", label: "Customers" },
  { key: "coupons", label: "Coupons" },
  { key: "system", label: "System" },
];

const PREFERENCE_CATEGORIES = [
  { key: "newOrders", label: "New Orders & Status Changes", description: "Alerts when orders are placed, confirmed, shipped, delivered, or cancelled." },
  { key: "paymentFailures", label: "Payment Failures & Pending", description: "Failed transactions, gateway issues, and pending captures." },
  { key: "refunds", label: "Refunds", description: "Refund initiated, completed, and failure alerts." },
  { key: "lowStock", label: "Low Stock", description: "Variant inventory reaches or drops below your configured low-stock threshold." },
  { key: "outOfStock", label: "Out of Stock", description: "Product variants reaching zero available units." },
  { key: "shippingErrors", label: "Shipping Errors & Fallback", description: "Shiprocket calculation failures, sync issues, and fallback shipping." },
  { key: "customerRegistration", label: "Customer Registration", description: "New customer accounts registered on the storefront." },
  { key: "systemAlerts", label: "Critical System & Security Alerts", description: "Required security, gateway, and courier system alerts (always enabled).", locked: true },
];

export default function Notifications({ initialTab = "feed" } = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useAppToast();

  const {
    unreadCount,
    preferences,
    refreshRecent,
    refreshPreferences,
    markAsRead,
    markAllAsRead,
    removeNotification,
    updatePreferences,
    playSoundChime,
  } = useNotifications();

  const queryTab = new URLSearchParams(location.search).get("tab");
  const [activeView, setActiveView] = useState(
    queryTab === "settings" || initialTab === "settings" ? "settings" : "feed"
  );

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("tab");
    if (q === "settings") setActiveView("settings");
    else if (q === "feed") setActiveView("feed");
    else if (initialTab === "settings") setActiveView("settings");
  }, [location.search, initialTab]);

  const [activeFilter, setActiveFilter] = useState("all");
  const [feedItems, setFeedItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [draftPrefs, setDraftPrefs] = useState({
    soundEnabled: Boolean(preferences?.soundEnabled),
    categories: { ...(preferences?.categories || {}) },
    lowStockThreshold: String(preferences?.lowStockThreshold ?? 5),
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    setDraftPrefs({
      soundEnabled: Boolean(preferences?.soundEnabled),
      categories: { ...(preferences?.categories || {}) },
      lowStockThreshold: String(preferences?.lowStockThreshold ?? 5),
    });
  }, [preferences]);

  const loadFeed = useCallback(
    async ({ targetPage = 1, append = false, filter = activeFilter } = {}) => {
      if (append) setLoadingMore(true);
      else setLoadingFeed(true);
      try {
        const res = await getAdminNotifications({
          page: targetPage,
          limit: 15,
          filter,
        });
        const rows = Array.isArray(res?.notifications) ? res.notifications : [];
        setFeedItems((prev) => (append ? [...prev, ...rows] : rows));
        setPage(Number(res?.page || targetPage));
        setHasMore(Boolean(res?.hasMore));
        setTotal(Number(res?.total || rows.length));
      } catch (err) {
        toast({
          title: "Failed to load notifications",
          description: err?.message,
          status: "error",
          duration: 3000,
        });
      } finally {
        setLoadingFeed(false);
        setLoadingMore(false);
      }
    },
    [activeFilter, toast]
  );

  useEffect(() => {
    if (activeView === "feed") {
      loadFeed({ targetPage: 1, append: false, filter: activeFilter });
    } else {
      refreshPreferences();
    }
  }, [activeView, activeFilter, loadFeed, refreshPreferences]);

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      setFeedItems((prev) =>
        prev.map((row) =>
          String(row._id) === String(item._id)
            ? { ...row, isRead: true, readAt: new Date().toISOString() }
            : row
        )
      );
      await markAsRead(item);
    }
    navigate(resolveNotificationRoute(item));
  };

  const handleMarkOneRead = async (e, item) => {
    e.stopPropagation();
    if (item.isRead) return;
    setFeedItems((prev) =>
      prev.map((row) =>
        String(row._id) === String(item._id)
          ? { ...row, isRead: true, readAt: new Date().toISOString() }
          : row
      )
    );
    await markAsRead(item);
  };

  const handleDelete = async (e, item) => {
    e.stopPropagation();
    try {
      await removeNotification(item._id);
      setFeedItems((prev) => prev.filter((row) => String(row._id) !== String(item._id)));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err?.message,
        status: "error",
        duration: 3000,
      });
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllAsRead(activeFilter === "unread" ? "all" : activeFilter);
      await loadFeed({ targetPage: 1, append: false, filter: activeFilter });
      refreshRecent();
      toast({
        title: "All notifications marked as read",
        status: "success",
        duration: 2000,
      });
    } catch (err) {
      toast({
        title: "Error",
        description: err?.message,
        status: "error",
        duration: 3000,
      });
    }
  };

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const payload = {
        soundEnabled: Boolean(draftPrefs.soundEnabled),
        categories: {
          ...draftPrefs.categories,
          systemAlerts: true,
        },
      };
      if (preferences?.canEditThreshold) {
        const parsed = Number(draftPrefs.lowStockThreshold);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
          toast({
            title: "Invalid low-stock threshold",
            description: "Please enter a whole number between 1 and 100.",
            status: "warning",
            duration: 3500,
          });
          setSavingPrefs(false);
          return;
        }
        payload.lowStockThreshold = parsed;
      }
      await updatePreferences(payload);
      toast({
        title: "Notification settings saved",
        status: "success",
        duration: 2500,
      });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err?.message,
        status: "error",
        duration: 3500,
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <Box pt={{ base: "16px", md: "20px" }} px={{ base: "4px", md: "8px" }} maxW="100%" overflowX="hidden">
      <Box {...GLASS_SURFACE_PROPS} overflow="hidden">
        {/* Card Header */}
        <Box
          px={{ base: "16px", md: "24px" }}
          py="18px"
          borderBottom="1px solid rgba(124, 58, 237, 0.12)"
          bg="rgba(255, 255, 255, 0.55)"
        >
          <Flex
            direction={{ base: "column", md: "row" }}
            align={{ base: "flex-start", md: "center" }}
            justify="space-between"
            gap="14px"
          >
            <Flex align="center" gap="12px">
              <Flex
                w="42px"
                h="42px"
                borderRadius="12px"
                bg="#f5f0ff"
                border="1px solid rgba(124, 58, 237, 0.18)"
                color="#7c3aed"
                align="center"
                justify="center"
                flexShrink={0}
              >
                <FiBell size={19} />
              </Flex>
              <Box>
                <Flex align="center" gap="8px" flexWrap="wrap">
                  <Heading size="md" color="#1e1b3a">
                    Notification Center
                  </Heading>
                  {unreadCount > 0 && (
                    <Badge borderRadius="full" px="8px" py="2px" bg="#7c3aed" color="#ffffff" fontSize="11px">
                      {unreadCount} unread
                    </Badge>
                  )}
                </Flex>
                <Text fontSize="13px" color="#6b6890">
                  Real-time operational alerts for orders, payments, inventory, shipping, and system events.
                </Text>
              </Box>
            </Flex>

            <HStack spacing="8px" flexWrap="wrap">
              <Button
                size="sm"
                borderRadius="12px"
                bg={activeView === "feed" ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#ffffff"}
                color={activeView === "feed" ? "#ffffff" : "#5b21b6"}
                border="1px solid"
                borderColor={activeView === "feed" ? "transparent" : "rgba(124, 58, 237, 0.25)"}
                boxShadow={activeView === "feed" ? "0 6px 16px rgba(124, 58, 237, 0.28)" : "none"}
                _hover={
                  activeView === "feed"
                    ? { opacity: 0.94 }
                    : { bg: "#f5f0ff" }
                }
                onClick={() => setActiveView("feed")}
              >
                Activity Feed
              </Button>
              <Button
                size="sm"
                borderRadius="12px"
                leftIcon={<FiSettings size={14} />}
                bg={activeView === "settings" ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#ffffff"}
                color={activeView === "settings" ? "#ffffff" : "#1e1b3a"}
                border="1px solid"
                borderColor={activeView === "settings" ? "transparent" : "rgba(124, 58, 237, 0.2)"}
                boxShadow={activeView === "settings" ? "0 6px 16px rgba(124, 58, 237, 0.28)" : "none"}
                _hover={
                  activeView === "settings"
                    ? { opacity: 0.94 }
                    : { bg: "#f5f0ff", color: "#5b21b6" }
                }
                onClick={() => setActiveView("settings")}
              >
                Notification Settings
              </Button>
              {activeView === "feed" && (
                <Button
                  size="sm"
                  borderRadius="12px"
                  variant="outline"
                  leftIcon={<FiCheck size={14} />}
                  bg="#ffffff"
                  borderColor="rgba(124, 58, 237, 0.25)"
                  color="#7c3aed"
                  _hover={{ bg: "#f5f0ff" }}
                  isDisabled={unreadCount === 0}
                  onClick={handleMarkAll}
                >
                  Mark all as read
                </Button>
              )}
            </HStack>
          </Flex>
        </Box>

        {/* Card Body */}
        <Box p={{ base: "16px", md: "24px" }}>
          {activeView === "feed" ? (
            <Box>
              {/* Filter Pills */}
              <Flex gap="8px" flexWrap="wrap" mb="18px">
                {FILTER_TABS.map((tab) => {
                  const isActive = activeFilter === tab.key;
                  return (
                    <Button
                      key={tab.key}
                      size="xs"
                      px="14px"
                      h="32px"
                      borderRadius="full"
                      fontWeight="600"
                      bg={isActive ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#f5f0ff"}
                      color={isActive ? "#ffffff" : "#5b21b6"}
                      border="1px solid"
                      borderColor={isActive ? "transparent" : "rgba(124, 58, 237, 0.16)"}
                      boxShadow={isActive ? "0 4px 12px rgba(124, 58, 237, 0.28)" : "none"}
                      _hover={isActive ? { opacity: 0.94 } : { bg: "#ede9fe" }}
                      onClick={() => setActiveFilter(tab.key)}
                    >
                      {tab.label}
                    </Button>
                  );
                })}
              </Flex>

              {/* Feed List */}
              {loadingFeed ? (
                <Flex py="48px" justify="center" align="center" gap="10px">
                  <Spinner color="#7c3aed" />
                  <Text fontSize="14px" color="#6b6890">
                    Loading notifications...
                  </Text>
                </Flex>
              ) : feedItems.length === 0 ? (
                <Flex
                  direction="column"
                  align="center"
                  justify="center"
                  py="48px"
                  px="20px"
                  borderRadius="16px"
                  bg="rgba(245, 240, 255, 0.55)"
                  border="1px dashed rgba(124, 58, 237, 0.28)"
                  textAlign="center"
                >
                  <Icon as={FiCheckCircle} boxSize="28px" color="#7c3aed" mb="8px" />
                  <Text fontSize="15px" fontWeight="600" color="#1e1b3a">
                    No notifications in this view
                  </Text>
                  <Text fontSize="13px" color="#6b6890" mt="4px">
                    Try another filter or check back when new store activity happens.
                  </Text>
                </Flex>
              ) : (
                <VStack spacing="10px" align="stretch">
                  {feedItems.map((item) => {
                    const { Icon: CatIcon, iconBg, iconColor, badgeText } = getNotificationVisual(item);
                    const priorityInfo = PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.NORMAL;
                    const isUnread = !item.isRead;
                    return (
                      <Flex
                        key={item._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleNotificationClick(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleNotificationClick(item);
                          }
                        }}
                        direction={{ base: "column", sm: "row" }}
                        align={{ base: "stretch", sm: "center" }}
                        justify="space-between"
                        gap="12px"
                        p={{ base: "14px", md: "16px" }}
                        borderRadius="16px"
                        bg={isUnread ? "rgba(245, 240, 255, 0.72)" : "rgba(255, 255, 255, 0.9)"}
                        border="1px solid"
                        borderColor={isUnread ? "rgba(124, 58, 237, 0.28)" : "rgba(124, 58, 237, 0.12)"}
                        boxShadow={isUnread ? "0 4px 14px rgba(124, 58, 237, 0.08)" : "none"}
                        _hover={{ bg: "#f5f0ff", borderColor: "rgba(124, 58, 237, 0.35)" }}
                        transition="all 0.18s ease"
                        cursor="pointer"
                      >
                        <Flex align="flex-start" gap="12px" flex="1" minW={0}>
                          <Flex
                            w="40px"
                            h="40px"
                            borderRadius="12px"
                            bg={iconBg}
                            color={iconColor}
                            border="1px solid rgba(124, 58, 237, 0.14)"
                            align="center"
                            justify="center"
                            flexShrink={0}
                          >
                            <Icon as={CatIcon} boxSize="17px" />
                          </Flex>
                          <Box flex="1" minW={0}>
                            <Flex align="center" gap="8px" flexWrap="wrap" mb="4px">
                              {isUnread && (
                                <Box w="8px" h="8px" borderRadius="full" bg="#7c3aed" flexShrink={0} />
                              )}
                              <Text fontSize="14px" fontWeight={isUnread ? "700" : "500"} color="#1e1b3a">
                                {item.title}
                              </Text>
                              <Badge
                                fontSize="10px"
                                px="8px"
                                py="1px"
                                borderRadius="full"
                                bg="#ffffff"
                                color="#5b21b6"
                                border="1px solid rgba(124, 58, 237, 0.2)"
                              >
                                {badgeText}
                              </Badge>
                              {(item.priority === "HIGH" || item.priority === "CRITICAL") && (
                                <Badge
                                  fontSize="10px"
                                  px="8px"
                                  py="1px"
                                  borderRadius="full"
                                  bg={priorityInfo.bg}
                                  color={priorityInfo.color}
                                  border="1px solid"
                                  borderColor={priorityInfo.border}
                                >
                                  {priorityInfo.label}
                                </Badge>
                              )}
                            </Flex>
                            <Text fontSize="13px" color="#4a4468" lineHeight="1.5" wordBreak="break-word">
                              {item.message}
                            </Text>
                            <Text fontSize="11px" color="#a29fc4" mt="6px">
                              {formatRelativeTime(item.createdAt)} ·{" "}
                              {new Date(item.createdAt).toLocaleString("en-IN")}
                            </Text>
                          </Box>
                        </Flex>

                        <HStack spacing="6px" justify="flex-end" flexShrink={0}>
                          {isUnread && (
                            <IconButton
                              size="sm"
                              variant="ghost"
                              aria-label="Mark notification as read"
                              title="Mark as read"
                              icon={<FiCheck size={15} />}
                              color="#7c3aed"
                              _hover={{ bg: "#ede9fe" }}
                              onClick={(e) => handleMarkOneRead(e, item)}
                            />
                          )}
                          <IconButton
                            size="sm"
                            variant="ghost"
                            aria-label="Delete notification"
                            title="Delete"
                            icon={<FiTrash2 size={15} />}
                            color="#6b6890"
                            _hover={{ color: "#e11d48", bg: "#fef2f2" }}
                            onClick={(e) => handleDelete(e, item)}
                          />
                        </HStack>
                      </Flex>
                    );
                  })}
                </VStack>
              )}

              {/* Bounded Pagination / Load More */}
              {feedItems.length > 0 && (
                <Flex
                  justify="space-between"
                  align="center"
                  mt="18px"
                  pt="14px"
                  borderTop="1px solid rgba(124, 58, 237, 0.14)"
                  flexWrap="wrap"
                  gap="10px"
                >
                  <Text fontSize="12px" color="#6b6890">
                    Showing {feedItems.length} of {total} notifications
                  </Text>
                  {hasMore && (
                    <Button
                      size="sm"
                      variant="outline"
                      borderRadius="12px"
                      borderColor="rgba(124, 58, 237, 0.35)"
                      color="#7c3aed"
                      _hover={{ bg: "#f5f0ff" }}
                      isLoading={loadingMore}
                      onClick={() => loadFeed({ targetPage: page + 1, append: true, filter: activeFilter })}
                    >
                      Load More Notifications
                    </Button>
                  )}
                </Flex>
              )}
            </Box>
          ) : (
            /* Settings View */
            <Box as="form" onSubmit={handleSavePrefs} maxW="820px">
              <Heading size="sm" color="#1e1b3a" mb="6px">
                Settings → Notifications
              </Heading>
              <Text fontSize="13px" color="#6b6890" mb="20px">
                Control which operational alerts appear in your Notification Center and whether real-time chimes play.
              </Text>

              {/* Sound Setting */}
              <Flex
                p="16px"
                borderRadius="14px"
                bg="rgba(245, 240, 255, 0.65)"
                border="1px solid rgba(124, 58, 237, 0.18)"
                align={{ base: "flex-start", sm: "center" }}
                justify="space-between"
                direction={{ base: "column", sm: "row" }}
                gap="12px"
                mb="20px"
              >
                <Flex align="center" gap="12px">
                  <Flex
                    w="38px"
                    h="38px"
                    borderRadius="10px"
                    bg="#ffffff"
                    border="1px solid rgba(124, 58, 237, 0.18)"
                    color="#7c3aed"
                    align="center"
                    justify="center"
                  >
                    <FiVolume2 size={18} />
                  </Flex>
                  <Box>
                    <Text fontSize="14px" fontWeight="600" color="#1e1b3a">
                      Notification Sound
                    </Text>
                    <Text fontSize="12px" color="#6b6890">
                      Off by default. Plays a subtle chime on new incoming alerts after browser interaction.
                    </Text>
                  </Box>
                </Flex>
                <HStack spacing="10px">
                  <Button
                    size="xs"
                    variant="outline"
                    bg="#ffffff"
                    borderColor="rgba(124, 58, 237, 0.25)"
                    color="#5b21b6"
                    _hover={{ bg: "#ede9fe" }}
                    onClick={playSoundChime}
                  >
                    Test Sound
                  </Button>
                  <Switch
                    colorScheme="purple"
                    isChecked={Boolean(draftPrefs.soundEnabled)}
                    onChange={(e) =>
                      setDraftPrefs((prev) => ({ ...prev, soundEnabled: e.target.checked }))
                    }
                  />
                </HStack>
              </Flex>

              {/* Category Toggles */}
              <Text fontSize="13px" fontWeight="700" color="#1e1b3a" mb="12px">
                Alert Categories
              </Text>
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing="12px" mb="20px">
                {PREFERENCE_CATEGORIES.map((cat) => {
                  const checked = cat.locked ? true : draftPrefs.categories?.[cat.key] !== false;
                  return (
                    <Box
                      key={cat.key}
                      p="14px"
                      borderRadius="14px"
                      bg={cat.locked ? "rgba(245, 240, 255, 0.55)" : "rgba(255, 255, 255, 0.9)"}
                      border="1px solid rgba(124, 58, 237, 0.14)"
                    >
                      <Flex align="flex-start" justify="space-between" gap="10px">
                        <Checkbox
                          isChecked={checked}
                          isDisabled={Boolean(cat.locked)}
                          colorScheme="purple"
                          onChange={(e) =>
                            setDraftPrefs((prev) => ({
                              ...prev,
                              categories: {
                                ...prev.categories,
                                [cat.key]: e.target.checked,
                              },
                            }))
                          }
                        >
                          <Text fontSize="13px" fontWeight="600" color="#1e1b3a">
                            {cat.label}
                          </Text>
                        </Checkbox>
                        {cat.locked && (
                          <Badge
                            fontSize="9px"
                            colorScheme="purple"
                            display="inline-flex"
                            alignItems="center"
                            gap="3px"
                          >
                            <FiLock size={9} /> Required
                          </Badge>
                        )}
                      </Flex>
                      <Text fontSize="12px" color="#6b6890" mt="6px" pl="24px">
                        {cat.description}
                      </Text>
                    </Box>
                  );
                })}
              </SimpleGrid>

              {/* Low Stock Threshold */}
              {preferences?.canEditThreshold && (
                <FormControl maxW="300px" mb="20px">
                  <FormLabel fontSize="13px" fontWeight="600" color="#1e1b3a">
                    Low Stock Alert Threshold (units)
                  </FormLabel>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    bg="#ffffff"
                    value={draftPrefs.lowStockThreshold}
                    onChange={(e) =>
                      setDraftPrefs((prev) => ({
                        ...prev,
                        lowStockThreshold: e.target.value,
                      }))
                    }
                    borderColor="rgba(124, 58, 237, 0.25)"
                    _focus={{ borderColor: "#7c3aed", boxShadow: "0 0 0 1px #7c3aed" }}
                  />
                  <FormHelperText fontSize="11px" color="#6b6890">
                    Notify when variant stock drops to or below this quantity (default: 5).
                  </FormHelperText>
                </FormControl>
              )}

              <Divider mb="16px" borderColor="rgba(124, 58, 237, 0.14)" />
              <Button
                type="submit"
                borderRadius="12px"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                color="#ffffff"
                boxShadow="0 6px 18px rgba(124, 58, 237, 0.3)"
                _hover={{ opacity: 0.94 }}
                isLoading={savingPrefs}
              >
                Save Notification Settings
              </Button>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}
