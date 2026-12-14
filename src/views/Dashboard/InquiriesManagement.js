import React, { useState, useEffect, useCallback, useRef } from "react";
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
  SimpleGrid,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tooltip,
  Tr,
  VStack,
} from "@chakra-ui/react";
import {
  FaClock,
  FaEnvelope,
  FaExclamationTriangle,
  FaEye,
  FaInbox,
  FaPhone,
  FaSearch,
  FaSyncAlt,
  FaTrash,
  FaUser,
  FaWhatsapp,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import { getAllReports, deleteReport } from "views/utils/axiosInstance";

const formatDateTime = (raw) => {
  if (!raw) return "—";
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const buildWhatsAppReplyUrl = (report) => {
  const digits = String(report?.phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(
    `Hi ${report?.name || ""}, thank you for reaching out to Label Aadvi regarding your inquiry.`
  );
  return `https://wa.me/${fullNumber}?text=${text}`;
};

export default function InquiriesManagement() {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  const [reports, setReports] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedReport, setSelectedReport] = useState(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  const [reportToDelete, setReportToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteCancelRef = useRef();

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAllReports({
        page,
        limit: 20,
        ...(activeSearch ? { search: activeSearch } : {}),
      });
      setReports(Array.isArray(res?.reports) ? res.reports : []);
      setTotalCount(Number(res?.count || 0));
      setTotalPages(Math.max(1, Number(res?.totalPages || 1)));
    } catch (err) {
      setError(err?.message || "Failed to load customer enquiries.");
    } finally {
      setLoading(false);
    }
  }, [page, activeSearch]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Debounce search query cleanly
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setActiveSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleConfirmDelete = async () => {
    if (!reportToDelete) return;
    setIsDeleting(true);
    try {
      await deleteReport(reportToDelete._id);
      toast({
        title: "Enquiry Deleted",
        description: `Enquiry from ${reportToDelete.name} removed.`,
        status: "success",
      });
      setIsDeleteOpen(false);
      setReportToDelete(null);
      if (selectedReport?._id === reportToDelete._id) {
        setIsViewOpen(false);
        setSelectedReport(null);
      }
      await fetchReports();
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: err?.message || "Could not delete enquiry.",
        status: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const recentCount = reports.filter((r) => {
    if (!r.createdAt) return false;
    return Date.now() - new Date(r.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* Summary KPIs */}
      <SimpleGrid columns={{ base: 1, md: 3 }} spacing="16px" w="100%">
        <Card minH="78px" p={{ base: 3, md: 4 }} bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Total Enquiries
                </StatLabel>
                <StatNumber fontSize="20px" color={textColor} fontWeight="700">
                  {totalCount}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.25)"
              >
                <Icon as={FaInbox} w="18px" h="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }} bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Recent (7 Days on Page)
                </StatLabel>
                <StatNumber fontSize="20px" color="green.600" fontWeight="700">
                  {recentCount}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #16a34a, #22c55e)"
                boxShadow="0 8px 18px rgba(34, 197, 94, 0.25)"
              >
                <Icon as={FaClock} w="18px" h="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="78px" p={{ base: 3, md: 4 }} bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Page
                </StatLabel>
                <StatNumber fontSize="20px" color={textColor} fontWeight="700">
                  {page} / {totalPages}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #822735, #a83246)"
                boxShadow="0 8px 18px rgba(130, 39, 53, 0.25)"
              >
                <Icon as={FaEnvelope} w="18px" h="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Main Inquiries Table Card */}
      <Card bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)" overflowX="auto" w="100%">
        <CardHeader pb="16px">
          <Flex
            direction={{ base: "column", md: "row" }}
            justify="space-between"
            align={{ base: "stretch", md: "center" }}
            gap={4}
            w="100%"
          >
            <Box>
              <Heading size="md" color={textColor}>
                Customer Enquiries &amp; Messages
              </Heading>
              <Text fontSize="xs" color="#6b6890" mt={1}>
                Messages submitted from the Contact Us &ldquo;Craft Your Message&rdquo; form.
              </Text>
            </Box>

            <Flex gap={3} wrap="wrap" align="center">
              <InputGroup size="sm" w={{ base: "100%", sm: "260px" }}>
                <InputLeftElement pointerEvents="none">
                  <FaSearch color="#9ca3af" />
                </InputLeftElement>
                <Input
                  placeholder="Search name, email, phone..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  borderRadius="10px"
                />
                {searchInput && (
                  <InputRightElement>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setSearchInput("")}
                      aria-label="Clear search"
                    >
                      ×
                    </Button>
                  </InputRightElement>
                )}
              </InputGroup>

              <Button
                size="sm"
                variant="outline"
                colorScheme="purple"
                leftIcon={<FaSyncAlt />}
                borderRadius="10px"
                onClick={fetchReports}
                isLoading={loading}
              >
                Refresh
              </Button>
            </Flex>
          </Flex>
        </CardHeader>

        <CardBody>
          {loading ? (
            <Flex justify="center" align="center" py={12}>
              <Spinner size="lg" color={customColor} />
            </Flex>
          ) : error ? (
            <Flex direction="column" align="center" justify="center" py={10} gap={3} color="red.500">
              <FaExclamationTriangle size={28} />
              <Text fontWeight="600">{error}</Text>
              <Button size="sm" onClick={fetchReports}>
                Retry
              </Button>
            </Flex>
          ) : reports.length === 0 ? (
            <Flex direction="column" align="center" justify="center" py={12} gap={2}>
              <Text fontWeight="600" color="#6b6890">
                {activeSearch
                  ? "No enquiries match your search."
                  : "No customer enquiries submitted yet."}
              </Text>
            </Flex>
          ) : (
            <>
              <Box overflowX="auto" w="100%">
                <Table variant="simple" size="sm">
                  <Thead>
                    <Tr>
                      <Th minW="155px">Date</Th>
                      <Th minW="180px">Customer</Th>
                      <Th minW="210px">Contact</Th>
                      <Th minW="260px">Message</Th>
                      <Th textAlign="right" minW="110px">
                        Actions
                      </Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {reports.map((rep) => {
                      const accountName = rep.user
                        ? `${rep.user.firstName || ""} ${rep.user.lastName || ""}`.trim()
                        : "";
                      return (
                        <Tr key={rep._id} _hover={{ bg: "#faf8ff" }}>
                          <Td fontSize="xs" color="#475569">
                            {formatDateTime(rep.createdAt)}
                          </Td>

                          <Td>
                            <VStack align="start" spacing={0.5}>
                              <Text fontWeight="bold" color={textColor}>
                                {rep.name}
                              </Text>
                              {accountName && (
                                <Text fontSize="11px" color="#6b6890">
                                  Account: {accountName}
                                </Text>
                              )}
                            </VStack>
                          </Td>

                          <Td>
                            <VStack align="start" spacing={0.5}>
                              <Text fontSize="xs" color="#334155">
                                {rep.email}
                              </Text>
                              {rep.phone && (
                                <Text fontSize="xs" color="#64748b">
                                  {rep.phone}
                                </Text>
                              )}
                            </VStack>
                          </Td>

                          <Td maxW="360px">
                            <Text fontSize="sm" color="#334155" noOfLines={2}>
                              {rep.message}
                            </Text>
                          </Td>

                          <Td textAlign="right">
                            <HStack justify="flex-end" spacing={1.5}>
                              <Tooltip label="Read Full Enquiry">
                                <IconButton
                                  size="xs"
                                  aria-label="View Enquiry"
                                  icon={<FaEye />}
                                  variant="outline"
                                  colorScheme="purple"
                                  onClick={() => {
                                    setSelectedReport(rep);
                                    setIsViewOpen(true);
                                  }}
                                />
                              </Tooltip>

                              <Tooltip label="Delete Enquiry">
                                <IconButton
                                  size="xs"
                                  aria-label="Delete Enquiry"
                                  icon={<FaTrash />}
                                  variant="outline"
                                  colorScheme="red"
                                  onClick={() => {
                                    setReportToDelete(rep);
                                    setIsDeleteOpen(true);
                                  }}
                                />
                              </Tooltip>
                            </HStack>
                          </Td>
                        </Tr>
                      );
                    })}
                  </Tbody>
                </Table>
              </Box>

              {totalPages > 1 && (
                <Flex justify="space-between" align="center" mt={4} pt={3} borderTop="1px solid #f1f5f9">
                  <Text fontSize="xs" color="#64748b">
                    Showing page {page} of {totalPages} ({totalCount} total)
                  </Text>
                  <HStack spacing={2}>
                    <Button
                      size="xs"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      isDisabled={page <= 1}
                    >
                      Previous
                    </Button>
                    <Button
                      size="xs"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      isDisabled={page >= totalPages}
                    >
                      Next
                    </Button>
                  </HStack>
                </Flex>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* Inquiry Details Modal */}
      <Modal isOpen={isViewOpen} onClose={() => setIsViewOpen(false)} size="lg" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="18px">
          <ModalHeader borderBottom="1px solid #f1f5f9">
            Customer Enquiry Details
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            {selectedReport && (
              <VStack align="stretch" spacing={4}>
                <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
                  <Badge colorScheme="purple" borderRadius="full" px={3} py={0.5}>
                    {selectedReport.label || "other"}
                  </Badge>
                  <Text fontSize="xs" color="#64748b">
                    Submitted {formatDateTime(selectedReport.createdAt)}
                  </Text>
                </Flex>

                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} bg="#faf8ff" p={4} borderRadius="12px">
                  <HStack align="start" spacing={2.5}>
                    <FaUser color="#7c3aed" style={{ marginTop: "3px" }} />
                    <Box>
                      <Text fontSize="11px" fontWeight="bold" color="#6b6890" textTransform="uppercase">
                        Sender Name
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={textColor}>
                        {selectedReport.name}
                      </Text>
                    </Box>
                  </HStack>

                  <HStack align="start" spacing={2.5}>
                    <FaEnvelope color="#7c3aed" style={{ marginTop: "3px" }} />
                    <Box>
                      <Text fontSize="11px" fontWeight="bold" color="#6b6890" textTransform="uppercase">
                        Email
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={textColor} wordBreak="break-word">
                        {selectedReport.email}
                      </Text>
                    </Box>
                  </HStack>

                  <HStack align="start" spacing={2.5}>
                    <FaPhone color="#7c3aed" style={{ marginTop: "3px" }} />
                    <Box>
                      <Text fontSize="11px" fontWeight="bold" color="#6b6890" textTransform="uppercase">
                        Phone / WhatsApp
                      </Text>
                      <Text fontSize="sm" fontWeight="600" color={textColor}>
                        {selectedReport.phone || "Not provided"}
                      </Text>
                    </Box>
                  </HStack>

                  {selectedReport.user && (
                    <Box>
                      <Text fontSize="11px" fontWeight="bold" color="#6b6890" textTransform="uppercase">
                        Registered Account
                      </Text>
                      <Text fontSize="sm" color="#475569">
                        {`${selectedReport.user.firstName || ""} ${selectedReport.user.lastName || ""}`.trim() ||
                          selectedReport.user.email}
                      </Text>
                    </Box>
                  )}
                </SimpleGrid>

                <Box bg="#ffffff" border="1px solid #e2e8f0" p={4} borderRadius="12px">
                  <Text fontSize="11px" fontWeight="bold" color="#6b6890" textTransform="uppercase" mb={2}>
                    Message / Custom Request
                  </Text>
                  <Text fontSize="sm" color={textColor} whiteSpace="pre-wrap" lineHeight="1.6">
                    {selectedReport.message}
                  </Text>
                </Box>
              </VStack>
            )}
          </ModalBody>
          <ModalFooter borderTop="1px solid #f1f5f9" gap={2} flexWrap="wrap">
            {selectedReport?.email && (
              <Button
                as="a"
                href={`mailto:${selectedReport.email}?subject=${encodeURIComponent(
                  "Re: Your Label Aadvi Enquiry"
                )}`}
                size="sm"
                leftIcon={<FaEnvelope />}
                colorScheme="purple"
                variant="outline"
              >
                Reply via Email
              </Button>
            )}
            {selectedReport && buildWhatsAppReplyUrl(selectedReport) && (
              <Button
                as="a"
                href={buildWhatsAppReplyUrl(selectedReport)}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                leftIcon={<FaWhatsapp />}
                colorScheme="green"
              >
                Reply on WhatsApp
              </Button>
            )}
            <Button size="sm" onClick={() => setIsViewOpen(false)}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        isOpen={isDeleteOpen}
        leastDestructiveRef={deleteCancelRef}
        onClose={() => !isDeleting && setIsDeleteOpen(false)}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent borderRadius="16px">
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              Delete Enquiry
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to delete the enquiry from{" "}
              <strong>{reportToDelete?.name}</strong>?
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button
                ref={deleteCancelRef}
                onClick={() => setIsDeleteOpen(false)}
                isDisabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                colorScheme="red"
                ml={3}
                onClick={handleConfirmDelete}
                isLoading={isDeleting}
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
