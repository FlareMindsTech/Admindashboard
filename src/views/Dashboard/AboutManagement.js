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
  FormHelperText,
  FormLabel,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Image,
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
  SimpleGrid,
  Spinner,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  Tag,
  TagCloseButton,
  TagLabel,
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
  FaCloudUploadAlt,
  FaEdit,
  FaExclamationTriangle,
  FaEye,
  FaEyeSlash,
  FaFilm,
  FaInstagram,
  FaLayerGroup,
  FaPlus,
  FaPlusCircle,
  FaPowerOff,
  FaSearch,
  FaTrash,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import SortOrderStepper, { buildShiftedSortOrders } from "components/Controls/SortOrderStepper";
import AboutCardPreview from "components/About/AboutCardPreview";
import {
  getAdminAboutCards,
  createAboutCard,
  updateAboutCard,
  toggleAboutCardStatus,
  reorderAboutCards,
  deleteAboutCard,
  getAllProducts,
  SERVER_BASE_URL,
} from "views/utils/axiosInstance";
import { compressImageForUpload } from "views/utils/imageCompression";

const ACCEPTED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const deriveInstagramUrl = (handle) => {
  const cleanHandle = String(handle || "")
    .trim()
    .replace(/^@+/, "");
  if (/^[A-Za-z0-9_.]{1,60}$/.test(cleanHandle)) {
    return `https://www.instagram.com/${cleanHandle}/`;
  }
  return "";
};

const EMPTY_FORM = {
  productId: "",
  productCode: "",
  categoryLabel: "",
  title: "",
  description: "",
  price: "",
  badge: "",
  instagramHandle: "@label_aadvi",
  reelUrl: "",
  featureTags: [],
  atelierNotes: "",
  inquireUrl: "",
  status: "Active",
  displayOrder: "1",
};

