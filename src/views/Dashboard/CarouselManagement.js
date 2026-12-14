import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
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
  FaArrowLeft,
  FaArrowRight,
  FaCheckCircle,
  FaCloudUploadAlt,
  FaEdit,
  FaExclamationTriangle,
  FaGripVertical,
  FaHome,
  FaImages,
  FaInfoCircle,
  FaLayerGroup,
  FaPlusCircle,
  FaPowerOff,
  FaRulerCombined,
  FaSave,
  FaSearch,
  FaSyncAlt,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import IconBox from "components/Icons/IconBox.js";
import useAppToast from "components/Toast/AppToast";
import SortOrderStepper, { buildShiftedSortOrders } from "components/Controls/SortOrderStepper";
import {
  getAllCategories,
  getAllCarouselsAdmin,
  createCarousel,
  updateCarousel,
  uploadCarouselImages,
  reorderCarouselImages,
  reorderCarousels,
  deleteCarouselImage,
  deleteCarousel,
  SERVER_BASE_URL,
} from "views/utils/axiosInstance";
import { compressImageForUpload } from "views/utils/imageCompression";

const MAX_IMAGES_PER_CAROUSEL = 10;
const ACCEPTED_IMAGE_TYPES = ".jpg,.jpeg,.png,.webp,.avif";
const RECOMMENDED_WIDTH = 1920;
const RECOMMENDED_HEIGHT = 820;
const MIN_RECOMMENDED_WIDTH = 1200;

const readImageDimensions = (file) =>
  new Promise((resolve) => {
    try {
      const objectUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        const result = { width: img.naturalWidth || 0, height: img.naturalHeight || 0 };
        URL.revokeObjectURL(objectUrl);
        resolve(result);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    } catch {
      resolve(null);
    }
  });

