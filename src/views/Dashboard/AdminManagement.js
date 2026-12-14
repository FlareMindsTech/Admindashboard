import {
  Badge,
  Box,
  Button,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Grid,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Select,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tooltip,
  Tr,
  useColorModeValue,
  Heading,
  Text,
  IconButton,
  Spinner,
  Avatar,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from "@chakra-ui/react";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import React, { useState, useEffect } from "react";
import {
  FaUsers,
  FaEdit,
  FaArrowLeft,
  FaChevronLeft,
  FaChevronRight,
  FaSearch,
  FaUserPlus,
  FaEye,
  FaEyeSlash,
  FaUserSlash,
  FaExclamationTriangle,
} from "react-icons/fa";
import { IoCheckmarkDoneCircleSharp } from "react-icons/io5";
import { MdAdminPanelSettings, MdPerson, MdBlock, MdWarning } from "react-icons/md";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import {
  getAllAdmins,
  updateAdmin,
  createAdmin,
  inActiveAdmin,
} from "views/utils/axiosInstance";
import {
  ADMIN_PERMISSION_MODULES,
  ADMIN_PERMISSION_LABELS,
  ALL_ADMIN_PERMISSION_KEYS,
  resolveUserPermissions,
} from "views/utils/adminPermissions";
import useAppToast from "components/Toast/AppToast";

// Main Admin Management Component
function AdminManagement() {
  // Chakra color mode
  const textColor = "#1e1b3a";
  const iconTeal = "#7c3aed";
  const iconBoxInside = "white";
  const bgButton = "#f5f0ff";
  const tableHeaderBg = "#f8f5ff";

  // Custom color theme
  const customColor = "#7c3aed";
  const customHoverColor = "#5b21b6";

  const toast = useAppToast();

  const [adminData, setAdminData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [dataLoaded, setDataLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState(""); // Search filter state
  const [showPassword, setShowPassword] = useState(false); // Show password state
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // Show confirm password state

  // Delete modal states
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [adminToDelete, setAdminToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // View state - 'list', 'add', 'edit'
  const [currentView, setCurrentView] = useState("list");
  const [editingAdmin, setEditingAdmin] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    profileImage: "",
    role: "admin",
    status: "Active",
    permissions: [...ALL_ADMIN_PERMISSION_KEYS],
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(5);

  // Calculate pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const displayItems = [...currentItems];
  while (displayItems.length < itemsPerPage && displayItems.length > 0) {
    displayItems.push({ _id: `empty-${displayItems.length}`, isEmpty: true });
  }

  // Toggle password visibility
  const handleTogglePassword = () => setShowPassword(!showPassword);
  const handleToggleConfirmPassword = () => setShowConfirmPassword(!showConfirmPassword);

  // Handle delete admin - show confirmation modal
  const handleDeleteAdmin = async (admin) => {
    if (admin.role === "super admin" && admin._id !== currentUser._id) {
      toast({
        title: "Permission Denied",
        description: "You cannot delete other super admins.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (admin._id === currentUser._id) {
      toast({
        title: "Action Not Allowed",
        description: "You cannot delete your own account.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setAdminToDelete(admin);
    setIsDeleteModalOpen(true);
  };

  // Confirm delete handler
  const handleConfirmDelete = async () => {
    if (!adminToDelete) return;

    setIsDeleting(true);
    try {
      const response = await inActiveAdmin(adminToDelete._id);

      toast({
        title: "Admin Deleted",
        description: `${adminToDelete.name} has been deleted successfully.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      // Refresh admin list
      const fetchAdmins = async () => {
        try {
          const adminsResponse = await getAllAdmins();
          const admins = adminsResponse.data?.admins || adminsResponse.data || adminsResponse?.admins || adminsResponse || [];
          const sortedAdmins = admins.sort(
            (a, b) => new Date(b.createdAt || b._id) - new Date(a.createdAt || a._id)
          );
          setAdminData(sortedAdmins);
          setFilteredData(sortedAdmins);
        } catch (err) {
          console.error("Error refreshing admins:", err);
        }
      };

      await fetchAdmins();
      closeDeleteModal();

    } catch (err) {
      console.error("Error deleting admin:", err);
      const errorMessage = err.response?.data?.message || err.message || "Failed to delete admin.";
      toast({
        title: "Delete Error",
        description: errorMessage,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
    setIsDeleting(false);
  };

  // Close delete modal
  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setAdminToDelete(null);
    setIsDeleting(false);
  };

  const handleAddAdmin = () => {
    setFormData({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
      profileImage: "",
      role: "admin",
      status: "Active",
      permissions: [...ALL_ADMIN_PERMISSION_KEYS],
    });
    setEditingAdmin(null);
    setCurrentView("add");
    setError("");
    setSuccess("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Fetch current user from localStorage and check permissions
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));

    // Check if user exists and is super admin
    if (!storedUser || storedUser.role !== "super admin") {
      toast({
        title: "Access Denied",
        description: "Only super admin users can access this page.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }
    setCurrentUser(storedUser);
  }, [toast]);

  // Fetch admins from backend
  useEffect(() => {
    const fetchAdmins = async () => {
      if (!currentUser) return;

      setLoading(true);
      setTableLoading(true);
      setDataLoaded(false);
      try {
        const response = await getAllAdmins();
        console.log("Fetched admins response:", response);

        // Handle different response formats
        const admins = response.data?.admins || response.data || response?.admins || response || [];

        // Sort admins in descending order (newest first)
        const sortedAdmins = admins.sort(
          (a, b) =>
            new Date(b.createdAt || b._id) - new Date(a.createdAt || a._id)
        );

        setAdminData(sortedAdmins);
        setFilteredData(sortedAdmins);
        setDataLoaded(true);
      } catch (err) {
        console.error("Error fetching admins:", err);
        const errorMessage = err.response?.data?.message || err.message || "Failed to load admin list.";
        setError(errorMessage);
        setDataLoaded(true);
        toast({
          title: "Fetch Error",
          description: errorMessage,
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      } finally {
        setLoading(false);
        setTableLoading(false);
      }
    };

    if (currentUser) {
      fetchAdmins();
    }
  }, [currentUser, toast]);

  useEffect(() => {
    if (!dataLoaded) return;

    setTableLoading(true);
    setCurrentPage(1);

    const timer = setTimeout(() => {
      let filtered = adminData;


      switch (activeFilter) {
        case "Active":
          filtered = adminData.filter((admin) => admin.status === "Active");
          break;
        case "Inactive":
          filtered = adminData.filter((admin) => admin.status === "Inactive");
          break;
        case "Deleted":
          filtered = adminData.filter((admin) => admin.status === "Deleted");
          break;
        default:
          filtered = adminData;
      }

      // Apply search filter
      if (searchTerm.trim() !== "") {
        filtered = filtered.filter(
          (admin) =>
            (admin.name || `${admin.firstName || ""} ${admin.lastName || ""}`).toLowerCase().includes(searchTerm.toLowerCase()) ||
            admin.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            admin.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (admin.role && admin.role.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (admin.status && admin.status.toLowerCase().includes(searchTerm.toLowerCase()))
        );
      }

      setFilteredData(filtered);
      setTableLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [activeFilter, adminData, dataLoaded, searchTerm]);

  // Handle input change for form
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  // Clear search
  const handleClearSearch = () => {
    setSearchTerm("");
  };

  // Toggle a single module permission checkbox
  const handleTogglePermission = (permKey) => {
    setFormData((prev) => {
      const current = Array.isArray(prev.permissions) ? prev.permissions : [];
      const exists = current.includes(permKey);
      const next = exists
        ? current.filter((p) => p !== permKey)
        : ALL_ADMIN_PERMISSION_KEYS.filter((k) => k === permKey || current.includes(k));
      return { ...prev, permissions: next };
    });
  };

  // Handle edit admin - show edit form
  const handleEditAdmin = (admin) => {
    // Prevent editing super admins unless it's the current user
    if (admin.role === "super admin" && admin._id !== currentUser._id) {
      toast({
        title: "Permission Denied",
        description: "You can only edit your own super admin profile.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    // Extract first and last name from admin.name
    const nameParts = admin.name ? admin.name.split(' ') : ['', ''];
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const normalizedRole =
      typeof admin.role === "string" && admin.role.trim()
        ? admin.role.trim().toLowerCase()
        : "admin";

    setFormData({
      firstName: firstName,
      lastName: lastName,
      phone: admin.phone || "",
      email: admin.email || "",
      password: "",
      confirmPassword: "",
      profileImage: admin.profileImage || "",
      role: normalizedRole,
      status: admin.status || "Active",
      permissions: resolveUserPermissions({ ...admin, role: normalizedRole }),
    });
    setEditingAdmin(admin);
    setCurrentView("edit");
    setError("");
    setSuccess("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Handle back to list
  const handleBackToList = () => {
    setCurrentView("list");
    setEditingAdmin(null);
    setError("");
    setSuccess("");
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Handle form submit for both add and edit
  const handleSubmit = async () => {

    if (!formData.firstName || !formData.lastName || !formData.email) {
      return toast({
        title: "Validation Error",
        description: "First name, last name, and email are required",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      return toast({
        title: "Validation Error",
        description: "Invalid email format",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    // For add admin, password is required
    if (currentView === "add" && !formData.password) {
      return toast({
        title: "Validation Error",
        description: "Password is required for new admins",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    // Validate password strength if provided
    if (formData.password) {
      const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;
      if (!passwordRegex.test(formData.password)) {
        return toast({
          title: "Validation Error",
          description:
            "Password must be at least 8 characters, include uppercase, lowercase, and a number",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
      }
    }

    // Check password confirmation for add admin
    if (currentView === "add" && formData.password !== formData.confirmPassword) {
      return toast({
        title: "Validation Error",
        description: "Passwords do not match",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    const normalizedRole =
      typeof formData.role === "string" && formData.role.trim()
        ? formData.role.trim().toLowerCase()
        : "admin";

    // Prevent regular admins from creating super admins
    if (currentUser.role === "admin" && normalizedRole === "super admin") {
      return toast({
        title: "Permission Denied",
        description: "Only super admins can create other super admins",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    if (
      normalizedRole === "admin" &&
      (!Array.isArray(formData.permissions) || formData.permissions.length === 0)
    ) {
      return toast({
        title: "Select Module Access",
        description: "Please select at least one navbar section for this admin.",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const adminDataToSend = {
        name: `${formData.firstName} ${formData.lastName}`.trim(),
        email: formData.email,
        role: normalizedRole,
        status: formData.status,
        phone: formData.phone || "",
        profileImage: formData.profileImage || "",
        ...(normalizedRole === "admin"
          ? { permissions: [...(formData.permissions || [])] }
          : {}),
        ...(formData.password && { password: formData.password }),
      };

      let response;
      let successMessage;

      if (currentView === "edit" && editingAdmin) {
        // Update existing admin
        response = await updateAdmin(editingAdmin._id, adminDataToSend);
        successMessage = `Admin ${formData.firstName} updated successfully`;
      } else {
        // Create new admin
        response = await createAdmin(adminDataToSend);
        successMessage = `Admin ${formData.firstName} created successfully`;
      }

      const returnedAdmin = response?.admin || null;
      const serverPersistedPermissions =
        normalizedRole !== "admin" ||
        (returnedAdmin &&
          returnedAdmin.hasCustomPermissions === true &&
          Array.isArray(returnedAdmin.permissions));

      if (!serverPersistedPermissions) {
        toast({
          title: "Backend Update Required",
          description:
            "Admin details saved, but the connected API server did not save permissions. Deploy/restart E-commerce-server and try again.",
          status: "warning",
          duration: 6000,
          isClosable: true,
        });
      } else {
        toast({
          title: currentView === "edit" ? "Admin Updated" : "Admin Created",
          description: successMessage,
          status: "success",
          duration: 3000,
          isClosable: true,
        });
      }

      // Refresh admin list
      const fetchAdmins = async () => {
        try {
          const adminsResponse = await getAllAdmins();
          const admins = adminsResponse.data?.admins || adminsResponse.data || adminsResponse?.admins || adminsResponse || [];
          const sortedAdmins = admins.sort(
            (a, b) => new Date(b.createdAt || b._id) - new Date(a.createdAt || a._id)
          );
          setAdminData(sortedAdmins);
          setFilteredData(sortedAdmins);
        } catch (err) {
          console.error("Error refreshing admins:", err);
        }
      };

      await fetchAdmins();

      setSuccess(successMessage);


      setFormData({
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        password: "",
        confirmPassword: "",
        profileImage: "",
        role: "admin",
        status: "Active",
        permissions: [...ALL_ADMIN_PERMISSION_KEYS],
      });
      setEditingAdmin(null);
      setCurrentView("list");

    } catch (err) {
      console.error("API Error details:", err);
      console.error("Error response:", err.response);

      let errorMessage = "API error. Try again.";

      if (err.response?.data) {
        // Try to get detailed error message
        const errorData = err.response.data;
        errorMessage = errorData.message || errorData.error || JSON.stringify(errorData);
      } else if (err.message) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        status: "error",
        duration: 5000,
        isClosable: true,
      });
    }
    setLoading(false);
  };


  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess("");
        setError("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);


  const getStatusConfig = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return {
          color: "#166534",
          bg: "#dcfce7",
          icon: IoCheckmarkDoneCircleSharp
        };
      case "inactive":
        return {
          color: "#991b1b",
          bg: "#fee2e2",
          icon: FaUserSlash
        };
      case "pending":
        return {
          color: "#92400e",
          bg: "#fef3c7",
          icon: MdPerson
        };
      default:
        return {
          color: "#5b21b6",
          bg: "#f5f0ff",
          icon: IoCheckmarkDoneCircleSharp
        };
    }
  };


  const getVerificationBadge = (isVerified) => {
    if (isVerified) {
      return { text: "Verified", color: "green" };
    } else {
      return { text: "Not Verified", color: "red" };
    }
  };

  // Card click handlers
  const handleCardClick = (filterType) => {
    setActiveFilter(filterType);
  };

  // Pagination handlers
  const handleNextPage = () => {
    if (currentPage < totalPages) {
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

  // Render Form View (Add/Edit)
  if (currentView === "add" || currentView === "edit") {
    return (
      <Flex flexDirection="column" minW={0}>
        <Card display="flex" flexDirection="column" p={0} overflow="hidden">
          <CardHeader p={{ base: 4, md: 5 }} borderBottom="1px solid rgba(124, 58, 237, 0.12)">
            <Flex align="center">
              <Button
                variant="ghost"
                leftIcon={<FaArrowLeft />}
                onClick={handleBackToList}
                mr={3}
                color={customColor}
                _hover={{ bg: "#f5f0ff" }}
              >
                Back
              </Button>
              <Heading size="md" color="#1e1b3a">
                {currentView === "add" ? "Add New Admin" : "Edit Admin"}
              </Heading>
            </Flex>
          </CardHeader>
          <CardBody p={{ base: 4, md: 6 }}>

            {error && (
              <Text
                color="red.500"
                mb={4}
                p={3}
                border="1px"
                borderColor="red.200"
                borderRadius="md"
                bg="red.50"
              >
                {error}
              </Text>
            )}
            {success && (
              <Text
                color="green.500"
                mb={4}
                p={3}
                border="1px"
                borderColor="green.200"
                borderRadius="md"
                bg="green.50"
              >
                {success}
              </Text>
            )}

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
              <FormControl isRequired>
                <FormLabel htmlFor="firstName" color="gray.700">First Name</FormLabel>
                <Input
                  id="firstName"
                  name="firstName"
                  placeholder="First Name"
                  onChange={handleInputChange}
                  value={formData.firstName}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                />
              </FormControl>

              <FormControl isRequired>
                <FormLabel htmlFor="lastName" color="gray.700">Last Name</FormLabel>
                <Input
                  id="lastName"
                  name="lastName"
                  placeholder="Last Name"
                  onChange={handleInputChange}
                  value={formData.lastName}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                />
              </FormControl>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
              <FormControl isRequired>
                <FormLabel htmlFor="email" color="gray.700">Email</FormLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  onChange={handleInputChange}
                  value={formData.email}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                />
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="phone" color="gray.700">Phone</FormLabel>
                <Input
                  id="phone"
                  name="phone"
                  placeholder="Phone Number"
                  onChange={handleInputChange}
                  value={formData.phone}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                />
              </FormControl>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
              <FormControl>
                <FormLabel htmlFor="role" color="gray.700">Role</FormLabel>
                <Select
                  id="role"
                  name="role"
                  onChange={handleInputChange}
                  value={formData.role}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                >
                  <option value="admin">Admin</option>
                  <option value="super admin">Super Admin</option>
                </Select>
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="status" color="gray.700">Status</FormLabel>
                <Select
                  id="status"
                  name="status"
                  onChange={handleInputChange}
                  value={formData.status}
                  borderColor={`${customColor}50`}
                  _hover={{ borderColor: customColor }}
                  _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                  bg="white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </Select>
              </FormControl>
            </SimpleGrid>

            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4} mb={4}>
              <FormControl isRequired={currentView === "add"}>
                <FormLabel htmlFor="password" color="gray.700">
                  {currentView === "add" ? "Password *" : "New Password (optional)"}
                </FormLabel>
                <InputGroup>
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={currentView === "add" ? "Password" : "New Password"}
                    onChange={handleInputChange}
                    value={formData.password}
                    borderColor={`${customColor}50`}
                    _hover={{ borderColor: customColor }}
                    _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                    bg="white"
                  />
                  <InputRightElement>
                    <IconButton
                      variant="ghost"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                      onClick={() => setShowPassword(!showPassword)}
                      color="gray.500"
                      _hover={{ color: customColor, bg: "transparent" }}
                      size="sm"
                    />
                  </InputRightElement>
                </InputGroup>
              </FormControl>

              {currentView === "add" && (
                <FormControl isRequired>
                  <FormLabel htmlFor="confirmPassword" color="gray.700">
                    Confirm Password *
                  </FormLabel>
                  <InputGroup>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm Password"
                      onChange={handleInputChange}
                      value={formData.confirmPassword}
                      borderColor={`${customColor}50`}
                      _hover={{ borderColor: customColor }}
                      _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                      bg="white"
                    />
                    <InputRightElement>
                      <IconButton
                        variant="ghost"
                        aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                        icon={showConfirmPassword ? <ViewOffIcon /> : <ViewIcon />}
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        color="gray.500"
                        _hover={{ color: customColor, bg: "transparent" }}
                        size="sm"
                      />
                    </InputRightElement>
                  </InputGroup>
                </FormControl>
              )}
            </SimpleGrid>

            {/* Module & Navbar Access Permissions */}
            <Box
              mt={2}
              mb={4}
              p={4}
              borderRadius="14px"
              border="1px solid rgba(124, 58, 237, 0.2)"
              bg="#faf8ff"
            >
              <Flex justify="space-between" align="center" flexWrap="wrap" gap={2} mb={3}>
                <Box>
                  <Text fontSize="sm" fontWeight="700" color={textColor}>
                    Navbar &amp; Module Access Permissions
                  </Text>
                  <Text fontSize="xs" color="#6b6890">
                    {(formData.role || "").toLowerCase() === "super admin"
                      ? "Super Admin automatically has access to all modules including Admin Management."
                      : "Choose which sidebar sections and backend APIs this admin can access."}
                  </Text>
                </Box>
                {(formData.role || "").toLowerCase() === "admin" && (
                  <Flex gap={2} align="center">
                    <Badge colorScheme="purple" borderRadius="full" px={2.5} py={0.5}>
                      {(formData.permissions || []).length} / {ALL_ADMIN_PERMISSION_KEYS.length} Enabled
                    </Badge>
                    <Button
                      size="xs"
                      variant="outline"
                      colorScheme="purple"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          permissions: [...ALL_ADMIN_PERMISSION_KEYS],
                        }))
                      }
                    >
                      Select All
                    </Button>
                    <Button
                      size="xs"
                      variant="ghost"
                      colorScheme="gray"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, permissions: [] }))
                      }
                    >
                      Clear
                    </Button>
                  </Flex>
                )}
              </Flex>

              {(formData.role || "").toLowerCase() === "admin" && (
                <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing={2.5}>
                  {ADMIN_PERMISSION_MODULES.map((mod) => {
                    const checked = (formData.permissions || []).includes(mod.key);
                    return (
                      <Box
                        key={mod.key}
                        borderRadius="12px"
                        bg={checked ? "#ffffff" : "rgba(255,255,255,0.65)"}
                        border="1.5px solid"
                        borderColor={checked ? customColor : "rgba(124, 58, 237, 0.14)"}
                        boxShadow={checked ? "0 2px 10px rgba(124, 58, 237, 0.12)" : "none"}
                        transition="all 0.15s ease"
                      >
                        <Checkbox
                          isChecked={checked}
                          onChange={() => handleTogglePermission(mod.key)}
                          colorScheme="purple"
                          alignItems="flex-start"
                          w="100%"
                          p={3}
                          cursor="pointer"
                        >
                          <Box ml={1}>
                            <Text fontSize="xs" fontWeight="700" color={textColor}>
                              {mod.label}
                            </Text>
                            <Text fontSize="11px" color="#6b6890" lineHeight="1.3">
                              {mod.description}
                            </Text>
                          </Box>
                        </Checkbox>
                      </Box>
                    );
                  })}
                </SimpleGrid>
              )}
            </Box>

            <Flex justify="flex-end" mt={6} gap={3} flexWrap="wrap">
              <Button
                variant="outline"
                onClick={handleBackToList}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmit}
                isLoading={loading}
              >
                {currentView === "add" ? "Create Admin" : "Update Admin"}
              </Button>
            </Flex>
          </CardBody>
        </Card>
      </Flex>
    );
  }

  // Render List View
  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {/* Statistics / Filter Cards */}
      <Box>
        <SimpleGrid
          columns={{ base: 1, md: 3 }}
          spacing="20px"
          w="100%"
        >
          {/* Total Admins Card */}
          <Card
            minH="83px"
            cursor="pointer"
            onClick={() => handleCardClick("all")}
            border={activeFilter === "all" ? "2px solid" : "1px solid"}
            borderColor={activeFilter === "all" ? customColor : "rgba(255, 255, 255, 0.85)"}
            w="100%"
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel
                    fontSize="13px"
                    color="#6b6890"
                    fontWeight="600"
                    pb="2px"
                  >
                    Total Admins
                  </StatLabel>
                  <Flex>
                    <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                      {adminData.length}
                    </StatNumber>
                  </Flex>
                </Stat>
                <IconBox
                  as="div"
                  h="46px"
                  w="46px"
                  borderRadius="14px"
                  bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.30)"
                  flexShrink={0}
                >
                  <Icon
                    as={FaUsers}
                    h="20px"
                    w="20px"
                    color="white"
                  />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>

          {/* Active Admins Card */}
          <Card
            minH="83px"
            cursor="pointer"
            onClick={() => handleCardClick("Active")}
            border={activeFilter === "Active" ? "2px solid" : "1px solid"}
            borderColor={activeFilter === "Active" ? customColor : "rgba(255, 255, 255, 0.85)"}
            w="100%"
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel
                    fontSize="13px"
                    color="#6b6890"
                    fontWeight="600"
                    pb="2px"
                  >
                    Active Admins
                  </StatLabel>
                  <Flex>
                    <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                      {adminData.filter((a) => a.status === "Active").length}
                    </StatNumber>
                  </Flex>
                </Stat>
                <IconBox
                  as="div"
                  h="46px"
                  w="46px"
                  borderRadius="14px"
                  bg="linear-gradient(135deg, #8b5cf6, #c084fc)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.30)"
                  flexShrink={0}
                >
                  <Icon
                    as={IoCheckmarkDoneCircleSharp}
                    h="20px"
                    w="20px"
                    color="white"
                  />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>

          {/* Inactive Admins Card */}
          <Card
            minH="83px"
            cursor="pointer"
            onClick={() => handleCardClick("Inactive")}
            border={activeFilter === "Inactive" ? "2px solid" : "1px solid"}
            borderColor={activeFilter === "Inactive" ? customColor : "rgba(255, 255, 255, 0.85)"}
            w="100%"
          >
            <CardBody p={0}>
              <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                <Stat me="auto">
                  <StatLabel
                    fontSize="13px"
                    color="#6b6890"
                    fontWeight="600"
                    pb="2px"
                  >
                    Deleted Admins
                  </StatLabel>
                  <Flex>
                    <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                      {adminData.filter((a) => a.status === "Inactive").length}
                    </StatNumber>
                  </Flex>
                </Stat>
                <IconBox
                  as="div"
                  h="46px"
                  w="46px"
                  borderRadius="14px"
                  bg="linear-gradient(135deg, #6d28d9, #a855f7)"
                  boxShadow="0 8px 18px rgba(124, 58, 237, 0.30)"
                  flexShrink={0}
                >
                  <Icon
                    as={MdAdminPanelSettings}
                    h="20px"
                    w="20px"
                    color="white"
                  />
                </IconBox>
              </Flex>
            </CardBody>
          </Card>
        </SimpleGrid>

        {/* Success/Error Message Display */}
        {error && (
          <Text
            color="red.600"
            mt={4}
            p={3}
            border="1px"
            borderColor="red.200"
            borderRadius="12px"
            bg="red.50"
          >
            {error}
          </Text>
        )}
        {success && (
          <Text
            color="green.700"
            mt={4}
            p={3}
            border="1px"
            borderColor="green.200"
            borderRadius="12px"
            bg="green.50"
          >
            {success}
          </Text>
        )}

        {/* Active Filter Display */}
        <Flex justify="space-between" align="center" mt={4} flexWrap="wrap" gap={2}>
          <Text fontSize="md" fontWeight="700" color={textColor}>
            {activeFilter === "Active" && "Active Admins"}
            {activeFilter === "Inactive" && "Inactive Admins"}
            {activeFilter === "Deleted" && "Deleted Admins"}
            {activeFilter === "all" && "All Admins"}
          </Text>
          {activeFilter !== "all" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveFilter("all")}
            >
              Show All
            </Button>
          )}
        </Flex>
      </Box>

      {/* Table Container */}
      <Box minW={0}>
        <Card
          p={0}
          display="flex"
          flexDirection="column"
          overflow="hidden"
        >
          {/* Table Header / Toolbar */}
          <CardHeader
            p={{ base: "16px", md: "20px" }}
            borderBottom="1px solid"
            borderColor="rgba(124, 58, 237, 0.12)"
          >
            <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
              {/* Title */}
              <Heading size="sm" fontWeight="700" flexShrink={0} color="#1e1b3a">
                Admins Table
              </Heading>

              {/* Search Bar - Full width on mobile */}
              <Flex align="center" flex={{ base: "1 1 100%", md: "1" }} maxW={{ base: "100%", md: "400px" }} order={{ base: 3, md: 2 }}>
                <InputGroup size="sm" w="100%">
                  <InputLeftElement pointerEvents="none">
                    <Icon as={FaSearch} color="#a29fc4" />
                  </InputLeftElement>
                  <Input
                    placeholder="Search by name, email, phone, or role..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    pl="36px"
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

              {/* Add Admin Button */}
              <Button
                variant="primary"
                onClick={handleAddAdmin}
                fontSize="sm"
                flexShrink={0}
                order={{ base: 2, md: 3 }}
              >
                + Add Admin
              </Button>
            </Flex>
          </CardHeader>

          {/* Table Content Area */}
          <CardBody p={0}>
            {tableLoading ? (
              <Flex justify="center" align="center" py={12}>
                <Spinner size="xl" color={customColor} />
                <Text ml={4} color="#6b6890">Loading admins...</Text>
              </Flex>
            ) : (
              <Box>
                {currentItems.length > 0 ? (
                  <>
                    <Box overflowX="auto" w="100%">
                      <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="640px">
                        <Thead>
                          <Tr>
                            <Th>Admin</Th>
                            <Th>Email</Th>
                            <Th>Role</Th>
                            <Th>Access</Th>
                            <Th>Status</Th>
                            <Th>Actions</Th>
                          </Tr>
                        </Thead>

                        <Tbody bg="transparent">
                          {displayItems.map((admin, index) => {
                            if (admin.isEmpty) {
                              return (
                                <Tr key={admin._id} bg="transparent" height="60px" _hover={{ bg: "transparent" }}>
                                  <Td colSpan={6}>
                                    <Box height="44px" />
                                  </Td>
                                </Tr>
                              );
                            }

                            const statusConfig = getStatusConfig(admin.status);
                            return (
                              <Tr key={admin._id || index} height="60px">
                                <Td>
                                  <Flex align="center">
                                    {(() => {
                                      const adminName = admin.name ||
                                        (admin.firstName || admin.lastName ?
                                          `${admin.firstName || ""} ${admin.lastName || ""}`.trim() :
                                          "Unknown Admin");
                                      return (
                                        <>
                                          <Avatar
                                            size="sm"
                                            name={adminName}
                                            src={admin.profileImage}
                                            bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                                            color="white"
                                            mr={3}
                                          />
                                          <Text fontWeight="600" color="#1e1b3a">{adminName}</Text>
                                        </>
                                      );
                                    })()}
                                  </Flex>
                                </Td>
                                <Td color="#6b6890">
                                  <Text>{admin.email}</Text>
                                </Td>
                                <Td>
                                  <Badge
                                    bg="#f5f0ff"
                                    color="#5b21b6"
                                    px={3}
                                    py={1}
                                    borderRadius="full"
                                    fontSize="xs"
                                    fontWeight="600"
                                  >
                                    {admin.role || "admin"}
                                  </Badge>
                                </Td>
                                <Td>
                                  {(() => {
                                    const perms = resolveUserPermissions(admin);
                                    const isAll =
                                      admin.role === "super admin" ||
                                      perms.length >= ALL_ADMIN_PERMISSION_KEYS.length;
                                    const labels = perms
                                      .map((k) => ADMIN_PERMISSION_LABELS[k] || k)
                                      .join(", ");
                                    return (
                                      <Tooltip
                                        label={isAll ? "Full access to all modules" : labels || "No modules"}
                                        hasArrow
                                      >
                                        <Badge
                                          colorScheme={isAll ? "green" : "purple"}
                                          variant="subtle"
                                          px={2.5}
                                          py={0.5}
                                          borderRadius="full"
                                          fontSize="xs"
                                        >
                                          {isAll
                                            ? "All Modules"
                                            : `${perms.length} Module${perms.length === 1 ? "" : "s"}`}
                                        </Badge>
                                      </Tooltip>
                                    );
                                  })()}
                                </Td>
                                <Td>
                                  <Badge
                                    bg={statusConfig.bg}
                                    color={statusConfig.color}
                                    px={3}
                                    py={1}
                                    borderRadius="full"
                                    fontSize="xs"
                                    fontWeight="600"
                                    display="inline-flex"
                                    alignItems="center"
                                    gap={1.5}
                                  >
                                    <Icon as={statusConfig.icon} boxSize={3} />
                                    {admin.status || "active"}
                                  </Badge>
                                </Td>
                                <Td>
                                  <Flex gap={2}>
                                    <IconButton
                                      aria-label="Edit admin"
                                      icon={<FaEdit />}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleEditAdmin(admin)}
                                      isDisabled={admin.role === "super admin" && admin._id !== currentUser._id}
                                      title={admin.role === "super admin" && admin._id !== currentUser._id ? "Cannot edit other super admins" : "Edit admin"}
                                    />
                                    {admin.status === "Active" && admin._id !== currentUser._id && (
                                      <IconButton
                                        aria-label="Delete admin"
                                        icon={<FaUserSlash />}
                                        bg="rgba(255,255,255,0.8)"
                                        color="red.500"
                                        border="1px"
                                        borderColor="red.300"
                                        _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                        size="sm"
                                        onClick={() => handleDeleteAdmin(admin)}
                                        title="Delete admin"
                                      />
                                    )}
                                  </Flex>
                                </Td>
                              </Tr>
                            );
                          })}
                        </Tbody>
                      </Table>
                    </Box>

                    {/* Pagination Bar */}
                    {currentItems.length > 0 && (
                      <Box
                        p="16px"
                        borderTop="1px solid"
                        borderColor="rgba(124, 58, 237, 0.12)"
                      >
                        <Flex
                          justify="space-between"
                          align="center"
                          flexWrap="wrap"
                          gap={3}
                        >
                          <Text fontSize="sm" color="#6b6890">
                            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredData.length)} of {filteredData.length} admins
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
                              <Text fontSize="sm" color="#a29fc4">
                                /
                              </Text>
                              <Text fontSize="sm" color="#6b6890" fontWeight="600">
                                {totalPages}
                              </Text>
                            </Flex>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={handleNextPage}
                              isDisabled={currentPage === totalPages}
                              rightIcon={<FaChevronRight />}
                            >
                              <Text display={{ base: "none", sm: "block" }}>Next</Text>
                            </Button>
                          </Flex>
                        </Flex>
                      </Box>
                    )}
                  </>
                ) : (
                  <Flex
                    minH="200px"
                    justify="center"
                    align="center"
                    m={4}
                    border="1px dashed"
                    borderColor="rgba(124, 58, 237, 0.25)"
                    borderRadius="16px"
                  >
                    <Text textAlign="center" color="#6b6890" fontSize="md">
                      {dataLoaded
                        ? adminData.length === 0
                          ? "No admins found."
                          : searchTerm
                            ? "No admins match your search."
                            : "No admins match the selected filter."
                        : "Loading admins..."}
                    </Text>
                  </Flex>
                )}
              </Box>
            )}
          </CardBody>
        </Card>
      </Box>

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
                "{adminToDelete?.name}"
              </Text>
              ? This action cannot be undone.
            </Text>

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
                This admin will be permanently deleted from the system.
                All associated data will be removed.
              </Text>
            </Box>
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
              Delete Admin
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  );
}

// Custom IconBox component
function IconBox({ children, ...rest }) {
  return (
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
}

export default AdminManagement;