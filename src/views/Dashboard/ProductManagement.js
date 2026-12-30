// Chakra imports
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getAllCategories,
  createCategories,
  getAllProducts,
  createProducts,
  updateCategories,
  deleteCategory,
  updateProducts,
  deleteProducts,
  uploadProductImage,
  deleteProductImage,
  getAllOrders,
  createOffer,
  getAllOffers,
  updateOffer,
  deleteOffer,
  getAllColors,
  getTaxRules,
  SYSTEM_MAIN_COLORS,
} from "../utils/axiosInstance";
import { compressImageForUpload } from "../utils/imageCompression";
import { dispatchError, EMPTY_DISPATCH, toDispatchForm, toDispatchPayload } from "../utils/dispatch";
import { DispatchFields } from "./DispatchFields";
import {
  getStoredAdminUser,
  hasAdminModulePermission,
} from "../utils/adminPermissions";

import {
  Flex,
  Grid,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  useColorModeValue,
  Badge,
  Heading,
  Text,
  Icon,
  Button,
  IconButton,
  Box,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  FormControl,
  FormLabel,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Select,
  Image,
  Textarea,
  Spinner,
  Center,
  SimpleGrid,
  VStack,
  HStack,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverBody,
  Tooltip,
  useDisclosure,
} from "@chakra-ui/react";

// Import ApexCharts
import ReactApexChart from 'react-apexcharts';

// Import your custom Card components
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import useAppToast from "components/Toast/AppToast";

import {
  FaUsers,
  FaArrowLeft,
  FaEye,
  FaEdit,
  FaPlusCircle,
  FaTrash,
  FaSearch,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaChevronDown,
  FaCheck,
  FaExclamationTriangle,
  FaChartLine,
  FaPlus,
  FaPowerOff,
  FaTimes,
  FaPercentage,
} from "react-icons/fa";
import { IoCheckmarkDoneCircleSharp } from "react-icons/io5";
import { MdCategory, MdInventory, MdWarning } from "react-icons/md";

function MainColorSelect({
  mainColors,
  selectedMainColor,
  selectedValue,
  onSelect,
  accentColor,
}) {
  const { isOpen, onToggle, onClose } = useDisclosure();
  const [colorSearch, setColorSearch] = useState("");
  const searchInputRef = useRef(null);

  const filteredColors = mainColors.filter((mc) =>
    (mc.name || "").toLowerCase().includes(colorSearch.trim().toLowerCase())
  );

  const handleClose = () => {
    setColorSearch("");
    onClose();
  };

  return (
    <Popover
      isOpen={isOpen}
      onClose={handleClose}
      matchWidth
      placement="bottom-start"
      initialFocusRef={searchInputRef}
    >
      <PopoverTrigger>
        <Button
          size="sm"
          w="100%"
          variant="outline"
          bg="rgba(255, 255, 255, 0.85)"
          borderColor={isOpen ? accentColor : `${accentColor}50`}
          boxShadow={isOpen ? "0 0 0 3px rgba(124, 58, 237, 0.2)" : "none"}
          _hover={{ borderColor: accentColor, bg: "white" }}
          _active={{ bg: "white" }}
          fontWeight="normal"
          textAlign="left"
          px={3}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          rightIcon={<Icon as={FaChevronDown} fontSize="11px" color="gray.500" />}
        >
          <Flex align="center" gap={2} overflow="hidden" w="100%">
            {selectedMainColor ? (
              <>
                <Box
                  as="span"
                  w="14px"
                  h="14px"
                  borderRadius="full"
                  flexShrink={0}
                  bg={selectedMainColor.isMulticolor ? undefined : (selectedMainColor.hex || "#822735")}
                  style={
                    selectedMainColor.isMulticolor
                      ? { background: "conic-gradient(#d91b38, #f59e0b, #16a34a, #2563eb, #9333ea, #d91b38)" }
                      : undefined
                  }
                  border={
                    selectedMainColor.isLight
                      ? `1px solid ${selectedMainColor.border || "#CBD5E0"}`
                      : "1px solid rgba(0, 0, 0, 0.14)"
                  }
                />
                <Text fontSize="sm" color="#1e1b3a" isTruncated>
                  {selectedMainColor.name}
                </Text>
              </>
            ) : (
              <Text fontSize="sm" color="#a29fc4" isTruncated>
                Select Main Color
              </Text>
            )}
          </Flex>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        zIndex={2000}
        minW="210px"
        w="100%"
        borderRadius="16px"
        bg="rgba(255, 255, 255, 0.96)"
        backdropFilter="blur(18px) saturate(160%)"
        border="1px solid rgba(124, 58, 237, 0.16)"
        boxShadow="0 16px 36px rgba(124, 58, 237, 0.16)"
        overflow="hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <PopoverBody p={0}>
          <Box p={2} borderBottom="1px solid rgba(124, 58, 237, 0.10)">
            <InputGroup size="xs">
              <InputLeftElement pointerEvents="none" h="32px">
                <Icon as={FaSearch} color="#a29fc4" boxSize={3} />
              </InputLeftElement>
              <Input
                ref={searchInputRef}
                placeholder="Search color..."
                value={colorSearch}
                onChange={(e) => setColorSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    handleClose();
                  }
                }}
                h="32px"
                pl="28px"
                pr={colorSearch ? "28px" : "10px"}
                borderRadius="10px"
                fontSize="xs"
                bg="rgba(245, 240, 255, 0.55)"
              />
              {colorSearch && (
                <InputRightElement h="32px">
                  <IconButton
                    aria-label="Clear color search"
                    icon={<FaTimes />}
                    size="xs"
                    variant="ghost"
                    h="22px"
                    minW="22px"
                    color="#6b6890"
                    onClick={() => setColorSearch("")}
                  />
                </InputRightElement>
              )}
            </InputGroup>
          </Box>

          <Box maxH="230px" overflowY="auto" py={1}>
            {filteredColors.length > 0 ? (
              filteredColors.map((mc) => {
                const optionValue = String(mc._id || mc.slug || mc.name);
                const isOptionSelected = String(selectedValue) === optionValue;
                return (
                  <Flex
                    key={optionValue}
                    as="button"
                    type="button"
                    w="100%"
                    align="center"
                    justify="space-between"
                    gap={2}
                    py={2}
                    px={3}
                    textAlign="left"
                    bg={isOptionSelected ? "#f5f0ff" : "transparent"}
                    _hover={{ bg: "#f5f0ff" }}
                    transition="background 0.15s ease"
                    onClick={() => {
                      onSelect(optionValue);
                      handleClose();
                    }}
                  >
                    <Flex align="center" gap={2.5} minW={0}>
                      <Box
                        as="span"
                        w="14px"
                        h="14px"
                        borderRadius="full"
                        flexShrink={0}
                        bg={mc.isMulticolor ? undefined : (mc.hex || "#822735")}
                        style={
                          mc.isMulticolor
                            ? { background: "conic-gradient(#d91b38, #f59e0b, #16a34a, #2563eb, #9333ea, #d91b38)" }
                            : undefined
                        }
                        border={
                          mc.isLight
                            ? `1px solid ${mc.border || "#CBD5E0"}`
                            : "1px solid rgba(0, 0, 0, 0.14)"
                        }
                      />
                      <Text
                        fontSize="sm"
                        color="#1e1b3a"
                        fontWeight={isOptionSelected ? "600" : "400"}
                        isTruncated
                      >
                        {mc.name}
                      </Text>
                    </Flex>
                    {isOptionSelected && (
                      <Icon as={FaCheck} fontSize="11px" color={accentColor} flexShrink={0} />
                    )}
                  </Flex>
                );
              })
            ) : (
              <Text fontSize="xs" color="#6b6890" textAlign="center" py={4} px={3}>
                No colors match &ldquo;{colorSearch}&rdquo;
              </Text>
            )}
          </Box>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  );
}