export default function CarouselManagement() {
  const customColor = "#7c3aed";
  const textColor = "#1e1b3a";
  const toast = useAppToast();

  // Data state
  const [carousels, setCarousels] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [legacyMode, setLegacyMode] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [placementFilter, setPlacementFilter] = useState("all"); // all | global | category | <catId>
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | inactive

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    categoryId: "",
    status: "active",
    sortOrder: "1",
  });
  const [createFiles, setCreateFiles] = useState([]); // [{ id, file, previewUrl, alt }]
  const [createDragIdx, setCreateDragIdx] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const createFileInputRef = useRef(null);

  // Edit Metadata Modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingCarousel, setEditingCarousel] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    categoryId: "",
    status: "active",
    sortOrder: "1",
  });
  const [isUpdatingMeta, setIsUpdatingMeta] = useState(false);

  // Manage Images Modal state
  const [isImagesOpen, setIsImagesOpen] = useState(false);
  const [imagesCarousel, setImagesCarousel] = useState(null);
  const [editableImages, setEditableImages] = useState([]);
  const [imagesDirty, setImagesDirty] = useState(false);
  const [existingDragIdx, setExistingDragIdx] = useState(null);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState(null);
  const [pendingUploadFiles, setPendingUploadFiles] = useState([]); // [{ id, file, previewUrl, alt }]
  const [isUploadingMore, setIsUploadingMore] = useState(false);
  const [activateOnUpload, setActivateOnUpload] = useState(true);
  const [replacingImageId, setReplacingImageId] = useState(null);
  const addMoreFileInputRef = useRef(null);
  const replaceFileInputRef = useRef(null);
  const replaceTargetImageIdRef = useRef(null);

  // Delete Carousel Modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [carouselToDelete, setCarouselToDelete] = useState(null);
  const [isDeletingCarousel, setIsDeletingCarousel] = useState(false);

  // Status toggle busy flag
  const [busyRowId, setBusyRowId] = useState(null);

  const activeCategories = useMemo(
    () =>
      (categories || []).filter(
        (cat) => cat && cat.isActive !== false && String(cat.status || "active").toLowerCase() === "active"
      ),
    [categories]
  );

  const categoryNameById = useMemo(() => {
    const map = new Map();
    (categories || []).forEach((c) => {
      if (c?._id) map.set(String(c._id), c.name);
    });
    return map;
  }, [categories]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [carouselsRes, categoriesRes] = await Promise.all([
        getAllCarouselsAdmin(),
        getAllCategories(),
      ]);

      const carouselList = Array.isArray(carouselsRes?.data) ? carouselsRes.data : [];
      const catList = Array.isArray(categoriesRes?.categories)
        ? categoriesRes.categories
        : Array.isArray(categoriesRes?.data)
          ? categoriesRes.data
          : [];

      setLegacyMode(Boolean(carouselsRes?.legacyMode));
      setCarousels(carouselList);
      setCategories(catList);

      // Keep active Manage Images modal synchronized if open
      setImagesCarousel((prev) => {
        if (!prev?._id) return prev;
        const fresh = carouselList.find((c) => c._id === prev._id);
        return fresh || prev;
      });
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Failed to load carousels";
      setError(msg);
      toast({
        title: "Failed to load carousels",
        description: msg,
        status: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createFilesRef = useRef([]);
  const pendingUploadFilesRef = useRef([]);
  createFilesRef.current = createFiles;
  pendingUploadFilesRef.current = pendingUploadFiles;

  // Revoke preview object URLs on unmount
  useEffect(() => {
    return () => {
      createFilesRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
      pendingUploadFilesRef.current.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    };
  }, []);

  const stats = useMemo(() => {
    const total = carousels.length;
    const active = carousels.filter((c) => c.status === "active").length;
    const homepage = carousels.filter((c) => !c.categoryId).length;
    const categorySpecific = carousels.filter((c) => Boolean(c.categoryId)).length;
    return { total, active, homepage, categorySpecific };
  }, [carousels]);

  const getCategoryLabel = useCallback(
    (carousel) => {
      if (!carousel?.categoryId) return "Homepage";
      if (carousel.category?.name) return carousel.category.name;
      return categoryNameById.get(String(carousel.categoryId)) || "Category";
    },
    [categoryNameById]
  );

  const getPlacementLabelById = useCallback(
    (categoryId) => {
      if (!categoryId) return "Homepage";
      return categoryNameById.get(String(categoryId)) || "this category";
    },
    [categoryNameById]
  );

  const getUsedOrdersForPlacement = useCallback(
    (categoryId, excludeId = null) => {
      const targetKey = categoryId ? String(categoryId) : "global";
      return carousels
        .filter((c) => {
          if (excludeId && String(c._id) === String(excludeId)) return false;
          const rowKey = c.categoryId ? String(c.categoryId) : "global";
          return rowKey === targetKey;
        })
        .sort((a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1));
    },
    [carousels]
  );

  const getNextAvailableOrderForPlacement = useCallback(
    (categoryId, excludeId = null) => {
      const usedRows = getUsedOrdersForPlacement(categoryId, excludeId);
      if (usedRows.length === 0) return 1;
      const maxOrder = usedRows.reduce((max, row) => Math.max(max, Number(row.sortOrder) || 0), 0);
      return maxOrder + 1;
    },
    [getUsedOrdersForPlacement]
  );

  const findSortConflictForPlacement = useCallback(
    (categoryId, sortOrderValue, excludeId = null) => {
      const num = Number(sortOrderValue);
      if (!Number.isInteger(num) || num < 1) return null;
      return (
        getUsedOrdersForPlacement(categoryId, excludeId).find(
          (row) => Number(row.sortOrder) === num
        ) || null
      );
    },
    [getUsedOrdersForPlacement]
  );

  const createUsedRows = useMemo(
    () => getUsedOrdersForPlacement(createForm.categoryId),
    [getUsedOrdersForPlacement, createForm.categoryId]
  );

  const createSortConflict = useMemo(
    () => findSortConflictForPlacement(createForm.categoryId, createForm.sortOrder),
    [findSortConflictForPlacement, createForm.categoryId, createForm.sortOrder]
  );

  const createSuggestedOrder = useMemo(
    () => getNextAvailableOrderForPlacement(createForm.categoryId),
    [getNextAvailableOrderForPlacement, createForm.categoryId]
  );

  const editUsedRows = useMemo(
    () => getUsedOrdersForPlacement(editForm.categoryId, editingCarousel?._id),
    [getUsedOrdersForPlacement, editForm.categoryId, editingCarousel]
  );

  const editSortConflict = useMemo(
    () => findSortConflictForPlacement(editForm.categoryId, editForm.sortOrder, editingCarousel?._id),
    [findSortConflictForPlacement, editForm.categoryId, editForm.sortOrder, editingCarousel]
  );

  const editSuggestedOrder = useMemo(
    () => getNextAvailableOrderForPlacement(editForm.categoryId, editingCarousel?._id),
    [getNextAvailableOrderForPlacement, editForm.categoryId, editingCarousel]
  );

  const filteredCarousels = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...carousels]
      .sort((a, b) => {
        const orderDiff = (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1);
        if (orderDiff !== 0) return orderDiff;
        return getCategoryLabel(a).localeCompare(getCategoryLabel(b));
      })
      .filter((c) => {
        if (statusFilter !== "all" && c.status !== statusFilter) return false;
        if (placementFilter === "global" && c.categoryId) return false;
        if (placementFilter === "category" && !c.categoryId) return false;
        if (
          placementFilter !== "all" &&
          placementFilter !== "global" &&
          placementFilter !== "category" &&
          String(c.categoryId || "") !== placementFilter
        ) {
          return false;
        }
        if (q) {
          const titleMatch = (c.title || "").toLowerCase().includes(q);
          const catMatch = getCategoryLabel(c).toLowerCase().includes(q);
          return titleMatch || catMatch;
        }
        return true;
      });
  }, [carousels, searchTerm, placementFilter, statusFilter, getCategoryLabel]);

  // ----- Create Carousel Handlers -----
  const openCreateModal = () => {
    createFiles.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setCreateFiles([]);
    setCreateForm({
      title: "",
      categoryId: "",
      status: "active",
      sortOrder: String(getNextAvailableOrderForPlacement("")),
    });
    setIsCreateOpen(true);
  };

  const closeCreateModal = () => {
    createFiles.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setCreateFiles([]);
    setIsCreateOpen(false);
  };

  const handleSelectCreateFiles = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const remaining = MAX_IMAGES_PER_CAROUSEL - createFiles.length;
    if (remaining <= 0) {
      toast({
        title: "Image limit reached",
        description: `Maximum ${MAX_IMAGES_PER_CAROUSEL} images allowed per carousel.`,
        status: "warning",
      });
      e.target.value = "";
      return;
    }

    const slice = selected.slice(0, remaining);
    const dimsList = await Promise.all(slice.map((file) => readImageDimensions(file)));
    const accepted = slice.map((file, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      alt: "",
      dimensions: dimsList[i],
    }));

    if (selected.length > remaining) {
      toast({
        title: "Some images skipped",
        description: `Only ${MAX_IMAGES_PER_CAROUSEL} images are allowed per carousel.`,
        status: "warning",
      });
    }

    setCreateFiles((prev) => [...prev, ...accepted]);
    e.target.value = "";
  };

  const handleRemoveCreateFile = (id) => {
    setCreateFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const moveItemInList = (list, fromIndex, toIndex) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || toIndex >= list.length) {
      return list;
    }
    const next = [...list];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    return next;
  };

  const handleCreateSubmit = async () => {
    const cleanTitle = createForm.title.trim();
    if (!cleanTitle) {
      toast({
        title: "Title required",
        description: "Please enter a carousel title.",
        status: "warning",
      });
      return;
    }

    if (createFiles.length === 0) {
      toast({
        title: "Images required",
        description: "Please select at least one banner image.",
        status: "warning",
      });
      return;
    }

    const orderNum = Number(createForm.sortOrder);
    if (!Number.isInteger(orderNum) || orderNum < 1) {
      toast({
        title: "Invalid sort order",
        description: "Sort order must be a positive whole number (1 or higher).",
        status: "warning",
      });
      return;
    }

    setIsCreating(true);
    try {
      const targetPlacementRows = getUsedOrdersForPlacement(createForm.categoryId);
      const shiftedUpdates = buildShiftedSortOrders(targetPlacementRows, orderNum);
      if (shiftedUpdates.length > 0 && !legacyMode) {
        await reorderCarousels({
          items: shiftedUpdates.map(({ item, sortOrder }) => ({ _id: item._id, sortOrder })),
        });
      }

      const fd = new FormData();
      fd.append("title", cleanTitle);
      if (createForm.categoryId) {
        fd.append("categoryId", createForm.categoryId);
      }
      fd.append("status", createForm.status);
      fd.append("sortOrder", String(orderNum));

      const alts = [];
      for (const item of createFiles) {
        const compressed = await compressImageForUpload(item.file, {
          maxSizeBytes: 850 * 1024,
          maxDimension: 1920,
        });
        fd.append("images", compressed);
        alts.push((item.alt || "").trim());
      }
      fd.append("alts", JSON.stringify(alts));

      const res = await createCarousel(fd);
      const created = res?.data;
      if (shiftedUpdates.length > 0 || !created) {
        await fetchData();
      } else {
        setCarousels((prev) => [...prev, created]);
      }
      toast({
        title: "Carousel Created",
        description: `"${cleanTitle}" has been created successfully.`,
        status: "success",
      });
      closeCreateModal();
    } catch (err) {
      toast({
        title: "Create Failed",
        description: err?.message || "Could not create carousel.",
        status: "error",
      });
    } finally {
      setIsCreating(false);
    }
  };

  // ----- Edit Metadata Handlers -----
  const openEditModal = (carousel) => {
    setEditingCarousel(carousel);
    setEditForm({
      title: carousel.title || "",
      categoryId: carousel.categoryId ? String(carousel.categoryId) : "",
      status: carousel.status || "active",
      sortOrder: String(carousel.sortOrder || 1),
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async () => {
    if (!editingCarousel) return;
    const cleanTitle = editForm.title.trim();
    if (!cleanTitle) {
      toast({ title: "Title required", description: "Please enter a title.", status: "warning" });
      return;
    }
    const orderNum = Number(editForm.sortOrder);
    if (!Number.isInteger(orderNum) || orderNum < 1) {
      toast({
        title: "Invalid sort order",
        description: "Sort order must be at least 1.",
        status: "warning",
      });
      return;
    }
    if (editForm.status === "active" && (!editingCarousel.images || editingCarousel.images.length === 0)) {
      toast({
        title: "Cannot Activate Empty Carousel",
        description: "Add at least one image before activating this carousel.",
        status: "warning",
      });
      return;
    }

    setIsUpdatingMeta(true);
    try {
      const targetPlacementRows = getUsedOrdersForPlacement(editForm.categoryId, editingCarousel._id);
      const shiftedUpdates = buildShiftedSortOrders(
        targetPlacementRows,
        orderNum,
        editingCarousel._id
      );
      const samePlacement =
        String(editingCarousel.categoryId || "") === String(editForm.categoryId || "");

      if (shiftedUpdates.length > 0 && !legacyMode) {
        const reorderItems = [
          ...(samePlacement ? [{ _id: editingCarousel._id, sortOrder: orderNum }] : []),
          ...shiftedUpdates.map(({ item, sortOrder }) => ({ _id: item._id, sortOrder })),
        ];
        await reorderCarousels({ items: reorderItems });
      }

      const res = await updateCarousel(editingCarousel._id, {
        title: cleanTitle,
        categoryId: editForm.categoryId || null,
        status: editForm.status,
        sortOrder: orderNum,
      });
      if (shiftedUpdates.length > 0) {
        await fetchData();
      } else if (res?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
      }
      toast({
        title: "Carousel Updated",
        description: `"${cleanTitle}" updated successfully.`,
        status: "success",
      });
      setIsEditOpen(false);
      setEditingCarousel(null);
    } catch (err) {
      toast({
        title: "Update Failed",
        description: err?.message || "Failed to update carousel.",
        status: "error",
      });
    } finally {
      setIsUpdatingMeta(false);
    }
  };

  // ----- Status Toggle & Row Reorder -----
  const handleToggleStatus = async (carousel) => {
    const nextStatus = carousel.status === "active" ? "inactive" : "active";
    if (nextStatus === "active" && (!carousel.images || carousel.images.length === 0)) {
      toast({
        title: "Images Required",
        description: "Upload at least one image before activating this carousel.",
        status: "warning",
      });
      return;
    }

    setBusyRowId(carousel._id);
    try {
      const res = await updateCarousel(carousel._id, { status: nextStatus });
      if (res?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
      }
      toast({
        title: nextStatus === "active" ? "Carousel Activated" : "Carousel Deactivated",
        description: `"${carousel.title}" is now ${nextStatus}.`,
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Status Update Failed",
        description: err?.message || "Could not change status.",
        status: "error",
      });
    } finally {
      setBusyRowId(null);
    }
  };

  // ----- Manage Images Modal Handlers -----
  const openImagesModal = (carousel) => {
    pendingUploadFiles.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setPendingUploadFiles([]);
    setImagesCarousel(carousel);
    setActivateOnUpload(true);
    setEditableImages(
      [...(carousel.images || [])]
        .sort((a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1))
        .map((img, i) => ({ ...img, sortOrder: i + 1 }))
    );
    setImagesDirty(false);
    setIsImagesOpen(true);
  };

  const closeImagesModal = () => {
    pendingUploadFiles.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
    setPendingUploadFiles([]);
    setIsImagesOpen(false);
    setImagesCarousel(null);
    setEditableImages([]);
    setImagesDirty(false);
  };

  const handleReorderExistingImage = (fromIdx, toIdx) => {
    setEditableImages((prev) => {
      const next = moveItemInList(prev, fromIdx, toIdx).map((img, i) => ({
        ...img,
        sortOrder: i + 1,
      }));
      return next;
    });
    setImagesDirty(true);
  };

  const handleSaveImagesOrder = async () => {
    if (!imagesCarousel || editableImages.length === 0) return;
    setIsSavingOrder(true);
    try {
      const res = await reorderCarouselImages(imagesCarousel._id, {
        images: editableImages.map((img, idx) => ({
          _id: img._id,
          sortOrder: idx + 1,
          alt: (img.alt || "").trim(),
        })),
      });
      if (res?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
        setImagesCarousel(res.data);
        setEditableImages(
          [...(res.data.images || [])].sort((a, b) => (a.sortOrder || 1) - (b.sortOrder || 1))
        );
      }
      setImagesDirty(false);
      toast({
        title: "Order & Alt Text Saved",
        description: "Image order has been persisted to the database.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Save Failed",
        description: err?.message || "Failed to save image order.",
        status: "error",
      });
    } finally {
      setIsSavingOrder(false);
    }
  };

  const handleDeleteSingleImage = async (imageId) => {
    if (!imagesCarousel) return;
    setDeletingImageId(imageId);
    try {
      const res = await deleteCarouselImage(imagesCarousel._id, imageId);
      if (res?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === res.data._id ? res.data : c)));
        setImagesCarousel(res.data);
        setEditableImages(
          [...(res.data.images || [])].sort((a, b) => (a.sortOrder || 1) - (b.sortOrder || 1))
        );
        setImagesDirty(false);
      }
      toast({
        title: "Image Deleted",
        description: "Image removed from carousel and Bunny storage.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: err?.message || "Could not delete image.",
        status: "error",
      });
    } finally {
      setDeletingImageId(null);
    }
  };

  const handleSelectAdditionalFiles = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const remaining = MAX_IMAGES_PER_CAROUSEL - (editableImages.length + pendingUploadFiles.length);
    if (remaining <= 0) {
      toast({
        title: "Image Limit Reached",
        description: `Each carousel can hold at most ${MAX_IMAGES_PER_CAROUSEL} images.`,
        status: "warning",
      });
      e.target.value = "";
      return;
    }

    const slice = selected.slice(0, remaining);
    const dimsList = await Promise.all(slice.map((file) => readImageDimensions(file)));
    const accepted = slice.map((file, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      alt: "",
      dimensions: dimsList[i],
    }));

    if (selected.length > remaining) {
      toast({
        title: "Some images skipped",
        description: `Only ${remaining} more image(s) fit in this carousel.`,
        status: "warning",
      });
    }

    setPendingUploadFiles((prev) => [...prev, ...accepted]);
    e.target.value = "";
  };

  const handleRemovePendingFile = (id) => {
    setPendingUploadFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUploadMoreSubmit = async () => {
    if (!imagesCarousel || pendingUploadFiles.length === 0) return;
    setIsUploadingMore(true);
    try {
      const fd = new FormData();
      const alts = [];
      for (const item of pendingUploadFiles) {
        const compressed = await compressImageForUpload(item.file, {
          maxSizeBytes: 850 * 1024,
          maxDimension: 1920,
        });
        fd.append("images", compressed);
        alts.push((item.alt || "").trim());
      }
      fd.append("alts", JSON.stringify(alts));

      let latestRes = await uploadCarouselImages(imagesCarousel._id, fd);
      if (latestRes?.data && imagesCarousel.status !== "active" && activateOnUpload) {
        try {
          latestRes = await updateCarousel(imagesCarousel._id, { status: "active" });
        } catch {
          // keep uploaded images even if activation fails separately
        }
      }
      if (latestRes?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === latestRes.data._id ? latestRes.data : c)));
        setImagesCarousel(latestRes.data);
        setEditableImages(
          [...(latestRes.data.images || [])].sort((a, b) => (a.sortOrder || 1) - (b.sortOrder || 1))
        );
        setImagesDirty(false);
      }
      pendingUploadFiles.forEach((f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl));
      setPendingUploadFiles([]);
      toast({
        title: "Images Uploaded",
        description:
          latestRes?.data?.status === "active"
            ? "New banner images saved and active on website."
            : "New banner images added to the carousel.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Upload Failed",
        description: err?.message || "Failed to upload additional images.",
        status: "error",
      });
    } finally {
      setIsUploadingMore(false);
    }
  };

  const handleTriggerReplaceImage = (imageId) => {
    if (!imagesCarousel || replacingImageId) return;
    replaceTargetImageIdRef.current = imageId;
    replaceFileInputRef.current?.click();
  };

  const handleReplaceImageFile = async (e) => {
    const file = e.target.files?.[0];
    const oldImageId = replaceTargetImageIdRef.current;
    e.target.value = "";
    replaceTargetImageIdRef.current = null;
    if (!file || !oldImageId || !imagesCarousel) return;

    const currentSorted = [...(imagesCarousel.images || [])].sort(
      (a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1)
    );
    const oldIndex = currentSorted.findIndex((i) => String(i._id) === String(oldImageId));
    const oldAlt = oldIndex >= 0 ? currentSorted[oldIndex].alt || "" : "";

    setReplacingImageId(oldImageId);
    try {
      const compressed = await compressImageForUpload(file, {
        maxSizeBytes: 850 * 1024,
        maxDimension: 1920,
      });
      const fd = new FormData();
      fd.append("images", compressed);
      fd.append("alts", JSON.stringify([oldAlt]));

      const uploadedRes = await uploadCarouselImages(imagesCarousel._id, fd);
      const uploadedList = uploadedRes?.data?.images || [];
      const existingSet = new Set(currentSorted.map((i) => String(i._id)));
      const newImage = uploadedList.find((i) => !existingSet.has(String(i._id))) || uploadedList[uploadedList.length - 1];

      // Delete old image cleanly after new image succeeded so carousel never becomes empty
      let latestRes = await deleteCarouselImage(imagesCarousel._id, oldImageId);

      // Move replacement image into the exact slot of the old image
      if (newImage && oldIndex >= 0 && latestRes?.data?.images?.length > 1) {
        const remainingSorted = [...latestRes.data.images]
          .sort((a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1))
          .filter((i) => String(i._id) !== String(newImage._id));
        remainingSorted.splice(Math.min(oldIndex, remainingSorted.length), 0, newImage);
        latestRes = await reorderCarouselImages(imagesCarousel._id, {
          orderedImageIds: remainingSorted.map((i) => i._id),
        });
      }

      if (latestRes?.data) {
        setCarousels((prev) => prev.map((c) => (c._id === latestRes.data._id ? latestRes.data : c)));
        setImagesCarousel(latestRes.data);
        setEditableImages(
          [...(latestRes.data.images || [])].sort((a, b) => (a.sortOrder || 1) - (b.sortOrder || 1))
        );
        setImagesDirty(false);
      }

      toast({
        title: "Photo Replaced",
        description: "The banner photo has been updated.",
        status: "success",
      });
    } catch (err) {
      toast({
        title: "Replace Failed",
        description: err?.message || "Could not replace banner photo.",
        status: "error",
      });
    } finally {
      setReplacingImageId(null);
    }
  };

  // ----- Delete Carousel Handlers -----
  const openDeleteCarouselModal = (carousel) => {
    setCarouselToDelete(carousel);
    setIsDeleteOpen(true);
  };

  const handleConfirmDeleteCarousel = async () => {
    if (!carouselToDelete) return;
    setIsDeletingCarousel(true);
    try {
      await deleteCarousel(carouselToDelete._id);
      setCarousels((prev) => prev.filter((c) => c._id !== carouselToDelete._id));
      toast({
        title: "Carousel Deleted",
        description: `"${carouselToDelete.title}" and its banner images were deleted.`,
        status: "success",
      });
      setIsDeleteOpen(false);
      setCarouselToDelete(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description: err?.message || "Could not delete carousel.",
        status: "error",
      });
    } finally {
      setIsDeletingCarousel(false);
    }
  };

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* KPI / Placement Quick-Filter Cards */}
      <Grid
        templateColumns={{ base: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }}
        gap="16px"
      >
        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => {
            setPlacementFilter("all");
            setStatusFilter("all");
          }}
          border={placementFilter === "all" && statusFilter === "all" ? "2px solid" : "1px solid"}
          borderColor={
            placementFilter === "all" && statusFilter === "all"
              ? customColor
              : "rgba(255, 255, 255, 0.85)"
          }
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Total Carousels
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
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.28)"
              >
                <Icon as={FaImages} h="18px" w="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => {
            setPlacementFilter("all");
            setStatusFilter(statusFilter === "active" ? "all" : "active");
          }}
          border={statusFilter === "active" ? "2px solid" : "1px solid"}
          borderColor={statusFilter === "active" ? customColor : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Active Carousels
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.active}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #10b981, #34d399)"
                boxShadow="0 8px 18px rgba(16, 185, 129, 0.25)"
              >
                <Icon as={FaCheckCircle} h="18px" w="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => {
            setStatusFilter("all");
            setPlacementFilter(placementFilter === "global" ? "all" : "global");
          }}
          border={placementFilter === "global" ? "2px solid" : "1px solid"}
          borderColor={placementFilter === "global" ? customColor : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Homepage / Global
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.homepage}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #6d28d9, #8b5cf6)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.25)"
              >
                <Icon as={FaHome} h="18px" w="18px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>

        <Card
          minH="78px"
          cursor="pointer"
          onClick={() => {
            setStatusFilter("all");
            setPlacementFilter(placementFilter === "category" ? "all" : "category");
          }}
          border={placementFilter === "category" ? "2px solid" : "1px solid"}
          borderColor={placementFilter === "category" ? customColor : "rgba(255, 255, 255, 0.85)"}
          p={{ base: 3, md: 4 }}
        >
          <CardBody p={0}>
            <Flex align="center" justify="space-between" w="100%" gap={3}>
              <Stat me="auto">
                <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                  Category Carousels
                </StatLabel>
                <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                  {loading ? <Spinner size="xs" color={customColor} /> : stats.categorySpecific}
                </StatNumber>
              </Stat>
              <IconBox
                h="40px"
                w="40px"
                borderRadius="12px"
                bg="linear-gradient(135deg, #ec4899, #f472b6)"
                boxShadow="0 8px 18px rgba(236, 72, 153, 0.25)"
              >
                <Icon as={FaLayerGroup} h="17px" w="17px" color="white" />
              </IconBox>
            </Flex>
          </CardBody>
        </Card>
      </Grid>

      {/* Main Carousels Table Card */}
      <Box minW={0}>
        <Card p={0} display="flex" flexDirection="column" overflow="hidden">
          <CardHeader
            p={{ base: "16px", md: "20px" }}
            borderBottom="1px solid"
            borderColor="rgba(124, 58, 237, 0.12)"
          >
            <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
              <Heading size="sm" fontWeight="700" color={textColor}>
                Carousel Management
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
                    placeholder="Search carousels..."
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
                  maxW="180px"
                  value={placementFilter}
                  onChange={(e) => setPlacementFilter(e.target.value)}
                  bg="rgba(255,255,255,0.85)"
                >
                  <option value="all">All Placements</option>
                  <option value="global">Homepage / Global</option>
                  <option value="category">All Categories</option>
                  {activeCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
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
                  isDisabled={legacyMode}
                  flexShrink={0}
                >
                  Create Carousel
                </Button>
              </Flex>
            </Flex>
          </CardHeader>

          {legacyMode && (
            <Box
              px={{ base: 4, md: 5 }}
              py={3}
              bg="#fffbeb"
              borderBottom="1px solid"
              borderColor="#fde68a"
            >
              <Flex align="flex-start" gap={2.5}>
                <Icon as={FaExclamationTriangle} color="#d97706" mt="2px" flexShrink={0} />
                <Text fontSize="xs" color="#92400e" lineHeight="1.5">
                  The connected API server (<strong>{SERVER_BASE_URL}</strong>) is still running the
                  older backend without <code>/api/carousel/admin/all</code>. Deploy the updated{" "}
                  <code>E-commerce-server</code> (or set <code>REACT_APP_BASE_URL=http://localhost:7000</code>{" "}
                  for local testing) to enable creating, editing, and reordering carousels.
                </Text>
              </Flex>
            </Box>
          )}

          {/* Banner Size & Ordering Guidelines */}
          <Box
            px={{ base: 4, md: 5 }}
            py={2.5}
            bg="rgba(245, 240, 255, 0.55)"
            borderBottom="1px solid"
            borderColor="rgba(124, 58, 237, 0.1)"
          >
            <Flex align="center" justify="space-between" flexWrap="wrap" gap={2}>
              <HStack spacing={2} align="center">
                <Icon as={FaRulerCombined} color={customColor} boxSize={3.5} flexShrink={0} />
                <Text fontSize="xs" color={textColor}>
                  <strong>Banner Size Guide:</strong> Recommended{" "}
                  <Badge bg="white" color="#5b21b6" border="1px solid rgba(124,58,237,0.22)" px={1.5}>
                    {RECOMMENDED_WIDTH} × {RECOMMENDED_HEIGHT} px
                  </Badge>{" "}
                  (landscape ~2.3:1, min width {MIN_RECOMMENDED_WIDTH} px) · Keep logos &amp; text inside the
                  center 80% safe area · Formats: JPG, PNG, WebP, AVIF
                </Text>
              </HStack>
              <Text fontSize="xs" color="#6b6890">
                Sort Order numbers must be unique within each Category / Homepage.
              </Text>
            </Flex>
          </Box>

          <CardBody p={0}>
            {loading ? (
              <Flex justify="center" align="center" py={12}>
                <Spinner size="lg" color={customColor} />
                <Text ml={3} fontSize="sm" color="#6b6890">
                  Loading carousels...
                </Text>
              </Flex>
            ) : error ? (
              <Flex direction="column" align="center" justify="center" py={12} px={4} gap={3}>
                <Icon as={FaExclamationTriangle} color="red.500" boxSize={7} />
                <Text fontSize="sm" color="red.600" textAlign="center">
                  {error}
                </Text>
                <Button size="sm" variant="outline" onClick={fetchData}>
                  Retry
                </Button>
              </Flex>
            ) : (
              <Box overflowX="auto" w="100%">
                <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="760px">
                  <Thead>
                    <Tr>
                      <Th>Order</Th>
                      <Th>Title</Th>
                      <Th>Category</Th>
                      <Th>Images</Th>
                      <Th>Status</Th>
                      <Th>Actions</Th>
                    </Tr>
                  </Thead>
                  <Tbody bg="transparent">
                    {filteredCarousels.length > 0 ? (
                      filteredCarousels.map((carousel) => {
                        const imgs = [...(carousel.images || [])].sort(
                          (a, b) => (a.sortOrder || 1) - (b.sortOrder || 1)
                        );
                        const isActive = carousel.status === "active";

                        return (
                          <Tr key={carousel._id} height="68px">
                            <Td>
                              <Badge
                                bg="#f5f0ff"
                                color="#5b21b6"
                                borderRadius="md"
                                px={2.5}
                                py={1}
                                fontWeight="700"
                              >
                                {carousel.sortOrder || 1}
                              </Badge>
                            </Td>

                            <Td>
                              <Text fontWeight="700" fontSize="sm" color={textColor}>
                                {carousel.title}
                              </Text>
                            </Td>

                            <Td>
                              {carousel.categoryId ? (
                                <Badge
                                  bg="#ede9fe"
                                  color="#6d28d9"
                                  px={3}
                                  py={1}
                                  borderRadius="full"
                                  fontSize="xs"
                                  fontWeight="600"
                                >
                                  {getCategoryLabel(carousel)}
                                </Badge>
                              ) : (
                                <Badge
                                  bg="#fef3c7"
                                  color="#92400e"
                                  px={3}
                                  py={1}
                                  borderRadius="full"
                                  fontSize="xs"
                                  fontWeight="600"
                                >
                                  Homepage
                                </Badge>
                              )}
                            </Td>

                            <Td>
                              <Flex align="center" gap={2}>
                                <HStack spacing={1}>
                                  {imgs.slice(0, 3).map((img) => (
                                    <Image
                                      key={img._id || img.url}
                                      src={img.url}
                                      alt={img.alt || carousel.title}
                                      w="46px"
                                      h="30px"
                                      objectFit="cover"
                                      borderRadius="6px"
                                      border="1px solid rgba(124, 58, 237, 0.2)"
                                    />
                                  ))}
                                </HStack>
                                <Text fontSize="xs" fontWeight="600" color="#6b6890">
                                  {imgs.length} {imgs.length === 1 ? "Image" : "Images"}
                                </Text>
                              </Flex>
                            </Td>

                            <Td>
                              <Tooltip
                                label={
                                  legacyMode
                                    ? "Backend deployment required"
                                    : isActive
                                      ? "Visible on website · Click to deactivate"
                                      : "Hidden from website · Click to activate"
                                }
                              >
                                <Badge
                                  as="button"
                                  type="button"
                                  bg={isActive ? "#dcfce7" : "#fef2f2"}
                                  color={isActive ? "#166534" : "#b91c1c"}
                                  border="1px solid"
                                  borderColor={isActive ? "#86efac" : "#fecaca"}
                                  px={3}
                                  py={1}
                                  borderRadius="full"
                                  fontSize="xs"
                                  fontWeight="600"
                                  textTransform="capitalize"
                                  cursor={legacyMode ? "default" : "pointer"}
                                  opacity={busyRowId === carousel._id ? 0.6 : 1}
                                  onClick={() => !legacyMode && handleToggleStatus(carousel)}
                                >
                                  {carousel.status}
                                </Badge>
                              </Tooltip>
                            </Td>

                            <Td>
                              <Flex gap={2} flexWrap="nowrap">
                                <Tooltip label="Manage / Reorder Images">
                                  <Button
                                    size="xs"
                                    variant="outline"
                                    leftIcon={<FaImages />}
                                    isDisabled={legacyMode}
                                    onClick={() => openImagesModal(carousel)}
                                  >
                                    Images
                                  </Button>
                                </Tooltip>

                                <Tooltip label="Edit Details">
                                  <IconButton
                                    aria-label="Edit carousel"
                                    icon={<FaEdit />}
                                    variant="outline"
                                    size="xs"
                                    isDisabled={legacyMode}
                                    onClick={() => openEditModal(carousel)}
                                  />
                                </Tooltip>

                                <Tooltip label={isActive ? "Deactivate" : "Activate"}>
                                  <IconButton
                                    aria-label={isActive ? "Deactivate carousel" : "Activate carousel"}
                                    icon={<FaPowerOff />}
                                    size="xs"
                                    variant="outline"
                                    color={isActive ? "orange.500" : "green.600"}
                                    borderColor={isActive ? "orange.300" : "green.300"}
                                    isDisabled={legacyMode}
                                    isLoading={busyRowId === carousel._id}
                                    onClick={() => handleToggleStatus(carousel)}
                                  />
                                </Tooltip>

                                <Tooltip label="Delete Carousel">
                                  <IconButton
                                    aria-label="Delete carousel"
                                    icon={<FaTrash />}
                                    size="xs"
                                    bg="rgba(255,255,255,0.85)"
                                    color="red.500"
                                    border="1px"
                                    borderColor="red.300"
                                    _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                    isDisabled={legacyMode}
                                    onClick={() => openDeleteCarouselModal(carousel)}
                                  />
                                </Tooltip>
                              </Flex>
                            </Td>
                          </Tr>
                        );
                      })
                    ) : (
                      <Tr _hover={{ bg: "transparent" }}>
                        <Td colSpan={6} textAlign="center" py="36px">
                          <Text fontSize="sm" color="#6b6890">
                            {carousels.length === 0
                              ? "No carousels created yet. Click 'Create Carousel' to add your first banner set."
                              : "No carousels match the current filters."}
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

      {/* Create Carousel Modal */}
      <Modal isOpen={isCreateOpen} onClose={closeCreateModal} size="3xl" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color={textColor}>Create Carousel</ModalHeader>
          <ModalCloseButton isDisabled={isCreating} />
          <ModalBody pb={6}>
            <VStack spacing={4} align="stretch">
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">
                  Title
                </FormLabel>
                <Input
                  placeholder="e.g., Festive Collection"
                  value={createForm.title}
                  onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
                  size="sm"
                />
              </FormControl>

              <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">
                    Category
                  </FormLabel>
                  <Select
                    size="sm"
                    value={createForm.categoryId}
                    onChange={(e) => {
                      const nextCatId = e.target.value;
                      setCreateForm((p) => ({
                        ...p,
                        categoryId: nextCatId,
                        sortOrder: String(getNextAvailableOrderForPlacement(nextCatId)),
                      }));
                    }}
                  >
                    <option value="">Homepage / Global</option>
                    {activeCategories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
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
                    value={createForm.status}
                    onChange={(e) => setCreateForm((p) => ({ ...p, status: e.target.value }))}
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
                    value={createForm.sortOrder}
                    onChange={(nextVal) => setCreateForm((p) => ({ ...p, sortOrder: nextVal }))}
                  />
                  {createSortConflict ? (
                    <Text fontSize="11px" color="#6d28d9" mt={1} fontWeight="600">
                      Order {createForm.sortOrder} is used by &ldquo;{createSortConflict.title}&rdquo; — saving will set this to #{createForm.sortOrder} and shift others.
                    </Text>
                  ) : (
                    <Text fontSize="11px" color="#6b6890" mt={1}>
                      {createUsedRows.length > 0
                        ? `Used in ${getPlacementLabelById(createForm.categoryId)}: ${createUsedRows
                            .map((r) => r.sortOrder)
                            .join(", ")} · Free: ${createSuggestedOrder}`
                        : `Unique in ${getPlacementLabelById(createForm.categoryId)} (no orders used yet)`}
                    </Text>
                  )}
                </FormControl>
              </SimpleGrid>

              <Box
                p={3}
                borderRadius="12px"
                bg="rgba(245, 240, 255, 0.7)"
                border="1px solid rgba(124, 58, 237, 0.18)"
              >
                <HStack spacing={2} align="flex-start">
                  <Icon as={FaInfoCircle} color={customColor} mt="2px" flexShrink={0} />
                  <Box fontSize="xs" color={textColor} lineHeight="1.5">
                    <Text fontWeight="700" color="#5b21b6">
                      Recommended Banner Size: {RECOMMENDED_WIDTH} × {RECOMMENDED_HEIGHT} px (Landscape ~2.3:1)
                    </Text>
                    <Text color="#4b476e">
                      Minimum width: {MIN_RECOMMENDED_WIDTH} px. Leave ~10% margin around logos and text so
                      headings are never cropped on desktop or mobile.
                    </Text>
                  </Box>
                </HStack>
              </Box>

              <FormControl isRequired>
                <Flex justify="space-between" align="center" mb={1}>
                  <FormLabel fontSize="sm" fontWeight="600" m={0}>
                    Images ({createFiles.length} / {MAX_IMAGES_PER_CAROUSEL})
                  </FormLabel>
                  <Text fontSize="xs" color="#6b6890">
                    Drag cards or use arrows to set initial display order
                  </Text>
                </Flex>

                <Box
                  border="2px dashed"
                  borderColor="rgba(124, 58, 237, 0.32)"
                  borderRadius="14px"
                  bg="rgba(245, 240, 255, 0.45)"
                  p={5}
                  textAlign="center"
                  cursor="pointer"
                  _hover={{ borderColor: customColor, bg: "rgba(245, 240, 255, 0.75)" }}
                  onClick={() => createFileInputRef.current?.click()}
                >
                  <Input
                    ref={createFileInputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES}
                    multiple
                    display="none"
                    onChange={handleSelectCreateFiles}
                  />
                  <Icon as={FaCloudUploadAlt} boxSize={7} color={customColor} mb={2} />
                  <Text fontSize="sm" fontWeight="600" color={textColor}>
                    Click to select banner images
                  </Text>
                  <Text fontSize="xs" color="#6b6890" mt={1}>
                    Supports JPG, PNG, WebP, AVIF · Up to {MAX_IMAGES_PER_CAROUSEL} images
                  </Text>
                </Box>
              </FormControl>

              {createFiles.length > 0 && (
                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                  {createFiles.map((item, idx) => (
                    <Box
                      key={item.id}
                      draggable
                      onDragStart={() => setCreateDragIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (createDragIdx !== null && createDragIdx !== idx) {
                          setCreateFiles((prev) => moveItemInList(prev, createDragIdx, idx));
                        }
                        setCreateDragIdx(null);
                      }}
                      p={2.5}
                      borderRadius="12px"
                      border="1px solid"
                      borderColor={createDragIdx === idx ? customColor : "rgba(124, 58, 237, 0.2)"}
                      bg="white"
                      boxShadow="sm"
                    >
                      <Flex justify="space-between" align="center" mb={2}>
                        <HStack spacing={1.5}>
                          <Icon as={FaGripVertical} color="#a29fc4" cursor="grab" />
                          <Badge bg="#f5f0ff" color="#5b21b6" borderRadius="full" px={2}>
                            #{idx + 1}
                          </Badge>
                        </HStack>
                        <HStack spacing={1}>
                          <IconButton
                            aria-label="Move earlier"
                            icon={<FaArrowLeft />}
                            size="xs"
                            variant="ghost"
                            isDisabled={idx === 0}
                            onClick={() => setCreateFiles((prev) => moveItemInList(prev, idx, idx - 1))}
                          />
                          <IconButton
                            aria-label="Move later"
                            icon={<FaArrowRight />}
                            size="xs"
                            variant="ghost"
                            isDisabled={idx === createFiles.length - 1}
                            onClick={() => setCreateFiles((prev) => moveItemInList(prev, idx, idx + 1))}
                          />
                          <IconButton
                            aria-label="Remove image"
                            icon={<FaTimes />}
                            size="xs"
                            colorScheme="red"
                            variant="ghost"
                            onClick={() => handleRemoveCreateFile(item.id)}
                          />
                        </HStack>
                      </Flex>

                      <Image
                        src={item.previewUrl}
                        alt={item.alt || createForm.title || "Banner preview"}
                        w="100%"
                        h="110px"
                        objectFit="cover"
                        borderRadius="8px"
                        mb={1.5}
                      />

                      {item.dimensions && (
                        <Flex justify="space-between" align="center" mb={1.5} gap={1} flexWrap="wrap">
                          <Badge
                            fontSize="10px"
                            colorScheme={
                              item.dimensions.width >= MIN_RECOMMENDED_WIDTH &&
                              item.dimensions.width > item.dimensions.height
                                ? "green"
                                : "orange"
                            }
                            borderRadius="md"
                          >
                            {item.dimensions.width} × {item.dimensions.height} px
                          </Badge>
                          {(item.dimensions.width < MIN_RECOMMENDED_WIDTH ||
                            item.dimensions.height >= item.dimensions.width) && (
                            <Text fontSize="10px" color="orange.600" fontWeight="600">
                              Use landscape ≥ {MIN_RECOMMENDED_WIDTH}px
                            </Text>
                          )}
                        </Flex>
                      )}

                      <Input
                        size="xs"
                        placeholder={createForm.title ? `Alt text (default: ${createForm.title})` : "Optional alt text"}
                        value={item.alt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCreateFiles((prev) =>
                            prev.map((entry) => (entry.id === item.id ? { ...entry, alt: val } : entry))
                          );
                        }}
                      />
                    </Box>
                  ))}
                </SimpleGrid>
              )}
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button size="sm" variant="outline" onClick={closeCreateModal} isDisabled={isCreating}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleCreateSubmit}
              isLoading={isCreating}
              loadingText="Uploading & Saving..."
            >
              Save Carousel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit Carousel Metadata Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => !isUpdatingMeta && setIsEditOpen(false)}
        size="md"
      >
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color={textColor}>Edit Carousel</ModalHeader>
          <ModalCloseButton isDisabled={isUpdatingMeta} />
          <ModalBody pb={4}>
            <VStack spacing={4} align="stretch">
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">
                  Title
                </FormLabel>
                <Input
                  size="sm"
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">
                  Category
                </FormLabel>
                <Select
                  size="sm"
                  value={editForm.categoryId}
                  onChange={(e) => setEditForm((p) => ({ ...p, categoryId: e.target.value }))}
                >
                  <option value="">Homepage / Global</option>
                  {activeCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </FormControl>

              <SimpleGrid columns={2} spacing={3}>
                <FormControl>
                  <FormLabel fontSize="sm" fontWeight="600">
                    Status
                  </FormLabel>
                  <Select
                    size="sm"
                    value={editForm.status}
                    onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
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
                    value={editForm.sortOrder}
                    onChange={(nextVal) => setEditForm((p) => ({ ...p, sortOrder: nextVal }))}
                  />
                  {editSortConflict ? (
                    <Text fontSize="11px" color="#6d28d9" mt={1} fontWeight="600">
                      Order {editForm.sortOrder} is used by &ldquo;{editSortConflict.title}&rdquo; — saving will set this to #{editForm.sortOrder} and shift others.
                    </Text>
                  ) : (
                    <Text fontSize="11px" color="#6b6890" mt={1}>
                      {editUsedRows.length > 0
                        ? `Used in ${getPlacementLabelById(editForm.categoryId)}: ${editUsedRows
                            .map((r) => r.sortOrder)
                            .join(", ")}`
                        : `Unique in ${getPlacementLabelById(editForm.categoryId)}`}
                    </Text>
                  )}
                </FormControl>
              </SimpleGrid>

              {editingCarousel && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<FaImages />}
                  onClick={() => {
                    const target = editingCarousel;
                    setIsEditOpen(false);
                    openImagesModal(target);
                  }}
                >
                  Manage {editingCarousel.images?.length || 0} Image(s)
                </Button>
              )}
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditOpen(false)}
              isDisabled={isUpdatingMeta}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={handleEditSubmit}
              isLoading={isUpdatingMeta}
              loadingText="Updating..."
            >
              Update Carousel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Manage Images Modal */}
      <Modal isOpen={isImagesOpen} onClose={closeImagesModal} size="4xl" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color={textColor}>
            <Flex align="center" justify="space-between" pr={8} flexWrap="wrap" gap={2}>
              <HStack spacing={2}>
                <Icon as={FaImages} color={customColor} />
                <Text>{imagesCarousel?.title || "Carousel Images"}</Text>
              </HStack>
              <Badge bg="#f5f0ff" color="#5b21b6" px={3} py={1} borderRadius="full">
                {editableImages.length} / {MAX_IMAGES_PER_CAROUSEL} Images
              </Badge>
            </Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <VStack spacing={5} align="stretch">
              {imagesCarousel && imagesCarousel.status !== "active" && editableImages.length > 0 && (
                <Flex
                  align="center"
                  justify="space-between"
                  flexWrap="wrap"
                  gap={2}
                  p={3}
                  borderRadius="12px"
                  bg="#fffbeb"
                  border="1px solid #fde68a"
                >
                  <Text fontSize="xs" color="#92400e" fontWeight="500">
                    This carousel is currently <strong>Inactive</strong> and will not show on the website until activated.
                  </Text>
                  <Button
                    size="xs"
                    colorScheme="green"
                    isLoading={busyRowId === imagesCarousel._id}
                    onClick={async () => {
                      await handleToggleStatus(imagesCarousel);
                      setImagesCarousel((prev) => (prev ? { ...prev, status: "active" } : prev));
                    }}
                  >
                    Activate Carousel
                  </Button>
                </Flex>
              )}

              {/* Current Images with Drag-and-Drop Reorder & Alt Editing */}
              <Box>
                <Flex justify="space-between" align="center" mb={3} flexWrap="wrap" gap={2}>
                  <Text fontSize="sm" fontWeight="600" color={textColor}>
                    Current Slides (Drag or use arrows to reorder)
                  </Text>
                  {imagesDirty && (
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<FaSave />}
                      isLoading={isSavingOrder}
                      loadingText="Saving Order..."
                      onClick={handleSaveImagesOrder}
                    >
                      Save Order & Alt Text
                    </Button>
                  )}
                </Flex>

                {editableImages.length === 0 ? (
                  <Box
                    p={6}
                    textAlign="center"
                    borderRadius="12px"
                    bg="#fffbeb"
                    border="1px solid #fde68a"
                  >
                    <Text fontSize="sm" color="#92400e">
                      This carousel currently has no images and is inactive. Upload at least one image below.
                    </Text>
                  </Box>
                ) : (
                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
                    {editableImages.map((img, idx) => (
                      <Box
                        key={img._id}
                        draggable
                        onDragStart={() => setExistingDragIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (existingDragIdx !== null && existingDragIdx !== idx) {
                            handleReorderExistingImage(existingDragIdx, idx);
                          }
                          setExistingDragIdx(null);
                        }}
                        p={3}
                        borderRadius="14px"
                        border="1px solid"
                        borderColor={existingDragIdx === idx ? customColor : "rgba(124, 58, 237, 0.18)"}
                        bg="white"
                        boxShadow="sm"
                      >
                        <Flex justify="space-between" align="center" mb={2}>
                          <HStack spacing={1.5}>
                            <Icon as={FaGripVertical} color="#a29fc4" cursor="grab" />
                            <Badge bg="#f5f0ff" color="#5b21b6" borderRadius="full" px={2.5}>
                              Slide {idx + 1}
                            </Badge>
                          </HStack>

                          <HStack spacing={1}>
                            <IconButton
                              aria-label="Move slide earlier"
                              icon={<FaArrowLeft />}
                              size="xs"
                              variant="ghost"
                              isDisabled={idx === 0 || isSavingOrder}
                              onClick={() => handleReorderExistingImage(idx, idx - 1)}
                            />
                            <IconButton
                              aria-label="Move slide later"
                              icon={<FaArrowRight />}
                              size="xs"
                              variant="ghost"
                              isDisabled={idx === editableImages.length - 1 || isSavingOrder}
                              onClick={() => handleReorderExistingImage(idx, idx + 1)}
                            />
                            <IconButton
                              aria-label="Delete slide image"
                              icon={<FaTrash />}
                              size="xs"
                              colorScheme="red"
                              variant="ghost"
                              isLoading={deletingImageId === img._id}
                              onClick={() => handleDeleteSingleImage(img._id)}
                            />
                          </HStack>
                        </Flex>

                        <Image
                          src={img.url}
                          alt={img.alt || imagesCarousel?.title || "Carousel slide"}
                          w="100%"
                          h="130px"
                          objectFit="cover"
                          borderRadius="10px"
                          mb={2}
                        />

                        <Flex gap={1.5} align="center">
                          <Input
                            size="xs"
                            flex="1"
                            placeholder={
                              imagesCarousel?.title
                                ? `Alt text (default: ${imagesCarousel.title})`
                                : "Optional alt text"
                            }
                            value={img.alt || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditableImages((prev) =>
                                prev.map((entry) =>
                                  entry._id === img._id ? { ...entry, alt: val } : entry
                                )
                              );
                              setImagesDirty(true);
                            }}
                          />
                          <Tooltip label="Replace this photo">
                            <Button
                              size="xs"
                              variant="outline"
                              leftIcon={<FaSyncAlt />}
                              isLoading={replacingImageId === img._id}
                              isDisabled={Boolean(replacingImageId) && replacingImageId !== img._id}
                              onClick={() => handleTriggerReplaceImage(img._id)}
                              flexShrink={0}
                            >
                              Replace
                            </Button>
                          </Tooltip>
                        </Flex>
                      </Box>
                    ))}
                  </SimpleGrid>
                )}
              </Box>

              {/* Add More Images Section */}
              <Box pt={3} borderTop="1px solid" borderColor="rgba(124, 58, 237, 0.12)">
                <Flex justify="space-between" align="center" mb={2} flexWrap="wrap" gap={2}>
                  <Box>
                    <Text fontSize="sm" fontWeight="600" color={textColor}>
                      Add More Images
                    </Text>
                    <Text fontSize="xs" color="#6b6890">
                      Recommended: {RECOMMENDED_WIDTH} × {RECOMMENDED_HEIGHT} px (landscape ~2.3:1, keep logos inside center 80%)
                    </Text>
                  </Box>
                  <Button
                    size="xs"
                    variant="outline"
                    leftIcon={<FaCloudUploadAlt />}
                    isDisabled={
                      editableImages.length + pendingUploadFiles.length >= MAX_IMAGES_PER_CAROUSEL
                    }
                    onClick={() => addMoreFileInputRef.current?.click()}
                  >
                    Choose Images
                  </Button>
                  <Input
                    ref={replaceFileInputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES}
                    display="none"
                    onChange={handleReplaceImageFile}
                  />
                  <Input
                    ref={addMoreFileInputRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES}
                    multiple
                    display="none"
                    onChange={handleSelectAdditionalFiles}
                  />
                </Flex>

                {pendingUploadFiles.length > 0 && (
                  <VStack spacing={3} align="stretch" mt={2}>
                    <SimpleGrid columns={{ base: 2, sm: 3 }} spacing={3}>
                      {pendingUploadFiles.map((item) => (
                        <Box
                          key={item.id}
                          p={2}
                          borderRadius="10px"
                          border="1px solid rgba(124, 58, 237, 0.22)"
                          bg="#f8f5ff"
                        >
                          <Flex justify="flex-end" mb={1}>
                            <IconButton
                              aria-label="Remove queued image"
                              icon={<FaTimes />}
                              size="xs"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => handleRemovePendingFile(item.id)}
                            />
                          </Flex>
                          <Image
                            src={item.previewUrl}
                            alt={item.alt || "Pending banner"}
                            w="100%"
                            h="85px"
                            objectFit="cover"
                            borderRadius="6px"
                            mb={1.5}
                          />
                          {item.dimensions && (
                            <Badge
                              fontSize="10px"
                              mb={1.5}
                              colorScheme={
                                item.dimensions.width >= MIN_RECOMMENDED_WIDTH &&
                                item.dimensions.width > item.dimensions.height
                                  ? "green"
                                  : "orange"
                              }
                            >
                              {item.dimensions.width} × {item.dimensions.height} px
                            </Badge>
                          )}
                          <Input
                            size="xs"
                            bg="white"
                            placeholder="Optional alt text"
                            value={item.alt}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPendingUploadFiles((prev) =>
                                prev.map((entry) =>
                                  entry.id === item.id ? { ...entry, alt: val } : entry
                                )
                              );
                            }}
                          />
                        </Box>
                      ))}
                    </SimpleGrid>

                    <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
                      {imagesCarousel && imagesCarousel.status !== "active" ? (
                        <Checkbox
                          size="sm"
                          colorScheme="purple"
                          isChecked={activateOnUpload}
                          onChange={(e) => setActivateOnUpload(e.target.checked)}
                        >
                          <Text fontSize="xs" fontWeight="600" color={textColor}>
                            Activate carousel on website after upload
                          </Text>
                        </Checkbox>
                      ) : (
                        <Box />
                      )}

                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<FaCloudUploadAlt />}
                        isLoading={isUploadingMore}
                        loadingText="Uploading..."
                        onClick={handleUploadMoreSubmit}
                      >
                        Upload {pendingUploadFiles.length} Image
                        {pendingUploadFiles.length > 1 ? "s" : ""}
                      </Button>
                    </Flex>
                  </VStack>
                )}
              </Box>
            </VStack>
          </ModalBody>
          <ModalFooter gap={2}>
            {pendingUploadFiles.length > 0 && (
              <Button
                size="sm"
                variant="primary"
                leftIcon={<FaCloudUploadAlt />}
                isLoading={isUploadingMore}
                loadingText="Uploading..."
                onClick={handleUploadMoreSubmit}
              >
                Upload & Save
              </Button>
            )}
            {imagesDirty && (
              <Button
                size="sm"
                variant="primary"
                leftIcon={<FaSave />}
                isLoading={isSavingOrder}
                loadingText="Saving..."
                onClick={handleSaveImagesOrder}
              >
                Save Order & Alt Text
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={closeImagesModal}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Carousel Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => !isDeletingCarousel && setIsDeleteOpen(false)}
        size="md"
      >
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color="gray.700">
            <Flex align="center" gap={2}>
              <Icon as={FaExclamationTriangle} color="red.500" />
              Delete Carousel
            </Flex>
          </ModalHeader>
          <ModalCloseButton isDisabled={isDeletingCarousel} />
          <ModalBody>
            <Text fontSize="sm" mb={3}>
              Are you sure you want to delete{" "}
              <Text as="span" fontWeight="700" color={customColor}>
                &ldquo;{carouselToDelete?.title}&rdquo;
              </Text>
              ?
            </Text>
            <Box bg="red.50" p={3} borderRadius="10px" border="1px solid" borderColor="red.200">
              <Text fontSize="xs" color="red.700">
                This will remove the carousel record and permanently delete its{" "}
                <strong>{carouselToDelete?.images?.length || 0}</strong> banner image(s) from Bunny
                Storage. Product and category images will not be affected.
              </Text>
            </Box>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsDeleteOpen(false)}
              isDisabled={isDeletingCarousel}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              bg="red.500"
              color="white"
              _hover={{ bg: "red.600" }}
              isLoading={isDeletingCarousel}
              loadingText="Deleting..."
              onClick={handleConfirmDeleteCarousel}
            >
              Delete Carousel
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  );
}
