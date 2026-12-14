import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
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
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  VStack,
} from "@chakra-ui/react";
import {
  FaCheckCircle,
  FaEdit,
  FaExclamationTriangle,
  FaPercentage,
  FaPlusCircle,
  FaPowerOff,
  FaSearch,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import {
  getTaxRules,
  createTaxRule,
  updateTaxRule,
  toggleTaxRuleStatus,
} from "views/utils/axiosInstance";

const EMPTY_FORM = {
  name: "",
  code: "",
  hsnCode: "",
  rate: "",
  effectiveFrom: "",
  effectiveTo: "",
  isActive: true,
};

const toDateInputValue = (dateVal) => {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const formatDisplayDate = (dateVal) => {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export default function TaxRulesManagement({ onRulesChange } = {}) {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [busyRowId, setBusyRowId] = useState(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getTaxRules();
      setRules(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      const msg = err?.message || "Failed to load tax rules.";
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
    loadRules();
  }, [loadRules]);

  const stats = useMemo(() => {
    const total = rules.length;
    const active = rules.filter((r) => r.isActive).length;
    const effectiveNow = rules.filter((r) => r.isUsableNow).length;
    return { total, active, effectiveNow };
  }, [rules]);

  const filteredRules = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rules.filter((r) => {
      if (statusFilter === "active" && !r.isActive) return false;
      if (statusFilter === "inactive" && r.isActive) return false;
      if (!q) return true;
      return (
        String(r.name || "").toLowerCase().includes(q) ||
        String(r.code || "").toLowerCase().includes(q) ||
        String(r.hsnCode || "").toLowerCase().includes(q)
      );
    });
  }, [rules, searchTerm, statusFilter]);

  const openCreateModal = () => {
    setEditingRule(null);
    setFormState(EMPTY_FORM);
    setFormError("");
    setIsModalOpen(true);
  };

  const openEditModal = (rule) => {
    setEditingRule(rule);
    setFormState({
      name: rule.name || "",
      code: rule.code || "",
      hsnCode: rule.hsnCode || "",
      rate: String(rule.rate ?? ""),
      effectiveFrom: toDateInputValue(rule.effectiveFrom),
      effectiveTo: toDateInputValue(rule.effectiveTo),
      isActive: Boolean(rule.isActive),
    });
    setFormError("");
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const cleanName = formState.name.trim();
    const cleanCode = formState.code.trim().replace(/\s+/g, "_").toUpperCase();
    const rateNum = Number(formState.rate);

    if (!cleanName || cleanName.length < 2) {
      setFormError("Tax rule name is required (at least 2 characters).");
      return;
    }
    if (!cleanCode || !/^[A-Z0-9_-]{2,64}$/.test(cleanCode)) {
      setFormError("Code must be 2–64 characters using uppercase letters, numbers, _ or -.");
      return;
    }
    if (formState.rate === "" || !Number.isFinite(rateNum) || rateNum < 0 || rateNum > 100) {
      setFormError("Tax rate must be a valid percentage between 0 and 100.");
      return;
    }
    if (
      formState.effectiveFrom &&
      formState.effectiveTo &&
      formState.effectiveTo < formState.effectiveFrom
    ) {
      setFormError("Effective To date cannot be earlier than Effective From date.");
      return;
    }

    const payload = {
      name: cleanName,
      code: cleanCode,
      hsnCode: formState.hsnCode.trim().toUpperCase(),
      rate: Number(rateNum.toFixed(2)),
      effectiveFrom: formState.effectiveFrom || null,
      effectiveTo: formState.effectiveTo || null,
      isActive: Boolean(formState.isActive),
    };

    setIsSaving(true);
    try {
      if (editingRule?._id) {
        await updateTaxRule(editingRule._id, payload);
        toast({
          title: "Tax Rule Updated",
          description: `"${payload.name}" (${payload.rate}%) saved.`,
          status: "success",
        });
      } else {
        await createTaxRule(payload);
        toast({
          title: "Tax Rule Created",
          description: `"${payload.name}" (${payload.rate}%) created.`,
          status: "success",
        });
      }
      setIsModalOpen(false);
      await loadRules();
      if (typeof onRulesChange === "function") {
        onRulesChange();
      }
    } catch (err) {
      setFormError(err?.message || "Failed to save tax rule.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (rule) => {
    setBusyRowId(rule._id);
    try {
      await toggleTaxRuleStatus(rule._id, !rule.isActive);
      toast({
        title: rule.isActive ? "Tax Rule Disabled" : "Tax Rule Activated",
        description: `"${rule.name}" is now ${rule.isActive ? "inactive" : "active"}. Historical orders remain unchanged.`,
        status: "success",
      });
      await loadRules();
      if (typeof onRulesChange === "function") {
        onRulesChange();
      }
    } catch (err) {
      toast({
        title: "Status Update Failed",
        description: err?.message || "Could not update tax rule status.",
        status: "error",
      });
    } finally {
      setBusyRowId(null);
    }
  };

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* Stats Row */}
      <Grid templateColumns={{ base: "1fr", sm: "repeat(3, 1fr)" }} gap="16px">
        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Total Tax Rules
                </StatLabel>
                <StatNumber fontSize="18px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.total}
                </StatNumber>
              </Stat>
              <IconBox h="40px" w="40px" borderRadius="12px" bg="linear-gradient(135deg, #7c3aed, #a855f7)">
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
                  Active Rules
                </StatLabel>
                <StatNumber fontSize="18px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.active}
                </StatNumber>
              </Stat>
              <IconBox h="40px" w="40px" borderRadius="12px" bg="linear-gradient(135deg, #16a34a, #22c55e)">
                <Icon as={FaCheckCircle} h="16px" w="16px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }}>
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Currently Effective
                </StatLabel>
                <StatNumber fontSize="18px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.effectiveNow}
                </StatNumber>
              </Stat>
              <IconBox h="40px" w="40px" borderRadius="12px" bg="linear-gradient(135deg, #2563eb, #3b82f6)">
                <Icon as={FaCheckCircle} h="16px" w="16px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </Grid>

      {/* Main Tax Rules Card */}
      <Card p={0} overflow="hidden">
        <CardHeader
          p={{ base: "16px", md: "20px" }}
          borderBottom="1px solid"
          borderColor="rgba(124, 58, 237, 0.12)"
        >
          <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
            <Box>
              <Heading size="sm" fontWeight="700" color={textColor}>
                Tax Rules
              </Heading>
              <Text fontSize="xs" color="#6b6890" mt={0.5}>
                Configure applicable tax rules &amp; HSN classifications. Assign rules per product or as the store default.
              </Text>
            </Box>

            <HStack spacing={2.5} flexWrap="wrap">
              <InputGroup size="sm" w={{ base: "100%", sm: "210px" }}>
                <InputLeftElement pointerEvents="none">
                  <Icon as={FaSearch} color="gray.400" />
                </InputLeftElement>
                <Input
                  placeholder="Search name, code, HSN..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  bg="white"
                />
              </InputGroup>

              <Select
                size="sm"
                w="130px"
                bg="white"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>

              <Button
                variant="primary"
                size="sm"
                leftIcon={<FaPlusCircle />}
                onClick={openCreateModal}
              >
                Add Tax Rule
              </Button>
            </HStack>
          </Flex>
        </CardHeader>

        <CardBody p={{ base: 3, md: 5 }}>
          {loading ? (
            <Flex justify="center" align="center" py={10}>
              <Spinner size="lg" color={customColor} />
              <Text ml={3} fontSize="sm" color="#6b6890">
                Loading tax rules...
              </Text>
            </Flex>
          ) : error ? (
            <Flex direction="column" align="center" py={8} gap={3}>
              <Icon as={FaExclamationTriangle} color="red.500" boxSize={7} />
              <Text fontSize="sm" color="red.600">
                {error}
              </Text>
              <Button size="sm" variant="outline" onClick={loadRules}>
                Retry
              </Button>
            </Flex>
          ) : filteredRules.length === 0 ? (
            <Flex direction="column" align="center" py={10} gap={2}>
              <Text fontSize="sm" color="#6b6890">
                {rules.length === 0
                  ? "No tax rules configured yet. Click \"Add Tax Rule\" to create one."
                  : "No tax rules match your current search or filter."}
              </Text>
            </Flex>
          ) : (
            <Box overflowX="auto" w="100%">
              <Table variant="simple" size="sm" minW="760px">
                <Thead>
                  <Tr>
                    <Th>Name</Th>
                    <Th>Code</Th>
                    <Th>HSN</Th>
                    <Th>Rate</Th>
                    <Th>Effective From</Th>
                    <Th>Effective To</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredRules.map((rule) => (
                    <Tr key={rule._id}>
                      <Td fontWeight="600" color={textColor}>
                        {rule.name}
                      </Td>
                      <Td>
                        <Badge bg="#f5f0ff" color="#5b21b6" fontFamily="mono" fontSize="xs" px={2} py={0.5}>
                          {rule.code}
                        </Badge>
                      </Td>
                      <Td fontSize="xs" color="#475569">
                        {rule.hsnCode || "—"}
                      </Td>
                      <Td fontWeight="700" color={textColor}>
                        {Number(rule.rate || 0)}%
                      </Td>
                      <Td fontSize="xs" color="#64748b">
                        {formatDisplayDate(rule.effectiveFrom)}
                      </Td>
                      <Td fontSize="xs" color="#64748b">
                        {formatDisplayDate(rule.effectiveTo)}
                      </Td>
                      <Td>
                        <Badge
                          colorScheme={rule.isActive ? (rule.isUsableNow === false ? "orange" : "green") : "gray"}
                          borderRadius="full"
                          px={2.5}
                          py={0.5}
                          fontSize="xs"
                        >
                          {!rule.isActive
                            ? "Inactive"
                            : rule.isUsableNow === false
                              ? "Scheduled / Expired"
                              : "Active"}
                        </Badge>
                      </Td>
                      <Td>
                        <HStack spacing={2}>
                          <Button
                            size="xs"
                            variant="outline"
                            leftIcon={<FaEdit />}
                            onClick={() => openEditModal(rule)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="xs"
                            variant="outline"
                            colorScheme={rule.isActive ? "orange" : "green"}
                            leftIcon={<FaPowerOff />}
                            isLoading={busyRowId === rule._id}
                            onClick={() => handleToggleStatus(rule)}
                          >
                            {rule.isActive ? "Disable" : "Activate"}
                          </Button>
                        </HStack>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </CardBody>
      </Card>

      {/* Add / Edit Tax Rule Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="md" isCentered>
        <ModalOverlay />
        <ModalContent borderRadius="18px">
          <ModalHeader fontSize="md" fontWeight="700" color={textColor}>
            {editingRule ? "Edit Tax Rule" : "Add Tax Rule"}
          </ModalHeader>
          <ModalCloseButton />
          <Box as="form" onSubmit={handleSave}>
            <ModalBody>
              <VStack spacing={4} align="stretch">
                {formError && (
                  <Box p={3} borderRadius="10px" bg="red.50" border="1px solid" borderColor="red.200">
                    <Text fontSize="xs" color="red.700" fontWeight="600">
                      {formError}
                    </Text>
                  </Box>
                )}

                <FormControl isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                    Name
                  </FormLabel>
                  <Input
                    size="sm"
                    placeholder="e.g., Apparel Standard"
                    value={formState.name}
                    onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
                  />
                </FormControl>

                <FormControl isRequired>
                  <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                    Code
                  </FormLabel>
                  <Input
                    size="sm"
                    placeholder="e.g., APPAREL_STANDARD"
                    value={formState.code}
                    onChange={(e) =>
                      setFormState((p) => ({
                        ...p,
                        code: e.target.value.toUpperCase().replace(/\s+/g, "_"),
                      }))
                    }
                  />
                  <FormHelperText fontSize="2xs">
                    Unique identifier (uppercase letters, numbers, underscores, hyphens).
                  </FormHelperText>
                </FormControl>

                <SimpleGrid columns={2} spacing={3}>
                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                      HSN Code
                    </FormLabel>
                    <Input
                      size="sm"
                      placeholder="e.g., 6204"
                      value={formState.hsnCode}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, hsnCode: e.target.value.toUpperCase() }))
                      }
                    />
                  </FormControl>

                  <FormControl isRequired>
                    <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                      Tax Rate (%)
                    </FormLabel>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      max={100}
                      size="sm"
                      placeholder="e.g., 5"
                      value={formState.rate}
                      onChange={(e) => setFormState((p) => ({ ...p, rate: e.target.value }))}
                    />
                  </FormControl>
                </SimpleGrid>

                <SimpleGrid columns={2} spacing={3}>
                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                      Effective From
                    </FormLabel>
                    <Input
                      type="date"
                      size="sm"
                      value={formState.effectiveFrom}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, effectiveFrom: e.target.value }))
                      }
                    />
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="700" color={textColor}>
                      Effective To
                    </FormLabel>
                    <Input
                      type="date"
                      size="sm"
                      value={formState.effectiveTo}
                      onChange={(e) =>
                        setFormState((p) => ({ ...p, effectiveTo: e.target.value }))
                      }
                    />
                  </FormControl>
                </SimpleGrid>

                <Flex justify="space-between" align="center" pt={1}>
                  <Box>
                    <FormLabel htmlFor="tax-rule-active-switch" fontSize="xs" fontWeight="700" m={0} color={textColor}>
                      Status
                    </FormLabel>
                    <Text fontSize="2xs" color="#6b6890">
                      Only active rules within their effective dates apply to new orders.
                    </Text>
                  </Box>
                  <HStack>
                    <Text fontSize="xs" fontWeight="600" color={formState.isActive ? "green.600" : "gray.500"}>
                      {formState.isActive ? "Active" : "Inactive"}
                    </Text>
                    <Switch
                      id="tax-rule-active-switch"
                      colorScheme="purple"
                      isChecked={formState.isActive}
                      onChange={(e) => setFormState((p) => ({ ...p, isActive: e.target.checked }))}
                    />
                  </HStack>
                </Flex>
              </VStack>
            </ModalBody>

            <ModalFooter gap={2}>
              <Button size="sm" variant="outline" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" type="submit" isLoading={isSaving}>
                Save
              </Button>
            </ModalFooter>
          </Box>
        </ModalContent>
      </Modal>
    </Flex>
  );
}
