import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  SimpleGrid,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  Switch,
  Text,
  useDisclosure,
  VStack,
} from "@chakra-ui/react";
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaPercentage,
  FaSave,
  FaShippingFast,
  FaTag,
  FaTruck,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import TaxRulesManagement from "views/Dashboard/TaxRulesManagement";
import {
  getStoredAdminUser,
  hasAdminModulePermission,
} from "views/utils/adminPermissions";
import {
  getPricingSettings,
  updatePricingSettings,
  getTaxRules,
  getShiprocketStatus,
  getShiprocketCouriers,
  SERVER_BASE_URL,
} from "views/utils/axiosInstance";

export default function PricingSettings({ initialTab = "settings" } = {}) {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  const adminUser = getStoredAdminUser();
  const canViewPricing = hasAdminModulePermission(adminUser, "pricing");
  const canViewTaxRules = hasAdminModulePermission(adminUser, "tax_rules");
  const resolveAllowedTab = (reqTab) => {
    if (reqTab === "rules" && canViewTaxRules) return "rules";
    if (reqTab === "settings" && canViewPricing) return "settings";
    if (canViewPricing) return "settings";
    if (canViewTaxRules) return "rules";
    return reqTab;
  };

  const [activeTab, setActiveTab] = useState(() => resolveAllowedTab(initialTab));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [legacyMode, setLegacyMode] = useState(false);
  const [taxRules, setTaxRules] = useState([]);

  const [shiprocketStatus, setShiprocketStatus] = useState({
    status: "loading",
    label: "Checking...",
  });
  const {
    isOpen: isCouriersModalOpen,
    onOpen: onOpenCouriersModal,
    onClose: onCloseCouriersModal,
  } = useDisclosure();
  const [availableCouriers, setAvailableCouriers] = useState([]);
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [couriersError, setCouriersError] = useState("");
  const [courierSearch, setCourierSearch] = useState("");
  const [draftAllowedCourierIds, setDraftAllowedCourierIds] = useState([]);

  const [formState, setFormState] = useState({
    taxEnabled: false,
    defaultTaxRuleId: "",
    defaultTaxRule: null,
    legacyTaxRate: 0,
    shippingFee: "0",
    freeShippingThreshold: "0",
    shippingProvider: "shiprocket",
    shippingEnabled: true,
    pickupPincode: "641664",
    pickupLocation: "Palladam",
    shippingQuoteTtlSeconds: "300",
    shippingMarkupType: "flat",
    shippingMarkupValue: "0",
    freeShippingEnabled: false,
    fallbackShippingEnabled: false,
    fallbackShippingFee: "0",
    defaultPackageWeightKg: "0.5",
    defaultPackageLengthCm: "30",
    defaultPackageBreadthCm: "25",
    defaultPackageHeightCm: "5",
    courierSelectionMode: "cheapest",
    allowedCourierIds: [],
  });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, rulesRes, srStatusRes] = await Promise.all([
        getPricingSettings(),
        getTaxRules({ activeOnly: true }).catch(() => ({ data: [] })),
        getShiprocketStatus().catch(() => ({
          data: { status: "unavailable", label: "Unavailable" },
        })),
      ]);
      setLegacyMode(Boolean(res?.legacyMode));
      if (srStatusRes?.data) {
        setShiprocketStatus(srStatusRes.data);
      }
      const data = res?.data || res || {};
      const loadedRules = Array.isArray(rulesRes?.data) ? rulesRes.data : [];
      if (
        data.defaultTaxRule &&
        !loadedRules.some((r) => String(r._id) === String(data.defaultTaxRule._id))
      ) {
        loadedRules.push(data.defaultTaxRule);
      }
      setTaxRules(loadedRules);

      setFormState({
        taxEnabled: Boolean(data.taxEnabled),
        defaultTaxRuleId: data.defaultTaxRuleId ? String(data.defaultTaxRuleId) : "",
        defaultTaxRule: data.defaultTaxRule || null,
        legacyTaxRate: Number(data.legacyTaxRate ?? data.taxRate ?? 0),
        shippingFee: String(data.shippingFee ?? 0),
        freeShippingThreshold: String(data.freeShippingThreshold ?? 0),
        shippingProvider: data.shippingProvider || "shiprocket",
        shippingEnabled: data.shippingEnabled !== false,
        pickupPincode: data.pickupPincode || "641664",
        pickupLocation: data.pickupLocation || "Palladam",
        shippingQuoteTtlSeconds: String(data.shippingQuoteTtlSeconds ?? 300),
        shippingMarkupType: data.shippingMarkupType || "flat",
        shippingMarkupValue: String(data.shippingMarkupValue ?? 0),
        freeShippingEnabled: Boolean(data.freeShippingEnabled),
        fallbackShippingEnabled: Boolean(data.fallbackShippingEnabled),
        fallbackShippingFee: String(data.fallbackShippingFee ?? 0),
        defaultPackageWeightKg: String(data.defaultPackageWeightKg ?? 0.5),
        defaultPackageLengthCm: String(data.defaultPackageLengthCm ?? 30),
        defaultPackageBreadthCm: String(data.defaultPackageBreadthCm ?? 25),
        defaultPackageHeightCm: String(data.defaultPackageHeightCm ?? 5),
        courierSelectionMode: data.courierSelectionMode || "cheapest",
        allowedCourierIds: Array.isArray(data.allowedCourierIds)
          ? data.allowedCourierIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
          : [],
      });
    } catch (err) {
      const msg = err?.message || "Failed to load pricing settings.";
      setError(msg);
      toast({
        title: "Load Failed",
        description: msg,
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (initialTab === "tax-rules" && canViewTaxRules) {
      setActiveTab("tax-rules");
    } else if (initialTab === "settings" && canViewPricing) {
      setActiveTab("settings");
    } else if (canViewPricing) {
      setActiveTab("settings");
    } else if (canViewTaxRules) {
      setActiveTab("tax-rules");
    } else {
      setActiveTab(initialTab);
    }
  }, [initialTab, canViewPricing, canViewTaxRules]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleOpenCouriersModal = async () => {
    setDraftAllowedCourierIds(
      Array.isArray(formState.allowedCourierIds) ? formState.allowedCourierIds : []
    );
    setCourierSearch("");
    setCouriersError("");
    onOpenCouriersModal();
    setLoadingCouriers(true);
    try {
      const res = await getShiprocketCouriers();
      const list = Array.isArray(res?.data) ? res.data : [];
      setAvailableCouriers(list);
    } catch (err) {
      setCouriersError(err?.message || "Failed to fetch couriers from Shiprocket.");
    } finally {
      setLoadingCouriers(false);
    }
  };

  const filteredModalCouriers = useMemo(() => {
    const q = courierSearch.trim().toLowerCase();
    if (!q) return availableCouriers;
    return availableCouriers.filter(
      (c) =>
        String(c.courierName || "").toLowerCase().includes(q) ||
        String(c.courierId || "").includes(q)
    );
  }, [availableCouriers, courierSearch]);

  const refreshTaxRules = useCallback(async () => {
    try {
      const rulesRes = await getTaxRules({ activeOnly: true });
      const loadedRules = Array.isArray(rulesRes?.data) ? rulesRes.data : [];
      setTaxRules(loadedRules);
    } catch {
      // keep existing list if refresh fails silently
    }
  }, []);

  const selectedDefaultRule = useMemo(() => {
    if (!formState.defaultTaxRuleId) return null;
    return (
      taxRules.find((r) => String(r._id) === String(formState.defaultTaxRuleId)) ||
      (formState.defaultTaxRule &&
      String(formState.defaultTaxRule._id) === String(formState.defaultTaxRuleId)
        ? formState.defaultTaxRule
        : null)
    );
  }, [taxRules, formState.defaultTaxRuleId, formState.defaultTaxRule]);

  const handleSave = async (e) => {
    e.preventDefault();

    const shippingFeeNum = Number(formState.shippingFee === "" ? 0 : formState.shippingFee);
    const thresholdNum = Number(
      formState.freeShippingThreshold === "" ? 0 : formState.freeShippingThreshold
    );
    const markupNum = Number(formState.shippingMarkupValue === "" ? 0 : formState.shippingMarkupValue);
    const ttlNum = Number(formState.shippingQuoteTtlSeconds === "" ? 300 : formState.shippingQuoteTtlSeconds);
    const fallbackFeeNum = Number(formState.fallbackShippingFee === "" ? 0 : formState.fallbackShippingFee);
    const defWeightNum = Number(formState.defaultPackageWeightKg === "" ? 0.5 : formState.defaultPackageWeightKg);
    const defLenNum = Number(formState.defaultPackageLengthCm === "" ? 30 : formState.defaultPackageLengthCm);
    const defBreadthNum = Number(formState.defaultPackageBreadthCm === "" ? 25 : formState.defaultPackageBreadthCm);
    const defHeightNum = Number(formState.defaultPackageHeightCm === "" ? 5 : formState.defaultPackageHeightCm);

    if (!Number.isFinite(shippingFeeNum) || shippingFeeNum < 0) {
      toast({
        title: "Invalid Shipping Fee",
        description: "Shipping fee must be 0 or greater.",
        status: "warning",
      });
      return;
    }
    if (!Number.isFinite(thresholdNum) || thresholdNum < 0) {
      toast({
        title: "Invalid Free Shipping Threshold",
        description: "Free shipping threshold must be 0 or greater.",
        status: "warning",
      });
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(String(formState.pickupPincode || "").trim())) {
      toast({
        title: "Invalid Pickup Pincode",
        description: "Pickup PIN must be a valid 6-digit Indian pincode (e.g. 641664).",
        status: "warning",
      });
      return;
    }
    if (!Number.isFinite(ttlNum) || ttlNum < 30 || ttlNum > 3600) {
      toast({
        title: "Invalid Quote Cache TTL",
        description: "Quote cache TTL must be between 30 and 3600 seconds.",
        status: "warning",
      });
      return;
    }
    if (!Number.isFinite(defWeightNum) || defWeightNum <= 0) {
      toast({
        title: "Invalid Default Weight",
        description: "Default package weight must be greater than 0 kg.",
        status: "warning",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        taxEnabled: Boolean(formState.taxEnabled),
        defaultTaxRuleId: formState.defaultTaxRuleId || null,
        shippingFee: Number(shippingFeeNum.toFixed(2)),
        freeShippingThreshold: Number(thresholdNum.toFixed(2)),
        shippingProvider: formState.shippingProvider || "shiprocket",
        shippingEnabled: Boolean(formState.shippingEnabled),
        pickupPincode: String(formState.pickupPincode || "641664").trim(),
        pickupLocation: String(formState.pickupLocation || "Palladam").trim() || "Palladam",
        shippingQuoteTtlSeconds: Math.round(ttlNum),
        shippingMarkupType: formState.shippingMarkupType || "flat",
        shippingMarkupValue: Number(Math.max(0, markupNum).toFixed(2)),
        freeShippingEnabled: Boolean(formState.freeShippingEnabled),
        fallbackShippingEnabled: Boolean(formState.fallbackShippingEnabled),
        fallbackShippingFee: Number(Math.max(0, fallbackFeeNum).toFixed(2)),
        defaultPackageWeightKg: Number(defWeightNum.toFixed(3)),
        defaultPackageLengthCm: Number(Math.max(0.5, defLenNum).toFixed(2)),
        defaultPackageBreadthCm: Number(Math.max(0.5, defBreadthNum).toFixed(2)),
        defaultPackageHeightCm: Number(Math.max(0.5, defHeightNum).toFixed(2)),
        courierSelectionMode: formState.courierSelectionMode || "cheapest",
        allowedCourierIds: Array.isArray(formState.allowedCourierIds)
          ? formState.allowedCourierIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
          : [],
      };
      const res = await updatePricingSettings(payload);
      const saved = res?.data || payload;
      setFormState({
        taxEnabled: Boolean(saved.taxEnabled),
        defaultTaxRuleId: saved.defaultTaxRuleId ? String(saved.defaultTaxRuleId) : "",
        defaultTaxRule: saved.defaultTaxRule || selectedDefaultRule || null,
        legacyTaxRate: Number(saved.legacyTaxRate ?? 0),
        shippingFee: String(saved.shippingFee ?? 0),
        freeShippingThreshold: String(saved.freeShippingThreshold ?? 0),
        shippingProvider: saved.shippingProvider || "shiprocket",
        shippingEnabled: saved.shippingEnabled !== false,
        pickupPincode: saved.pickupPincode || "641664",
        pickupLocation: saved.pickupLocation || "Palladam",
        shippingQuoteTtlSeconds: String(saved.shippingQuoteTtlSeconds ?? 300),
        shippingMarkupType: saved.shippingMarkupType || "flat",
        shippingMarkupValue: String(saved.shippingMarkupValue ?? 0),
        freeShippingEnabled: Boolean(saved.freeShippingEnabled),
        fallbackShippingEnabled: Boolean(saved.fallbackShippingEnabled),
        fallbackShippingFee: String(saved.fallbackShippingFee ?? 0),
        defaultPackageWeightKg: String(saved.defaultPackageWeightKg ?? 0.5),
        defaultPackageLengthCm: String(saved.defaultPackageLengthCm ?? 30),
        defaultPackageBreadthCm: String(saved.defaultPackageBreadthCm ?? 25),
        defaultPackageHeightCm: String(saved.defaultPackageHeightCm ?? 5),
        courierSelectionMode: saved.courierSelectionMode || "cheapest",
        allowedCourierIds: Array.isArray(saved.allowedCourierIds)
          ? saved.allowedCourierIds.map(Number).filter((id) => Number.isInteger(id) && id > 0)
          : [],
      });
      toast({
        title: "Settings Saved",
        description: "Shipping & Tax settings have been updated for future orders.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Save Failed",
        description: err?.message || "Could not save pricing settings.",
        status: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const numericShipping = Math.max(0, Number(formState.shippingFee) || 0);
  const numericThreshold = Math.max(0, Number(formState.freeShippingThreshold) || 0);
  const defaultRuleSummaryLabel = selectedDefaultRule
    ? `${selectedDefaultRule.name} — ${Number(selectedDefaultRule.rate || 0)}%`
    : formState.legacyTaxRate > 0
      ? `Legacy Fallback (${formState.legacyTaxRate}%)`
      : "None (0% fallback)";

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* Unified Shipping & Tax / Tax Rules Tab Switcher */}
      {canViewPricing && canViewTaxRules && (
        <Flex
          p="6px"
          borderRadius="16px"
          bg="rgba(255, 255, 255, 0.62)"
          backdropFilter="blur(18px) saturate(160%)"
          border="1px solid rgba(255, 255, 255, 0.85)"
          boxShadow="0 8px 30px rgba(124, 58, 237, 0.10)"
          w="fit-content"
          maxW="100%"
          gap="6px"
          flexWrap="wrap"
        >
          <Button
            size="sm"
            h="36px"
            px={4}
            borderRadius="12px"
            leftIcon={<FaShippingFast />}
            variant={activeTab === "settings" ? "primary" : "ghost"}
            onClick={() => setActiveTab("settings")}
          >
            Shipping &amp; Tax Settings
          </Button>
          <Button
            size="sm"
            h="36px"
            px={4}
            borderRadius="12px"
            leftIcon={<FaTag />}
            variant={activeTab === "rules" ? "primary" : "ghost"}
            onClick={() => setActiveTab("rules")}
          >
            Tax Rules
          </Button>
        </Flex>
      )}

      {activeTab === "rules" && canViewTaxRules ? (
        <TaxRulesManagement onRulesChange={refreshTaxRules} />
      ) : (
        <>
          {/* Live Overview Cards */}
      <Grid templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }} gap="16px">
        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Tax Status
                </StatLabel>
                <StatNumber fontSize="18px" fontWeight="700" color={textColor}>
                  {loading ? (
                    <Spinner size="xs" color={customColor} />
                  ) : formState.taxEnabled ? (
                    "Enabled"
                  ) : (
                    "Disabled"
                  )}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg={
                  formState.taxEnabled
                    ? "linear-gradient(135deg, #16a34a, #22c55e)"
                    : "linear-gradient(135deg, #64748b, #94a3b8)"
                }
              >
                <Icon as={FaPercentage} h="16px" w="16px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Default Tax Rule
                </StatLabel>
                <StatNumber fontSize="15px" fontWeight="700" color={textColor} noOfLines={1}>
                  {loading ? <Spinner size="xs" color={customColor} /> : defaultRuleSummaryLabel}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #d97706, #f59e0b)"
              >
                <Icon as={FaTag} h="16px" w="16px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Shipping Mode
                </StatLabel>
                <StatNumber fontSize="16px" fontWeight="700" color={textColor}>
                  {loading ? (
                    <Spinner size="xs" color={customColor} />
                  ) : formState.shippingEnabled && formState.shippingProvider === "shiprocket" ? (
                    `Shiprocket (${formState.pickupPincode || "641664"})`
                  ) : numericShipping === 0 ? (
                    "Fixed: FREE (₹0)"
                  ) : (
                    `Fixed: ₹${numericShipping.toLocaleString("en-IN")}`
                  )}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
              >
                <Icon as={FaTruck} h="17px" w="17px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Free Shipping Above
                </StatLabel>
                <StatNumber fontSize="18px" fontWeight="700" color={textColor}>
                  {loading ? (
                    <Spinner size="xs" color={customColor} />
                  ) : numericThreshold > 0 ? (
                    `₹${numericThreshold.toLocaleString("en-IN")}`
                  ) : numericShipping === 0 ? (
                    "Always Free"
                  ) : (
                    "No Threshold"
                  )}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #2563eb, #3b82f6)"
              >
                <Icon as={FaShippingFast} h="17px" w="17px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </Grid>

      {/* Configuration Form Card */}
      <Card p={0} overflow="hidden">
        <CardHeader
          p={{ base: "16px", md: "20px" }}
          borderBottom="1px solid"
          borderColor="rgba(124, 58, 237, 0.12)"
        >
          <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
            <Box>
              <Heading size="sm" fontWeight="700" color={textColor}>
                Shipping &amp; Tax Settings
              </Heading>
              <Text fontSize="xs" color="#6b6890" mt={0.5}>
                Product-specific tax rules override the default tax rule. Existing historical orders remain unchanged.
              </Text>
            </Box>
            <Badge
              bg={formState.taxEnabled ? "#dcfce7" : "#f1f5f9"}
              color={formState.taxEnabled ? "#15803d" : "#475569"}
              px={3}
              py={1}
              borderRadius="full"
              fontSize="xs"
              fontWeight="700"
            >
              {formState.taxEnabled ? "Tax Enabled (Per-Product Rules)" : "Tax Disabled"}
            </Badge>
          </Flex>
        </CardHeader>

        <CardBody p={{ base: 4, md: 6 }}>
          {legacyMode && (
            <Box
              mb={4}
              p={3}
              borderRadius="12px"
              bg="#fffbeb"
              border="1px solid #fde68a"
            >
              <Flex align="flex-start" gap={2.5}>
                <Icon as={FaExclamationTriangle} color="#d97706" mt="2px" flexShrink={0} />
                <Text fontSize="xs" color="#92400e" lineHeight="1.5">
                  The connected API server (<strong>{SERVER_BASE_URL}</strong>) is still running the older backend without{" "}
                  <code>/api/settings/pricing</code>. Deploy the updated <code>E-commerce-server</code> to save Shipping &amp; Tax settings.
                </Text>
              </Flex>
            </Box>
          )}
          {loading ? (
            <Flex justify="center" align="center" py={10}>
              <Spinner size="lg" color={customColor} />
              <Text ml={3} fontSize="sm" color="#6b6890">
                Loading pricing settings...
              </Text>
            </Flex>
          ) : error ? (
            <Flex direction="column" align="center" justify="center" py={8} gap={3}>
              <Icon as={FaExclamationTriangle} color="red.500" boxSize={7} />
              <Text fontSize="sm" color="red.600">
                {error}
              </Text>
              <Button size="sm" variant="outline" onClick={loadSettings}>
                Retry
              </Button>
            </Flex>
          ) : (
            <Box as="form" onSubmit={handleSave}>
              <VStack spacing={6} align="stretch">
                {/* Tax Enable Switch Row */}
                <Flex
                  p={4}
                  borderRadius="14px"
                  bg="rgba(245, 240, 255, 0.55)"
                  border="1px solid rgba(124, 58, 237, 0.16)"
                  justify="space-between"
                  align="center"
                  flexWrap="wrap"
                  gap={3}
                >
                  <Box>
                    <FormLabel htmlFor="tax-enabled-switch" fontSize="sm" fontWeight="700" m={0} color={textColor}>
                      Enable Tax
                    </FormLabel>
                    <Text fontSize="xs" color="#6b6890" mt={0.5}>
                      Tax is calculated from each product&apos;s assigned Tax Rule. The Default Tax Rule is used when a product has no specific Tax Rule.
                    </Text>
                  </Box>
                  <HStack spacing={2}>
                    <Text fontSize="xs" fontWeight="600" color={formState.taxEnabled ? "green.600" : "gray.500"}>
                      {formState.taxEnabled ? "Enabled" : "Disabled"}
                    </Text>
                    <Switch
                      id="tax-enabled-switch"
                      colorScheme="purple"
                      size="md"
                      isChecked={formState.taxEnabled}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, taxEnabled: e.target.checked }))
                      }
                    />
                  </HStack>
                </Flex>

                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={5}>
                  <FormControl>
                    <FormLabel fontSize="sm" fontWeight="600" color={textColor}>
                      Default Tax Rule
                    </FormLabel>
                    <Select
                      size="sm"
                      bg="white"
                      value={formState.defaultTaxRuleId}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, defaultTaxRuleId: e.target.value }))
                      }
                    >
                      <option value="">None (0% unless product has a Tax Rule)</option>
                      {taxRules.map((rule) => (
                        <option key={rule._id} value={rule._id}>
                          {rule.name} — {Number(rule.rate || 0)}%
                          {rule.hsnCode ? ` (HSN ${rule.hsnCode})` : ""}
                          {!rule.isActive ? " [Inactive]" : ""}
                        </option>
                      ))}
                    </Select>
                    <FormHelperText fontSize="xs" color="#6b6890">
                      Product-specific tax rules override this default rule.{" "}
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        color="#7c3aed"
                        fontWeight="600"
                        verticalAlign="baseline"
                        onClick={() => setActiveTab("rules")}
                      >
                        Manage Tax Rules →
                      </Button>
                    </FormHelperText>
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="sm" fontWeight="600" color={textColor}>
                      Fixed Shipping Fee (₹)
                    </FormLabel>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      size="sm"
                      placeholder="e.g., 50"
                      value={formState.shippingFee}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, shippingFee: e.target.value }))
                      }
                    />
                    <FormHelperText fontSize="xs" color="#6b6890">
                      Used when Dynamic Shipping is switched off.
                    </FormHelperText>
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="sm" fontWeight="600" color={textColor}>
                      Free Shipping Above (₹)
                    </FormLabel>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      size="sm"
                      placeholder="e.g., 1000"
                      value={formState.freeShippingThreshold}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, freeShippingThreshold: e.target.value }))
                      }
                    />
                    <FormHelperText fontSize="xs" color="#6b6890">
                      Orders at or above this discounted subtotal ship FREE when Free Shipping is enabled.
                    </FormHelperText>
                  </FormControl>
                </SimpleGrid>

                {/* Dynamic Shipping (Shiprocket) Section */}
                <Box
                  p={4}
                  borderRadius="14px"
                  border="1px solid rgba(124, 58, 237, 0.18)"
                  bg="rgba(255, 255, 255, 0.78)"
                >
                  <Flex justify="space-between" align="center" flexWrap="wrap" gap={2} mb={4}>
                    <Box>
                      <Heading size="xs" fontWeight="700" color={textColor}>
                        Dynamic Shipping (Shiprocket API)
                      </Heading>
                      <Text fontSize="xs" color="#6b6890" mt={0.5}>
                        Live courier serviceability &amp; rate calculation from backend credentials only.
                      </Text>
                    </Box>
                    <Badge
                      colorScheme={
                        shiprocketStatus.status === "connected"
                          ? "green"
                          : shiprocketStatus.status === "not_configured"
                            ? "orange"
                            : "red"
                      }
                      px={3}
                      py={1}
                      borderRadius="full"
                      fontSize="xs"
                    >
                      Shiprocket API: {shiprocketStatus.label || "Checking..."}
                    </Badge>
                  </Flex>

                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} mb={4}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Shipping Provider
                      </FormLabel>
                      <Select
                        size="sm"
                        bg="white"
                        value={formState.shippingProvider}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, shippingProvider: e.target.value }))
                        }
                      >
                        <option value="shiprocket">Shiprocket (Dynamic)</option>
                        <option value="fixed">Fixed Flat Rate</option>
                      </Select>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Pickup Location
                      </FormLabel>
                      <Input
                        size="sm"
                        bg="white"
                        value={formState.pickupLocation}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, pickupLocation: e.target.value }))
                        }
                        placeholder="Palladam"
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Pickup Pincode
                      </FormLabel>
                      <Input
                        size="sm"
                        bg="white"
                        maxLength={6}
                        value={formState.pickupPincode}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            pickupPincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                          }))
                        }
                        placeholder="641664"
                      />
                    </FormControl>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} mb={4}>
                    <Flex
                      p={3}
                      borderRadius="10px"
                      bg="#f8f5ff"
                      justify="space-between"
                      align="center"
                    >
                      <Box>
                        <Text fontSize="xs" fontWeight="700" color={textColor}>
                          Dynamic Shipping
                        </Text>
                        <Text fontSize="11px" color="#6b6890">
                          {formState.shippingEnabled ? "Enabled" : "Disabled"}
                        </Text>
                      </Box>
                      <Switch
                        colorScheme="purple"
                        isChecked={formState.shippingEnabled}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, shippingEnabled: e.target.checked }))
                        }
                      />
                    </Flex>

                    <Flex
                      p={3}
                      borderRadius="10px"
                      bg="#f8f5ff"
                      justify="space-between"
                      align="center"
                    >
                      <Box>
                        <Text fontSize="xs" fontWeight="700" color={textColor}>
                          Free Shipping Threshold
                        </Text>
                        <Text fontSize="11px" color="#6b6890">
                          {formState.freeShippingEnabled ? "Enabled" : "Disabled"}
                        </Text>
                      </Box>
                      <Switch
                        colorScheme="purple"
                        isChecked={formState.freeShippingEnabled}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, freeShippingEnabled: e.target.checked }))
                        }
                      />
                    </Flex>

                    <Flex
                      p={3}
                      borderRadius="10px"
                      bg="#f8f5ff"
                      justify="space-between"
                      align="center"
                    >
                      <Box>
                        <Text fontSize="xs" fontWeight="700" color={textColor}>
                          Fallback Shipping
                        </Text>
                        <Text fontSize="11px" color="#6b6890">
                          {formState.fallbackShippingEnabled ? "Enabled on outage" : "Blocked on outage"}
                        </Text>
                      </Box>
                      <Switch
                        colorScheme="purple"
                        isChecked={formState.fallbackShippingEnabled}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, fallbackShippingEnabled: e.target.checked }))
                        }
                      />
                    </Flex>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Courier Selection
                      </FormLabel>
                      <Select
                        size="sm"
                        bg="white"
                        value={formState.courierSelectionMode}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, courierSelectionMode: e.target.value }))
                        }
                      >
                        <option value="cheapest">Cheapest</option>
                        <option value="fastest">Fastest</option>
                        <option value="admin_selected">Admin Selected</option>
                      </Select>
                      <FormHelperText fontSize="11px">
                        {formState.courierSelectionMode === "fastest"
                          ? "Chooses lowest ETA from approved serviceable couriers."
                          : formState.courierSelectionMode === "admin_selected"
                            ? "Restricts shipping strictly to Admin-approved couriers below."
                            : "Chooses lowest rate from approved serviceable couriers."}
                      </FormHelperText>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Allowed Couriers
                      </FormLabel>
                      <Flex align="center" gap={3} flexWrap="wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          colorScheme="purple"
                          bg="white"
                          onClick={handleOpenCouriersModal}
                        >
                          Manage Couriers
                        </Button>
                        <Badge
                          colorScheme={
                            formState.allowedCourierIds.length > 0
                              ? "purple"
                              : formState.courierSelectionMode === "admin_selected"
                                ? "orange"
                                : "green"
                          }
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="11px"
                        >
                          {formState.allowedCourierIds.length > 0
                            ? `${formState.allowedCourierIds.length} Approved`
                            : formState.courierSelectionMode === "admin_selected"
                              ? "Select At Least 1 Courier"
                              : "All Approved"}
                        </Badge>
                      </Flex>
                      <FormHelperText fontSize="11px">
                        {formState.allowedCourierIds.length > 0
                          ? "Only checked Shiprocket couriers are offered to customers."
                          : "Optional allowlist fetched dynamically from Shiprocket."}
                      </FormHelperText>
                    </FormControl>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, md: 4 }} spacing={4} mb={4}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Markup Type
                      </FormLabel>
                      <Select
                        size="sm"
                        bg="white"
                        value={formState.shippingMarkupType}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, shippingMarkupType: e.target.value }))
                        }
                      >
                        <option value="flat">Flat (₹)</option>
                        <option value="percent">Percentage (%)</option>
                      </Select>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Shipping Markup ({formState.shippingMarkupType === "percent" ? "%" : "₹"})
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        size="sm"
                        bg="white"
                        value={formState.shippingMarkupValue}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, shippingMarkupValue: e.target.value }))
                        }
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Fallback Fee (₹)
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        size="sm"
                        bg="white"
                        isDisabled={!formState.fallbackShippingEnabled}
                        value={formState.fallbackShippingFee}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, fallbackShippingFee: e.target.value }))
                        }
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Quote Cache TTL (sec)
                      </FormLabel>
                      <Input
                        type="number"
                        min={30}
                        max={3600}
                        size="sm"
                        bg="white"
                        value={formState.shippingQuoteTtlSeconds}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, shippingQuoteTtlSeconds: e.target.value }))
                        }
                      />
                    </FormControl>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Default Weight (kg)
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.01"
                        min={0.05}
                        size="sm"
                        bg="white"
                        value={formState.defaultPackageWeightKg}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, defaultPackageWeightKg: e.target.value }))
                        }
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Default Length (cm)
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.5"
                        min={1}
                        size="sm"
                        bg="white"
                        value={formState.defaultPackageLengthCm}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, defaultPackageLengthCm: e.target.value }))
                        }
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Default Breadth (cm)
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.5"
                        min={1}
                        size="sm"
                        bg="white"
                        value={formState.defaultPackageBreadthCm}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, defaultPackageBreadthCm: e.target.value }))
                        }
                      />
                    </FormControl>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="600" color={textColor}>
                        Default Height (cm)
                      </FormLabel>
                      <Input
                        type="number"
                        step="0.5"
                        min={1}
                        size="sm"
                        bg="white"
                        value={formState.defaultPackageHeightCm}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, defaultPackageHeightCm: e.target.value }))
                        }
                      />
                    </FormControl>
                  </SimpleGrid>
                </Box>

                {/* Active Rule Summary */}
                <Box
                  p={3.5}
                  borderRadius="12px"
                  bg="rgba(16, 185, 129, 0.06)"
                  border="1px solid rgba(16, 185, 129, 0.22)"
                >
                  <HStack spacing={2} align="flex-start">
                    <Icon as={FaCheckCircle} color="green.500" mt="2px" flexShrink={0} />
                    <Box fontSize="xs" color="#334155" lineHeight="1.6">
                      <Text fontWeight="700" color="#1e1b3a">
                        Active Backend Calculation Summary
                      </Text>
                      <Text>
                        • Tax:{" "}
                        {formState.taxEnabled
                          ? `Per-item tax after coupon discounts (Default Tax Rule: ${defaultRuleSummaryLabel})`
                          : "Disabled (₹0.00 tax on orders)"}
                      </Text>
                      <Text>
                        • Shipping:{" "}
                        {formState.shippingEnabled && formState.shippingProvider === "shiprocket"
                          ? `Dynamic Shiprocket rate from ${formState.pickupLocation || "Palladam"} (${
                              formState.pickupPincode || "641664"
                            })${
                              Number(formState.shippingMarkupValue || 0) > 0
                                ? ` + ${
                                    formState.shippingMarkupType === "percent"
                                      ? `${formState.shippingMarkupValue}%`
                                      : `₹${formState.shippingMarkupValue}`
                                  } markup`
                                : ""
                            }${
                              formState.freeShippingEnabled && numericThreshold > 0
                                ? ` (FREE at ₹${numericThreshold}+)`
                                : ""
                            }`
                          : numericShipping === 0
                            ? "FREE (₹0.00 on all orders)"
                            : numericThreshold > 0
                              ? `₹${numericShipping} when discounted subtotal is below ₹${numericThreshold}, FREE at ₹${numericThreshold}+`
                              : `₹${numericShipping} flat shipping fee (no free threshold)`}
                      </Text>
                    </Box>
                  </HStack>
                </Box>

                <Flex justify="flex-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leftIcon={<FaSave />}
                    isLoading={saving}
                    isDisabled={legacyMode}
                    loadingText="Saving..."
                  >
                    Save Settings
                  </Button>
                </Flex>
              </VStack>
            </Box>
          )}
        </CardBody>
      </Card>
      <Modal isOpen={isCouriersModalOpen} onClose={onCloseCouriersModal} size="lg" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="16px" mx={4}>
          <ModalHeader fontSize="md" fontWeight="700" color={textColor} pb={2}>
            Manage Allowed Shiprocket Couriers
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text fontSize="xs" color="#6b6890" mb={2}>
              Enable the Shiprocket couriers Label Aadvi is allowed to use. This list shows all couriers returned by your Shiprocket account; customer checkout still filters for couriers serviceable for each destination pincode.
            </Text>
            {availableCouriers.length > 0 && (
              <Text fontSize="11px" color="#6b6890" fontWeight="600" mb={3}>
                Showing {filteredModalCouriers.length} of {availableCouriers.length} couriers returned by Shiprocket
              </Text>
            )}

            <Flex gap={2} mb={3} align="center" flexWrap="wrap">
              <Input
                size="sm"
                placeholder="Search courier name or ID..."
                value={courierSearch}
                onChange={(e) => setCourierSearch(e.target.value)}
                flex="1"
              />
              <Button
                size="xs"
                variant="outline"
                colorScheme="purple"
                onClick={() =>
                  setDraftAllowedCourierIds(availableCouriers.map((c) => Number(c.courierId)))
                }
                isDisabled={availableCouriers.length === 0}
              >
                Select All
              </Button>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setDraftAllowedCourierIds([])}
              >
                Clear
              </Button>
            </Flex>

            {loadingCouriers ? (
              <Flex justify="center" py={8}>
                <Spinner color={customColor} />
              </Flex>
            ) : couriersError ? (
              <Box
                p={3}
                borderRadius="10px"
                bg="#fff5f5"
                border="1px solid #feb2b2"
                color="#c53030"
                fontSize="xs"
              >
                {couriersError}
              </Box>
            ) : filteredModalCouriers.length === 0 ? (
              <Box textAlign="center" py={6} px={3}>
                <Text fontSize="xs" fontWeight="600" color="gray.600">
                  No matching courier found.
                </Text>
                <Text fontSize="11px" color="gray.500" mt={1}>
                  If a courier (such as ST Courier or Professional Couriers) does not appear, it is not currently returned by your Shiprocket account API.
                </Text>
              </Box>
            ) : (
              <Box
                maxH="320px"
                overflowY="auto"
                border="1px solid"
                borderColor="gray.200"
                borderRadius="10px"
              >
                <Flex
                  px={3}
                  py={2}
                  bg="#f8f5ff"
                  fontSize="11px"
                  fontWeight="700"
                  color="#6b6890"
                  justify="space-between"
                  borderBottom="1px solid"
                  borderColor="gray.200"
                >
                  <Text>Courier Name</Text>
                  <Text>Enabled</Text>
                </Flex>
                {filteredModalCouriers.map((c) => {
                  const idNum = Number(c.courier_company_id ?? c.courierId);
                  const isChecked = draftAllowedCourierIds.includes(idNum);
                  return (
                    <Flex
                      key={idNum}
                      px={3}
                      py={2.5}
                      align="center"
                      justify="space-between"
                      borderBottom="1px solid"
                      borderColor="gray.100"
                      _last={{ borderBottom: "none" }}
                      _hover={{ bg: "gray.50" }}
                    >
                      <Box>
                        <Text fontSize="xs" fontWeight="600" color={textColor}>
                          {c.courierName}
                        </Text>
                        <Text fontSize="11px" color="gray.500">
                          Courier ID: #{idNum}
                        </Text>
                      </Box>
                      <Checkbox
                        colorScheme="purple"
                        isChecked={isChecked}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setDraftAllowedCourierIds((prev) =>
                            checked
                              ? Array.from(new Set([...prev, idNum]))
                              : prev.filter((x) => x !== idNum)
                          );
                        }}
                      />
                    </Flex>
                  );
                })}
              </Box>
            )}
          </ModalBody>
          <ModalFooter gap={2}>
            <Button size="sm" variant="ghost" onClick={onCloseCouriersModal}>
              Cancel
            </Button>
            <Button
              size="sm"
              colorScheme="purple"
              onClick={() => {
                setFormState((p) => ({
                  ...p,
                  allowedCourierIds: draftAllowedCourierIds,
                }));
                onCloseCouriersModal();
                toast({
                  title: "Allowed Couriers Updated",
                  description: "Click Save Settings to persist your courier allowlist.",
                  status: "info",
                });
              }}
            >
              Apply Selection ({draftAllowedCourierIds.length})
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
        </>
      )}
    </Flex>
  );
}