const isValidOptionalHttpUrl = (value) => {
  const clean = String(value || "").trim();
  if (!clean) return true;
  try {
    const parsed = new URL(clean);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const resolveImageSrc = (raw) => {
  if (!raw || typeof raw !== "string") return "";
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("blob:")) {
    return raw;
  }
  const cleanPath = raw.replace(/^\/+/, "");
  return SERVER_BASE_URL ? `${SERVER_BASE_URL}/${cleanPath}` : `/${cleanPath}`;
};

export default function AboutManagement() {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  // Data state
  const [cards, setCards] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit Modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCard, setEditingCard] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [tagInput, setTagInput] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef();

  // Preview & Delete Dialog state
  const [previewCard, setPreviewCard] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [busyRowId, setBusyRowId] = useState(null);
  const [cardToDelete, setCardToDelete] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteCancelRef = useRef();

  const revokeBlobPreview = useCallback((url) => {
    if (url && typeof url === "string" && url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeBlobPreview(imagePreviewUrl);
    };
  }, [imagePreviewUrl, revokeBlobPreview]);

  const fetchCards = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [aboutRes, prodRes] = await Promise.all([
        getAdminAboutCards(),
        getAllProducts().catch(() => ({ data: [] })),
      ]);
      const rows = Array.isArray(aboutRes?.data) ? aboutRes.data : [];
      rows.sort((a, b) => (Number(a.displayOrder) || 1) - (Number(b.displayOrder) || 1));
      setCards(rows);
      const prodRows = Array.isArray(prodRes?.data)
        ? prodRes.data
        : Array.isArray(prodRes?.products)
          ? prodRes.products
          : [];
      setProducts(prodRows);
    } catch (err) {
      setError(err?.message || "Failed to load About cards.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const stats = useMemo(() => {
    const total = cards.length;
    const active = cards.filter((c) => c.status === "Active").length;
    const inactive = total - active;
    const withReels = cards.filter((c) => Boolean(String(c.reelUrl || "").trim())).length;
    return { total, active, inactive, withReels };
  }, [cards]);

  const filteredCards = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return cards.filter((card) => {
      if (statusFilter === "active" && card.status !== "Active") return false;
      if (statusFilter === "inactive" && card.status !== "Inactive") return false;
      if (!query) return true;
      const inTags = Array.isArray(card.featureTags)
        ? card.featureTags.some((t) => String(t).toLowerCase().includes(query))
        : false;
      return (
        String(card.title || "").toLowerCase().includes(query) ||
        String(card.productCode || "").toLowerCase().includes(query) ||
        String(card.categoryLabel || "").toLowerCase().includes(query) ||
        String(card.description || "").toLowerCase().includes(query) ||
        inTags
      );
    });
  }, [cards, searchTerm, statusFilter]);

  const nextDisplayOrder = useMemo(() => {
    const maxOrder = cards.reduce((acc, item) => Math.max(acc, Number(item.displayOrder) || 0), 0);
    return String(maxOrder + 1);
  }, [cards]);

  const closeFormModal = () => {
    if (isSaving) return;
    revokeBlobPreview(imagePreviewUrl);
    setSelectedImageFile(null);
    setImagePreviewUrl("");
    setTagInput("");
    setFormError("");
    setEditingCard(null);
    setIsFormOpen(false);
  };

  const openCreateModal = () => {
    revokeBlobPreview(imagePreviewUrl);
    setEditingCard(null);
    setFormState({
      ...EMPTY_FORM,
      displayOrder: nextDisplayOrder,
    });
    setTagInput("");
    setSelectedImageFile(null);
    setImagePreviewUrl("");
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (card) => {
    revokeBlobPreview(imagePreviewUrl);
    setEditingCard(card);
    setFormState({
      productId: card.productId ? String(card.productId) : "",
      productCode: card.productCode || "",
      categoryLabel: card.categoryLabel || "",
      title: card.title || "",
      description: card.description || "",
      price:
        card.price !== undefined && card.price !== null && card.price !== ""
          ? String(card.price)
          : "",
      badge: card.badge || "",
      instagramHandle: card.instagramHandle || "@label_aadvi",
      reelUrl: card.reelUrl || "",
      featureTags: Array.isArray(card.featureTags) ? [...card.featureTags] : [],
      atelierNotes: card.atelierNotes || "",
      inquireUrl: card.inquireUrl || "",
      status: card.status === "Inactive" ? "Inactive" : "Active",
      displayOrder: String(card.displayOrder || 1),
    });
    setTagInput("");
    setSelectedImageFile(null);
    setImagePreviewUrl(resolveImageSrc(card.image));
    setFormError("");
    setIsFormOpen(true);
  };

  const openPreviewModal = (card) => {
    setPreviewCard({
      ...card,
      image: resolveImageSrc(card.image),
    });
    setIsPreviewOpen(true);
  };

  const handleLinkedProductChange = (prodId) => {
    const selected = products.find((p) => String(p._id) === String(prodId));
    setFormState((prev) => {
      const next = { ...prev, productId: prodId };
      if (selected) {
        if (!prev.title.trim() && selected.name) next.title = selected.name;
        const firstSku = Array.isArray(selected.variants) && selected.variants[0]?.sku;
        if (!prev.productCode.trim() && firstSku) next.productCode = firstSku;
        const firstCat =
          typeof selected.category === "object" ? selected.category?.name : "";
        if (!prev.categoryLabel.trim() && firstCat) {
          next.categoryLabel = firstCat.toUpperCase();
        }
      }
      return next;
    });
  };

  const handleImageFileSelect = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    const ext = `.${(rawFile.name.split(".").pop() || "").toLowerCase()}`;
    const mime = (rawFile.type || "").toLowerCase();
    const validType =
      ACCEPTED_IMAGE_EXTENSIONS.includes(ext) &&
      ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"].includes(mime);

    if (!validType) {
      toast({
        title: "Invalid Image File",
        description: "Only JPG, PNG, WebP, and AVIF image files are allowed.",
        status: "error",
      });
      e.target.value = "";
      return;
    }

    if (rawFile.size > MAX_UPLOAD_BYTES) {
      toast({
        title: "File Too Large",
        description: "Image must be 15 MB or smaller.",
        status: "error",
      });
      e.target.value = "";
      return;
    }

    setIsCompressingImage(true);
    try {
      const processedFile = await compressImageForUpload(rawFile, {
        maxSizeBytes: 750 * 1024,
        maxDimension: 1400,
      });
      revokeBlobPreview(imagePreviewUrl);
      const preview = URL.createObjectURL(processedFile);
      setSelectedImageFile(processedFile);
      setImagePreviewUrl(preview);
      setFormError("");
    } catch (err) {
      toast({
        title: "Image Processing Failed",
        description: err?.message || "Could not prepare selected image for upload.",
        status: "error",
      });
    } finally {
      setIsCompressingImage(false);
    }
  };

  const handleAddTag = () => {
    const clean = tagInput.trim();
    if (!clean) return;
    if (clean.length > 60) {
      setFormError("Feature tag cannot exceed 60 characters.");
      return;
    }
    if (formState.featureTags.length >= 12) {
      setFormError("Maximum 12 feature tags allowed.");
      return;
    }
    const exists = formState.featureTags.some((t) => t.toLowerCase() === clean.toLowerCase());
    if (!exists) {
      setFormState((prev) => ({
        ...prev,
        featureTags: [...prev.featureTags, clean],
      }));
    }
    setTagInput("");
    setFormError("");
  };

  const handleRemoveTag = (indexToRemove) => {
    setFormState((prev) => ({
      ...prev,
      featureTags: prev.featureTags.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError("");

    const cleanTitle = formState.title.trim();
    if (!cleanTitle) {
      setFormError("Product title is required.");
      return;
    }
    if (!editingCard && !selectedImageFile) {
      setFormError("Please upload a main image for this showcase card.");
      return;
    }
    if (formState.price !== "") {
      const numPrice = Number(formState.price);
      if (!Number.isFinite(numPrice) || numPrice < 0) {
        setFormError("Price must be a valid non-negative number.");
        return;
      }
    }
    if (!isValidOptionalHttpUrl(formState.reelUrl)) {
      setFormError("Reel URL must start with http:// or https://.");
      return;
    }
    if (!isValidOptionalHttpUrl(formState.inquireUrl)) {
      setFormError("Inquire URL must start with http:// or https://.");
      return;
    }

    const orderNum = Number(formState.displayOrder);
    if (!Number.isInteger(orderNum) || orderNum < 1) {
      setFormError("Display order must be a whole number (1 or greater).");
      return;
    }

    // Shift colliding existing cards cleanly when saving a taken displayOrder
    const mappedForShift = cards.map((c) => ({ ...c, sortOrder: Number(c.displayOrder) || 1 }));
    const shifted = buildShiftedSortOrders(
      mappedForShift,
      orderNum,
      editingCard ? editingCard._id : null
    );

    const fd = new FormData();
    if (formState.productId) fd.append("productId", formState.productId);
    else if (editingCard) fd.append("productId", "");
    fd.append("productCode", formState.productCode.trim());
    fd.append("categoryLabel", formState.categoryLabel.trim());
    fd.append("title", cleanTitle);
    fd.append("description", formState.description.trim());
    fd.append("price", formState.price !== "" ? String(Number(formState.price)) : "");
    fd.append("badge", formState.badge.trim());
    const resolvedHandle = formState.instagramHandle.trim() || "@label_aadvi";
    fd.append("instagramHandle", resolvedHandle);
    fd.append("instagramUrl", deriveInstagramUrl(resolvedHandle));
    fd.append("reelUrl", formState.reelUrl.trim());
    fd.append("featureTags", JSON.stringify(formState.featureTags));
    fd.append("atelierNotes", formState.atelierNotes);
    fd.append("inquireUrl", formState.inquireUrl.trim());
    fd.append("status", formState.status);
    fd.append("displayOrder", String(orderNum));
    if (selectedImageFile) {
      fd.append("image", selectedImageFile);
    }

    setIsSaving(true);
    try {
      if (shifted.length > 0) {
        await reorderAboutCards({
          items: shifted.map(({ item, sortOrder }) => ({
            _id: item._id,
            displayOrder: sortOrder,
          })),
        });
      }

      if (editingCard) {
        await updateAboutCard(editingCard._id, fd);
        toast({
          title: "About Card Updated",
          description: `"${cleanTitle}" saved successfully.`,
          status: "success",
        });
      } else {
        await createAboutCard(fd);
        toast({
          title: "About Card Created",
          description: `"${cleanTitle}" added to the showcase.`,
          status: "success",
        });
      }
      await fetchCards();
      closeFormModal();
    } catch (err) {
      setFormError(err?.message || "Failed to save About card.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (card) => {
    const nextStatus = card.status === "Active" ? "Inactive" : "Active";
    setBusyRowId(card._id);
    try {
      const res = await toggleAboutCardStatus(card._id, nextStatus);
      const updated = res?.data;
      if (updated) {
        setCards((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      } else {
        await fetchCards();
      }
      toast({
        title: `Card ${nextStatus}`,
        description: `"${card.title}" is now ${nextStatus.toLowerCase()}.`,
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Status Update Failed",
        description: err?.message || "Could not update card status.",
        status: "error",
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleInlineOrderChange = async (card, nextOrderStr) => {
    const nextOrder = Number(nextOrderStr);
    if (!Number.isInteger(nextOrder) || nextOrder < 1 || nextOrder === Number(card.displayOrder)) {
      return;
    }

    const mappedForShift = cards.map((c) => ({ ...c, sortOrder: Number(c.displayOrder) || 1 }));
    const shifted = buildShiftedSortOrders(mappedForShift, nextOrder, card._id);

    setBusyRowId(card._id);
    try {
      const updates = [
        { _id: card._id, displayOrder: nextOrder },
        ...shifted.map(({ item, sortOrder }) => ({ _id: item._id, displayOrder: sortOrder })),
      ];
      await reorderAboutCards({ items: updates });
      await fetchCards();
      toast({
        title: "Display Order Updated",
        description: `"${card.title}" moved to position #${nextOrder}.`,
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Reorder Failed",
        description: err?.message || "Could not reorder About cards.",
        status: "error",
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!cardToDelete) return;
    setIsDeleting(true);
    try {
      await deleteAboutCard(cardToDelete._id);
      setCards((prev) => prev.filter((c) => c._id !== cardToDelete._id));
      toast({
        title: "About Card Deleted",
        description: `"${cardToDelete.title}" has been removed.`,
        status: "success",
      });
      setIsDeleteOpen(false);
      setCardToDelete(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: err?.message || "Could not delete About card.",
        status: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Live preview object constructed from modal form state
  const liveFormPreviewCard = useMemo(() => {
    const linked = products.find((p) => String(p._id) === String(formState.productId));
    let resolvedPrice = formState.price !== "" ? Number(formState.price) : null;
    if (resolvedPrice === null && linked) {
      const variantPrice = Array.isArray(linked.variants) && linked.variants[0]?.price;
      if (variantPrice !== undefined) resolvedPrice = Number(variantPrice);
      else if (linked.price !== undefined) resolvedPrice = Number(linked.price);
    }
    return {
      ...formState,
      price: resolvedPrice,
      image: imagePreviewUrl || (editingCard ? resolveImageSrc(editingCard.image) : ""),
    };
  }, [formState, products, imagePreviewUrl, editingCard]);

  return (
    <Flex direction="column" pt={{ base: "120px", md: "75px" }} px={{ base: 2, md: 4 }}>
      {/* Summary KPIs */}
      <SimpleGrid columns={{ sm: 1, md: 2, xl: 4 }} spacing="20px" mb="24px">
        <Card minH="83px" bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody>
            <Flex align="center" justify="space-between" w="100%">
              <Stat>
                <StatLabel fontSize="xs" color="#6b6890" fontWeight="bold" textTransform="uppercase">
                  Total About Cards
                </StatLabel>
                <StatNumber fontSize="xl" color={textColor} fontWeight="bold">
                  {stats.total}
                </StatNumber>
              </Stat>
              <IconBox h="44px" w="44px" bg={customColor} color="white">
                <Icon as={FaLayerGroup} w="20px" h="20px" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="83px" bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody>
            <Flex align="center" justify="space-between" w="100%">
              <Stat>
                <StatLabel fontSize="xs" color="#6b6890" fontWeight="bold" textTransform="uppercase">
                  Active on Website
                </StatLabel>
                <StatNumber fontSize="xl" color="green.600" fontWeight="bold">
                  {stats.active}
                </StatNumber>
              </Stat>
              <IconBox h="44px" w="44px" bg="#22c55e" color="white">
                <Icon as={FaCheckCircle} w="20px" h="20px" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="83px" bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody>
            <Flex align="center" justify="space-between" w="100%">
              <Stat>
                <StatLabel fontSize="xs" color="#6b6890" fontWeight="bold" textTransform="uppercase">
                  Hidden (Inactive)
                </StatLabel>
                <StatNumber fontSize="xl" color="#6b6890" fontWeight="bold">
                  {stats.inactive}
                </StatNumber>
              </Stat>
              <IconBox h="44px" w="44px" bg="#64748b" color="white">
                <Icon as={FaEyeSlash} w="20px" h="20px" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card minH="83px" bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)">
          <CardBody>
            <Flex align="center" justify="space-between" w="100%">
              <Stat>
                <StatLabel fontSize="xs" color="#6b6890" fontWeight="bold" textTransform="uppercase">
                  Cards With Reels
                </StatLabel>
                <StatNumber fontSize="xl" color={customColor} fontWeight="bold">
                  {stats.withReels}
                </StatNumber>
              </Stat>
              <IconBox h="44px" w="44px" bg="#822735" color="white">
                <Icon as={FaFilm} w="20px" h="20px" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Main About Management Table Card */}
      <Card bg="#ffffff" border="1px solid rgba(124, 58, 237, 0.14)" overflowX="auto">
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
                About Showcase Management
              </Heading>
              <Text fontSize="xs" color="#6b6890" mt={1}>
                Manage editorial showcase cards rendered on the Label Aadvi About page.
              </Text>
            </Box>

            <Flex gap={3} wrap="wrap" align="center">
              <InputGroup size="sm" w={{ base: "100%", sm: "240px" }}>
                <InputLeftElement pointerEvents="none">
                  <FaSearch color="#9ca3af" />
                </InputLeftElement>
                <Input
                  placeholder="Search title, code, tag..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  borderRadius="10px"
                />
                {searchTerm && (
                  <InputRightElement>
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setSearchTerm("")}
                      aria-label="Clear search"
                    >
                      ×
                    </Button>
                  </InputRightElement>
                )}
              </InputGroup>

              <Select
                size="sm"
                w={{ base: "100%", sm: "150px" }}
                borderRadius="10px"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>

              <Button
                size="sm"
                bg={customColor}
                color="white"
                _hover={{ bg: "#6d28d9" }}
                leftIcon={<FaPlusCircle />}
                borderRadius="10px"
                onClick={openCreateModal}
              >
                Add About Card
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
            <Flex
              direction="column"
              align="center"
              justify="center"
              py={10}
              gap={3}
              color="red.500"
            >
              <FaExclamationTriangle size={28} />
              <Text fontWeight="600">{error}</Text>
              <Button size="sm" onClick={fetchCards}>
                Retry
              </Button>
            </Flex>
          ) : filteredCards.length === 0 ? (
            <Flex direction="column" align="center" justify="center" py={12} gap={3}>
              <Text fontWeight="600" color="#6b6890">
                {cards.length === 0
                  ? "No About showcase cards yet. Create your first showcase card."
                  : "No About cards match your search or status filter."}
              </Text>
              {cards.length === 0 && (
                <Button
                  size="sm"
                  bg={customColor}
                  color="white"
                  leftIcon={<FaPlusCircle />}
                  onClick={openCreateModal}
                >
                  Add About Card
                </Button>
              )}
            </Flex>
          ) : (
            <Box overflowX="auto" w="100%">
              <Table variant="simple" size="sm">
                <Thead>
                  <Tr>
                    <Th w="110px">Order</Th>
                    <Th minW="260px">Card &amp; Title</Th>
                    <Th minW="160px">Category / Badge</Th>
                    <Th>Price</Th>
                    <Th>Tags / Reel</Th>
                    <Th>Status</Th>
                    <Th textAlign="right" minW="175px">
                      Actions
                    </Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredCards.map((card) => {
                    const isActive = card.status === "Active";
                    const isBusy = busyRowId === card._id;
                    const maxOrder = Math.max(cards.length, Number(card.displayOrder) || 1);

                    return (
                      <Tr key={card._id} _hover={{ bg: "#faf8ff" }}>
                        <Td>
                          <SortOrderStepper
                            value={String(card.displayOrder || 1)}
                            min={1}
                            max={maxOrder + 5}
                            onChange={(val) => handleInlineOrderChange(card, val)}
                          />
                        </Td>

                        <Td>
                          <HStack spacing={3} align="center">
                            <Image
                              src={resolveImageSrc(card.image)}
                              alt={card.title}
                              boxSize="52px"
                              objectFit="cover"
                              borderRadius="10px"
                              border="1px solid rgba(181, 143, 154, 0.35)"
                              fallbackSrc="https://via.placeholder.com/52x52?text=Img"
                            />
                            <Box minW={0}>
                              <Text fontWeight="bold" color={textColor} noOfLines={1}>
                                {card.title}
                              </Text>
                              <HStack spacing={2} mt="2px">
                                {card.productCode && (
                                  <Badge
                                    fontSize="10px"
                                    colorScheme="purple"
                                    variant="subtle"
                                    borderRadius="4px"
                                  >
                                    {card.productCode}
                                  </Badge>
                                )}
                                <Text fontSize="xs" color="#6b6890" noOfLines={1}>
                                  {card.instagramHandle || "@label_aadvi"}
                                </Text>
                              </HStack>
                            </Box>
                          </HStack>
                        </Td>

                        <Td>
                          <VStack align="start" spacing={1}>
                            <Text fontSize="xs" fontWeight="600" color="#9e6d28" noOfLines={1}>
                              {card.categoryLabel || "—"}
                            </Text>
                            {card.badge && (
                              <Badge bg="#822735" color="#ffffff" fontSize="10px" borderRadius="full" px={2}>
                                {card.badge}
                              </Badge>
                            )}
                          </VStack>
                        </Td>

                        <Td fontWeight="600" color={textColor}>
                          {card.price !== null && card.price !== undefined
                            ? `₹${Number(card.price).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}`
                            : "Editorial / Linked"}
                        </Td>

                        <Td>
                          <VStack align="start" spacing={1}>
                            <Text fontSize="xs" color="#475569">
                              {Array.isArray(card.featureTags) ? card.featureTags.length : 0} tags
                            </Text>
                            <Badge
                              colorScheme={card.reelUrl ? "pink" : "gray"}
                              variant="subtle"
                              fontSize="10px"
                            >
                              {card.reelUrl ? "Reel Linked" : "Image Only"}
                            </Badge>
                          </VStack>
                        </Td>

                        <Td>
                          <Badge
                            bg={isActive ? "#dcfce7" : "#f1f5f9"}
                            color={isActive ? "#15803d" : "#475569"}
                            px={2.5}
                            py={0.5}
                            borderRadius="full"
                            fontSize="xs"
                          >
                            {card.status}
                          </Badge>
                        </Td>

                        <Td textAlign="right">
                          <HStack justify="flex-end" spacing={1.5}>
                            <Tooltip label="Preview Customer Card">
                              <IconButton
                                size="xs"
                                aria-label="Preview About Card"
                                icon={<FaEye />}
                                variant="outline"
                                colorScheme="purple"
                                onClick={() => openPreviewModal(card)}
                              />
                            </Tooltip>

                            <Tooltip label="Edit Card">
                              <IconButton
                                size="xs"
                                aria-label="Edit About Card"
                                icon={<FaEdit />}
                                variant="outline"
                                colorScheme="blue"
                                onClick={() => openEditModal(card)}
                              />
                            </Tooltip>

                            <Tooltip label={isActive ? "Deactivate Card" : "Activate Card"}>
                              <IconButton
                                size="xs"
                                aria-label="Toggle Status"
                                icon={<FaPowerOff />}
                                variant="outline"
                                colorScheme={isActive ? "orange" : "green"}
                                isLoading={isBusy}
                                onClick={() => handleToggleStatus(card)}
                              />
                            </Tooltip>

                            <Tooltip label="Delete Card">
                              <IconButton
                                size="xs"
                                aria-label="Delete About Card"
                                icon={<FaTrash />}
                                variant="outline"
                                colorScheme="red"
                                isDisabled={isBusy}
                                onClick={() => {
                                  setCardToDelete(card);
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
          )}
        </CardBody>
      </Card>

      {/* Create / Edit About Card Modal with Live Side-by-Side Preview */}
      <Modal isOpen={isFormOpen} onClose={closeFormModal} size="5xl" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent
          as="form"
          onSubmit={handleSave}
          borderRadius="18px"
          maxH={{ base: "92vh", md: "88vh" }}
          display="flex"
          flexDirection="column"
          overflow="hidden"
        >
          <ModalHeader borderBottom="1px solid #f1f5f9" flexShrink={0}>
            {editingCard ? `Edit About Card — ${editingCard.title}` : "Add About Showcase Card"}
          </ModalHeader>
          <ModalCloseButton />

          <ModalBody
            py={5}
            px={{ base: 4, md: 6 }}
            overflowY="auto"
            flex="1"
            sx={{
              "&::-webkit-scrollbar": { width: "6px" },
              "&::-webkit-scrollbar-thumb": {
                background: "rgba(124, 58, 237, 0.28)",
                borderRadius: "999px",
              },
            }}
          >
            {formError && (
              <Box
                mb={4}
                p={3}
                bg="red.50"
                border="1px solid"
                borderColor="red.200"
                borderRadius="10px"
                color="red.700"
                fontSize="sm"
              >
                {formError}
              </Box>
            )}

            <Grid templateColumns={{ base: "1fr", lg: "1.35fr 0.9fr" }} gap={6} alignItems="start">
                {/* Left Column: All 15 Fields */}
                <VStack spacing={4} align="stretch">
                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Link Existing Product (Optional)
                    </FormLabel>
                    <Select
                      size="sm"
                      borderRadius="8px"
                      value={formState.productId}
                      onChange={(e) => handleLinkedProductChange(e.target.value)}
                    >
                      <option value="">None (Standalone Editorial Showcase)</option>
                      {products.map((prod) => (
                        <option key={prod._id} value={prod._id}>
                          {prod.name}
                        </option>
                      ))}
                    </Select>
                    <FormHelperText fontSize="11px">
                      If linked and Price is left blank below, the website displays the product&apos;s live price.
                    </FormHelperText>
                  </FormControl>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                    <FormControl isRequired>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Product Title
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="e.g. Semi Raw Silk Co-ord Set"
                        value={formState.title}
                        maxLength={160}
                        onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Product Code
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="e.g. LA005"
                        value={formState.productCode}
                        maxLength={40}
                        onChange={(e) => setFormState({ ...formState, productCode: e.target.value })}
                      />
                    </FormControl>
                  </SimpleGrid>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Category Label
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="e.g. 2 PCS SET WITH SHAWL"
                        value={formState.categoryLabel}
                        maxLength={80}
                        onChange={(e) =>
                          setFormState({ ...formState, categoryLabel: e.target.value })
                        }
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Custom Made / Badge
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="e.g. Custom Made"
                        value={formState.badge}
                        maxLength={60}
                        onChange={(e) => setFormState({ ...formState, badge: e.target.value })}
                      />
                    </FormControl>
                  </SimpleGrid>

                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Short Description
                    </FormLabel>
                    <Input
                      size="sm"
                      borderRadius="8px"
                      placeholder="e.g. Straight Cut Pant with Hand-Scallop Detailing & Shawl"
                      value={formState.description}
                      maxLength={500}
                      onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                    />
                  </FormControl>

                  <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={3}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Price (₹)
                      </FormLabel>
                      <Input
                        size="sm"
                        type="number"
                        min={0}
                        step="0.01"
                        borderRadius="8px"
                        placeholder="e.g. 1499"
                        value={formState.price}
                        onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Status
                      </FormLabel>
                      <Select
                        size="sm"
                        borderRadius="8px"
                        value={formState.status}
                        onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                      </Select>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Display Order
                      </FormLabel>
                      <SortOrderStepper
                        value={formState.displayOrder}
                        min={1}
                        max={cards.length + 10}
                        onChange={(val) => setFormState({ ...formState, displayOrder: val })}
                      />
                    </FormControl>
                  </SimpleGrid>

                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Instagram Handle
                    </FormLabel>
                    <InputGroup size="sm">
                      <InputLeftElement pointerEvents="none">
                        <FaInstagram color="#9e6d28" />
                      </InputLeftElement>
                      <Input
                        borderRadius="8px"
                        placeholder="@label_aadvi"
                        value={formState.instagramHandle}
                        maxLength={80}
                        onChange={(e) =>
                          setFormState({ ...formState, instagramHandle: e.target.value })
                        }
                      />
                    </InputGroup>
                    <FormHelperText fontSize="11px">
                      Displayed as the badge on the card and automatically links to the Instagram profile.
                    </FormHelperText>
                  </FormControl>

                  {/* Main Image Upload */}
                  <FormControl isRequired={!editingCard}>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Main Image Upload
                    </FormLabel>
                    <Flex
                      align="center"
                      gap={3}
                      p={3}
                      border="1.5px dashed"
                      borderColor="rgba(124, 58, 237, 0.35)"
                      borderRadius="12px"
                      bg="#faf8ff"
                      minW={0}
                    >
                      <Input
                        ref={fileInputRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.avif"
                        display="none"
                        onChange={handleImageFileSelect}
                      />
                      <Button
                        size="sm"
                        type="button"
                        leftIcon={<FaCloudUploadAlt />}
                        colorScheme="purple"
                        variant="outline"
                        flexShrink={0}
                        whiteSpace="nowrap"
                        px={4}
                        isLoading={isCompressingImage}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        {editingCard ? "Replace Image" : "Upload Image"}
                      </Button>
                      <Text
                        fontSize="xs"
                        color="#64748b"
                        minW={0}
                        flex="1"
                        noOfLines={1}
                        title={selectedImageFile ? selectedImageFile.name : undefined}
                      >
                        {selectedImageFile
                          ? selectedImageFile.name
                          : editingCard
                            ? "Current image kept unless replaced (JPG/PNG/WebP/AVIF, max 15 MB)"
                            : "Recommended 3:4 portrait aspect ratio (JPG/PNG/WebP/AVIF)"}
                      </Text>
                    </Flex>
                  </FormControl>

                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Instagram Reel / Video URL (Optional)
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="https://www.instagram.com/reel/... or .mp4 URL"
                        value={formState.reelUrl}
                        onChange={(e) => setFormState({ ...formState, reelUrl: e.target.value })}
                      />
                      <FormHelperText fontSize="11px">
                        Hovering the card plays the Reel/video inside the frame; clicking opens it.
                      </FormHelperText>
                    </FormControl>

                    <FormControl>
                      <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                        Inquire URL (Optional WhatsApp/Link)
                      </FormLabel>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="Leave empty to use default WhatsApp inquiry"
                        value={formState.inquireUrl}
                        onChange={(e) => setFormState({ ...formState, inquireUrl: e.target.value })}
                      />
                    </FormControl>
                  </SimpleGrid>

                  {/* Dynamic Feature Tags */}
                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Feature Tags ({formState.featureTags.length}/12)
                    </FormLabel>
                    <HStack spacing={2} mb={2}>
                      <Input
                        size="sm"
                        borderRadius="8px"
                        placeholder="e.g. Pattern Neck Cut (press Enter or Add)"
                        value={tagInput}
                        maxLength={60}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        type="button"
                        leftIcon={<FaPlus size={10} />}
                        onClick={handleAddTag}
                        colorScheme="purple"
                        variant="outline"
                        flexShrink={0}
                      >
                        Add
                      </Button>
                    </HStack>
                    {formState.featureTags.length > 0 && (
                      <Flex flexWrap="wrap" gap={2}>
                        {formState.featureTags.map((tag, idx) => (
                          <Tag
                            key={`${tag}-${idx}`}
                            size="sm"
                            borderRadius="6px"
                            variant="subtle"
                            colorScheme="purple"
                          >
                            <TagLabel>{tag}</TagLabel>
                            <TagCloseButton onClick={() => handleRemoveTag(idx)} />
                          </Tag>
                        ))}
                      </Flex>
                    )}
                  </FormControl>

                  <FormControl>
                    <FormLabel fontSize="xs" fontWeight="bold" textTransform="uppercase" color="#475569">
                      Atelier Notes &amp; Caption
                    </FormLabel>
                    <Textarea
                      size="sm"
                      rows={4}
                      borderRadius="8px"
                      placeholder="Fabric details, sizing notes, care instructions..."
                      value={formState.atelierNotes}
                      maxLength={3000}
                      onChange={(e) =>
                        setFormState({ ...formState, atelierNotes: e.target.value })
                      }
                    />
                  </FormControl>
                </VStack>

                {/* Right Column: Live Customer Card Preview */}
                <Box position={{ lg: "sticky" }} top={{ lg: "4px" }} alignSelf="start">
                  <Text
                    fontSize="xs"
                    fontWeight="bold"
                    textTransform="uppercase"
                    color="#6b6890"
                    mb={3}
                    textAlign="center"
                  >
                    Live Customer Card Preview
                  </Text>
                  <AboutCardPreview card={liveFormPreviewCard} />
                </Box>
              </Grid>
          </ModalBody>

          <ModalFooter borderTop="1px solid #f1f5f9" flexShrink={0} bg="#ffffff">
            <Button variant="ghost" mr={3} onClick={closeFormModal} isDisabled={isSaving}>
              Cancel
            </Button>
            <Button
              type="submit"
              bg={customColor}
              color="white"
              _hover={{ bg: "#6d28d9" }}
              isLoading={isSaving}
              loadingText="Saving..."
            >
              {editingCard ? "Update Card" : "Save About Card"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Dedicated Preview Modal */}
      <Modal isOpen={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} size="md" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="18px" bg="#faf8f5" maxH="90vh">
          <ModalHeader fontSize="md" color={textColor} flexShrink={0}>
            Customer Website Preview
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6} overflowY="auto">
            <AboutCardPreview card={previewCard} />
          </ModalBody>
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
              Delete About Card
            </AlertDialogHeader>
            <AlertDialogBody>
              Are you sure you want to permanently remove{" "}
              <strong>{cardToDelete?.title}</strong>? This will also delete its uploaded image.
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