export default function ProductManagement({ initialView = "categories" }) {
  const textColor = "#1e1b3a";
  const chartGridBorderColor = "rgba(124, 58, 237, 0.12)";
  const chartTooltipTheme = "light";
  const modalCardBg = "rgba(255, 255, 255, 0.72)";
  const modalSubCardBg = "#f8f5ff";
  const toast = useAppToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Custom color theme
  const customColor = "#7c3aed";
  const customHoverColor = "#5b21b6";

  const storedAdminUser = getStoredAdminUser();
  const canAccessProducts = hasAdminModulePermission(storedAdminUser, "products");
  const canAccessCoupons = hasAdminModulePermission(storedAdminUser, "coupons");
  const resolveAllowedProductView = (requested) => {
    if (requested === "offers" && canAccessCoupons) return "offers";
    if (requested !== "offers" && canAccessProducts) return requested;
    if (canAccessProducts) return "categories";
    if (canAccessCoupons) return "offers";
    return requested;
  };

  const [currentUser, setCurrentUser] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [offers, setOffers] = useState([]);
  const [taxRules, setTaxRules] = useState([]);
  const [currentView, setCurrentView] = useState(() => resolveAllowedProductView(initialView));

  useEffect(() => {
    if (initialView === "offers" && canAccessCoupons) {
      setCurrentView("offers");
    } else if (
      ["products", "categories", "stock"].includes(initialView) &&
      canAccessProducts
    ) {
      setCurrentView(initialView);
    } else if (canAccessProducts) {
      setCurrentView("products");
    } else if (canAccessCoupons) {
      setCurrentView("offers");
    } else {
      setCurrentView(initialView);
    }
    setCurrentPage(1);
    setSearchTerm("");
  }, [initialView, canAccessProducts, canAccessCoupons]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewModalType, setViewModalType] = useState("");

  // Loading states
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [isLoadingOffers, setIsLoadingOffers] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Delete modal states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [deleteType, setDeleteType] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  // Category state (supports optional image upload)
  const initialCategory = {
    name: "",
    description: "",
    image: "",
    imageFile: null,
    imagePreview: "",
    removeImage: false,
  };
  const statusOptions = ["Available", "Out of Stock", "Discontinued"];
  const initialProduct = {
  name: "",
  price: "",
  stock: "",
  color: "Black", 
  ram: "8",
  storage: "128",
  description: "",
  status: "Available",
  taxRuleId: "",
  shippingWeightKg: "",
  shippingLengthCm: "",
  shippingBreadthCm: "",
  shippingHeightCm: "",
  dispatch: EMPTY_DISPATCH,
  images: [],
};

  const [newCategory, setNewCategory] = useState(initialCategory);
  const [newProduct, setNewProduct] = useState(initialProduct);

  // Discount offer states
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);
  const [discountProduct, setDiscountProduct] = useState(null);
  const [editingOffer, setEditingOffer] = useState(null);
  const [viewOffer, setViewOffer] = useState(null);
  const [isViewOfferModalOpen, setIsViewOfferModalOpen] = useState(false);

  const [discountFormData, setDiscountFormData] = useState({
    couponcode: "",
    discount_type: "percent",
    discount_value: "",
    min_order_amount: "",
    expiry_date: "",
    usage_limit: "100",
    per_user_limit: "1",
    applyTo: "all",
    category: "",
    product: "",
    isActive: true,
  });

  // System-controlled 30 Main Colors (loaded from backend /api/colors with controlled 30-color fallback) & Size management states
  const [mainColors, setMainColors] = useState(SYSTEM_MAIN_COLORS);
  const [usingColorFallback, setUsingColorFallback] = useState(false);
  const [availableSizes, setAvailableSizes] = useState([
    'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'FREE'
  ]);
  const [customSizeInput, setCustomSizeInput] = useState("");
  const [showAddCustomSize, setShowAddCustomSize] = useState(false);
  const [activeVariantIndex, setActiveVariantIndex] = useState(0);

  // Variants management
  const [variants, setVariants] = useState([
    {
      colorName: '',
      mainColorId: '',
      size: [],
      price: '',
      stock: '',
      sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }
  ]);

  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;

  // Filtered data
  const filteredCategories = categories.filter((cat) =>
    cat.name?.toLowerCase().includes(categorySearch.toLowerCase()) ||
    cat.description?.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const filteredProducts = products.filter(
    (prod) =>
      prod.name?.toLowerCase().includes(productSearch.toLowerCase()) &&
      (productCategoryFilter ?
        (prod.category?._id === productCategoryFilter || prod.category === productCategoryFilter)
        : true)
  );

  const currentCategories = filteredCategories.slice(indexOfFirstItem, indexOfLastItem);
  const currentProducts = filteredProducts.slice(indexOfFirstItem, indexOfLastItem);

  const filteredOffers = offers.filter(off =>
    off.couponcode?.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const currentOffers = filteredOffers.slice(indexOfFirstItem, indexOfLastItem);

  const totalCategoryPages = Math.ceil(filteredCategories.length / itemsPerPage);
  const totalProductPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const totalOfferPages = Math.ceil(filteredOffers.length / itemsPerPage);

  // Function to calculate available stock for a product (backend atomically maintains variant.stock)
  const calculateAvailableStock = useCallback((product) => {
    if (!product) return 0;
    return product.variants?.reduce((sum, variant) => sum + (variant.stock || 0), 0) || 0;
  }, []);

  // Function to get low stock products
  const getLowStockProducts = useCallback(() => {
    return products.filter(product => {
      const availableStock = calculateAvailableStock(product);
      return availableStock <= 10 && availableStock > 0;
    });
  }, [products, calculateAvailableStock]);

  // Function to get out of stock products
  const getOutOfStockProducts = useCallback(() => {
    return products.filter(product => {
      const availableStock = calculateAvailableStock(product);
      return availableStock <= 0;
    });
  }, [products, calculateAvailableStock]);

  // Function to get in stock products
  const getInStockProducts = useCallback(() => {
    return products.filter(product => {
      const availableStock = calculateAvailableStock(product);
      return availableStock > 10;
    });
  }, [products, calculateAvailableStock]);

  // Calculate total available stock across all products
  const calculateTotalAvailableStock = useCallback(() => {
    return products.reduce((total, product) => {
      return total + calculateAvailableStock(product);
    }, 0);
  }, [products, calculateAvailableStock]);

  // Prepare stock chart data
  const prepareStockChartData = useCallback(() => {
    const stockProducts = [...products]
      .filter(product => {
        const availableStock = calculateAvailableStock(product);
        return availableStock > 0;
      })
      .sort((a, b) => {
        const stockA = calculateAvailableStock(a);
        const stockB = calculateAvailableStock(b);
        return stockB - stockA;
      })
      .slice(0, 10);
    const categories = stockProducts.map(product =>
      product.name.length > 20 ? product.name.substring(0, 20) + '...' : product.name
    );

    const availableStockData = stockProducts.map(product => calculateAvailableStock(product));
    const totalStockData = stockProducts.map(product =>
      product.variants?.reduce((sum, variant) => sum + (variant.stock || 0), 0) || 0
    );

    return {
      series: [
        {
          name: 'Available Stock',
          data: availableStockData,
          color: customColor
        },
        {
          name: 'Total Stock',
          data: totalStockData,
          color: '#a855f7'
        }
      ],
      options: {
        chart: {
          type: 'line',
          height: 350,
          toolbar: {
            show: true
          }
        },
        stroke: {
          curve: 'smooth',
          width: 3
        },
        markers: {
          size: 5
        },
        xaxis: {
          categories: categories,
          labels: {
            style: {
              colors: textColor,
              fontSize: '12px'
            },
            rotate: -45
          }
        },
        yaxis: {
          title: {
            text: 'Stock Quantity',
            style: {
              color: textColor
            }
          },
          labels: {
            style: {
              colors: textColor
            }
          }
        },
        title: {
          text: 'Available vs Total Stock by Product',
          align: 'center',
          style: {
            fontSize: '16px',
            fontWeight: 'bold',
            color: textColor
          }
        },
        legend: {
          position: 'top',
          horizontalAlign: 'center',
          labels: {
            colors: textColor
          }
        },
        grid: {
          borderColor: chartGridBorderColor
        },
        tooltip: {
          theme: chartTooltipTheme
        }
      }
    };
  }, [products, calculateAvailableStock, textColor, chartGridBorderColor, chartTooltipTheme]);

  // Prepare stock alert chart data
  const prepareStockAlertChartData = useCallback(() => {
    const alertProducts = [...getOutOfStockProducts(), ...getLowStockProducts()]
      .slice(0, 10);

    const categories = alertProducts.map(product =>
      product.name.length > 20 ? product.name.substring(0, 20) + '...' : product.name
    );

    const availableStockData = alertProducts.map(product => calculateAvailableStock(product));
    const totalStockData = alertProducts.map(product =>
      product.variants?.reduce((sum, variant) => sum + (variant.stock || 0), 0) || 0
    );

    return {
      series: [
        {
          name: 'Available Stock',
          data: availableStockData,
          color: '#ef4444'
        },
        {
          name: 'Total Stock',
          data: totalStockData,
          color: '#7c3aed'
        }
      ],
      options: {
        chart: {
          type: 'line',
          height: 350,
          toolbar: {
            show: true
          }
        },
        stroke: {
          curve: 'smooth',
          width: 3
        },
        markers: {
          size: 5
        },
        xaxis: {
          categories: categories,
          labels: {
            style: {
              colors: textColor,
              fontSize: '12px'
            },
            rotate: -45
          }
        },
        yaxis: {
          title: {
            text: 'Stock Quantity',
            style: {
              color: textColor
            }
          },
          labels: {
            style: {
              colors: textColor
            }
          }
        },
        title: {
          text: 'Stock Alerts - Low and Out of Stock Products',
          align: 'center',
          style: {
            fontSize: '16px',
            fontWeight: 'bold',
            color: textColor
          }
        },
        legend: {
          position: 'top',
          horizontalAlign: 'center',
          labels: {
            colors: textColor
          }
        },
        grid: {
          borderColor: chartGridBorderColor
        },
        tooltip: {
          theme: chartTooltipTheme
        }
      }
    };
  }, [getOutOfStockProducts, getLowStockProducts, calculateAvailableStock, textColor, chartGridBorderColor, chartTooltipTheme]);

  // Search handler functions
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);

    if (currentView === "categories") {
      setCategorySearch(value);
    } else if (currentView === "products") {
      setProductSearch(value);
    }

    setCurrentPage(1);
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    setCategorySearch("");
    setProductSearch("");
    setCurrentPage(1);
  };

  // Image upload handler
  const handleImageUpload = async (event) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    try {
      setIsSubmitting(true);

      if (selectedProduct) {
        for (let i = 0; i < files.length; i++) {
          const optimizedFile = await compressImageForUpload(files[i]);
          const result = await uploadProductImage(selectedProduct._id, optimizedFile);

          if (result.data && result.data.images) {
            setNewProduct(prev => ({
              ...prev,
              images: result.data.images
            }));
          }
        }
        toast({
          title: "Images Uploaded",
          description: "Product images uploaded successfully",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else {
        const optimizedFiles = await Promise.all(
          Array.from(files).map((f) => compressImageForUpload(f))
        );
        const newImages = optimizedFiles.map((file) => ({
          file,
          preview: URL.createObjectURL(file),
          isNew: true
        }));

        setNewProduct(prev => ({
          ...prev,
          images: [...(prev.images || []), ...newImages]
        }));
      }
    } catch (error) {
      toast({
        title: "Upload Error",
        description: error.message || "Failed to upload images",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
      event.target.value = "";
    }
  };

  // Image removal handler
  const handleRemoveImage = async (publicIdOrIndex) => {
    try {
      if (selectedProduct && typeof publicIdOrIndex === 'string') {
        await deleteProductImage(selectedProduct._id, publicIdOrIndex);

        setNewProduct(prev => ({
          ...prev,
          images: prev.images.filter(img => img.public_id !== publicIdOrIndex)
        }));

        toast({
          title: "Image Removed",
          description: "Image deleted successfully",
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else {
        setNewProduct(prev => ({
          ...prev,
          images: prev.images.filter((_, index) => index !== publicIdOrIndex)
        }));
      }
    } catch (error) {
      toast({
        title: "Delete Error",
        description: error.message || "Failed to delete image",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  // Size management helper
  const getVariantSizes = (variantSize) => {
    if (Array.isArray(variantSize)) return variantSize.filter(Boolean);
    if (typeof variantSize === "string" && variantSize.trim()) {
      if (variantSize.includes(",")) {
        return variantSize.split(",").map(s => s.trim()).filter(Boolean);
      }
      return [variantSize.trim()];
    }
    return [];
  };

  const handleToggleVariantSize = (index, sizeToToggle) => {
    const updatedVariants = [...variants];
    const currentSizes = getVariantSizes(updatedVariants[index].size);
    let newSizes;
    if (currentSizes.includes(sizeToToggle)) {
      newSizes = currentSizes.filter(s => s !== sizeToToggle);
    } else {
      newSizes = [...currentSizes, sizeToToggle];
    }
    updatedVariants[index].size = newSizes;

    // Auto-generate SKU only for new unsaved variants
    const currentShade = (updatedVariants[index].colorName || '').trim();
    if (!updatedVariants[index]._id && currentShade && newSizes.length > 0) {
      const colorCode = currentShade.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase() || 'CLR';
      const sizeCode = newSizes.map(s => s.substring(0, 2).toUpperCase()).join('-');
      updatedVariants[index].sku = `SKU-${colorCode}-${sizeCode}-${Date.now().toString().slice(-6)}`;
    }

    setVariants(updatedVariants);
  };

  const handleToggleAllSizes = (index) => {
    const updatedVariants = variants.map((item, i) => (i === index ? { ...item } : item));
    const currentSizes = getVariantSizes(updatedVariants[index].size);
    const primarySizes = availableSizes.slice(0, 7); // XS to 3XL
    const isAllSelected = primarySizes.every(s => currentSizes.includes(s));
    const newSizes = isAllSelected ? [] : Array.from(new Set([...currentSizes, ...primarySizes]));
    updatedVariants[index].size = newSizes;

    const currentShade = (updatedVariants[index].colorName || '').trim();
    if (!updatedVariants[index]._id && currentShade && newSizes.length > 0) {
      const colorCode = currentShade.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase() || 'CLR';
      const sizeCode = newSizes.map(s => s.substring(0, 2).toUpperCase()).join('-');
      updatedVariants[index].sku = `SKU-${colorCode}-${sizeCode}-${Date.now().toString().slice(-6)}`;
    }

    setVariants(updatedVariants);
  };

  const handleAddCustomSize = (customSizeName) => {
    const s = customSizeName.trim().toUpperCase();
    if (!s) return;
    if (!availableSizes.includes(s)) {
      setAvailableSizes(prev => [...prev, s]);
    }
    setCustomSizeInput("");
    setShowAddCustomSize(false);
  };

  // Color & variant display helpers (read-only system main colors + per-variant shade name)
  const resolveMainColorObj = (variant, colorList = mainColors) => {
    if (!variant) return null;
    if (variant.mainColorId && typeof variant.mainColorId === "object" && variant.mainColorId.name) {
      return variant.mainColorId;
    }
    const rawId = variant.mainColorId?._id || variant.mainColorId;
    if (!rawId) return null;
    return (colorList || []).find((c) => String(c._id) === String(rawId)) || null;
  };

  const resolveLegacyMainColorId = (variant, colorList = mainColors) => {
    const existingId = variant?.mainColorId?._id || variant?.mainColorId;
    if (existingId) return String(existingId);

    const legacyRaw = (variant?.colorName || (Array.isArray(variant?.color) ? variant.color[0] : variant?.color) || "")
      .trim()
      .toLowerCase();
    if (!legacyRaw || !Array.isArray(colorList) || colorList.length === 0) return "";

    const synonymSlug =
      legacyRaw === "gray"
        ? "grey"
        : legacyRaw === "navy"
          ? "navy-blue"
          : ["multi", "multi color", "multi-color"].includes(legacyRaw)
            ? "multicolor"
            : null;

    const match = colorList.find(
      (c) =>
        c.name.toLowerCase() === legacyRaw ||
        c.slug === legacyRaw ||
        (synonymSlug && c.slug === synonymSlug)
    );
    return match ? String(match._id) : "";
  };

  const getVariantDisplayColor = (variant) => {
    if (!variant) return "";
    return variant.colorName || (Array.isArray(variant.color) ? variant.color[0] : variant.color) || "";
  };

  const getColorHex = (colorNameOrId) => {
    const byId = mainColors.find((c) => String(c._id) === String(colorNameOrId));
    if (byId?.hex) return byId.hex;
    const colorHexMap = {
      black: "#181416",
      white: "#FFFFFF",
      red: "#B91C2C",
      maroon: "#822735",
      pink: "#EC6C9F",
      rose: "#B56576",
      magenta: "#C2185B",
      purple: "#6A307D",
      lavender: "#A78BFA",
      blue: "#1D4ED8",
      navyblue: "#172554",
      skyblue: "#5BA4CF",
      green: "#15803D",
      darkgreen: "#0F4C3A",
      mintgreen: "#6EE7B7",
      yellow: "#EAB308",
      mustard: "#CA8A04",
      orange: "#D9531E",
      peach: "#F4A28C",
      brown: "#78350F",
      beige: "#D6C3A5",
      cream: "#F5EBD6",
      gold: "#C5A059",
      silver: "#9CA3AF",
      grey: "#6B7280",
      gray: "#6B7280",
      teal: "#0D9488",
      turquoise: "#14B8A6",
      wine: "#5B1929",
      coral: "#F26B5B",
      multicolor: "#C5A059",
    };
    if (!colorNameOrId) return "#CBD5E0";
    const normalized = String(colorNameOrId).toLowerCase().replace(/[^a-z]/g, "");
    if (colorHexMap[normalized]) return colorHexMap[normalized];
    for (const [key, hex] of Object.entries(colorHexMap)) {
      if (normalized.includes(key)) {
        return hex;
      }
    }
    return "#CBD5E0";
  };

  // Variant management functions
  const handleAddVariant = () => {
    setVariants(prev => [
      ...prev,
      {
        colorName: '',
        mainColorId: '',
        size: [],
        price: '',
        stock: '',
        sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
      }
    ]);
    setActiveVariantIndex(variants.length);
  };

  const handleRemoveVariant = (index) => {
    if (variants.length === 1) {
      toast({
        title: "Cannot Remove",
        description: "At least one variant is required",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setVariants(variants.filter((_, i) => i !== index));
    setActiveVariantIndex(prev => Math.max(0, Math.min(prev, variants.length - 2)));
  };

  const handleVariantChange = (index, field, value) => {
    const updatedVariants = variants.map((item, i) => (i === index ? { ...item } : item));
    updatedVariants[index][field] = value;

    // Auto-generate SKU only for unsaved/new variants when colorName and size are set (preserves existing SKU on edit)
    const currentSizes = getVariantSizes(field === 'size' ? value : updatedVariants[index].size);
    const currentColorLabel = (updatedVariants[index].colorName || '').trim();
    if (!updatedVariants[index]._id && currentColorLabel && currentSizes.length > 0 && field !== 'sku') {
      const colorCode = currentColorLabel.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase() || 'CLR';
      const sizeCode = currentSizes.map(s => s.substring(0, 2).toUpperCase()).join('-');
      updatedVariants[index].sku = `SKU-${colorCode}-${sizeCode}-${Date.now().toString().slice(-6)}`;
    }

    setVariants(updatedVariants);
  };

  // Pagination handlers
  const handleNextPage = () => {
    if (currentView === "categories" && currentPage < totalCategoryPages) {
      setCurrentPage(currentPage + 1);
    } else if (currentView === "products" && currentPage < totalProductPages) {
      setCurrentPage(currentPage + 1);
    } else if (currentView === "offers" && currentPage < totalOfferPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageClick = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  // View handlers for category and product
  const handleViewCategory = (category) => {
    setSelectedCategory(category);
    setViewModalType("category");
    setIsViewModalOpen(true);
  };

  const handleViewProduct = (product) => {
    setSelectedProduct(product);
    setViewModalType("product");
    setIsViewModalOpen(true);
  };

  const closeModal = () => {
    setIsViewModalOpen(false);
    setSelectedCategory(null);
    setSelectedProduct(null);
    setViewModalType("");
  };

  // Deep-link support from Notification Center (?view=products&productId=...)
  const lastHandledProductQueryRef = useRef("");
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reqView = params.get("view");
    const targetProductId = params.get("productId");
    if (reqView === "products" && canAccessProducts) {
      setCurrentView("products");
    }
    if (!targetProductId || !Array.isArray(products) || products.length === 0) return;
    const signature = `${location.search}:${products.length}`;
    if (lastHandledProductQueryRef.current === signature) return;
    const found = products.find((p) => String(p._id) === String(targetProductId));
    if (found) {
      lastHandledProductQueryRef.current = signature;
      if (canAccessProducts) setCurrentView("products");
      setSelectedProduct(found);
      setViewModalType("product");
      setIsViewModalOpen(true);
    }
  }, [location.search, products, canAccessProducts]);

  // Fetch current user
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser || (storedUser.role !== "admin" && storedUser.role !== "super admin")) {
      toast({
        title: "Access Denied",
        description: "Only admin or super admin can access this page.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      navigate("/auth/signin");
      return;
    }
    setCurrentUser(storedUser);
  }, [navigate, toast]);

  // Fetch categories + products + orders
  const fetchData = useCallback(async () => {
    try {
      setIsLoadingData(true);
      setIsLoadingCategories(true);
      setIsLoadingProducts(true);
      setIsLoadingOrders(true);

      const [categoryData, productData, ordersData, offerData, colorData, taxRuleData] = await Promise.all([
        getAllCategories(),
        getAllProducts(),
        getAllOrders(),
        getAllOffers(),
        getAllColors().catch(() => ({ data: SYSTEM_MAIN_COLORS, fromFallback: true })),
        getTaxRules().catch(() => ({ data: [] })),
      ]);

      setCategories(categoryData.categories || categoryData.data || []);
      setProducts(productData.products || productData.data || []);
      setOffers(offerData.offers || offerData.data || offerData || []);
      setTaxRules(Array.isArray(taxRuleData?.data) ? taxRuleData.data : []);
      const hasFallback = Boolean(colorData?.fromFallback) || !(Array.isArray(colorData?.data) && colorData.data.length > 0);
      setUsingColorFallback(hasFallback);
      setMainColors(
        Array.isArray(colorData?.data) && colorData.data.length > 0
          ? colorData.data
          : SYSTEM_MAIN_COLORS
      );

      let ordersArray = [];
      if (Array.isArray(ordersData)) {
        ordersArray = ordersData;
      } else if (ordersData && Array.isArray(ordersData.orders)) {
        ordersArray = ordersData.orders;
      } else if (ordersData && Array.isArray(ordersData.data)) {
        ordersArray = ordersData.data;
      } else {
        const maybeArray = Object.values(ordersData || {}).find((v) => Array.isArray(v));
        if (Array.isArray(maybeArray)) {
          ordersArray = maybeArray;
        }
      }
      setOrders(ordersArray);

    } catch (err) {
      console.error("Fetch error:", err);
      toast({
        title: "Fetch Error",
        description: err.message || "Failed to load dashboard data.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoadingData(false);
      setIsLoadingCategories(false);
      setIsLoadingProducts(false);
      setIsLoadingOrders(false);
      setIsLoadingOffers(false);
    }
  }, [toast]);

  useEffect(() => {
    if (currentUser) {
      fetchData();
    }
  }, [currentUser, fetchData]);

  // Reset pagination when view changes
  useEffect(() => {
    setCurrentPage(1);
    setSearchTerm("");
    setCategorySearch("");
    setProductSearch("");
  }, [currentView]);

  if (!currentUser) return null;

  const revokePreviewIfBlob = (url) => {
    if (typeof url === "string" && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  };

  const handleBack = (nextView) => {
    const targetView =
      typeof nextView === "string"
        ? nextView
        : currentView === "addProduct"
          ? "products"
          : "categories";
    revokePreviewIfBlob(newCategory.imagePreview);
    setCurrentView(targetView);
    setSelectedCategory(null);
    setSelectedProduct(null);
    setNewCategory(initialCategory);
    setNewProduct(initialProduct);
    setActiveVariantIndex(0);
    setVariants([{
      colorName: '',
      mainColorId: '',
      size: [],
      price: '',
      stock: '',
      sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }]);
  };

  // Discount Modal Handlers
  const handleOpenCreateCouponModal = () => {
    setEditingOffer(null);
    setDiscountProduct(null);
    setDiscountFormData({
      couponcode: "",
      discount_type: "percent",
      discount_value: "",
      min_order_amount: "",
      expiry_date: "",
      usage_limit: "100",
      per_user_limit: "1",
      applyTo: "all",
      category: "",
      product: "",
      isActive: true,
    });
    setIsDiscountModalOpen(true);
  };

  const handleOpenDiscountModal = (product) => {
    setEditingOffer(null);
    setDiscountProduct(product);
    setDiscountFormData({
      couponcode: "",
      discount_type: "percent",
      discount_value: "",
      min_order_amount: "",
      expiry_date: "",
      usage_limit: "100",
      per_user_limit: "1",
      applyTo: "product",
      category: "",
      product: product._id,
      isActive: true,
    });
    setIsDiscountModalOpen(true);
  };

  const handleOpenCategoryDiscountModal = (category) => {
    setEditingOffer(null);
    setDiscountProduct(null);
    setDiscountFormData({
      couponcode: "",
      discount_type: "percent",
      discount_value: "",
      min_order_amount: "",
      expiry_date: "",
      usage_limit: "100",
      per_user_limit: "1",
      applyTo: "category",
      category: category._id,
      product: "",
      isActive: true,
    });
    setIsDiscountModalOpen(true);
  };

  const handleApplyDiscount = async () => {
    const cleanCode = String(discountFormData.couponcode || "").trim().toUpperCase();
    const valNum = Number(discountFormData.discount_value);
    const minAmtNum = Number(discountFormData.min_order_amount || 0);
    const usageLimNum =
      discountFormData.usage_limit === "" ? 100 : Number(discountFormData.usage_limit);
    const perUserNum =
      discountFormData.per_user_limit === "" ? 1 : Number(discountFormData.per_user_limit);

    if (!cleanCode || discountFormData.discount_value === "" || !discountFormData.expiry_date) {
      toast({
        title: "Validation Error",
        description: "Please fill in coupon code, discount value, and expiry date.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!Number.isFinite(valNum) || valNum < 0) {
      toast({
        title: "Invalid Discount",
        description: "Discount value cannot be negative.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (discountFormData.discount_type === "percent" && valNum > 100) {
      toast({
        title: "Invalid Percentage",
        description: "Percentage discount must be between 0 and 100.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!Number.isFinite(minAmtNum) || minAmtNum < 0) {
      toast({
        title: "Invalid Minimum Order",
        description: "Minimum order amount cannot be negative.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!Number.isInteger(usageLimNum) || usageLimNum < 0 || !Number.isInteger(perUserNum) || perUserNum < 1) {
      toast({
        title: "Invalid Limits",
        description: "Total usage limit must be >= 0 and per-customer limit must be >= 1.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (discountFormData.applyTo === "category" && !discountFormData.category) {
      toast({
        title: "Category Required",
        description: "Please select a target category.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (discountFormData.applyTo === "product" && !discountFormData.product) {
      toast({
        title: "Product Required",
        description: "Please select a target product.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const dataToSubmit = {
        couponcode: cleanCode,
        discount_type: discountFormData.discount_type,
        discount_value: valNum,
        min_order_amount: Math.max(0, minAmtNum),
        expiry_date: discountFormData.expiry_date,
        usage_limit: usageLimNum,
        per_user_limit: perUserNum,
        isActive: Boolean(discountFormData.isActive),
        category: discountFormData.applyTo === "category" ? discountFormData.category : null,
        product: discountFormData.applyTo === "product" ? discountFormData.product : null,
      };

      if (editingOffer) {
        await updateOffer(editingOffer._id, dataToSubmit);
        toast({
          title: "Offer Updated",
          description: `Coupon "${cleanCode}" updated successfully.`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else {
        await createOffer(dataToSubmit);
        toast({
          title: "Offer Created",
          description: `Coupon "${cleanCode}" created successfully.`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }

      setIsDiscountModalOpen(false);
      setEditingOffer(null);
      fetchData();
    } catch (error) {
      toast({
        title: editingOffer ? "Error Updating Coupon" : "Error Creating Coupon",
        description: error.response?.data?.message || error.message || "Operation failed.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleOfferStatus = async (offer) => {
    const nextActive = !(offer.isActive !== false);
    try {
      await updateOffer(offer._id, { isActive: nextActive });
      toast({
        title: nextActive ? "Coupon Activated" : "Coupon Deactivated",
        description: `"${offer.couponcode}" is now ${nextActive ? "Active" : "Inactive"}.`,
        status: "success",
        duration: 2500,
        isClosable: true,
      });
      fetchData();
    } catch (error) {
      toast({
        title: "Status Update Failed",
        description: error?.message || "Could not update coupon status.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleEditOffer = (offer) => {
    setEditingOffer(offer);
    const prodId = offer.product?._id || offer.product || "";
    const catId = offer.category?._id || offer.category || "";
    const prodObj = prodId ? products.find((p) => p._id === prodId) || offer.product : null;
    setDiscountProduct(prodObj || null);

    // Format date for input type="date" (YYYY-MM-DD)
    let formattedDate = "";
    if (offer.expiry_date) {
      const date = new Date(offer.expiry_date);
      if (!Number.isNaN(date.getTime())) {
        formattedDate = date.toISOString().split("T")[0];
      }
    }

    setDiscountFormData({
      couponcode: offer.couponcode || "",
      discount_type: offer.discount_type || "percent",
      discount_value: offer.discount_value !== undefined ? String(offer.discount_value) : "",
      min_order_amount: offer.min_order_amount !== undefined ? String(offer.min_order_amount) : "0",
      expiry_date: formattedDate,
      usage_limit: offer.usage_limit !== undefined ? String(offer.usage_limit) : "1",
      per_user_limit: offer.per_user_limit !== undefined ? String(offer.per_user_limit) : "1",
      applyTo: prodId ? "product" : catId ? "category" : "all",
      category: prodId ? "" : catId,
      product: prodId,
      isActive: offer.isActive !== false,
    });
    setIsDiscountModalOpen(true);
  };

  const handleViewOffer = (offer) => {
    // Enrich the offer's product/category if they are just IDs or missing details
    let enrichedOffer = { ...offer };

    if (offer.product) {
      const productId = offer.product._id || offer.product;
      const fullProduct = products.find(p => p._id === productId);
      if (fullProduct) {
        enrichedOffer.product = fullProduct;
      }
    }

    if (offer.category) {
      const categoryId = offer.category._id || offer.category;
      const fullCategory = categories.find(c => c._id === categoryId);
      if (fullCategory) {
        enrichedOffer.category = fullCategory;
      }
    }

    setViewOffer(enrichedOffer);
    setIsViewOfferModalOpen(true);
  };

  // Reset form
  const handleResetCategory = () => {
    revokePreviewIfBlob(newCategory.imagePreview);
    setNewCategory(initialCategory);
  };

  const handleCategoryImageChange = async (e) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"];
    if (!allowedTypes.includes((rawFile.type || "").toLowerCase())) {
      toast({
        title: "Invalid File Type",
        description: "Only JPG, PNG, WebP, or AVIF images are allowed.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (rawFile.size > 15 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Category image must be 15MB or smaller.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    let uploadFile = rawFile;
    try {
      uploadFile = await compressImageForUpload(rawFile);
    } catch {
      uploadFile = rawFile;
    }

    revokePreviewIfBlob(newCategory.imagePreview);
    const previewUrl = URL.createObjectURL(uploadFile);
    setNewCategory((prev) => ({
      ...prev,
      imageFile: uploadFile,
      imagePreview: previewUrl,
      removeImage: false,
    }));
  };

  const handleRemoveCategoryImage = () => {
    revokePreviewIfBlob(newCategory.imagePreview);
    setNewCategory((prev) => ({
      ...prev,
      image: "",
      imageFile: null,
      imagePreview: "",
      removeImage: true,
    }));
  };

  const buildCategoryPayload = (catState) => {
    const cleanName = (catState.name || "").trim();
    const cleanDesc = (catState.description || "").trim();
    if (catState.imageFile || catState.removeImage) {
      const fd = new FormData();
      fd.append("name", cleanName);
      fd.append("description", cleanDesc);
      if (catState.imageFile) {
        fd.append("image", catState.imageFile);
      }
      if (catState.removeImage) {
        fd.append("removeImage", "true");
      }
      return fd;
    }
    return { name: cleanName, description: cleanDesc };
  };
  const handleResetProduct = () => {
    setNewProduct(initialProduct);
    setActiveVariantIndex(0);
    setVariants([{
      colorName: '',
      mainColorId: '',
      size: [],
      price: '',
      stock: '',
      sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    }]);
  };

  // Category Submit
  const handleSubmitCategory = async () => {
    const cleanName = (newCategory.name || "").trim();
    if (!cleanName) {
      return toast({
        title: "Validation Error",
        description: "Category name is required.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
    if (cleanName.length < 3) {
      return toast({
        title: "Validation Error",
        description: "Category name must be at least 3 characters.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    try {
      setIsSubmitting(true);
      const payload = buildCategoryPayload(newCategory);
      const data = await createCategories(payload);
      toast({
        title: "Category Created",
        description: `"${data.category?.name || data.data?.name || cleanName}" added successfully.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      await fetchData();
      handleBack();
    } catch (err) {
      toast({
        title: "Error Creating Category",
        description: err.message || "Failed to create category",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update Category
  const handleUpdateCategory = async () => {
    const cleanName = (newCategory.name || "").trim();
    if (!cleanName) {
      return toast({
        title: "Validation Error",
        description: "Category name is required.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
    if (cleanName.length < 3) {
      return toast({
        title: "Validation Error",
        description: "Category name must be at least 3 characters.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    try {
      setIsSubmitting(true);
      const payload = buildCategoryPayload(newCategory);
      await updateCategories(selectedCategory._id, payload);
      toast({
        title: "Category Updated",
        description: `"${cleanName}" updated successfully.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      await fetchData();
      handleBack();
    } catch (error) {
      toast({
        title: "Error Updating Category",
        description: error.message || "Failed to update category",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Category Handler
  const handleDeleteCategory = async (category) => {
    setItemToDelete(category);
    setDeleteType("category");
    setIsDeleteModalOpen(true);
  };

  // Delete Product Handler
  const handleDeleteProduct = async (product) => {
    setItemToDelete(product);
    setDeleteType("product");
    setIsDeleteModalOpen(true);
  };

  // Delete Offer Handler
  const handleDeleteOffer = async (offer) => {
    setItemToDelete({ ...offer, name: offer.couponcode });
    setDeleteType("offer");
    setIsDeleteModalOpen(true);
  };

  // Confirm Delete Handler
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setIsDeleting(true);

      if (deleteType === "category") {
        const productsInCategory = products.filter(
          p => p.category?._id === itemToDelete._id || p.category === itemToDelete._id
        );

        if (productsInCategory.length > 0) {
          toast({
            title: "Cannot Delete Category",
            description: `This category has ${productsInCategory.length} product(s). Please remove or reassign them first.`,
            status: "error",
            duration: 5000,
            isClosable: true,
          });
          return;
        }

        await deleteCategory(itemToDelete._id);
        toast({
          title: "Category Deleted",
          description: `"${itemToDelete.name}" has been deleted successfully.`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else if (deleteType === "product") {
        await deleteProducts(itemToDelete._id);
        toast({
          title: "Product Deleted",
          description: `"${itemToDelete.name}" has been deleted successfully.`,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      } else if (deleteType === "offer") {
        const delRes = await deleteOffer(itemToDelete._id);
        toast({
          title: delRes?.deactivated ? "Coupon Deactivated" : "Offer Deleted",
          description:
            delRes?.message || `"${itemToDelete.name}" has been deleted successfully.`,
          status: delRes?.deactivated ? "info" : "success",
          duration: 4000,
          isClosable: true,
        });
      }

      await fetchData();
      closeDeleteModal();
    } catch (err) {
      toast({
        title: `Error Deleting ${deleteType === "category" ? "Category" : deleteType === "product" ? "Product" : "Offer"}`,
        description: err.message || `Failed to delete ${deleteType}`,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Close Delete Modal
  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setItemToDelete(null);
    setDeleteType("");
    setIsDeleting(false);
  };

  // Product Submit (Add/Edit)
  const handleSubmitProduct = async () => {
    if (!newProduct.name) {
      return toast({
        title: "Validation Error",
        description: "Product name is required.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    if (!selectedCategory?._id) {
      return toast({
        title: "Category Error",
        description: "Please select a category first.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    // Validate all variants
    const invalidVariants = variants.filter(variant => {
      const sizes = getVariantSizes(variant.size);
      const hasStock = variant.stock !== '' && variant.stock !== null && variant.stock !== undefined && !isNaN(Number(variant.stock));
      const hasPrice = variant.price !== '' && variant.price !== null && variant.price !== undefined && !isNaN(Number(variant.price));
      return !variant.colorName?.trim() || !variant.mainColorId || sizes.length === 0 || !hasPrice || !hasStock;
    });

    if (invalidVariants.length > 0) {
      return toast({
        title: "Validation Error",
        description: "Please fill all fields for each variant (Color Name, Main Color, at least one size, price, stock).",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    // Check for duplicate variants
    const variantKeys = variants.map(v => {
      const sizes = getVariantSizes(v.size).slice().sort().join(',');
      return `${(v.colorName || '').trim()}-${v.mainColorId}-${sizes}`.toLowerCase();
    });
    const hasDuplicates = new Set(variantKeys).size !== variantKeys.length;

    if (hasDuplicates) {
      return toast({
        title: "Duplicate Variants",
        description: "Duplicate color-size combinations are not allowed.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    const measureFields = [
      ["shippingWeightKg", "weightKg", "Shipping Weight (kg)"],
      ["shippingLengthCm", "lengthCm", "Package Length (cm)"],
      ["shippingBreadthCm", "breadthCm", "Package Breadth (cm)"],
      ["shippingHeightCm", "heightCm", "Package Height (cm)"],
    ];
    const shippingPayload = {};
    for (const [stateKey, apiKey, label] of measureFields) {
      const rawVal = newProduct[stateKey];
      if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== "") {
        const parsed = Number(rawVal);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          return toast({
            title: "Invalid Shipping Dimension",
            description: `${label} must be greater than 0.`,
            status: "error",
            duration: 3000,
            isClosable: true,
          });
        }
        shippingPayload[apiKey] = parsed;
      } else {
        shippingPayload[apiKey] = null;
      }
    }

    const dispatchProblem = dispatchError(newProduct.dispatch);
    if (dispatchProblem) {
      return toast({
        title: "Dispatch Information",
        description: dispatchProblem,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    try {
      setIsSubmitting(true);

      // Prepare product data
      const isObjectId = (val) => /^[a-fA-F0-9]{24}$/.test(String(val || ""));
      const productData = {
        name: newProduct.name.trim(),
        description: newProduct.description?.trim() || "",
        category: selectedCategory._id,
        taxRuleId: newProduct.taxRuleId ? newProduct.taxRuleId : null,
        shipping: shippingPayload,
        dispatch: toDispatchPayload(newProduct.dispatch),
        status: newProduct.status || "Available", // Product status validation
        images: newProduct.images?.filter(img => img.url && !String(img.url).startsWith('blob:')).map(img => img.url) || [],
        variants: variants.map(variant => {
          const cleanShade = variant.colorName.trim();
          const hasLiveMainColorId = isObjectId(variant.mainColorId);
          return {
            ...(variant._id ? { _id: variant._id } : {}),
            colorName: cleanShade,
            ...(hasLiveMainColorId ? { mainColorId: variant.mainColorId } : { color: [cleanShade] }),
            size: getVariantSizes(variant.size),
            price: Number(variant.price),
            stock: Number(variant.stock),
            // Lets the server keep sales made while this form was open
            ...(variant._id && Number.isInteger(variant.originalStock) ? { originalStock: variant.originalStock } : {}),
            sku: variant.sku || `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          };
        }),
      };

      let response;
      const failedImages = [];
      if (selectedProduct) {
        response = await updateProducts(selectedProduct._id, productData);

        // Handle image uploads for existing product
        if (newProduct.images && newProduct.images.some(img => img.isNew)) {
          for (const img of newProduct.images) {
            if (img.isNew && img.file) {
              try {
                await uploadProductImage(selectedProduct._id, img.file);
              } catch (imgError) {
                console.error("Image upload failed:", imgError);
                failedImages.push(imgError?.message);
              }
            }
          }
        }

        toast({
          title: usingColorFallback ? "Product Updated (Main Color Pending Backend Deploy)" : "Product Updated",
          description: usingColorFallback
            ? `"${productData.name}" shade saved, but the live server does not have /api/colors deployed yet to store Main Color.`
            : `"${productData.name}" updated successfully.`,
          status: usingColorFallback ? "warning" : "success",
          duration: usingColorFallback ? 6000 : 3000,
          isClosable: true,
        });
      } else {
        response = await createProducts(productData);

        // Handle image uploads for new product
        if (newProduct.images && newProduct.images.length > 0) {
          const createdProduct = response.data || response.product || response;

          for (const img of newProduct.images) {
            if (img.file) {
              try {
                await uploadProductImage(createdProduct._id, img.file);
              } catch (imgError) {
                console.error("Image upload failed:", imgError);
                failedImages.push(imgError?.message);
              }
            }
          }
        }

        toast({
          title: usingColorFallback ? "Product Created (Main Color Pending Backend Deploy)" : "Product Created",
          description: usingColorFallback
            ? `"${productData.name}" created, but the live server does not have /api/colors deployed yet to store Main Color.`
            : `"${productData.name}" added successfully.`,
          status: usingColorFallback ? "warning" : "success",
          duration: usingColorFallback ? 6000 : 3000,
          isClosable: true,
        });
      }

      if (failedImages.length > 0) {
        toast({
          title: `${failedImages.length} photo${failedImages.length > 1 ? "s" : ""} not uploaded`,
          description: `The product was saved. Open it again to add the photos. ${failedImages[0] || ""}`,
          status: "error",
          duration: 10000,
          isClosable: true,
        });
      }

      await fetchData();
      handleBack("products");
    } catch (err) {
      console.error("Product submission error:", err);

      let errorTitle = selectedProduct ? "Error Updating Product" : "Error Creating Product";
      let errorDescription = err.message;

      if (err.message?.includes("500")) {
        errorDescription = "Server error. Please check backend connection.";
      } else if (err.message?.includes("401") || err.message?.includes("403")) {
        errorDescription = "Authentication error. Please log in again.";
      } else if (err.message?.includes("Network")) {
        errorDescription = "Network error. Check your internet connection.";
      } else if (err.message?.includes("category")) {
        errorDescription = "Category error. Please select a valid category.";
      } else if (err.status === 500) {
        errorDescription = "Server error (500). Please check backend logs.";
      } else if (err.response?.data?.message) {
        errorDescription = err.response.data.message;
      }

      toast({
        title: errorTitle,
        description: errorDescription,
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Product handler
  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    const catId = product.category?._id || product.category;
    const matchedCat =
      categories.find((c) => String(c._id) === String(catId)) ||
      (product.category && typeof product.category === "object" ? product.category : null);
    setSelectedCategory(matchedCat);

    const productImages = product.images || [];

    // Set variants from product data (preserving SKU, size, price, stock, images, and _id)
    if (product.variants && product.variants.length > 0) {
      // Ensure custom sizes from product variants exist in availableSizes
      const productSizes = product.variants
        .flatMap(v => getVariantSizes(v.size))
        .filter(Boolean);
      if (productSizes.length > 0) {
        setAvailableSizes(prev => {
          const newSizes = productSizes.filter(s => !prev.includes(s));
          return newSizes.length > 0 ? [...prev, ...newSizes] : prev;
        });
      }

      setVariants(product.variants.map(variant => {
        const colorName = getVariantDisplayColor(variant);
        const mainColorId = resolveLegacyMainColorId(variant, mainColors);
        const sizes = getVariantSizes(variant.size);

        return {
          ...(variant._id ? { _id: variant._id } : {}),
          colorName,
          mainColorId,
          size: sizes,
          price: variant.price ?? '',
          stock: variant.stock ?? '',
          originalStock: variant.stock,
          sku: variant.sku || `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        };
      }));
    } else {
      setVariants([
        {
          colorName: '',
          mainColorId: '',
          size: [],
          price: '',
          stock: '',
          sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
        }
      ]);
    }

    setNewProduct({
      name: product.name || '',
      description: product.description || '',
      images: productImages,
      taxRuleId: product.taxRuleId || product.taxRule?._id || '',
      shippingWeightKg: product.shipping?.weightKg ?? '',
      shippingLengthCm: product.shipping?.lengthCm ?? '',
      shippingBreadthCm: product.shipping?.breadthCm ?? '',
      shippingHeightCm: product.shipping?.heightCm ?? '',
      dispatch: toDispatchForm(product.dispatch),
      status: product.status || "Available", // Product status
    });
    setActiveVariantIndex(0);
    setCurrentView("addProduct");
  };

  // Edit Category handler - No status field
  const handleEditCategory = (category) => {
    revokePreviewIfBlob(newCategory.imagePreview);
    setSelectedCategory(category);
    setNewCategory({
      name: category.name,
      description: category.description || "",
      image: category.image || "",
      imageFile: null,
      imagePreview: category.image || "",
      removeImage: false,
    });
    setCurrentView("editCategory");
  };

  // ... (Loader and other components)

  // ...

  // (This is lower down in the file, around line 1414 - need to target the Button specifically or the block)
  // Since I can't reach line 1414 in this single replace_file_content easily without context, I will do it in a separate call or try to match a larger block if it's close.
  // Actually, handleEditProduct is at line 922. The Button is at 1414.
  // I will only update handleEditProduct here.
  // I will make a separate call for the Button and the UI fields.

  // Loading component for tables
  const TableLoader = ({ columns = 6 }) => (
    <Tr>
      <Td colSpan={columns} textAlign="center" py={4}>
        <Center>
          <Spinner size="md" color={customColor} mr={3} />
          <Text fontSize="sm">Loading data...</Text>
        </Center>
      </Td>
    </Tr>
  );

  // Custom IconBox component
  const IconBox = ({ children, ...rest }) => (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      borderRadius="12px"
      {...rest}
    >
      {children}
    </Box>
  );

  // Stock status badge component
  const StockStatusBadge = ({ product }) => {
    const availableStock = calculateAvailableStock(product);
    const totalStock = product.variants?.reduce((sum, variant) => sum + (variant.stock || 0), 0) || 0;

    if (availableStock <= 0) {
      return (
        <Badge bg="#fee2e2" color="#991b1b" borderRadius="full" fontSize="xs" px={3} py={1}>
          <Flex align="center" gap={1}>
            <FaExclamationTriangle size={10} />
            Out of Stock
          </Flex>
        </Badge>
      );
    } else if (availableStock <= 10) {
      return (
        <Badge bg="#fef3c7" color="#92400e" borderRadius="full" fontSize="xs" px={3} py={1}>
          <Flex align="center" gap={1}>
            <MdWarning size={12} />
            Low Stock ({availableStock})
          </Flex>
        </Badge>
      );
    } else {
      return (
        <Badge bg="#dcfce7" color="#166534" borderRadius="full" fontSize="xs" px={3} py={1}>
          In Stock ({availableStock})
        </Badge>
      );
    }
  };

  // Global scrollbar styles for mobile
  const globalScrollbarStyles = {
    '&::-webkit-scrollbar': {
      width: '4px',
      height: '4px',
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent',
    },
    '&::-webkit-scrollbar-thumb': {
      background: 'rgba(0,0,0,0.1)',
      borderRadius: '10px',
    },
    '@media screen and (max-width: 768px)': {
      '&::-webkit-scrollbar': {
        width: '2px',
        height: '2px',
      },
      '&::-webkit-scrollbar-thumb': {
        background: 'rgba(0,0,0,0.2)',
      },
    },
    '&:hover::-webkit-scrollbar-thumb': {
      background: 'rgba(0,0,0,0.2)',
    },
  };

  // Prepare chart data
  const stockChartData = prepareStockChartData();
  const stockAlertChartData = prepareStockAlertChartData();

  // Render Form Views (Add/Edit Category/Product)
  if (currentView === "addCategory" || currentView === "editCategory" || currentView === "addProduct") {
    return (
      <Flex flexDirection="column" minW={0}>
        <Card display="flex" flexDirection="column" p={0} overflow="hidden">
          <CardHeader p={{ base: 4, md: 5 }} borderBottom="1px solid rgba(124, 58, 237, 0.12)">
            <Flex align="center">
              <Button
                variant="ghost"
                leftIcon={<FaArrowLeft />}
                onClick={handleBack}
                mr={3}
                color={customColor}
                _hover={{ bg: "#f5f0ff" }}
                size="sm"
              >
                Back
              </Button>
              <Heading size="md" color="#1e1b3a">
                {currentView === "addCategory" && "Add New Category"}
                {currentView === "editCategory" && "Edit Category"}
                {currentView === "addProduct" && (selectedProduct ? "Edit Product" : "Add New Product")}
              </Heading>
            </Flex>
          </CardHeader>
          <CardBody p={{ base: 4, md: 6 }}>
            {/* Category Form - NO STATUS FIELD */}
            {(currentView === "addCategory" || currentView === "editCategory") && (
              <Box p={4}>
                <FormControl mb="20px">
                  <FormLabel htmlFor="name" color="gray.700" fontSize="sm">Name *</FormLabel>
                  <Input
                    id="name"
                    placeholder="Enter category name"
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    value={newCategory.name}
                    borderColor={`${customColor}50`}
                    _hover={{ borderColor: customColor }}
                    _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                    bg="white"
                    size="sm"
                  />
                </FormControl>
                <FormControl mb="20px">
                  <FormLabel htmlFor="description" color="gray.700" fontSize="sm">Description</FormLabel>
                  <Textarea
                    id="description"
                    placeholder="Enter category description"
                    onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                    value={newCategory.description}
                    borderColor={`${customColor}50`}
                    _hover={{ borderColor: customColor }}
                    _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                    bg="white"
                    rows={2}
                    size="sm"
                  />
                </FormControl>

                <FormControl mb="20px">
                  <FormLabel htmlFor="categoryImage" color="gray.700" fontSize="sm">Category Image</FormLabel>
                  <Input
                    id="categoryImage"
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp,image/avif"
                    onChange={handleCategoryImageChange}
                    borderColor={`${customColor}50`}
                    _hover={{ borderColor: customColor }}
                    _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                    bg="white"
                    size="sm"
                    p={1}
                  />
                  <Text fontSize="xs" color="gray.500" mt={1}>
                    Supported formats: JPG, PNG, WebP, AVIF (max 15MB)
                  </Text>
                  {newCategory.imagePreview && (
                    <Box
                      mt={3}
                      position="relative"
                      display="inline-block"
                      border="1px"
                      borderColor="gray.200"
                      borderRadius="md"
                      p={1}
                    >
                      <Image
                        src={newCategory.imagePreview}
                        alt="Category preview"
                        boxSize="96px"
                        objectFit="cover"
                        borderRadius="md"
                      />
                      <IconButton
                        aria-label="Remove category image"
                        icon={<FaTimes />}
                        size="xs"
                        colorScheme="red"
                        position="absolute"
                        top="-2"
                        right="-2"
                        borderRadius="full"
                        onClick={handleRemoveCategoryImage}
                      />
                    </Box>
                  )}
                </FormControl>

                <Flex justify="flex-end" mt={4} flexShrink={0}>
                  <Button
                    variant="outline"
                    mr={3}
                    onClick={handleResetCategory}
                    border="1px"
                    borderColor="gray.300"
                    size="sm"
                  >
                    Reset
                  </Button>
                  <Button
                    variant="primary"
                    onClick={currentView === "addCategory" ? handleSubmitCategory : handleUpdateCategory}
                    isLoading={isSubmitting}
                    size="sm"
                  >
                    {currentView === "addCategory" ? "Create Category" : "Update Category"}
                  </Button>
                </Flex>
              </Box>
            )}

            {/* Product Form - WITH STATUS FIELD */}
            {currentView === "addProduct" && (
              <Box
                flex="1"
                display="flex"
                flexDirection="column"
                overflow="hidden"
                bg="transparent"
              >
                {/* Scrollable Form Container */}
                <Box
                  flex="1"
                  overflowY="auto"
                  overflowX="hidden"
                  css={globalScrollbarStyles}
                  pr={2}
                >
                  <Box p={4}>
                    {!selectedCategory && (
                      <FormControl mb="20px">
                        <FormLabel htmlFor="category" color="gray.700" fontSize="sm">Category *</FormLabel>
                        <Select
                          id="category"
                          placeholder="Select category"
                          value={selectedCategory?._id || ""}
                          onChange={(e) => {
                            const category = categories.find(c => c._id === e.target.value);
                            setSelectedCategory(category);
                          }}
                          borderColor={`${customColor}50`}
                          _hover={{ borderColor: customColor }}
                          _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                          bg="white"
                          size="sm"
                        >
                          {categories.map((cat) => (
                            <option key={cat._id} value={cat._id}>{cat.name}</option>
                          ))}
                        </Select>
                      </FormControl>
                    )}

                    <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={4} mb={4}>
                      <FormControl isRequired>
                        <FormLabel color="gray.700" fontSize="sm">Product Name</FormLabel>
                        <Input
                          value={newProduct.name}
                          onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                          placeholder="Enter product name"
                          borderColor={`${customColor}50`}
                          _hover={{ borderColor: customColor }}
                          _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                          bg="white"
                          size="sm"
                        />
                      </FormControl>

                      {/* Status Field for Product ONLY */}
                      <FormControl>
                        <FormLabel color="gray.700" fontSize="sm">Product Status</FormLabel>
                        <Select
                          value={newProduct.status}
                          onChange={(e) => setNewProduct({ ...newProduct, status: e.target.value })}
                          borderColor={`${customColor}50`}
                          _hover={{ borderColor: customColor }}
                          _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                          bg="white"
                          size="sm"
                        >
                          {statusOptions.map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    {/* Tax Classification Section */}
                    {(() => {
                      const selectedRuleObj =
                        taxRules.find((r) => String(r._id) === String(newProduct.taxRuleId)) ||
                        (selectedProduct?.taxRule &&
                        String(selectedProduct.taxRule._id) === String(newProduct.taxRuleId)
                          ? selectedProduct.taxRule
                          : null);
                      const selectableRules = taxRules.filter(
                        (r) => r.isActive || String(r._id) === String(newProduct.taxRuleId)
                      );
                      return (
                        <Box
                          mb={4}
                          p={3.5}
                          borderRadius="md"
                          border="1px solid"
                          borderColor={`${customColor}30`}
                          bg="rgba(245, 240, 255, 0.35)"
                        >
                          <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap={4} alignItems="end">
                            <FormControl>
                              <FormLabel color="gray.700" fontSize="sm">
                                Tax Classification (Tax Rule)
                              </FormLabel>
                              <Select
                                value={newProduct.taxRuleId || ""}
                                onChange={(e) =>
                                  setNewProduct({ ...newProduct, taxRuleId: e.target.value })
                                }
                                borderColor={`${customColor}50`}
                                _hover={{ borderColor: customColor }}
                                _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                                bg="white"
                                size="sm"
                              >
                                <option value="">Default Tax Rule (Use Store Default)</option>
                                {selectableRules.map((rule) => (
                                  <option key={rule._id} value={rule._id}>
                                    {rule.name} - {Number(rule.rate || 0)}%
                                    {!rule.isActive ? " (Inactive)" : ""}
                                  </option>
                                ))}
                              </Select>
                            </FormControl>

                            <Box bg="white" p={2.5} borderRadius="md" border="1px solid" borderColor="gray.200">
                              {selectedRuleObj ? (
                                <Flex justify="space-between" align="center" flexWrap="wrap" gap={2}>
                                  <Box>
                                    <Text fontSize="xs" fontWeight="700" color="#1e1b3a">
                                      {selectedRuleObj.name}
                                    </Text>
                                    <Text fontSize="2xs" color="gray.500">
                                      HSN: {selectedRuleObj.hsnCode || "—"} • Code: {selectedRuleObj.code}
                                    </Text>
                                  </Box>
                                  <Badge colorScheme={selectedRuleObj.isActive === false ? "orange" : "purple"} fontSize="xs">
                                    Rate: {Number(selectedRuleObj.rate || 0)}%
                                  </Badge>
                                </Flex>
                              ) : (
                                <Text fontSize="xs" color="gray.600">
                                  <strong>Default Tax Rule:</strong> Store Default Tax Rule will be used for this product.
                                </Text>
                              )}
                            </Box>
                          </Grid>
                        </Box>
                      );
                    })()}

                    {/* Product Shipping Weight & Dimensions */}
                    <Box
                      mb={4}
                      p={3.5}
                      borderRadius="md"
                      border="1px solid"
                      borderColor={
                        !(Number(newProduct.shippingWeightKg) > 0)
                          ? "orange.300"
                          : `${customColor}30`
                      }
                      bg={
                        !(Number(newProduct.shippingWeightKg) > 0)
                          ? "orange.50"
                          : "rgba(245, 240, 255, 0.35)"
                      }
                    >
                      <Flex justify="space-between" align="center" mb={2.5} flexWrap="wrap" gap={2}>
                        <Box>
                          <Text fontSize="sm" fontWeight="600" color="gray.700">
                            Shipping Weight &amp; Package Dimensions
                          </Text>
                          <Text fontSize="2xs" color="gray.600">
                            Used for live Shiprocket freight rates during customer checkout.
                          </Text>
                        </Box>
                        {!(Number(newProduct.shippingWeightKg) > 0) && (
                          <Badge colorScheme="orange" fontSize="2xs">
                            Weight missing (store default fallback used if configured)
                          </Badge>
                        )}
                      </Flex>
                      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
                        <FormControl>
                          <FormLabel fontSize="xs" color="gray.700">
                            Shipping Weight (kg)
                          </FormLabel>
                          <Input
                            type="number"
                            step="0.01"
                            min={0.01}
                            size="sm"
                            bg="white"
                            placeholder="e.g. 0.5"
                            value={newProduct.shippingWeightKg ?? ""}
                            onChange={(e) =>
                              setNewProduct({ ...newProduct, shippingWeightKg: e.target.value })
                            }
                          />
                        </FormControl>
                        <FormControl>
                          <FormLabel fontSize="xs" color="gray.700">
                            Length (cm)
                          </FormLabel>
                          <Input
                            type="number"
                            step="0.5"
                            min={0.5}
                            size="sm"
                            bg="white"
                            placeholder="e.g. 30"
                            value={newProduct.shippingLengthCm ?? ""}
                            onChange={(e) =>
                              setNewProduct({ ...newProduct, shippingLengthCm: e.target.value })
                            }
                          />
                        </FormControl>
                        <FormControl>
                          <FormLabel fontSize="xs" color="gray.700">
                            Breadth (cm)
                          </FormLabel>
                          <Input
                            type="number"
                            step="0.5"
                            min={0.5}
                            size="sm"
                            bg="white"
                            placeholder="e.g. 25"
                            value={newProduct.shippingBreadthCm ?? ""}
                            onChange={(e) =>
                              setNewProduct({ ...newProduct, shippingBreadthCm: e.target.value })
                            }
                          />
                        </FormControl>
                        <FormControl>
                          <FormLabel fontSize="xs" color="gray.700">
                            Height (cm)
                          </FormLabel>
                          <Input
                            type="number"
                            step="0.5"
                            min={0.5}
                            size="sm"
                            bg="white"
                            placeholder="e.g. 5"
                            value={newProduct.shippingHeightCm ?? ""}
                            onChange={(e) =>
                              setNewProduct({ ...newProduct, shippingHeightCm: e.target.value })
                            }
                          />
                        </FormControl>
                      </SimpleGrid>
                    </Box>

                    <DispatchFields
                      value={newProduct.dispatch}
                      onChange={(dispatch) => setNewProduct((prev) => ({ ...prev, dispatch }))}
                      accent={customColor}
                    />

                    {/* Variants Section */}
                    <Box mb="20px">
                      <Flex justify="space-between" align="center" mb={3}>
                        <Box>
                          <FormLabel color="gray.700" fontSize="sm" m={0}>Product Variants *</FormLabel>
                          <Text fontSize="2xs" color="gray.500">
                            Enter each variant&apos;s shade (Color Name) and assign it to one of the 30 standard Main Colors.
                          </Text>
                        </Box>
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<FaPlus />}
                          onClick={handleAddVariant}
                        >
                          Add Variant
                        </Button>
                      </Flex>

                      {variants.map((variant, index) => {
                        const isActive = activeVariantIndex === index;
                        const selectedSizes = getVariantSizes(variant.size);
                        const selectedMainColor = resolveMainColorObj(variant);
                        const badgeColorHex = selectedMainColor?.hex || getColorHex(variant.mainColorId || variant.colorName);
                        return (
                          <Box
                            key={variant._id || index}
                            p={4}
                            border="1px"
                            borderColor={isActive ? customColor : "gray.200"}
                            boxShadow={isActive ? `0 0 0 1px ${customColor}30` : "none"}
                            borderRadius="md"
                            mb={3}
                            position="relative"
                            onClick={() => setActiveVariantIndex(index)}
                            transition="all 0.2s"
                          >
                            <Flex justify="space-between" align="center" mb={3}>
                              <Flex align="center" gap={2} wrap="wrap">
                                <Text fontSize="sm" fontWeight="bold" color={isActive ? customColor : "gray.700"}>
                                  Variant {index + 1}
                                </Text>
                                {variants.length > 1 && isActive && (
                                  <Badge colorScheme="purple" fontSize="2xs" variant="subtle">Active</Badge>
                                )}
                                {(variant.colorName || selectedMainColor) && (
                                  <Badge
                                    fontSize="2xs"
                                    bg={`${customColor}20`}
                                    color={customColor}
                                    display="flex"
                                    alignItems="center"
                                    gap={1}
                                    px={2}
                                    py={0.5}
                                    borderRadius="full"
                                  >
                                    <Box
                                      as="span"
                                      w="6px"
                                      h="6px"
                                      borderRadius="full"
                                      bg={badgeColorHex}
                                      border={selectedMainColor?.isLight ? "1px solid #CBD5E0" : "none"}
                                    />
                                    {variant.colorName || "Shade"}{selectedMainColor ? ` · ${selectedMainColor.name}` : ""}
                                  </Badge>
                                )}
                                {selectedSizes.length > 0 && (
                                  <Badge
                                    fontSize="2xs"
                                    colorScheme="gray"
                                    variant="subtle"
                                    borderRadius="full"
                                    px={2}
                                    py={0.5}
                                  >
                                    Sizes: {selectedSizes.join(", ")}
                                  </Badge>
                                )}
                              </Flex>
                              {variants.length > 1 && (
                                <IconButton
                                  aria-label="Remove variant"
                                  icon={<FaTimes />}
                                  size="xs"
                                  colorScheme="red"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveVariant(index);
                                  }}
                                />
                              )}
                            </Flex>

                          <Grid templateColumns={{ base: "1fr", md: "1fr 1fr", lg: "1fr 1fr 1.6fr 0.9fr 0.9fr" }} gap={4} alignItems="start">
                            {/* Color Name (Actual Shade) */}
                            <FormControl isRequired>
                              <FormLabel fontSize="xs" color="gray.600">Color Name</FormLabel>
                              <Input
                                value={variant.colorName}
                                onChange={(e) => handleVariantChange(index, 'colorName', e.target.value)}
                                placeholder="e.g., Wine Maroon"
                                size="sm"
                                borderColor={`${customColor}50`}
                                _hover={{ borderColor: customColor }}
                                _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                                bg="white"
                              />
                            </FormControl>

                            {/* Controlled Main Color Dropdown with Search & Color Swatches */}
                            <FormControl isRequired>
                              <FormLabel fontSize="xs" color="gray.600">Main Color</FormLabel>
                              <MainColorSelect
                                mainColors={mainColors}
                                selectedMainColor={selectedMainColor}
                                selectedValue={variant.mainColorId}
                                accentColor={customColor}
                                onSelect={(optionValue) => handleVariantChange(index, 'mainColorId', optionValue)}
                              />
                            </FormControl>

                            {/* Multi-Size Selection */}
                            <FormControl isRequired>
                              <Flex justify="space-between" align="center" mb={1.5} gap={2}>
                                <FormLabel fontSize="xs" color="gray.600" m={0}>
                                  Sizes {selectedSizes.length > 0 && `(${selectedSizes.length})`}
                                </FormLabel>
                                <Flex gap={1.5} align="center" flexShrink={0}>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    color={customColor}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleAllSizes(index);
                                    }}
                                    fontSize="xs"
                                    px={2}
                                    h="22px"
                                    borderRadius="8px"
                                    _hover={{ bg: "#f5f0ff" }}
                                  >
                                    {availableSizes.slice(0, 7).every(s => selectedSizes.includes(s)) ? "Clear" : "All"}
                                  </Button>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    color="#6b6890"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setShowAddCustomSize(prev => !prev);
                                    }}
                                    fontSize="xs"
                                    px={2}
                                    h="22px"
                                    borderRadius="8px"
                                    _hover={{ bg: "#f5f0ff", color: "#5b21b6" }}
                                  >
                                    + Custom
                                  </Button>
                                </Flex>
                              </Flex>

                              {showAddCustomSize && (
                                <Flex gap={2} mb={2} align="center">
                                  <Input
                                    placeholder="e.g. 38, 10, FREE"
                                    size="xs"
                                    h="32px"
                                    px={3}
                                    borderRadius="10px"
                                    value={customSizeInput}
                                    onChange={(e) => setCustomSizeInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAddCustomSize(customSizeInput);
                                      }
                                    }}
                                    bg="rgba(255, 255, 255, 0.9)"
                                  />
                                  <Button
                                    size="xs"
                                    h="32px"
                                    px={4}
                                    minW="54px"
                                    borderRadius="10px"
                                    variant="primary"
                                    flexShrink={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleAddCustomSize(customSizeInput);
                                    }}
                                  >
                                    Add
                                  </Button>
                                </Flex>
                              )}

                              <Flex wrap="wrap" gap={1.5}>
                                {availableSizes.map(size => {
                                  const isSizeSelected = selectedSizes.includes(size);
                                  return (
                                    <Button
                                      key={size}
                                      size="xs"
                                      px={2.5}
                                      h="28px"
                                      minW="34px"
                                      borderRadius="8px"
                                      fontSize="xs"
                                      variant={isSizeSelected ? "solid" : "outline"}
                                      bg={isSizeSelected ? customColor : "rgba(255, 255, 255, 0.85)"}
                                      color={isSizeSelected ? "white" : "#1e1b3a"}
                                      borderColor={isSizeSelected ? customColor : "rgba(124, 58, 237, 0.24)"}
                                      fontWeight={isSizeSelected ? "bold" : "500"}
                                      _hover={{
                                        bg: isSizeSelected ? customHoverColor : "#f5f0ff",
                                        borderColor: customColor,
                                      }}
                                      _active={{ transform: "scale(0.95)" }}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleToggleVariantSize(index, size);
                                      }}
                                    >
                                      {size}
                                    </Button>
                                  );
                                })}
                              </Flex>

                              {selectedSizes.length > 0 ? (
                                <Text fontSize="2xs" color="gray.600" mt={1}>
                                  Selected: <Text as="span" fontWeight="bold" color={customColor}>{selectedSizes.join(", ")}</Text>
                                </Text>
                              ) : (
                                <Text fontSize="2xs" color="red.500" mt={1}>
                                  Choose one or more sizes
                                </Text>
                              )}
                            </FormControl>

                            {/* Price */}
                            <FormControl isRequired>
                              <FormLabel fontSize="xs" color="gray.600">Price (₹)</FormLabel>
                              <Input
                                type="number"
                                value={variant.price}
                                onChange={(e) => handleVariantChange(index, 'price', e.target.value)}
                                placeholder="Enter price"
                                min="0"
                                step="0.01"
                                size="sm"
                                borderColor={`${customColor}50`}
                                _hover={{ borderColor: customColor }}
                                _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                                bg="white"
                              />
                            </FormControl>

                            {/* Stock */}
                            <FormControl isRequired>
                              <FormLabel fontSize="xs" color="gray.600">Stock</FormLabel>
                              <Input
                                type="number"
                                value={variant.stock}
                                onChange={(e) => handleVariantChange(index, 'stock', e.target.value)}
                                placeholder="Enter stock"
                                min="0"
                                size="sm"
                                borderColor={`${customColor}50`}
                                _hover={{ borderColor: customColor }}
                                _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                                bg="white"
                              />
                            </FormControl>
                          </Grid>

                          {/* SKU Display */}
                          {variant.sku && (
                            <Text fontSize="xs" color="gray.500" mt={2}>
                              SKU: <Text as="span" fontWeight="bold">{variant.sku}</Text>
                            </Text>
                          )}
                        </Box>
                      );
                    })}
                    </Box>

                    <FormControl mb="20px">
                      <FormLabel color="gray.700" fontSize="sm">Description</FormLabel>
                      <Textarea
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        placeholder="Enter product description"
                        rows={3}
                        borderColor={`${customColor}50`}
                        _hover={{ borderColor: customColor }}
                        _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                        bg="white"
                        size="sm"
                      />
                    </FormControl>

                    {/* Image Upload Section */}
                    <FormControl mb="20px">
                      <FormLabel color="gray.700" fontSize="sm">Product Images</FormLabel>

                      <Input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleImageUpload}
                        borderColor={`${customColor}50`}
                        _hover={{ borderColor: customColor }}
                        _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                        bg="white"
                        size="sm"
                        mb={3}
                      />
                      <Text fontSize="xs" color="gray.500">
                        Upload product images (multiple images supported)
                      </Text>

                      {newProduct.images && newProduct.images.length > 0 && (
                        <Box mt={3}>
                          <Text fontSize="sm" color="gray.700" mb={2}>
                            Current Images:
                          </Text>
                          <Flex wrap="wrap" gap={3}>
                            {newProduct.images.map((img, index) => (
                              <Box
                                key={img.public_id || index}
                                position="relative"
                                border="1px"
                                borderColor="gray.200"
                                borderRadius="md"
                                p={1}
                              >
                                <Image
                                  src={img.url || img.preview || img}
                                  alt={`Product image ${index + 1}`}
                                  boxSize="50px"
                                  objectFit="cover"
                                  borderRadius="md"
                                />
                                <IconButton
                                  aria-label="Remove image"
                                  icon={<FaTrash />}
                                  size="xs"
                                  colorScheme="red"
                                  position="absolute"
                                  top={-1}
                                  right={-1}
                                  onClick={() => handleRemoveImage(img.public_id || index)}
                                />
                              </Box>
                            ))}
                          </Flex>
                        </Box>
                      )}
                    </FormControl>
                  </Box>
                </Box>

    {/* Fixed Footer with Buttons */}
    <Box 
      flexShrink={0} 
      p={4} 
      borderTop="1px solid" 
      borderColor={`${customColor}20`}
      bg="transparent"
    >
      <Flex justify="flex-end">
        <Button 
          variant="outline" 
          mr={3} 
          onClick={handleResetProduct}
          border="1px"
          borderColor="gray.300"
          size="sm"
        >
          Reset
        </Button>
        <Button
          variant="primary"
          onClick={handleSubmitProduct}
          isLoading={isSubmitting}
          isDisabled={
            !selectedCategory?._id ||
            !newProduct.name?.trim() ||
            variants.length === 0 ||
            variants.some((v) => {
              const sizes = getVariantSizes(v.size);
              const hasPrice = v.price !== '' && v.price !== null && v.price !== undefined && !isNaN(Number(v.price));
              const hasStock = v.stock !== '' && v.stock !== null && v.stock !== undefined && !isNaN(Number(v.stock));
              return !v.colorName?.trim() || !v.mainColorId || sizes.length === 0 || !hasPrice || !hasStock;
            })
          }
          size="sm"
        >
          {selectedProduct ? "Update Product" : "Create Product"}
        </Button>
      </Flex>
    </Box>
  </Box>
)}
          </CardBody>
        </Card>
      </Flex>
    );
  }

  // Main Dashboard View
  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* Statistics / View Switcher Cards */}
      <Box>
        <Grid
          templateColumns={{
            base: "1fr",
            sm: "repeat(2, 1fr)",
            md: canAccessProducts && canAccessCoupons ? "repeat(3, 1fr)" : undefined,
            xl: canAccessProducts && canAccessCoupons ? "repeat(5, 1fr)" : canAccessProducts ? "repeat(4, 1fr)" : "repeat(1, minmax(240px, 320px))",
          }}
          gap="16px"
        >
          {canAccessProducts && (
            <>
              {/* All Categories Card */}
          <Card
            minH="78px"
            cursor="pointer"
            onClick={() => setCurrentView("categories")}
            border={currentView === "categories" ? "2px solid" : "1px solid"}
            borderColor={currentView === "categories" ? customColor : "rgba(255, 255, 255, 0.85)"}
            p={{ base: 3, md: 4 }}
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                    All Categories
                  </StatLabel>
                  <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                    {isLoadingCategories ? <Spinner size="xs" color={customColor} /> : categories.length}
                  </StatNumber>
                </Stat>
                <IconBox
                  as="div"
                  h="40px"
                  w="40px"
                  borderRadius="12px"
                  bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.28)"
                  flexShrink={0}
                >
                  <Icon as={MdCategory} h="18px" w="18px" color="white" />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>

          {/* All Products Card */}
          <Card
            minH="78px"
            cursor="pointer"
            onClick={() => setCurrentView("products")}
            border={currentView === "products" ? "2px solid" : "1px solid"}
            borderColor={currentView === "products" ? customColor : "rgba(255, 255, 255, 0.85)"}
            p={{ base: 3, md: 4 }}
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                    All Products
                  </StatLabel>
                  <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                    {isLoadingProducts ? <Spinner size="xs" color={customColor} /> : products.length}
                  </StatNumber>
                </Stat>
                <IconBox
                  as="div"
                  h="40px"
                  w="40px"
                  borderRadius="12px"
                  bg="linear-gradient(135deg, #8b5cf6, #c084fc)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.28)"
                  flexShrink={0}
                >
                  <Icon as={IoCheckmarkDoneCircleSharp} h="18px" w="18px" color="white" />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>

          {/* Available Stock Card */}
          <Card
            minH="78px"
            cursor="pointer"
            onClick={() => setCurrentView("stockAnalysis")}
            border={currentView === "stockAnalysis" ? "2px solid" : "1px solid"}
            borderColor={currentView === "stockAnalysis" ? customColor : "rgba(255, 255, 255, 0.85)"}
            p={{ base: 3, md: 4 }}
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                    Available Stock
                  </StatLabel>
                  <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                    {isLoadingProducts || isLoadingOrders ? <Spinner size="xs" color={customColor} /> :
                      calculateTotalAvailableStock().toLocaleString()
                    }
                  </StatNumber>
                  <Text fontSize="11px" color="#6b6890" mt={0.5}>
                    {getLowStockProducts().length} low stock
                  </Text>
                </Stat>
                <IconBox
                  as="div"
                  h="40px"
                  w="40px"
                  borderRadius="12px"
                  bg="linear-gradient(135deg, #6d28d9, #a855f7)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.28)"
                  flexShrink={0}
                >
                  <Icon as={FaChartLine} h="18px" w="18px" color="white" />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>

          {/* Stock Alerts Card */}
          <Card
            minH="78px"
            cursor="pointer"
            onClick={() => setCurrentView("stockAlerts")}
            border={currentView === "stockAlerts" ? "2px solid" : "1px solid"}
            borderColor={currentView === "stockAlerts" ? customColor : "rgba(255, 255, 255, 0.85)"}
            p={{ base: 3, md: 4 }}
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                    Stock Alerts
                  </StatLabel>
                  <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                    {isLoadingProducts || isLoadingOrders ? <Spinner size="xs" color={customColor} /> :
                      getOutOfStockProducts().length
                    }
                  </StatNumber>
                  <Text fontSize="11px" color="#dc2626" mt={0.5}>
                    {getOutOfStockProducts().length} out of stock
                  </Text>
                </Stat>
                <IconBox
                  as="div"
                  h="40px"
                  w="40px"
                  borderRadius="12px"
                  bg="linear-gradient(135deg, #ef4444, #f87171)"
                  boxShadow="0 8px 18px rgba(239, 68, 68, 0.25)"
                  flexShrink={0}
                >
                  <Icon as={FaExclamationTriangle} h="16px" w="16px" color="white" />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>
            </>
          )}

          {/* Active Offers Card */}
          {canAccessCoupons && (
          <Card
            minH="78px"
            cursor="pointer"
            onClick={() => setCurrentView("offers")}
            border={currentView === "offers" ? "2px solid" : "1px solid"}
            borderColor={currentView === "offers" ? customColor : "rgba(255, 255, 255, 0.85)"}
            p={{ base: 3, md: 4 }}
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel fontSize="12px" color="#6b6890" fontWeight="600" pb="1px">
                    Active Offers
                  </StatLabel>
                  <StatNumber fontSize="20px" fontWeight="700" color={textColor}>
                    {isLoadingOffers ? (
                      <Spinner size="xs" color={customColor} />
                    ) : (
                      offers.filter(
                        (o) =>
                          o.isActive !== false &&
                          (!o.expiry_date || new Date(o.expiry_date) > new Date())
                      ).length
                    )}
                  </StatNumber>
                  <Text fontSize="11px" color="#6b6890" mt={0.5}>
                    {offers.length} total coupons
                  </Text>
                </Stat>
                <IconBox
                  as="div"
                  h="40px"
                  w="40px"
                  borderRadius="12px"
                  bg="linear-gradient(135deg, #10b981, #34d399)"
                  boxShadow="0 8px 18px rgba(16, 185, 129, 0.25)"
                  flexShrink={0}
                >
                  <Icon as={FaPercentage} h="16px" w="16px" color="white" />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>
          )}
        </Grid>
      </Box>

      {/* Table / View Container */}
      <Box minW={0}>
        <Card p={0} display="flex" flexDirection="column" overflow="hidden">
          <CardHeader
            p={{ base: "16px", md: "20px" }}
            borderBottom="1px solid"
            borderColor="rgba(124, 58, 237, 0.12)"
          >
            <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
              <Heading size="sm" fontWeight="700" flexShrink={0} color="#1e1b3a">
                {currentView === "categories" && "Categories"}
                {currentView === "products" && "Products"}
                {currentView === "offers" && "Offers / Coupons"}
                {currentView === "stockAnalysis" && "Stock Analysis"}
                {currentView === "stockAlerts" && "Stock Alerts"}
              </Heading>

              {/* Search Bar - Full width on mobile */}
              {(currentView === "categories" || currentView === "products" || currentView === "offers") && (
                <Flex align="center" flex={{ base: "1 1 100%", md: "1" }} maxW={{ base: "100%", md: "360px" }} order={{ base: 3, md: 2 }}>
                  <InputGroup size="sm" w="100%">
                    <InputLeftElement pointerEvents="none">
                      <Icon as={FaSearch} color="#a29fc4" boxSize={3} />
                    </InputLeftElement>
                    <Input
                      placeholder={
                        currentView === "categories"
                          ? "Search categories..."
                          : currentView === "products"
                            ? "Search products..."
                            : "Search coupons..."
                      }
                      value={searchTerm}
                      onChange={handleSearchChange}
                      pl="32px"
                      fontSize="sm"
                    />
                    {searchTerm && (
                      <InputRightElement>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={handleClearSearch}
                          color="#6b6890"
                        >
                          ✕
                        </Button>
                      </InputRightElement>
                    )}
                  </InputGroup>
                </Flex>
              )}

              {(currentView === "categories" || currentView === "products" || currentView === "offers") && (
                <Button
                  variant="primary"
                  onClick={() => {
                    if (currentView === "categories") {
                      setCurrentView("addCategory");
                    } else if (currentView === "offers") {
                      handleOpenCreateCouponModal();
                    } else {
                      setSelectedCategory(null);
                      setSelectedProduct(null);
                      setNewProduct(initialProduct);
                      setVariants([{
                        color: '',
                        size: [],
                        price: '',
                        stock: '',
                        sku: `SKU-${Date.now()}-${Math.floor(Math.random() * 1000)}`
                      }]);
                      setCurrentView("addProduct");
                    }
                  }}
                  fontSize="sm"
                  flexShrink={0}
                  leftIcon={<FaPlusCircle />}
                  size="sm"
                  order={{ base: 2, md: 3 }}
                >
                  {currentView === "categories"
                    ? "Add Category"
                    : currentView === "offers"
                      ? "Create Coupon"
                      : "Add Product"}
                </Button>
              )}
            </Flex>
          </CardHeader>

          <CardBody p={0}>
            {isLoadingData || isLoadingOffers ? (
              <Flex justify="center" align="center" py={12}>
                <Spinner size="lg" color={customColor} />
                <Text ml={3} fontSize="sm" color="#6b6890">Loading data...</Text>
              </Flex>
            ) : (
              <Box>
                {/* Categories Table */}
                {currentView === "categories" && (
                  <>
                    <Box overflowX="auto" w="100%">
                      <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="640px">
                        <Thead>
                          <Tr>
                            <Th>#</Th>
                            <Th>Name</Th>
                            <Th>Description</Th>
                            <Th>Status</Th>
                            <Th>Actions</Th>
                          </Tr>
                        </Thead>

                        <Tbody bg="transparent">
                          {currentCategories.length > 0 ? (
                            currentCategories.map((cat, idx) => (
                              <Tr key={cat._id || idx} height="60px">
                                <Td fontSize="sm" color="#6b6890">
                                  {indexOfFirstItem + idx + 1}
                                </Td>
                                <Td fontWeight="600" fontSize="sm" color="#1e1b3a">
                                  <Flex align="center" gap={3}>
                                    {cat.image ? (
                                      <Image
                                        src={cat.image}
                                        alt={cat.name}
                                        boxSize="36px"
                                        objectFit="cover"
                                        borderRadius="10px"
                                        flexShrink={0}
                                      />
                                    ) : null}
                                    <Text>{cat.name}</Text>
                                  </Flex>
                                </Td>
                                <Td fontSize="sm" color="#6b6890">
                                  <Text noOfLines={1} maxW="220px">
                                    {cat.description || "—"}
                                  </Text>
                                </Td>
                                <Td fontSize="sm">
                                  <Badge
                                    bg="#dcfce7"
                                    color="#166534"
                                    px={3}
                                    py={1}
                                    borderRadius="full"
                                    fontSize="xs"
                                    fontWeight="600"
                                  >
                                    {cat.status || "Active"}
                                  </Badge>
                                </Td>

                                <Td fontSize="sm">
                                  <Flex gap={2}>
                                    <IconButton
                                      aria-label="View category"
                                      icon={<FaEye />}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleViewCategory(cat)}
                                    />
                                    <IconButton
                                      aria-label="Edit category"
                                      icon={<FaEdit />}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleEditCategory(cat)}
                                    />
                                    <IconButton
                                      aria-label="Delete category"
                                      icon={<FaTrash />}
                                      bg="rgba(255,255,255,0.8)"
                                      color="red.500"
                                      border="1px"
                                      borderColor="red.300"
                                      _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                      size="sm"
                                      onClick={() => handleDeleteCategory(cat)}
                                    />
                                    <IconButton
                                      aria-label="Apply discount"
                                      icon={<FaPercentage />}
                                      bg="rgba(255,255,255,0.8)"
                                      color="green.600"
                                      border="1px"
                                      borderColor="green.300"
                                      _hover={{ bg: "green.500", color: "white", borderColor: "green.500" }}
                                      size="sm"
                                      onClick={() => handleOpenCategoryDiscountModal(cat)}
                                    />
                                  </Flex>
                                </Td>
                              </Tr>
                            ))
                          ) : (
                            <Tr _hover={{ bg: "transparent" }}>
                              <Td colSpan={5} textAlign="center" py="28px">
                                <Text fontSize="sm" color="#6b6890">
                                  {categories.length === 0
                                    ? "No categories found. Click 'Add Category' to create one."
                                    : categorySearch
                                      ? "No categories match your search."
                                      : "No categories available."}
                                </Text>
                              </Td>
                            </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>

                    {/* Pagination Controls */}
                    {filteredCategories.length > 0 && (
                      <Box p="16px" borderTop="1px solid" borderColor="rgba(124, 58, 237, 0.12)">
                        <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
                          <Text fontSize="sm" color="#6b6890">
                            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredCategories.length)} of {filteredCategories.length} categories
                          </Text>

                          <Flex align="center" gap={2}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handlePrevPage}
                              isDisabled={currentPage === 1}
                              leftIcon={<FaChevronLeft />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Previous</Text>
                            </Button>

                            <Flex
                              align="center"
                              gap={2}
                              bg="#f5f0ff"
                              px={3}
                              py={1}
                              borderRadius="10px"
                              minW="72px"
                              justify="center"
                            >
                              <Text fontSize="sm" fontWeight="bold" color={customColor}>
                                {currentPage}
                              </Text>
                              <Text fontSize="sm" color="#a29fc4">/</Text>
                              <Text fontSize="sm" color="#6b6890" fontWeight="600">
                                {totalCategoryPages}
                              </Text>
                            </Flex>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleNextPage}
                              isDisabled={currentPage === totalCategoryPages}
                              rightIcon={<FaChevronRight />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Next</Text>
                            </Button>
                          </Flex>
                        </Flex>
                      </Box>
                    )}
                  </>
                )}

                {/* Offers Table */}
                {currentView === "offers" && (
                  <>
                    <Box overflowX="auto" w="100%">
                      <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="940px">
                        <Thead>
                          <Tr>
                            <Th>Code</Th>
                            <Th>Discount</Th>
                            <Th>Minimum Order</Th>
                            <Th>Usage</Th>
                            <Th>Expiry</Th>
                            <Th>Scope</Th>
                            <Th>Status</Th>
                            <Th>Actions</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {currentOffers.length > 0 ? (
                            currentOffers.map((off, idx) => {
                              const isExpired =
                                off.expiry_date && new Date(off.expiry_date) <= new Date();
                              const isInactive = off.isActive === false;
                              const totalUsed = Number(off.used_count || 0);
                              const totalLimit = Number(off.usage_limit ?? 0);
                              const reserved = Number(off.reserved_count || 0);
                              const available =
                                off.available_count !== undefined
                                  ? Number(off.available_count)
                                  : Math.max(0, totalLimit - totalUsed - reserved);
                              const isExhausted = totalUsed + reserved >= totalLimit;

                              const statusBadge = isInactive
                                ? { label: "Inactive", bg: "#f1f5f9", color: "#475569" }
                                : isExpired
                                  ? { label: "Expired", bg: "#fee2e2", color: "#b91c1c" }
                                  : isExhausted
                                    ? { label: "Exhausted", bg: "#ffedd5", color: "#c2410c" }
                                    : { label: "Active", bg: "#dcfce7", color: "#15803d" };

                              return (
                                <Tr key={off._id || idx}>
                                  <Td fontWeight="bold" color={customColor}>
                                    {off.couponcode}
                                  </Td>
                                  <Td>
                                    <Badge bg="#dcfce7" color="#166534">
                                      {off.discount_type === "percent"
                                        ? `${off.discount_value}%`
                                        : `₹${off.discount_value}`}
                                    </Badge>
                                  </Td>
                                  <Td>₹{Number(off.min_order_amount || 0).toLocaleString("en-IN")}</Td>
                                  <Td>
                                    <VStack align="start" spacing={0}>
                                      <Text fontSize="sm" fontWeight="600" color="#1e1b3a">
                                        {totalUsed} / {totalLimit}
                                        {reserved > 0 ? ` (${reserved} reserved)` : ""}
                                      </Text>
                                      <Text fontSize="11px" color="#6b6890">
                                        Avail: {available} · Max {off.per_user_limit || 1} / customer
                                      </Text>
                                    </VStack>
                                  </Td>
                                  <Td>
                                    <Text color={isExpired ? "red.500" : "#1e1b3a"}>
                                      {new Date(off.expiry_date).toLocaleDateString()}
                                    </Text>
                                  </Td>
                                  <Td>
                                    <VStack align="start" spacing={0}>
                                      <Text fontSize="xs" color="#6b6890">
                                        {off.product ? "Product" : off.category ? "Category" : "Store Wide"}
                                      </Text>
                                      <Text fontSize="sm" isTruncated maxW="150px" color="#1e1b3a">
                                        {off.product?.name ||
                                          (typeof off.product === "string" ? off.product : "") ||
                                          off.category?.name ||
                                          (typeof off.category === "string" ? off.category : "") ||
                                          "All Products"}
                                      </Text>
                                    </VStack>
                                  </Td>
                                  <Td>
                                    <Badge
                                      bg={statusBadge.bg}
                                      color={statusBadge.color}
                                      borderRadius="full"
                                      px={3}
                                      py={1}
                                      fontSize="xs"
                                      fontWeight="700"
                                    >
                                      {statusBadge.label}
                                    </Badge>
                                  </Td>
                                  <Td>
                                    <Flex gap={2}>
                                      <Tooltip label="Edit Coupon">
                                        <IconButton
                                          aria-label="Edit offer"
                                          icon={<FaEdit />}
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleEditOffer(off)}
                                        />
                                      </Tooltip>
                                      <Tooltip label={isInactive ? "Activate Coupon" : "Deactivate Coupon"}>
                                        <IconButton
                                          aria-label={isInactive ? "Activate offer" : "Deactivate offer"}
                                          icon={<FaPowerOff />}
                                          variant="outline"
                                          color={isInactive ? "green.600" : "orange.500"}
                                          borderColor={isInactive ? "green.300" : "orange.300"}
                                          size="sm"
                                          onClick={() => handleToggleOfferStatus(off)}
                                        />
                                      </Tooltip>
                                      <Tooltip label="View Details">
                                        <IconButton
                                          aria-label="View offer"
                                          icon={<FaEye />}
                                          variant="outline"
                                          size="sm"
                                          onClick={() => handleViewOffer(off)}
                                        />
                                      </Tooltip>
                                      <Tooltip label="Delete Coupon">
                                        <IconButton
                                          aria-label="Delete offer"
                                          icon={<FaTrash />}
                                          bg="rgba(255,255,255,0.8)"
                                          color="red.500"
                                          border="1px"
                                          borderColor="red.300"
                                          _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                          size="sm"
                                          onClick={() => handleDeleteOffer(off)}
                                        />
                                      </Tooltip>
                                    </Flex>
                                  </Td>
                                </Tr>
                              );
                            })
                          ) : (
                            <Tr _hover={{ bg: "transparent" }}>
                              <Td colSpan={8} textAlign="center" py="28px" color="#6b6890">
                                No offers found.
                              </Td>
                            </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>

                    {/* Offer Pagination Controls */}
                    {filteredOffers.length > 0 && (
                      <Box p="16px" borderTop="1px solid" borderColor="rgba(124, 58, 237, 0.12)">
                        <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
                          <Text fontSize="sm" color="#6b6890">
                            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredOffers.length)} of {filteredOffers.length} offers
                          </Text>

                          <Flex align="center" gap={2}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handlePrevPage}
                              isDisabled={currentPage === 1}
                              leftIcon={<FaChevronLeft />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Previous</Text>
                            </Button>

                            <Flex
                              align="center"
                              gap={2}
                              bg="#f5f0ff"
                              px={3}
                              py={1}
                              borderRadius="10px"
                              minW="72px"
                              justify="center"
                            >
                              <Text fontSize="sm" fontWeight="bold" color={customColor}>
                                {currentPage}
                              </Text>
                              <Text fontSize="sm" color="#a29fc4"> / </Text>
                              <Text fontSize="sm" color="#6b6890" fontWeight="600">
                                {totalOfferPages}
                              </Text>
                            </Flex>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleNextPage}
                              isDisabled={currentPage === totalOfferPages}
                              rightIcon={<FaChevronRight />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Next</Text>
                            </Button>
                          </Flex>
                        </Flex>
                      </Box>
                    )}
                  </>
                )}

                {/* Products Table */}
                {currentView === "products" && (
                  <>
                    <Box overflowX="auto" w="100%">
                      <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="960px">
                        <Thead>
                          <Tr>
                            <Th>#</Th>
                            <Th>Name</Th>
                            <Th>Category</Th>
                            <Th>Color</Th>
                            <Th>Size</Th>
                            <Th>Price Range</Th>
                            <Th>Available Stock</Th>
                            <Th>Actions</Th>
                          </Tr>
                        </Thead>

                        <Tbody bg="transparent">
                          {currentProducts.length > 0 ? (
                            currentProducts.map((prod, idx) => {
                              const prices = prod.variants?.map(v => v.price || 0) || [];
                              const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
                              const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
                              const priceRange = minPrice === maxPrice ?
                                `₹${minPrice}` :
                                `₹${minPrice} - ₹${maxPrice}`;

                              const uniqueColors = [];
                              const seenColorKeys = new Set();
                              (prod.variants || []).forEach((v) => {
                                const mainColorObj = resolveMainColorObj(v);
                                const label = (getVariantDisplayColor(v) || mainColorObj?.name || "").trim();
                                const key = label.toLowerCase();
                                if (label && !seenColorKeys.has(key)) {
                                  seenColorKeys.add(key);
                                  uniqueColors.push({
                                    label,
                                    hex: mainColorObj?.hex || getColorHex(mainColorObj?._id || label),
                                  });
                                }
                              });

                              const uniqueSizes = Array.from(
                                new Set((prod.variants || []).flatMap((v) => getVariantSizes(v.size)))
                              );

                              return (
                                <Tr key={prod._id || idx} height="60px">
                                  <Td fontSize="sm" color="#6b6890">
                                    {indexOfFirstItem + idx + 1}
                                  </Td>
                                  <Td fontWeight="600" fontSize="sm" color="#1e1b3a">
                                    <Text noOfLines={1} maxW="180px">
                                      {prod.name}
                                    </Text>
                                  </Td>
                                  <Td fontSize="sm">
                                    <Badge bg="#f5f0ff" color="#5b21b6" noOfLines={1} maxW="140px">
                                      {prod.category?.name ||
                                        categories.find(c => c._id === prod.category)?.name ||
                                        "N/A"}
                                    </Badge>
                                  </Td>
                                  <Td fontSize="sm">
                                    {uniqueColors.length > 0 ? (
                                      <Flex wrap="wrap" gap={1.5} maxW="190px" align="center">
                                        {uniqueColors.slice(0, 3).map((c) => (
                                          <Flex
                                            key={c.label}
                                            align="center"
                                            gap={1.5}
                                            bg="rgba(255,255,255,0.75)"
                                            border="1px solid rgba(124,58,237,0.14)"
                                            borderRadius="full"
                                            px={2}
                                            py={0.5}
                                          >
                                            <Box
                                              w="8px"
                                              h="8px"
                                              borderRadius="full"
                                              bg={c.hex || "#a29fc4"}
                                              border="1px solid rgba(30,27,58,0.2)"
                                              flexShrink={0}
                                            />
                                            <Text fontSize="xs" color="#1e1b3a" fontWeight="500" noOfLines={1}>
                                              {c.label}
                                            </Text>
                                          </Flex>
                                        ))}
                                        {uniqueColors.length > 3 && (
                                          <Badge bg="#f5f0ff" color="#5b21b6" borderRadius="full" fontSize="11px" px={2} py={0.5}>
                                            +{uniqueColors.length - 3}
                                          </Badge>
                                        )}
                                      </Flex>
                                    ) : (
                                      <Text fontSize="xs" color="#a29fc4">—</Text>
                                    )}
                                  </Td>
                                  <Td fontSize="sm">
                                    {uniqueSizes.length > 0 ? (
                                      <Flex wrap="wrap" gap={1} maxW="160px" align="center">
                                        {uniqueSizes.slice(0, 4).map((sz) => (
                                          <Badge
                                            key={sz}
                                            bg="#f5f0ff"
                                            color="#5b21b6"
                                            border="1px solid rgba(124,58,237,0.14)"
                                            borderRadius="full"
                                            fontSize="11px"
                                            fontWeight="600"
                                            px={2}
                                            py={0.5}
                                          >
                                            {sz}
                                          </Badge>
                                        ))}
                                        {uniqueSizes.length > 4 && (
                                          <Badge bg="#f5f0ff" color="#5b21b6" borderRadius="full" fontSize="11px" px={2} py={0.5}>
                                            +{uniqueSizes.length - 4}
                                          </Badge>
                                        )}
                                      </Flex>
                                    ) : (
                                      <Text fontSize="xs" color="#a29fc4">—</Text>
                                    )}
                                  </Td>
                                  <Td fontSize="sm" fontWeight="600" color="#1e1b3a">
                                    {priceRange}
                                  </Td>
                                  <Td fontSize="sm">
                                    <StockStatusBadge product={prod} />
                                  </Td>

                                  <Td fontSize="sm">
                                    <Flex gap={2}>
                                      <IconButton
                                        aria-label="View product"
                                        icon={<FaEye />}
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleViewProduct(prod)}
                                      />
                                      <IconButton
                                        aria-label="Edit product"
                                        icon={<FaEdit />}
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleEditProduct(prod)}
                                      />
                                      <IconButton
                                        aria-label="Delete product"
                                        icon={<FaTrash />}
                                        bg="rgba(255,255,255,0.8)"
                                        color="red.500"
                                        border="1px"
                                        borderColor="red.300"
                                        _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                        size="sm"
                                        onClick={() => handleDeleteProduct(prod)}
                                      />
                                      <IconButton
                                        aria-label="Apply discount"
                                        icon={<FaPercentage />}
                                        bg="rgba(255,255,255,0.8)"
                                        color="green.600"
                                        border="1px"
                                        borderColor="green.300"
                                        _hover={{ bg: "green.500", color: "white", borderColor: "green.500" }}
                                        size="sm"
                                        onClick={() => handleOpenDiscountModal(prod)}
                                      />
                                    </Flex>
                                  </Td>
                                </Tr>
                              );
                            })
                          ) : (
                            <Tr _hover={{ bg: "transparent" }}>
                              <Td colSpan={8} textAlign="center" py="28px">
                                <Text fontSize="sm" color="#6b6890">
                                  {products.length === 0
                                    ? "No products found. Click 'Add Product' to create one."
                                    : productSearch
                                      ? "No products match your search."
                                      : "No products available."}
                                </Text>
                              </Td>
                            </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>

                    {/* Pagination Controls */}
                    {filteredProducts.length > 0 && (
                      <Box p="16px" borderTop="1px solid" borderColor="rgba(124, 58, 237, 0.12)">
                        <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
                          <Text fontSize="sm" color="#6b6890">
                            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredProducts.length)} of {filteredProducts.length} products
                          </Text>

                          <Flex align="center" gap={2}>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handlePrevPage}
                              isDisabled={currentPage === 1}
                              leftIcon={<FaChevronLeft />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Previous</Text>
                            </Button>

                            <Flex
                              align="center"
                              gap={2}
                              bg="#f5f0ff"
                              px={3}
                              py={1}
                              borderRadius="10px"
                              minW="72px"
                              justify="center"
                            >
                              <Text fontSize="sm" fontWeight="bold" color={customColor}>
                                {currentPage}
                              </Text>
                              <Text fontSize="sm" color="#a29fc4">/</Text>
                              <Text fontSize="sm" color="#6b6890" fontWeight="600">
                                {totalProductPages}
                              </Text>
                            </Flex>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleNextPage}
                              isDisabled={currentPage === totalProductPages}
                              rightIcon={<FaChevronRight />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Next</Text>
                            </Button>
                          </Flex>
                        </Flex>
                      </Box>
                    )}
                  </>
                )}

                {/* Stock Analysis View */}
                {currentView === "stockAnalysis" && (
                  <Box p={{ base: 3, md: 5 }}>
                    <Text fontWeight="bold" color="#1e1b3a" mb={4}>
                      Available vs Total Stock (Top 10 Products)
                    </Text>
                    {products.length > 0 ? (
                      stockChartData && (
                        <ReactApexChart
                          options={stockChartData.options}
                          series={stockChartData.series}
                          type="line"
                          height={350}
                        />
                      )
                    ) : (
                      <Center py={10}>
                        <Text fontSize="md" color="#6b6890">
                          No products available to display stock analysis
                        </Text>
                      </Center>
                    )}
                  </Box>
                )}

                {/* Stock Alerts View */}
                {currentView === "stockAlerts" && (
                  <Box p={{ base: 3, md: 5 }}>
                    <Text fontWeight="bold" color="#1e1b3a" mb={4}>
                      Stock Alerts - Low and Out of Stock Products
                    </Text>
                    {products.length > 0 ? (
                      stockAlertChartData && (
                        <ReactApexChart
                          options={stockAlertChartData.options}
                          series={stockAlertChartData.series}
                          type="line"
                          height={350}
                        />
                      )
                    ) : (
                      <Center py={10}>
                        <Text fontSize="md" color="#6b6890">
                          No products available to display stock alerts
                        </Text>
                      </Center>
                    )}
                  </Box>
                )}
              </Box>
            )}
          </CardBody>
        </Card>
      </Box>

      {/* View Modal for Category and Product Details */}
      <Modal isOpen={isViewModalOpen} onClose={closeModal} size="md">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="gray.700">
            {viewModalType === "category" ? "Category Details" : "Product Details"}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            {viewModalType === "category" && selectedCategory && (
              <SimpleGrid columns={1} spacing={4}>
                {selectedCategory.image ? (
                  <Box>
                    <Text fontWeight="bold" color="gray.600" fontSize="sm">Image:</Text>
                    <Image
                      src={selectedCategory.image}
                      alt={selectedCategory.name}
                      boxSize="120px"
                      objectFit="cover"
                      borderRadius="md"
                      mt={2}
                      border="1px solid"
                      borderColor="gray.200"
                    />
                  </Box>
                ) : null}
                <Box>
                  <Text fontWeight="bold" color="gray.600" fontSize="sm">Name:</Text>
                  <Text fontSize="md" mt={1}>{selectedCategory.name}</Text>
                </Box>
                <Box>
                  <Text fontWeight="bold" color="gray.600" fontSize="sm">Description:</Text>
                  <Text fontSize="md" mt={1}>{selectedCategory.description || "No description"}</Text>
                </Box>
                <Box>
                  <Text fontWeight="bold" color="gray.600" fontSize="sm">Products in this category:</Text>
                  <Text fontSize="md" mt={1}>
                    {products.filter(p => p.category?._id === selectedCategory._id || p.category === selectedCategory._id).length} products
                  </Text>
                </Box>
              </SimpleGrid>
            )}

            {viewModalType === "product" && selectedProduct && (
              <Box
                bg={modalCardBg}
                borderRadius="xl"
                boxShadow="lg"
                p={5}
                w="100%"
                maxW="480px"
                mx="auto"
              >
                {/* Square Layout with Image and Details Side by Side */}
                <Flex gap={4} mb={4} direction={{ base: "column", sm: "row" }}>
                  {/* Left Side - Image */}
                  <Box
                    w="140px"
                    h="140px"
                    borderRadius="lg"
                    overflow="hidden"
                    bg="gray.100"
                    flexShrink={0}
                  >
                    <Image
                      src={
                        selectedProduct.images?.[0]?.url ||
                        selectedProduct.images?.[0] ||
                        "/placeholder.png"
                      }
                      alt="product"
                      w="100%"
                      h="100%"
                      objectFit="cover"
                    />
                  </Box>

                  {/* Right Side - Details Grid */}
                  <Box flex="1">
                    <Text fontSize="lg" fontWeight="bold" mb={1} noOfLines={2}>
                      {selectedProduct.name}
                    </Text>

                    <SimpleGrid columns={2} spacing={2} mt={2}>
                      <Box>
                        <Text fontSize="xs" color="gray.500">Category</Text>
                        <Text fontSize="sm" fontWeight="medium">
                          {selectedProduct.category?.name || "N/A"}
                        </Text>
                      </Box>

                      <Box>
                        <Text fontSize="xs" color="gray.500">Status</Text>
                        <Badge
                          colorScheme={
                            selectedProduct.status === "Available" ? "green" :
                              selectedProduct.status === "Out of Stock" ? "orange" : "red"
                          }
                          fontSize="xs"
                          px={2}
                          py={1}
                        >
                          {selectedProduct.status || "Available"}
                        </Badge>
                      </Box>

                      <Box gridColumn="span 2">
                        <Text fontSize="xs" color="gray.500">Tax Rule</Text>
                        <Text fontSize="sm" fontWeight="medium">
                          {selectedProduct.taxRule
                            ? `${selectedProduct.taxRule.name} (${Number(selectedProduct.taxRule.rate || 0)}%${selectedProduct.taxRule.hsnCode ? ` • HSN ${selectedProduct.taxRule.hsnCode}` : ""})`
                            : "Default Tax Rule"}
                        </Text>
                      </Box>
                    </SimpleGrid>
                  </Box>
                </Flex>

                {/* Variants Information */}
                <Box mb={4}>
                  <Text fontWeight="bold" color="gray.500" fontSize="sm" mb={2}>Product Variants</Text>
                  {selectedProduct.variants && selectedProduct.variants.length > 0 ? (
                    <SimpleGrid columns={1} spacing={2}>
                      {selectedProduct.variants.map((variant, index) => (
                        <Box
                          key={index}
                          p={2}
                          border="1px"
                          borderColor="gray.200"
                          borderRadius="md"
                          bg={modalSubCardBg}
                        >
                          <Grid templateColumns="1fr 1fr" gap={2}>
                            <Box>
                              <Text fontSize="xs" color="gray.500">Color</Text>
                              <Text fontSize="sm" fontWeight="medium">
                                {getVariantDisplayColor(variant) || "N/A"}
                                {resolveMainColorObj(variant)?.name ? ` (${resolveMainColorObj(variant).name})` : ""}
                              </Text>
                            </Box>
                            <Box>
                              <Text fontSize="xs" color="gray.500">Size</Text>
                              <Text fontSize="sm" fontWeight="medium">{getVariantSizes(variant.size).join(", ") || "N/A"}</Text>
                            </Box>
                            <Box>
                              <Text fontSize="xs" color="gray.500">Price</Text>
                              <Text fontSize="sm" fontWeight="bold" color="green.600">
                                ₹{variant.price || "N/A"}
                              </Text>
                            </Box>
                            <Box>
                              <Text fontSize="xs" color="gray.500">Stock</Text>
                              <Text fontSize="sm" fontWeight="medium">{variant.stock || "0"}</Text>
                            </Box>
                            {variant.sku && (
                              <Box colSpan={2}>
                                <Text fontSize="xs" color="gray.500">SKU</Text>
                                <Text fontSize="xs" fontWeight="medium">{variant.sku}</Text>
                              </Box>
                            )}
                          </Grid>
                        </Box>
                      ))}
                    </SimpleGrid>
                  ) : (
                    <Text fontSize="sm" color="gray.500">No variants available</Text>
                  )}
                </Box>

                {/* Stock Information */}
                <Box mb={4}>
                  <Text fontWeight="bold" color="gray.500" fontSize="sm" mb={2}>Stock Information</Text>
                  <SimpleGrid columns={2} spacing={3}>
                    <Box textAlign="center" bg={modalSubCardBg} p={2} borderRadius="md">
                      <Text fontSize="xs" color="gray.500">Total Stock</Text>
                      <Text fontSize="lg" fontWeight="bold">
                        {selectedProduct.variants?.reduce((sum, variant) => sum + (variant.stock || 0), 0) || 0}
                      </Text>
                    </Box>

                    <Box textAlign="center" bg={modalSubCardBg} p={2} borderRadius="md">
                      <Text fontSize="xs" color="gray.500">Available</Text>
                      <Text fontSize="lg" fontWeight="bold" color="green.600">
                        {calculateAvailableStock(selectedProduct)}
                      </Text>
                    </Box>

                    <Box textAlign="center" bg={modalSubCardBg} p={2} borderRadius="md" colSpan={2}>
                      <Text fontSize="xs" color="gray.500">Status</Text>
                      <Box mt={1}>
                        <StockStatusBadge product={selectedProduct} />
                        <Badge
                          colorScheme={
                            selectedProduct.status === "Available" ? "green" :
                              selectedProduct.status === "Out of Stock" ? "orange" : "red"
                          }
                          fontSize="xs"
                          px={2}
                          py={1}
                          mt={1}
                        >
                          {selectedProduct.status || "Available"}
                        </Badge>
                      </Box>
                    </Box>
                  </SimpleGrid>
                </Box>

                {/* Description */}
                <Box mb={4}>
                  <Text fontWeight="bold" color="gray.500" fontSize="sm" mb={1}>Description</Text>
                  <Text fontSize="sm" lineHeight="1.4">
                    {selectedProduct.description || "No description available"}
                  </Text>
                </Box>

                {/* Images Grid */}
                {selectedProduct.images && selectedProduct.images.length > 0 && (
                  <Box>
                    <Text fontWeight="bold" color="gray.500" fontSize="sm" mb={2}>Images</Text>
                    <SimpleGrid columns={{ base: 2, sm: 4 }} spacing={2}>
                      {selectedProduct.images.map((img, index) => (
                        <Box
                          key={img.public_id || index}
                          borderRadius="md"
                          overflow="hidden"
                        >
                          <Image
                            src={img.url || img}
                            alt={`Image ${index + 1}`}
                            w="100%"
                            h="60px"
                            objectFit="cover"
                            border="1px solid"
                            borderColor="gray.200"
                          />
                        </Box>
                      ))}
                    </SimpleGrid>
                  </Box>
                )}
              </Box>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              variant="primary"
              onClick={closeModal}
              size="sm"
            >
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={closeDeleteModal} size="md">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="gray.700">
            <Flex align="center" gap={2}>
              <Icon as={FaExclamationTriangle} color="red.500" />
              Confirm Delete
            </Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text fontSize="md" mb={4}>
              Are you sure you want to delete{" "}
              <Text as="span" fontWeight="bold" color={customColor}>
                "{itemToDelete?.name}"
              </Text>
              ? This action cannot be undone.
            </Text>

            {deleteType === "category" && (
              <Box
                bg="orange.50"
                p={3}
                borderRadius="md"
                border="1px"
                borderColor="orange.200"
              >
                <Flex align="center" gap={2} mb={2}>
                  <Icon as={MdWarning} color="orange.500" />
                  <Text fontSize="sm" fontWeight="medium" color="orange.700">
                    Important Note
                  </Text>
                </Flex>
                <Text fontSize="sm" color="orange.600">
                  This category must be empty (no products) before it can be deleted.
                </Text>
              </Box>
            )}
          </ModalBody>
          <ModalFooter>
            <Button
              variant="outline"
              mr={3}
              onClick={closeDeleteModal}
              isDisabled={isDeleting}
              size="sm"
            >
              Cancel
            </Button>
            <Button
              bg="red.500"
              _hover={{ bg: "red.600" }}
              color="white"
              onClick={handleConfirmDelete}
              isLoading={isDeleting}
              loadingText="Deleting..."
              size="sm"
            >
              Delete {deleteType === "category" ? "Category" : deleteType === "product" ? "Product" : "Offer"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Discount/Offer Creation & Editing Modal */}
      <Modal isOpen={isDiscountModalOpen} onClose={() => { setIsDiscountModalOpen(false); setEditingOffer(null); }} size="lg" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent borderRadius="20px">
          <ModalHeader color={textColor}>
            <Flex align="center" gap={2}>
              <Icon as={FaPercentage} color={customColor} />
              {editingOffer ? "Edit Coupon" : "Create Coupon"}
            </Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Box mb={4} p={3} bg="#f5f0ff" borderRadius="12px" border="1px" borderColor="rgba(124, 58, 237, 0.18)">
              <Text fontSize="sm" fontWeight="bold" color="#5b21b6">
                {discountFormData.applyTo === "product"
                  ? `Product: ${products.find((p) => p._id === discountFormData.product)?.name || discountProduct?.name || "Select a product"}`
                  : discountFormData.applyTo === "category"
                    ? `Category: ${categories.find((c) => c._id === discountFormData.category)?.name || "Select a category"}`
                    : "Store Wide — All Products"}
              </Text>
              {editingOffer && (
                <Text fontSize="xs" color="#6b6890" mt={1}>
                  Used: {editingOffer.used_count || 0} / {editingOffer.usage_limit || 0} · Reserved:{" "}
                  {editingOffer.reserved_count || 0} · Available:{" "}
                  {editingOffer.available_count !== undefined
                    ? editingOffer.available_count
                    : Math.max(
                        0,
                        Number(editingOffer.usage_limit || 0) -
                          Number(editingOffer.used_count || 0) -
                          Number(editingOffer.reserved_count || 0)
                      )}
                </Text>
              )}
            </Box>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">Coupon Code</FormLabel>
                <Input
                  size="sm"
                  placeholder="e.g. AADVI10"
                  value={discountFormData.couponcode}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, couponcode: e.target.value.toUpperCase() })}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">Discount Type</FormLabel>
                <Select
                  size="sm"
                  value={discountFormData.discount_type}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, discount_type: e.target.value })}
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </Select>
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">
                  Discount Value {discountFormData.discount_type === "percent" ? "(%)" : "(₹)"}
                </FormLabel>
                <Input
                  type="number"
                  min={0}
                  max={discountFormData.discount_type === "percent" ? 100 : undefined}
                  step="0.01"
                  size="sm"
                  placeholder="10"
                  value={discountFormData.discount_value}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, discount_value: e.target.value })}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Minimum Order Amount (₹)</FormLabel>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  size="sm"
                  placeholder="1000"
                  value={discountFormData.min_order_amount}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, min_order_amount: e.target.value })}
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel fontSize="sm" fontWeight="600">Expiry Date</FormLabel>
                <Input
                  type="date"
                  size="sm"
                  value={discountFormData.expiry_date}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, expiry_date: e.target.value })}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Total Usage Limit</FormLabel>
                <Input
                  type="number"
                  min={0}
                  size="sm"
                  placeholder="100"
                  value={discountFormData.usage_limit}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, usage_limit: e.target.value })}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Per Customer Limit</FormLabel>
                <Input
                  type="number"
                  min={1}
                  size="sm"
                  placeholder="1"
                  value={discountFormData.per_user_limit}
                  onChange={(e) => setDiscountFormData({ ...discountFormData, per_user_limit: e.target.value })}
                />
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Status</FormLabel>
                <Select
                  size="sm"
                  value={discountFormData.isActive ? "active" : "inactive"}
                  onChange={(e) =>
                    setDiscountFormData({ ...discountFormData, isActive: e.target.value === "active" })
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel fontSize="sm" fontWeight="600">Apply To</FormLabel>
                <Select
                  size="sm"
                  value={discountFormData.applyTo}
                  onChange={(e) => {
                    const nextScope = e.target.value;
                    setDiscountProduct(null);
                    setDiscountFormData((prev) => ({
                      ...prev,
                      applyTo: nextScope,
                      category: nextScope === "category" ? prev.category : "",
                      product: nextScope === "product" ? prev.product : "",
                    }));
                  }}
                >
                  <option value="all">All Products</option>
                  <option value="category">Specific Category</option>
                  <option value="product">Specific Product</option>
                </Select>
              </FormControl>

              {discountFormData.applyTo === "category" && (
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600">Category</FormLabel>
                  <Select
                    size="sm"
                    placeholder="Select category"
                    value={discountFormData.category}
                    onChange={(e) =>
                      setDiscountFormData({ ...discountFormData, category: e.target.value, product: "" })
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              )}

              {discountFormData.applyTo === "product" && (
                <FormControl isRequired>
                  <FormLabel fontSize="sm" fontWeight="600">Product</FormLabel>
                  <Select
                    size="sm"
                    placeholder="Select product"
                    value={discountFormData.product}
                    onChange={(e) => {
                      const prod = products.find((p) => p._id === e.target.value) || null;
                      setDiscountProduct(prod);
                      setDiscountFormData({ ...discountFormData, product: e.target.value, category: "" });
                    }}
                  >
                    {products.map((prod) => (
                      <option key={prod._id} value={prod._id}>
                        {prod.name}
                      </option>
                    ))}
                  </Select>
                </FormControl>
              )}
            </SimpleGrid>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button
              variant="outline"
              onClick={() => setIsDiscountModalOpen(false)}
              size="sm"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleApplyDiscount}
              isLoading={isSubmitting}
              loadingText={editingOffer ? "Saving..." : "Saving..."}
              size="sm"
            >
              {editingOffer ? "Save Coupon" : "Save Coupon"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* View Offer Modal */}
      <Modal isOpen={isViewOfferModalOpen} onClose={() => setIsViewOfferModalOpen(false)} size="lg" scrollBehavior="inside">
        <ModalOverlay />
        <ModalContent borderRadius="20px" overflow="hidden">
          <ModalHeader bg="linear-gradient(120deg, #6d28d9, #8b5cf6 55%, #c084fc)" color="white">
            <Flex align="center" gap={2}>
              <Icon as={FaPercentage} />
              <Text>Offer Details: {viewOffer?.couponcode}</Text>
            </Flex>
          </ModalHeader>
          <ModalCloseButton color="white" />
          <ModalBody p={{ base: 4, md: 6 }}>
            {viewOffer && (
              <VStack align="stretch" spacing={6}>
                {/* Scope Information */}
                <Box p={4} borderRadius="14px" bg="#f5f0ff" border="1px" borderColor="rgba(124, 58, 237, 0.16)">
                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={4}>
                    <Box>
                      <Text fontWeight="bold" color="purple.700" fontSize="xs" textTransform="uppercase">Offer Code</Text>
                      <Text fontSize="xl" fontWeight="black" color={customColor}>{viewOffer.couponcode}</Text>
                    </Box>
                    <Box textAlign={{ base: "left", sm: "right" }}>
                      <Text fontWeight="bold" color="purple.700" fontSize="xs" textTransform="uppercase">Status</Text>
                      <Badge
                        colorScheme={
                          viewOffer.isActive === false
                            ? "gray"
                            : new Date(viewOffer.expiry_date) <= new Date()
                              ? "red"
                              : "green"
                        }
                        fontSize="sm"
                      >
                        {viewOffer.isActive === false
                          ? "INACTIVE"
                          : new Date(viewOffer.expiry_date) <= new Date()
                            ? "EXPIRED"
                            : "ACTIVE"}
                      </Badge>
                    </Box>
                  </SimpleGrid>
                </Box>

                {/* Scope Selection */}
                <Box>
                  <Text fontWeight="bold" color="gray.600" fontSize="sm" mb={2}>Scope of Offer</Text>
                  <Flex gap={3} align="center" flexWrap="wrap">
                    <Badge bg="#f5f0ff" color="#5b21b6" p={2} borderRadius="full" variant="subtle">
                      {viewOffer.product ? "SPECIFIC PRODUCT" : viewOffer.category ? "CATEGORY WIDE" : "STORE WIDE"}
                    </Badge>
                    <Text fontWeight="medium" isTruncated>
                      {viewOffer.product?.name || viewOffer.category?.name || "All Projects"}
                    </Text>
                  </Flex>
                </Box>

                {/* Price Comparisons */}
                {viewOffer.product && (
                  <Box>
                    <Text fontWeight="bold" color="gray.600" fontSize="sm" mb={3}>Price Comparison & Discount Calculations</Text>
                    <VStack align="stretch" spacing={3}>
                      {viewOffer.product.variants && viewOffer.product.variants.length > 0 ? (
                        viewOffer.product.variants.map((variant, vIdx) => {
                          const originalPrice = variant.price || 0;
                          let discountAmount = 0;
                          if (viewOffer.discount_type === "percent") {
                            discountAmount = (originalPrice * viewOffer.discount_value) / 100;
                          } else {
                            discountAmount = viewOffer.discount_value;
                          }
                          const discountedPrice = Math.max(0, originalPrice - discountAmount);

                          return (
                            <Box
                              key={vIdx}
                              p={4}
                              borderRadius="14px"
                              border="1px"
                              borderColor="rgba(124, 58, 237, 0.12)"
                              bg="rgba(255, 255, 255, 0.72)"
                              _hover={{ shadow: "sm", bg: "white", borderColor: customColor }}
                              transition="all 0.2s"
                            >
                              <Flex justify="space-between" align="center" mb={2} flexWrap="wrap" gap={2}>
                                <HStack>
                                  <Badge colorScheme="purple" variant="solid">
                                    {getVariantDisplayColor(variant) || "Default"}
                                    {resolveMainColorObj(variant)?.name ? ` · ${resolveMainColorObj(variant).name}` : ""}
                                  </Badge>
                                  <Badge colorScheme="gray">{getVariantSizes(variant.size).join(", ") || "Standard"}</Badge>
                                </HStack>
                                <Text fontSize="xs" color="gray.400">SKU: {variant.sku || "N/A"}</Text>
                              </Flex>

                              <SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
                                <VStack align="start" spacing={0}>
                                  <Text fontSize="xs" color="gray.500">Original Price</Text>
                                  <Text fontWeight="bold" color="gray.700" textDecoration="line-through">₹{originalPrice.toLocaleString()}</Text>
                                </VStack>

                                <VStack align={{ base: "start", sm: "center" }} spacing={0}>
                                  <Text fontSize="xs" color="gray.500">Discount ({viewOffer.discount_type === 'percent' ? `${viewOffer.discount_value}%` : `₹${viewOffer.discount_value}`})</Text>
                                  <Text fontWeight="bold" color="red.500">-{discountAmount.toLocaleString()}</Text>
                                </VStack>

                                <VStack align={{ base: "start", sm: "end" }} spacing={0} bg="green.50" p={2} borderRadius="md" border="1px dashed" borderColor="green.200">
                                  <Text fontSize="xs" color="green.600" fontWeight="bold">Offer Price</Text>
                                  <Text fontWeight="black" color="green.700" fontSize="lg">₹{discountedPrice.toLocaleString()}</Text>
                                </VStack>
                              </SimpleGrid>
                            </Box>
                          );
                        })
                      ) : (
                        <Text color="gray.400" fontStyle="italic">No variants found for this product.</Text>
                      )}
                    </VStack>
                  </Box>
                )}

                {/* Category Products */}
                {viewOffer.category && (
                  <Box>
                    <Text fontWeight="bold" color="gray.600" fontSize="sm" mb={3}>Category Products & Discount Calculations</Text>
                    <VStack align="stretch" spacing={4} maxH="350px" overflowY="auto" pr={2} css={{
                      '&::-webkit-scrollbar': { width: '4px' },
                      '&::-webkit-scrollbar-track': { background: '#f5f0ff' },
                      '&::-webkit-scrollbar-thumb': { background: '#7c3aed', borderRadius: '10px' },
                    }}>
                      {products
                        .filter(p => p.category?._id === (viewOffer.category?._id || viewOffer.category) || p.category === (viewOffer.category?._id || viewOffer.category))
                        .map((product, pIdx) => (
                          <Box key={pIdx} p={4} borderRadius="14px" border="1px" borderColor="rgba(124, 58, 237, 0.12)" bg="rgba(255, 255, 255, 0.72)" _hover={{ shadow: "sm", bg: "white", borderColor: '#7c3aed' }} transition="all 0.2s">
                            <Flex align="center" gap={3} mb={3}>
                              <Image
                                src={product.images?.[0]?.url || product.images?.[0] || "/placeholder.png"}
                                w="40px"
                                h="40px"
                                borderRadius="md"
                                objectFit="cover"
                              />
                              <Text fontWeight="bold" fontSize="sm">{product.name}</Text>
                            </Flex>
                            <VStack align="stretch" spacing={2}>
                              {product.variants && product.variants.length > 0 ? (
                                product.variants.map((variant, vIdx) => {
                                  const originalPrice = variant.price || 0;
                                  let discountAmount = 0;
                                  if (viewOffer.discount_type === "percent") {
                                    discountAmount = (originalPrice * viewOffer.discount_value) / 100;
                                  } else {
                                    discountAmount = viewOffer.discount_value;
                                  }
                                  const discountedPrice = Math.max(0, originalPrice - discountAmount);
                                  return (
                                    <SimpleGrid key={vIdx} columns={{ base: 1, sm: 3 }} spacing={2} p={2} bg="white" borderRadius="md" border="1px" borderColor="gray.100">
                                      <VStack align="start" spacing={0}>
                                        <Text fontSize="10px" color="gray.500">{getVariantDisplayColor(variant)} / {getVariantSizes(variant.size).join(", ")}</Text>
                                        <Text fontWeight="bold" fontSize="xs" textDecoration="line-through">₹{originalPrice.toLocaleString()}</Text>
                                      </VStack>
                                      <VStack align={{ base: "start", sm: "center" }} spacing={0}>
                                        <Text fontSize="10px" color="gray.500">Disc.</Text>
                                        <Text fontWeight="bold" fontSize="xs" color="red.500">-{discountAmount.toLocaleString()}</Text>
                                      </VStack>
                                      <VStack align={{ base: "start", sm: "end" }} spacing={0}>
                                        <Text fontSize="10px" color="green.600" fontWeight="bold">Offer</Text>
                                        <Text fontWeight="black" color="green.700" fontSize="sm">₹{discountedPrice.toLocaleString()}</Text>
                                      </VStack>
                                    </SimpleGrid>
                                  );
                                })
                              ) : (
                                <Text fontSize="xs" color="gray.400" fontStyle="italic" textAlign="center">No variants found</Text>
                              )}
                            </VStack>
                          </Box>
                        ))
                      }
                      {products.filter(p => p.category?._id === (viewOffer.category?._id || viewOffer.category) || p.category === (viewOffer.category?._id || viewOffer.category)).length === 0 && (
                        <Text color="gray.400" fontStyle="italic" textAlign="center" py={4}>No products found in this category.</Text>
                      )}
                    </VStack>
                  </Box>
                )}
                {/* General Offer Terms */}
                <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={6}>
                  <Box>
                    <Text fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase">Minimum Purchase</Text>
                    <Text fontWeight="bold" fontSize="md">₹{viewOffer.min_order_amount?.toLocaleString() || "0"}</Text>
                  </Box>
                  <Box textAlign={{ base: "left", sm: "right" }}>
                    <Text fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase">Expiry Date</Text>
                    <Text fontWeight="bold" fontSize="md">{new Date(viewOffer.expiry_date).toLocaleDateString()}</Text>
                  </Box>
                  <Box>
                    <Text fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase">Usage &amp; Reservations</Text>
                    <Text fontWeight="bold" fontSize="md">
                      {viewOffer.used_count || 0} used · {viewOffer.reserved_count || 0} reserved
                    </Text>
                  </Box>
                  <Box textAlign={{ base: "left", sm: "right" }}>
                    <Text fontWeight="bold" color="gray.600" fontSize="xs" textTransform="uppercase">Limit / Available</Text>
                    <Text fontWeight="bold" fontSize="md">
                      {viewOffer.usage_limit ?? 0} total (
                      {viewOffer.available_count !== undefined
                        ? viewOffer.available_count
                        : Math.max(
                            0,
                            Number(viewOffer.usage_limit || 0) -
                              Number(viewOffer.used_count || 0) -
                              Number(viewOffer.reserved_count || 0)
                          )}{" "}
                      avail)
                    </Text>
                  </Box>
                </SimpleGrid>
              </VStack>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="primary" onClick={() => setIsViewOfferModalOpen(false)}>
              Close Details
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal >
    </Flex >
  );
}
