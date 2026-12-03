import {
  Box,
  Button,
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
  Tr,
  useColorModeValue,
  Heading,
  Badge,
  Text,
  IconButton,
  Spinner,
  Avatar,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
} from "@chakra-ui/react";
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";
import CardHeader from "components/Card/CardHeader.js";
import useAppToast from "components/Toast/AppToast";
import React, { useState, useEffect, useRef } from "react";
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
  FaTrash,
  FaShoppingBag,
} from "react-icons/fa";
import { IoCheckmarkDoneCircleSharp } from "react-icons/io5";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import {
  getAllUsers,
  getAllOrders,
  updateUser,
  createUser,
  deleteUser,
} from "views/utils/axiosInstance";

// Main User Management Component
function UserManagement() {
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

  const [userData, setUserData] = useState([]);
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

  // View state - 'list', 'add', 'edit'
  const [currentView, setCurrentView] = useState("list");
  const [editingUser, setEditingUser] = useState(null);

  // Delete confirmation dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const cancelRef = useRef();

  // Form state
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    profileImage: "",
    role: "user"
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

  const handleAddUser = () => {
    setFormData({
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
      profileImage: "",
      role: "user"
    });
    setEditingUser(null);
    setCurrentView("add");
    setError("");
    setSuccess("");
    setShowPassword(false); // Reset password visibility
    setShowConfirmPassword(false); // Reset confirm password visibility
  };

  // Fetch current user from localStorage
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (
      !storedUser ||
      (storedUser.role !== "admin" && storedUser.role !== "super admin")
    ) {
      toast({
        title: "Access Denied",
        description: "Only admin or super admin users can access this page.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }
    setCurrentUser(storedUser);
  }, [toast]);

  // Fetch users from backend
  useEffect(() => {
    const fetchUsers = async () => {
      if (!currentUser) return;

      setLoading(true);
      setTableLoading(true);
      setDataLoaded(false);
      try {
        const usersResponse = await getAllUsers({ includeStats: true, limit: 200 });

        // Handle different response formats
        const users =
          usersResponse.data?.users ||
          usersResponse.data ||
          usersResponse?.users ||
          usersResponse ||
          [];

        // Sort users in alphabetical order by first name, then last name
        const sortedUsers = [...users].sort((a, b) => {
          const nameA = `${a.firstName || ''} ${a.lastName || ''}`.toLowerCase().trim();
          const nameB = `${b.firstName || ''} ${b.lastName || ''}`.toLowerCase().trim();

          if (nameA === nameB) {
            return (a.email || '').toLowerCase().localeCompare((b.email || '').toLowerCase());
          }

          return nameA.localeCompare(nameB);
        });

        // Map backend-aggregated order statistics (with fallback if older backend lacks includeStats)
        let usersWithOrders;
        if (sortedUsers.length > 0 && sortedUsers[0].totalOrders === undefined) {
          const ordersResponse = await getAllOrders({ limit: 500 });
          const allOrders =
            ordersResponse.data?.orders ||
            ordersResponse.data ||
            ordersResponse?.orders ||
            ordersResponse ||
            [];

          usersWithOrders = sortedUsers.map((user) => {
            const userOrders = allOrders.filter(
              (order) =>
                order.user &&
                (order.user._id === user._id || order.user.email === user.email)
            );
            const successfulOrders = userOrders.filter((order) => {
              const payment =
                order.payment || order.payment_response || order.paymentResponse;
              return (
                payment?.status === "paid" ||
                payment?.status === "success" ||
                order.status === "confirmed" ||
                order.status === "delivered"
              );
            });
            const totalPaid = successfulOrders.reduce(
              (sum, order) => sum + (order.total_amount || 0),
              0
            );
            return {
              ...user,
              orderCount: userOrders.length,
              successOrderCount: successfulOrders.length,
              totalPaid,
            };
          });
        } else {
          usersWithOrders = sortedUsers.map((user) => ({
            ...user,
            orderCount: user.totalOrders ?? user.orderCount ?? 0,
            successOrderCount: user.totalOrders ?? user.successOrderCount ?? 0,
            totalPaid: user.totalSpent ?? user.totalPaid ?? 0,
          }));
        }

        setUserData(usersWithOrders);
        setFilteredData(usersWithOrders);
        setDataLoaded(true);
      } catch (err) {
        console.error("Error fetching users:", err);
        const errorMessage = err.response?.data?.message || err.message || "Failed to load user list.";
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
      fetchUsers();
    }
  }, [currentUser, toast]);

  // Apply filters and search - UPDATED to maintain alphabetical order
  useEffect(() => {
    if (!dataLoaded) return;

    setTableLoading(true);
    setCurrentPage(1); // Reset to first page when filter changes

    const timer = setTimeout(() => {
      let filtered = userData;

      // Apply role/status filter
      switch (activeFilter) {
        case "Active":
          filtered = userData.filter((user) => user.status === "Active");
          break;
        case "Inactive":
          filtered = userData.filter((user) => user.status === "Inactive");
          break;
        case "successOrders":
          filtered = userData.filter((user) => (user.successOrderCount || 0) > 0);
          break;
        default:
          filtered = userData;
      }

      // Apply search filter
      if (searchTerm.trim() !== "") {
        filtered = filtered.filter(
          (user) =>
            (user.name || `${user.firstName || ""} ${user.lastName || ""}`).toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.phone?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      // Maintain alphabetical order after filtering
      const sortedFilteredData = filtered.sort((a, b) => {
        const nameA = (a.name || `${a.firstName || ''} ${a.lastName || ''}`).toLowerCase().trim();
        const nameB = (b.name || `${b.firstName || ''} ${b.lastName || ''}`).toLowerCase().trim();

        if (nameA === nameB) {
          return (a.email || '').toLowerCase().localeCompare((b.email || '').toLowerCase());
        }

        return nameA.localeCompare(nameB);
      });

      setFilteredData(sortedFilteredData);
      setTableLoading(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [activeFilter, userData, dataLoaded, searchTerm]);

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

  // Handle edit user - show edit form
  const handleEditUser = (user) => {
    setFormData({
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      phone: user.phone || "",
      email: user.email || "",
      password: "", // Don't pre-fill password for security
      confirmPassword: "",
      profileImage: user.profileImage || "",
      role: user.role || "user"
    });
    setEditingUser(user);
    setCurrentView("edit");
    setError("");
    setSuccess("");
    setShowPassword(false); // Reset password visibility
    setShowConfirmPassword(false); // Reset confirm password visibility
  };

  // Handle back to list
  const handleBackToList = () => {
    setCurrentView("list");
    setEditingUser(null);
    setError("");
    setSuccess("");
    setShowPassword(false); // Reset password visibility
    setShowConfirmPassword(false); // Reset confirm password visibility
  };

  // Handle delete user confirmation
  const handleDeleteClick = (user) => {
    setUserToDelete(user);
    setIsDeleteDialogOpen(true);
  };

  // Handle actual user deletion
  const handleConfirmDelete = async () => {
    if (!userToDelete) return;

    setDeleteLoading(true);
    try {
      await deleteUser(userToDelete._id);

      toast({
        title: "User Deleted",
        description: `User ${userToDelete.firstName} ${userToDelete.lastName} has been deleted successfully.`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      // Refresh user list with alphabetical sorting
      const fetchUsers = async () => {
        try {
          const [usersResponse, ordersResponse] = await Promise.all([
            getAllUsers(),
            getAllOrders()
          ]);

          const users = usersResponse.data?.users || usersResponse.data || usersResponse?.users || usersResponse || [];
          const allOrders = ordersResponse.data?.orders || ordersResponse.data || ordersResponse?.orders || ordersResponse || [];

          // Sort users in alphabetical order
          const sortedUsers = users.sort((a, b) => {
            const nameA = `${a.firstName || ''} ${a.lastName || ''}`.toLowerCase().trim();
            const nameB = `${b.firstName || ''} ${b.lastName || ''}`.toLowerCase().trim();

            if (nameA === nameB) {
              return (a.email || '').toLowerCase().localeCompare((b.email || '').toLowerCase());
            }

            return nameA.localeCompare(nameB);
          });

          // Enrich users with order data
          const usersWithOrders = sortedUsers.map(user => {
            const userOrders = allOrders.filter(order =>
              (order.user && (order.user._id === user._id || order.user.email === user.email))
            );

            const successfulOrders = userOrders.filter(order => {
              const payment = order.payment || order.payment_response || order.paymentResponse;
              return payment?.status === 'paid' || payment?.status === 'success' || order.status === 'confirmed' || order.status === 'delivered';
            });

            const totalPaid = successfulOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);

            return {
              ...user,
              orderCount: userOrders.length,
              successOrderCount: successfulOrders.length,
              totalPaid: totalPaid
            };
          });

          setUserData(usersWithOrders);
          setFilteredData(usersWithOrders);
        } catch (err) {
          console.error("Error refreshing users:", err);
        }
      };

      await fetchUsers();

    } catch (err) {
      console.error("Error deleting user:", err);
      const errorMessage = err.response?.data?.message || err.message || "Failed to delete user.";
      toast({
        title: "Delete Error",
        description: errorMessage,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setDeleteLoading(false);
      setIsDeleteDialogOpen(false);
      setUserToDelete(null);
    }
  };

  // Handle cancel delete
  const handleCancelDelete = () => {
    setIsDeleteDialogOpen(false);
    setUserToDelete(null);
  };

  // Handle form submit for both add and edit
  const handleSubmit = async () => {
    // Frontend validation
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

    // For add user, password is required
    if (currentView === "add" && !formData.password) {
      return toast({
        title: "Validation Error",
        description: "Password is required for new users",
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

    // Check password confirmation for add user
    if (currentView === "add" && formData.password !== formData.confirmPassword) {
      return toast({
        title: "Validation Error",
        description: "Passwords do not match",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Prepare data for API with exact structure
      const userDataToSend = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        email: formData.email,
        role: formData.role,
        profileImage: formData.profileImage || "",
        ...(formData.password && { password: formData.password })
      };

      let response;
      let successMessage;

      if (currentView === "edit" && editingUser) {
        // Update existing user
        response = await updateUser(editingUser._id, userDataToSend);
        successMessage = `User ${response.data?.firstName || formData.firstName} updated successfully`;
      } else {
        // Create new user
        response = await createUser(userDataToSend);
        successMessage = `User ${response.data?.firstName || formData.firstName} created successfully`;
      }

      console.log("User operation response:", response);

      // Extract user data from response
      const userResponse = response.data || response;

      toast({
        title: currentView === "edit" ? "User Updated" : "User Created",
        description: successMessage,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      // Refresh user list with alphabetical sorting
      const fetchUsers = async () => {
        try {
          const [usersResponse, ordersResponse] = await Promise.all([
            getAllUsers(),
            getAllOrders()
          ]);

          const users = usersResponse.data?.users || usersResponse.data || usersResponse?.users || usersResponse || [];
          const allOrders = ordersResponse.data?.orders || ordersResponse.data || ordersResponse?.orders || ordersResponse || [];

          // Sort users in alphabetical order
          const sortedUsers = users.sort((a, b) => {
            const nameA = `${a.firstName || ''} ${a.lastName || ''}`.toLowerCase().trim();
            const nameB = `${b.firstName || ''} ${b.lastName || ''}`.toLowerCase().trim();

            if (nameA === nameB) {
              return (a.email || '').toLowerCase().localeCompare((b.email || '').toLowerCase());
            }

            return nameA.localeCompare(nameB);
          });

          // Enrich users with order data
          const usersWithOrders = sortedUsers.map(user => {
            const userOrders = allOrders.filter(order =>
              (order.user && (order.user._id === user._id || order.user.email === user.email))
            );

            const successfulOrders = userOrders.filter(order => {
              const payment = order.payment || order.payment_response || order.paymentResponse;
              return payment?.status === 'paid' || payment?.status === 'success' || order.status === 'confirmed' || order.status === 'delivered';
            });

            const totalPaid = successfulOrders.reduce((sum, order) => sum + (order.total_amount || 0), 0);

            return {
              ...user,
              orderCount: userOrders.length,
              successOrderCount: successfulOrders.length,
              totalPaid: totalPaid
            };
          });

          setUserData(usersWithOrders);
          setFilteredData(usersWithOrders);
        } catch (err) {
          console.error("Error refreshing users:", err);
        }
      };

      await fetchUsers();

      setSuccess(successMessage);

      // Reset form and go back to list
      setFormData({
        firstName: "",
        lastName: "",
        phone: "",
        email: "",
        password: "",
        confirmPassword: "",
        profileImage: "",
        role: "user"
      });
      setEditingUser(null);
      setCurrentView("list");

    } catch (err) {
      console.error("API Error:", err);
      const errorMessage =
        err.response?.data?.message || err.message || "API error. Try again.";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
    setLoading(false);
  };

  // Auto-hide success/error messages after 3 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess("");
        setError("");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  // Get status color with background
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return { color: "#166534", bg: "#dcfce7" };
      case "inactive":
        return { color: "#991b1b", bg: "#fee2e2" };
      case "pending":
        return { color: "#92400e", bg: "#fef3c7" };
      default:
        return { color: "#5b21b6", bg: "#f5f0ff" };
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

  if (!currentUser) {
    return (
      <Flex justifyContent="center" alignItems="center" minH="300px">
        <Spinner size="xl" color={customColor} />
      </Flex>
    );
  }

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
                {currentView === "add" ? "Add New User" : "Edit User"}
              </Heading>
            </Flex>
          </CardHeader>
          <CardBody p={{ base: 4, md: 6 }}>
            {/* Success/Error Message Display */}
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

            <FormControl mb="24px">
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
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="super admin">Super Admin</option>
              </Select>
            </FormControl>

            <FormControl mb="24px">
              <FormLabel htmlFor="profileImage" color="gray.700">Profile Image URL</FormLabel>
              <Input
                id="profileImage"
                name="profileImage"
                placeholder="Profile Image URL"
                onChange={handleInputChange}
                value={formData.profileImage}
                borderColor={`${customColor}50`}
                _hover={{ borderColor: customColor }}
                _focus={{ borderColor: customColor, boxShadow: `0 0 0 1px ${customColor}` }}
                bg="white"
              />
            </FormControl>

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
                {currentView === "add" ? "Create User" : "Update User"}
              </Button>
            </Flex>
          </CardBody>
        </Card>
      </Flex>
    );
  }

  // Render List View
  return (
    <>
      <Flex flexDirection="column" minW={0} gap="20px">
        {/* Statistics Cards */}
        <Box>
          <SimpleGrid
            columns={{ base: 1, md: 3 }}
            spacing="20px"
            w="100%"
          >
            {/* Total Users Card */}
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
                  <Stat me="2">
                    <StatLabel
                      fontSize="13px"
                      color="#6b6890"
                      fontWeight="600"
                      pb="2px"
                    >
                      Total Users
                    </StatLabel>
                    <Flex>
                      <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                        {userData.length}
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
                    <Icon as={FaUsers} h="20px" w="20px" color="white" />
                  </IconBox>
                </Flex>
              </CardBody>
            </Card>

            {/* Active Users Card */}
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
                  <Stat me="2">
                    <StatLabel
                      fontSize="13px"
                      color="#6b6890"
                      fontWeight="600"
                      pb="2px"
                    >
                      Active Users
                    </StatLabel>
                    <Flex>
                      <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                        {userData.filter((a) => a.status === "Active").length}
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
                    <Icon as={IoCheckmarkDoneCircleSharp} h="20px" w="20px" color="white" />
                  </IconBox>
                </Flex>
              </CardBody>
            </Card>

            {/* Successful Orders Card */}
            <Card
              minH="83px"
              cursor="pointer"
              onClick={() => handleCardClick("successOrders")}
              border={activeFilter === "successOrders" ? "2px solid" : "1px solid"}
              borderColor={activeFilter === "successOrders" ? customColor : "rgba(255, 255, 255, 0.85)"}
              w="100%"
            >
              <CardBody p={0}>
                <Flex flexDirection="row" align="center" justify="space-between" w="100%" gap={3}>
                  <Stat me="2">
                    <StatLabel
                      fontSize="13px"
                      color="#6b6890"
                      fontWeight="600"
                      pb="2px"
                    >
                      Successful Orders Users
                    </StatLabel>
                    <Flex>
                      <StatNumber fontSize="24px" fontWeight="700" color={textColor}>
                        {userData.filter((a) => (a.successOrderCount || 0) > 0).length}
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
                    <Icon as={FaShoppingBag} h="20px" w="20px" color="white" />
                  </IconBox>
                </Flex>
              </CardBody>
            </Card>
          </SimpleGrid>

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
              {activeFilter === "Active" && "Active Users"}
              {activeFilter === "Inactive" && "Inactive Users"}
              {activeFilter === "successOrders" && "Successful Order Users"}
              {activeFilter === "all" && "All Users"}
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
          <Card p={0} display="flex" flexDirection="column" overflow="hidden">
            {/* Table Header */}
            <CardHeader
              p={{ base: "16px", md: "20px" }}
              borderBottom="1px solid"
              borderColor="rgba(124, 58, 237, 0.12)"
            >
              <Flex justify="space-between" align="center" flexWrap="wrap" gap={3}>
                <Heading size="sm" fontWeight="700" flexShrink={0} color="#1e1b3a">
                  Users Table
                </Heading>

                {/* Search Bar */}
                <Flex align="center" flex={{ base: "1 1 100%", md: "1" }} maxW={{ base: "100%", md: "400px" }}>
                  <InputGroup size="sm" w="100%">
                    <InputLeftElement pointerEvents="none">
                      <Icon as={FaSearch} color="#a29fc4" />
                    </InputLeftElement>
                    <Input
                      placeholder="Search by name, email, or phone..."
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
              </Flex>
            </CardHeader>

            {/* Table Content Area */}
            <CardBody p={0}>
              {tableLoading ? (
                <Flex justify="center" align="center" py={12}>
                  <Spinner size="xl" color={customColor} />
                  <Text ml={4} color="#6b6890">Loading users...</Text>
                </Flex>
              ) : (
                <Box>
                  {currentItems.length > 0 ? (
                    <>
                      <Box overflowX="auto" w="100%">
                        <Table variant="simple" size={{ base: "sm", md: "md" }} bg="transparent" minW="640px">
                          <Thead>
                            <Tr>
                              <Th>User</Th>
                              <Th>Contact</Th>
                              <Th>
                                {activeFilter === "successOrders" ? "Success Orders" : "Total Orders"}
                              </Th>
                              <Th>Total Payment</Th>
                              <Th>Actions</Th>
                            </Tr>
                          </Thead>

                          <Tbody bg="transparent">
                            {displayItems.map((user, index) => {
                              if (user.isEmpty) {
                                return (
                                  <Tr key={user._id} bg="transparent" height="60px" _hover={{ bg: "transparent" }}>
                                    <Td colSpan={5}>
                                      <Box height="44px" />
                                    </Td>
                                  </Tr>
                                );
                              }

                              return (
                                <Tr key={user._id || index} height="60px">
                                  <Td>
                                    <Flex align="center">
                                      {(() => {
                                        const userName = (user.firstName || user.lastName) ?
                                          `${user.firstName || ""} ${user.lastName || ""}`.trim() :
                                          (user.name || "Unknown User");
                                        return (
                                          <>
                                            <Avatar
                                              size="sm"
                                              name={userName}
                                              src={user.profileImage}
                                              bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                                              color="white"
                                              mr={3}
                                            />
                                            <Box>
                                              <Text fontWeight="600" color="#1e1b3a">{userName}</Text>
                                              <Text fontSize="xs" color="#6b6890">
                                                {user.email}
                                              </Text>
                                            </Box>
                                          </>
                                        );
                                      })()}
                                    </Flex>
                                  </Td>
                                  <Td>
                                    <Text fontSize="sm" color="#6b6890">
                                      {user.phone || "No phone"}
                                    </Text>
                                  </Td>
                                  <Td>
                                    <Badge bg="#f5f0ff" color="#5b21b6" fontWeight="700">
                                      {activeFilter === "successOrders" ? (user.successOrderCount || 0) : (user.orderCount || 0)}
                                    </Badge>
                                  </Td>
                                  <Td>
                                    <Text fontWeight="700" color="#15803d">
                                      ₹{(user.totalPaid || 0).toLocaleString('en-IN')}
                                    </Text>
                                  </Td>
                                  <Td>
                                    <Flex gap={2}>
                                      <IconButton
                                        aria-label="Delete user"
                                        icon={<FaTrash />}
                                        bg="rgba(255,255,255,0.8)"
                                        color="red.500"
                                        border="1px"
                                        borderColor="red.300"
                                        _hover={{ bg: "red.500", color: "white", borderColor: "red.500" }}
                                        size="sm"
                                        onClick={() => handleDeleteClick(user)}
                                      />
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
                              Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, filteredData.length)} of {filteredData.length} users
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
                          ? userData.length === 0
                            ? "No users found."
                            : searchTerm
                              ? "No users match your search."
                              : "No users match the selected filter."
                          : "Loading users..."}
                      </Text>
                    </Flex>
                  )}
                </Box>
              )}
            </CardBody>
          </Card>
        </Box>
      </Flex>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={isDeleteDialogOpen}
        leastDestructiveRef={cancelRef}
        onClose={handleCancelDelete}
        isCentered
      >
        <AlertDialogOverlay bg="rgba(30, 27, 58, 0.35)" backdropFilter="blur(4px)">
          <AlertDialogContent
            bg="rgba(255, 255, 255, 0.88)"
            backdropFilter="blur(20px) saturate(160%)"
            borderRadius="20px"
            border="1px solid rgba(255, 255, 255, 0.9)"
            mx="12px"
          >
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="#1e1b3a">
              Delete User
            </AlertDialogHeader>

            <AlertDialogBody color="#6b6890">
              {userToDelete && (
                <>
                  Are you sure you want to delete <strong>{userToDelete.firstName} {userToDelete.lastName}</strong>?
                  <Text mt={2} color="red.500" fontSize="sm">
                    This action cannot be undone.
                  </Text>
                </>
              )}
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} variant="ghost" onClick={handleCancelDelete}>
                Cancel
              </Button>
              <Button
                colorScheme="red"
                onClick={handleConfirmDelete}
                ml={3}
                isLoading={deleteLoading}
              >
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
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

export default UserManagement;