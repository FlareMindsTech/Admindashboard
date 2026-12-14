import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tooltip,
  Tr,
  VStack,
} from "@chakra-ui/react";
import {
  FaCheckCircle,
  FaEdit,
  FaExclamationTriangle,
  FaEyeSlash,
  FaPlusCircle,
  FaPowerOff,
  FaQuestionCircle,
  FaSearch,
  FaTrash,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import SortOrderStepper, { buildShiftedSortOrders } from "components/Controls/SortOrderStepper";
import {
  getAdminFaqs,
  createFaq,
  updateFaq,
  toggleFaqStatus,
  deleteFaq,
} from "views/utils/axiosInstance";

const FAQ_CATEGORIES = [
  "General",
  "Orders & Exchanges",
  "Sizing & Fit",
  "Customization",
  "Shipping & Delivery",
  "Payments",
];

export default function FaqManagement() {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  // Data state
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | inactive

  // Create / Edit modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [formState, setFormState] = useState({
    question: "",
    answer: "",
    category: "General",
    isActive: true,
    sortOrder: "1",
  });
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Row action & delete dialog state
  const [busyRowId, setBusyRowId] = useState(null);
  const [faqToDelete, setFaqToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteCancelRef = useRef();

  const fetchFaqs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminFaqs();
      setFaqs(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      const msg = err?.message || "Failed to load FAQs";
      setError(msg);
      toast({
        title: "Failed to load FAQs",
        description: msg,
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchFaqs();
  }, [fetchFaqs]);

  const stats = useMemo(() => {
    const total = faqs.length;
    const active = faqs.filter((f) => Boolean(f.isActive)).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [faqs]);

  const availableCategories = useMemo(() => {
    const set = new Set(FAQ_CATEGORIES);
    faqs.forEach((f) => {
      if (f.category && String(f.category).trim()) {
        set.add(String(f.category).trim());
      }
    });
    return Array.from(set);
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...faqs]
      .sort((a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1))
      .filter((faq) => {
        if (statusFilter === "active" && !faq.isActive) return false;
        if (statusFilter === "inactive" && faq.isActive) return false;
        const cat = faq.category || "General";
        if (categoryFilter !== "all" && cat !== categoryFilter) return false;
        if (q) {
          const qMatch = (faq.question || "").toLowerCase().includes(q);
          const aMatch = (faq.answer || "").toLowerCase().includes(q);
          const cMatch = cat.toLowerCase().includes(q);
          return qMatch || aMatch || cMatch;
        }
        return true;
      });
  }, [faqs, searchTerm, categoryFilter, statusFilter]);

  const getNextSortOrder = () => {
    if (faqs.length === 0) return 1;
    const maxOrder = faqs.reduce((max, item) => Math.max(max, Number(item.sortOrder) || 0), 0);
    return maxOrder + 1;
  };

  const faqSortConflict = useMemo(() => {
    const num = Number(formState.sortOrder);
    if (!Number.isInteger(num) || num < 1) return null;
    return (
      faqs.find(
        (f) =>
          (!editingFaq || String(f._id) !== String(editingFaq._id)) &&
          (Number(f.sortOrder) || 1) === num
      ) || null
    );
  }, [faqs, formState.sortOrder, editingFaq]);

  const openCreateModal = () => {
    setEditingFaq(null);
    setFormError("");
    setFormState({
      question: "",
      answer: "",
      category: "General",
      isActive: true,
      sortOrder: String(getNextSortOrder()),
    });
    setIsFormOpen(true);
  };

  const openEditModal = (faq) => {
    setEditingFaq(faq);
    setFormError("");
    setFormState({
      question: faq.question || "",
      answer: faq.answer || "",
      category: faq.category || "General",
      isActive: typeof faq.isActive === "boolean" ? faq.isActive : true,
      sortOrder: String(faq.sortOrder || 1),
    });
    setIsFormOpen(true);
  };

  const closeFormModal = () => {
    if (isSaving) return;
    setIsFormOpen(false);
    setEditingFaq(null);
    setFormError("");
  };

  const handleSaveFaq = async () => {
    const cleanQuestion = formState.question.trim();
    const cleanAnswer = formState.answer.trim();
    const orderNum = Number(formState.sortOrder);

    if (!cleanQuestion) {
      setFormError("Question is required.");
      return;
    }
    if (!cleanAnswer) {
      setFormError("Answer is required.");
      return;
    }
    if (!Number.isInteger(orderNum) || orderNum < 1 || orderNum > 100000) {
      setFormError("Sort order must be a positive whole number.");
      return;
    }

    setFormError("");
    setIsSaving(true);
    try {
      const shiftedUpdates = buildShiftedSortOrders(faqs, orderNum, editingFaq?._id);
      if (shiftedUpdates.length > 0) {
        for (const { item, sortOrder } of shiftedUpdates) {
          await updateFaq(item._id, {
            question: item.question,
            answer: item.answer,
            category: item.category || "General",
            sortOrder,
            isActive: Boolean(item.isActive),
          });
        }
      }

      const payload = {
        question: cleanQuestion,
        answer: cleanAnswer,
        category: (formState.category || "General").trim() || "General",
        sortOrder: orderNum,
        isActive: Boolean(formState.isActive),
      };

      if (editingFaq) {
        const res = await updateFaq(editingFaq._id, payload);
        if (shiftedUpdates.length > 0 || !res?.data) {
          await fetchFaqs();
        } else {
          setFaqs((prev) => prev.map((f) => (f._id === res.data._id ? res.data : f)));
        }
        toast({
          title: "FAQ Updated",
          description: "FAQ changes have been saved.",
          status: "success",
        });
      } else {
        const res = await createFaq(payload);
        if (shiftedUpdates.length > 0 || !res?.data) {
          await fetchFaqs();
        } else {
          setFaqs((prev) => [...prev, res.data]);
        }
        toast({
          title: "FAQ Created",
          description: "New FAQ has been added successfully.",
          status: "success",
        });
      }
      setIsFormOpen(false);
      setEditingFaq(null);
    } catch (err) {
      const msg = err?.message || "Failed to save FAQ.";
      setFormError(msg);
      toast({
        title: editingFaq ? "Update Failed" : "Create Failed",
        description: msg,
        status: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (faq) => {
    const nextStatus = !faq.isActive;
    setBusyRowId(faq._id);
    try {
      const res = await toggleFaqStatus(faq._id, nextStatus);
      if (res?.data) {
        setFaqs((prev) => prev.map((f) => (f._id === res.data._id ? res.data : f)));
      }
      toast({
        title: nextStatus ? "FAQ Activated" : "FAQ Deactivated",
        description: nextStatus
          ? "This FAQ is now visible on the website."
          : "This FAQ is now hidden from customers.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Status Update Failed",
        description: err?.message || "Could not change FAQ status.",
        status: "error",
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const openDeleteDialog = (faq) => {
    setFaqToDelete(faq);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!faqToDelete) return;
    setIsDeleting(true);
    try {
      await deleteFaq(faqToDelete._id);
      setFaqs((prev) => prev.filter((f) => f._id !== faqToDelete._id));
      toast({
        title: "FAQ Deleted",
        description: "The FAQ has been removed.",
        status: "success",
      });
      setIsDeleteOpen(false);
      setFaqToDelete(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: err?.message || "Could not delete FAQ.",
        status: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* KPI / Status Quick-Filter Cards */}
      <Grid templateColumns={{ base: "1fr", sm: "repeat(3, 1fr)" }} gap="16px">
        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => setStatusFilter("all")}
          border={statusFilter === "all" ? "2px solid" : "1px solid"}
          borderColor={statusFilter === "all" ? customColor : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Total FAQs
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.total}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.25)"
              >
                <Icon as={FaQuestionCircle} h="18px" w="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => setStatusFilter(statusFilter === "active" ? "all" : "active")}
          border={statusFilter === "active" ? "2px solid" : "1px solid"}
          borderColor={statusFilter === "active" ? "#16a34a" : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Active FAQs
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.active}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #16a34a, #22c55e)"
                boxShadow="0 8px 18px rgba(34, 197, 94, 0.25)"
              >
                <Icon as={FaCheckCircle} h="17px" w="17px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => setStatusFilter(statusFilter === "inactive" ? "all" : "inactive")}
          border={statusFilter === "inactive" ? "2px solid" : "1px solid"}
          borderColor={statusFilter === "inactive" ? "#ea580c" : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Inactive FAQs
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.inactive}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #f97316, #fb923c)"
                boxShadow="0 8px 18px rgba(249, 115, 22, 0.25)"
              >
                <Icon as={FaEyeSlash} h="17px" w="17px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </Grid>

      {/* Main FAQ Table Card */}
      <Box minW={0}>
        <Card p={0} display="flex" flexDirection="column" overflow="hidden">
          <CardHeader
            p={{ base: "16px", md: "20px" }}
            borderBottom="1px solid"
            borderColor="rgba(124, 58, 237, 0.12)"
          >
            <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
              <Heading size="sm" fontWeight="700" color={textColor}>
                FAQ Management
              </Heading>

              <Flex
                align="center"
                gap={2}
                flexWrap="wrap"
                flex={{ base: "1 1 100%", lg: "1" }}
                justify={{ base: "flex-start", lg: "flex-end" }}
              >
                <InputGroup size="sm" maxW={{ base: "100%", md: "250px" }}>
                  <InputLeftElement pointerEvents="none">
                    <Icon as={FaSearch} color="#a29fc4" boxSize={3} />
                  </InputLeftElement>
                  <Input
                    placeholder="Search questions or answers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    pl="32px"
                    fontSize="sm"
                  />
                  {searchTerm && (
                    <InputRightElement>
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setSearchTerm("")}
                        color="#6b6890"
                      >
                        ✕
                      </Button>
                    </InputRightElement>
                  )}
                </InputGroup>

                <Select
                  size="sm"
                  maxW="175px"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  bg="rgba(255,255,255,0.85)"
                >
                  <option value="all">All Categories</option>
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>

                <Select
                  size="sm"
                  maxW="130px"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  bg="rgba(255,255,255,0.85)"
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
                  flexShrink={0}
                >
                  Add FAQ
                </Button>
              </Flex>
            </Flex>
          </CardHeader>

          <CardBody p={0}>
            {loading ? (
              <Flex justify="center" align="center" py={12}>
                <Spinner size="lg" color={customColor} />
                <Text ml={3} fontSize="sm" color="#6b6890">
                  Loading FAQs...
                </Text>
              </Flex>
            ) : error ? (
              <Flex direction="column" align="center" justify="center" py={12} px={4} gap={3}>
                <Icon as={FaExclamationTriangle} color="red.500" boxSize={7} />
                <Text fontSize="sm" color="red.600" textAlign="center">
                  {error}
                </Text>
                <Button size="sm" variant="outline" onClick={fetchFaqs}>
                  Retry
                </Button>
              </Flex>
            ) : (
              <Box overflowX="auto" w="100%">
                <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="720px">
                  <Thead>
                    <Tr>
                      <Th>Order</Th>
                      <Th>Question</Th>
                      <Th>Category</Th>
                      <Th>Status</Th>
                      <Th>Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody bg="transparent">
                    {filteredFaqs.length > 0 ? (
                      filteredFaqs.map((faq) => {
                        const isActive = Boolean(faq.isActive);
                        return (
                          <Tr key={faq._id}>
                            <Td w="80px">
                              <Badge
                                bg="#f5f0ff"
                                color="#5b21b6"
                                borderRadius="md"
                                px={2.5}
                                py={1}
                                fontWeight="700"
                              >
                                {faq.sortOrder || 1}
                              </Badge>
                            </Td>

                            <Td maxW="420px">
                              <Text fontWeight="700" fontSize="sm" color={textColor}>
                                {faq.question}
                              </Text>
                              <Text fontSize="xs" color="#6b6890" noOfLines={2} mt={0.5}>
                                {faq.answer}
                              </Text>
                            </Td>

                            <Td>
                              <Badge
                                bg="#ede9fe"
                                color="#6d28d9"
                                px={3}
                                py={1}
                                borderRadius="full"
                                fontSize="xs"
                                fontWeight="600"
                              >
                                {faq.category || "General"}
                              </Badge>
                            </Td>

                            <Td>
                              <Tooltip
                                label={
                                  isActive
                                    ? "Click to deactivate (hide from website)"
                                    : "Click to activate (show on website)"
                                }
                              >
                                <Button
                                  size="xs"
                                  px={3}
                                  py={1}
                                  h="26px"
                                  borderRadius="full"
                                  fontWeight="700"
                                  bg={isActive ? "#dcfce7" : "#f1f5f9"}
                                  color={isActive ? "#15803d" : "#475569"}
                                  _hover={{
                                    bg: isActive ? "#bbf7d0" : "#e2e8f0",
                                  }}
                                  isLoading={busyRowId === faq._id}
                                  onClick={() => handleToggleStatus(faq)}
                                >
                                  {isActive ? "Active" : "Inactive"}
                                </Button>
                              </Tooltip>
                            </Td>

                            <Td>
                              <Flex align="center" gap={2}>
                                <Tooltip label="Edit FAQ">
                                  <IconButton
                                    aria-label="Edit FAQ"
                                    icon={<FaEdit />}
                                    size="xs"
                                    variant="outline"
                                    color={customColor}
                                    borderColor="rgba(124, 58, 237, 0.3)"
                                    onClick={() => openEditModal(faq)}
                                  />
                                </Tooltip>

                                <Tooltip label={isActive ? "Deactivate" : "Activate"}>
                                  <IconButton
                                    aria-label={isActive ? "Deactivate FAQ" : "Activate FAQ"}
                                    icon={<FaPowerOff />}
                                    size="xs"
                                    variant="outline"
                                    color={isActive ? "orange.500" : "green.600"}
                                    borderColor={isActive ? "orange.300" : "green.300"}
                                    isLoading={busyRowId === faq._id}
                                    onClick={() => handleToggleStatus(faq)}
                                  />
                                </Tooltip>

                                <Tooltip label="Delete FAQ">
                                  <IconButton
                                    aria-label="Delete FAQ"
                                    icon={<FaTrash />}
                                    size="xs"
                                    bg="rgba(255,255,255,0.85)"
                                    color="red.500"
                                    border="1px"
                                    borderColor="red.300"
                                    _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                    onClick={() => openDeleteDialog(faq)}
                                  />
                                </Tooltip>
                              </Flex>
                            </Td>
                          </Tr>
                        );
                      })
                    ) : (
                      <Tr _hover={{ bg: "transparent" }}>
                        <Td colSpan={5} textAlign="center" py="36px">
                          <Text fontSize="sm" color="#6b6890">
                            {faqs.length === 0
                              ? "No FAQs created yet. Click 'Add FAQ' to publish your first question & answer."
                              : "No FAQs match the current filters."}
                          </Text>
                        </Td>
                      </Tr>
                    )}
                  </Tbody>
                </Table>
              </Box>
            )}
          </CardBody>
        </Card>
      </Box>

      {/* Create / Edit FAQ Modal */}
      <Modal isOpen={isFormOpen} onClose={closeFormModal} size="lg" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color={textColor}>
            {editingFaq ? "Edit FAQ" : "Create FAQ"}
          </ModalHeader>
          <ModalCloseButton isDisabled={isSaving} />
          <ModalBody pb={4}>
            <VStack spacing={4} align="stretch">
              {formError && (
                <Box
                  p={2.5}
                  borderRadius="10px"
                  bg="red.50"
                  border="1px solid"
                  borderColor="red.200"
                >
                  <Text fontSize="xs" color="red.600" fontWeight="600">
                    {formError}
                  </Text>
                </Box>
              )}

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">
                  Question
                </FormLabel>
                <Input
                  size="sm"
                  placeholder="e.g., Can I exchange or return my order?"
                  maxLength={300}
                  value={formState.question}
                  onChange={(e) => setFormState((p) => ({ ...p, question: e.target.value }))}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">
                  Answer
                </FormLabel>
                <Textarea
                  size="sm"
                  rows={4}
                  placeholder="Enter clear answer text for customers..."
                  maxLength={3000}
                  value={formState.answer}
                  onChange={(e) => setFormState((p) => ({ ...p, answer: e.target.value }))}
                />
              </FormControl>

              <Grid templateColumns={{ base: "1fr", sm: "repeat(3, 1fr)" }} gap={3}>
                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">
                    Category
                  </FormLabel>
                  <Select
                    size="sm"
                    value={formState.category}
                    onChange={(e) => setFormState((p) => ({ ...p, category: e.target.value }))}
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">
                    Status
                  </FormLabel>
                  <Select
                    size="sm"
                    value={formState.isActive ? "active" : "inactive"}
                    onChange={(e) =>
                      setFormState((p) => ({ ...p, isActive: e.target.value === "active" }))
                    }
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                </FormControl>

                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">
                    Sort Order
                  </FormLabel>
                  <SortOrderStepper
                    value={formState.sortOrder}
                    min={1}
                    max={100000}
                    onChange={(nextVal) => setFormState((p) => ({ ...p, sortOrder: nextVal }))}
                  />
                  {faqSortConflict && (
                    <Text fontSize="11px" color="#6d28d9" mt={1} fontWeight="600">
                      Order {formState.sortOrder} is used — saving will set this to #{formState.sortOrder} and shift others.
                    </Text>
                  )}
                </FormControl>
              </Grid>
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button size="sm" variant="outline" onClick={closeFormModal} isDisabled={isSaving}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleSaveFaq}
              isLoading={isSaving}
              loadingText="Saving..."
            >
              Save
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={isDeleteOpen}
        leastDestructiveRef={deleteCancelRef}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="20px">
            <AlertDialogHeader fontSize="lg" fontWeight="700" color={textColor}>
              Delete FAQ
            </AlertDialogHeader>

            <AlertDialogBody>
              <Text fontSize="sm" color="#4b476e">
                Are you sure you want to permanently delete this FAQ?
              </Text>
              {faqToDelete && (
                <Box
                  mt={3}
                  p={3}
                  borderRadius="10px"
                  bg="rgba(124, 58, 237, 0.06)"
                  border="1px solid rgba(124, 58, 237, 0.16)"
                >
                  <Text fontSize="sm" fontWeight="600" color={textColor}>
                    {faqToDelete.question}
                  </Text>
                </Box>
              )}
            </AlertDialogBody>

            <AlertDialogFooter gap={2}>
              <Button
                ref={deleteCancelRef}
                size="sm"
                variant="outline"
                onClick={() => setIsDeleteOpen(false)}
                isDisabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                colorScheme="red"
                onClick={handleConfirmDelete}
                isLoading={isDeleting}
                loadingText="Deleting..."
              >
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Flex>
  );
}
