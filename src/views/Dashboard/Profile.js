import React, { useEffect, useState } from "react";
import {
  Avatar, Button, Flex, Grid, Text, VStack, Image, Divider,
  useColorModeValue, Table, Thead, Tbody, Tr, Th, Td, Spinner,
  Badge, Input, FormControl, FormLabel,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalFooter,
  ModalBody, ModalCloseButton, useDisclosure, Box, HStack
} from "@chakra-ui/react";
import { FaUsers, FaBoxOpen, FaEdit, FaSignOutAlt, FaSave, FaTimes, FaChartPie } from "react-icons/fa";
import Card from "components/Card/Card";
import useAppToast from "components/Toast/AppToast";
import { useNavigate } from "react-router-dom";
import { getAllAdmins, getAllProducts, getAllUsers, getAllOrders, removeAuthStorage } from "../utils/axiosInstance";
import ReactApexChart from 'react-apexcharts';

const getInitialAdminData = () => {
  const userString = localStorage.getItem("user");
  let userData = {};
  try { userData = JSON.parse(userString) || {}; } catch { }

  return {
    adminId: userData._id || userData.id,
    name: userData.name || "Admin User",
    role: userData.role || "Guest",
    email: userData.email || "admin@example.com",
    joined: "N/A",
    avatar: userData.avatar || userData.profileImage || userData.image || "https://i.pravatar.cc/150?img=32",
    actions: [
      { icon: "users", label: "Manage Users" },
      { icon: "box", label: "Manage Products" },
      { icon: "chart", label: "Product Stock Overview" },
    ],
    createdAdmins: [],
    adminProducts: [],
    allUsers: [],
  };
};

// Helper function to safely extract string values from objects
const getSafeString = (value, fallback = 'N/A') => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return value.toString();
  if (value && typeof value === 'object') {
    if (value.name) return value.name;
    if (value._id) return value._id;
    try {
      return JSON.stringify(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
};

// Helper function to safely extract image URL
const getSafeImage = (image, fallback = "https://i.pravatar.cc/150?img=32") => {
  if (typeof image === 'string' && image.trim() !== '') return image;
  if (image && typeof image === 'object') {
    if (image.url) return image.url;
    if (image.src) return image.src;
    if (image.imageUrl) return image.imageUrl;
  }
  return fallback;
};



// Helper function to safely extract category
const getSafeCategory = (category) => {
  if (typeof category === 'string') return category;
  if (category && typeof category === 'object') {
    return category.name || category.title || category._id || 'Uncategorized';
  }
  return 'Uncategorized';
};

// Helper function to get role color
const getRoleColor = (role) => {
  switch (role?.toLowerCase()) {
    case 'super admin':
    case 'superadmin': return 'purple';
    case 'admin': return 'blue';
    case 'user': return 'green';
    case 'moderator': return 'orange';
    default: return 'gray';
  }
};

// Helper function to get status color
const getStatusColor = (status) => {
  switch (status?.toLowerCase()) {
    case 'active': return 'green';
    case 'inactive': return 'red';
    case 'draft': return 'yellow';
    case 'published': return 'blue';
    default: return 'gray';
  }
};

// Stock Analysis Component for Right Panel
const StockAnalysisComponent = ({ products, refreshProducts }) => {
  const cardBg = useColorModeValue("white", "navy.800");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Refresh products data
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshProducts();
    setIsRefreshing(false);
  };

  // Calculate incoming products (stock > 50)
  const incomingProducts = products.filter(product => {
    const stock = product.stock || 0;
    return stock > 50;
  });

  // Calculate outgoing products (stock <= 10)
  const outgoingProducts = products.filter(product => {
    const stock = product.stock || 0;
    return stock > 0 && stock <= 10;
  });

  // Calculate remaining products (stock between 11-50)
  const remainingProducts = products.filter(product => {
    const stock = product.stock || 0;
    return stock > 10 && stock <= 50;
  });

  // Calculate zero stock products
  const zeroStockProducts = products.filter(product => {
    const stock = product.stock || 0;
    return stock === 0;
  });

  // Prepare data for Incoming Products Chart
  const incomingSeries = [
    incomingProducts.reduce((sum, product) => sum + (product.stock || 0), 0),
    remainingProducts.reduce((sum, product) => sum + (product.stock || 0), 0) +
    outgoingProducts.reduce((sum, product) => sum + (product.stock || 0), 0)
  ];

  const incomingLabels = [
    `Incoming (${incomingProducts.length} products)`,
    `Other Stock (${remainingProducts.length + outgoingProducts.length} products)`
  ];

  // Prepare data for Outgoing Products Chart
  const outgoingSeries = [
    outgoingProducts.reduce((sum, product) => sum + (product.stock || 0), 0),
    remainingProducts.reduce((sum, product) => sum + (product.stock || 0), 0) +
    incomingProducts.reduce((sum, product) => sum + (product.stock || 0), 0)
  ];

  const outgoingLabels = [
    `Outgoing (${outgoingProducts.length} products)`,
    `Other Stock (${remainingProducts.length + incomingProducts.length} products)`
  ];

  // Chart options for Incoming Products
  const incomingChartOptions = {
    chart: {
      type: 'pie',
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
      }
    },
    labels: incomingLabels,
    colors: ['#7c3aed', '#c084fc'],
    responsive: [{
      breakpoint: 480,
      options: {
        chart: {
          width: 300
        },
        legend: {
          position: 'bottom'
        }
      }
    }],
    legend: {
      position: 'bottom',
      horizontalAlign: 'center'
    },
    title: {
      text: 'Incoming Products Stock',
      align: 'center',
      style: {
        fontSize: '16px',
        fontWeight: 'bold'
      }
    },
    tooltip: {
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        const productCount = dataPointIndex === 0 ? incomingProducts.length : (remainingProducts.length + outgoingProducts.length);
        const productList = dataPointIndex === 0 ? incomingProducts : [...remainingProducts, ...outgoingProducts];
        const productNames = productList.slice(0, 5).map(p => p.name).join(', ');
        const moreText = productList.length > 5 ? ` and ${productList.length - 5} more...` : '';

        return `
          <div class="apexcharts-tooltip-title">${w.config.labels[seriesIndex]}</div>
          <div class="apexcharts-tooltip-series-group">
            <div class="apexcharts-tooltip-text">
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Total Stock:</span>
                <span class="apexcharts-tooltip-text-value">${series[seriesIndex]} units</span>
              </div>
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Products:</span>
                <span class="apexcharts-tooltip-text-value">${productCount} items</span>
              </div>
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Includes:</span>
                <span class="apexcharts-tooltip-text-value">${productNames}${moreText}</span>
              </div>
            </div>
          </div>
        `;
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '45%'
        }
      }
    }
  };

  // Chart options for Outgoing Products
  const outgoingChartOptions = {
    chart: {
      type: 'pie',
      animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 800,
      }
    },
    labels: outgoingLabels,
    colors: ['#6d28d9', '#d8b4fe'],
    responsive: [{
      breakpoint: 480,
      options: {
        chart: {
          width: 300
        },
        legend: {
          position: 'bottom'
        }
      }
    }],
    legend: {
      position: 'bottom',
      horizontalAlign: 'center'
    },
    title: {
      text: 'Outgoing Products Stock',
      align: 'center',
      style: {
        fontSize: '16px',
        fontWeight: 'bold'
      }
    },
    tooltip: {
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        const productCount = dataPointIndex === 0 ? outgoingProducts.length : (remainingProducts.length + incomingProducts.length);
        const productList = dataPointIndex === 0 ? outgoingProducts : [...remainingProducts, ...incomingProducts];
        const productNames = productList.slice(0, 5).map(p => p.name).join(', ');
        const moreText = productList.length > 5 ? ` and ${productList.length - 5} more...` : '';

        return `
          <div class="apexcharts-tooltip-title">${w.config.labels[seriesIndex]}</div>
          <div class="apexcharts-tooltip-series-group">
            <div class="apexcharts-tooltip-text">
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Total Stock:</span>
                <span class="apexcharts-tooltip-text-value">${series[seriesIndex]} units</span>
              </div>
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Products:</span>
                <span class="apexcharts-tooltip-text-value">${productCount} items</span>
              </div>
              <div class="apexcharts-tooltip-y-group">
                <span class="apexcharts-tooltip-text-label">Includes:</span>
                <span class="apexcharts-tooltip-text-value">${productNames}${moreText}</span>
              </div>
            </div>
          </div>
        `;
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '45%'
        }
      }
    }
  };

  return (
    <Card p={{ base: 4, md: 6 }}>
      <Flex justify="space-between" align="center" mb={6} flexWrap="wrap" gap={3}>
        <Text fontSize="lg" fontWeight="bold" color="#1e1b3a">Product Stock Analysis</Text>
        <Button
          size="sm"
          variant="primary"
          onClick={handleRefresh}
          isLoading={isRefreshing}
          leftIcon={<FaBoxOpen />}
        >
          Refresh Data
        </Button>
      </Flex>

      {/* Charts Section */}
      <Grid templateColumns={{ base: "1fr", lg: "1fr 1fr" }} gap={8} mb={8}>
        {/* Incoming Products Chart */}
        <Box minW={0}>
          <ReactApexChart
            options={incomingChartOptions}
            series={incomingSeries}
            type="pie"
            height={320}
          />
        </Box>

        {/* Outgoing Products Chart */}
        <Box minW={0}>
          <ReactApexChart
            options={outgoingChartOptions}
            series={outgoingSeries}
            type="pie"
            height={320}
          />
        </Box>
      </Grid>

      {/* Summary Statistics */}
      <Grid templateColumns={{ base: "1fr", sm: "1fr 1fr", xl: "repeat(4, 1fr)" }} gap={4} mb={2}>
        <Card p={4}>
          <Text fontSize="sm" color="#6b6890" mb={2}>Total Products</Text>
          <Text fontSize="2xl" fontWeight="bold" color="#7c3aed">{products?.length || 0}</Text>
        </Card>

        <Card p={4}>
          <Text fontSize="sm" color="#6b6890" mb={2}>Incoming Products</Text>
          <Text fontSize="2xl" fontWeight="bold" color="#7c3aed">
            {incomingProducts.length}
          </Text>
          <Text fontSize="xs" color="#6b6890" mt={1}>
            {incomingProducts.reduce((sum, product) => sum + (product.stock || 0), 0)} units
          </Text>
        </Card>

        <Card p={4}>
          <Text fontSize="sm" color="#6b6890" mb={2}>Outgoing Products</Text>
          <Text fontSize="2xl" fontWeight="bold" color="#d97706">
            {outgoingProducts.length}
          </Text>
          <Text fontSize="xs" color="#6b6890" mt={1}>
            {outgoingProducts.reduce((sum, product) => sum + (product.stock || 0), 0)} units
          </Text>
        </Card>

        <Card p={4}>
          <Text fontSize="sm" color="#6b6890" mb={2}>Out of Stock</Text>
          <Text fontSize="2xl" fontWeight="bold" color="#dc2626">
            {zeroStockProducts.length}
          </Text>
        </Card>
      </Grid>
    </Card>
  );
};

// Edit Admin Modal Component
const EditAdminModal = ({ isOpen, onClose, admin, onSave }) => {
  const [editData, setEditData] = useState(admin || {});
  const toast = useAppToast();

  useEffect(() => {
    setEditData(admin || {});
  }, [admin]);

  const handleChange = (e) => {
    setEditData({ ...editData, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    if (!editData.name || !editData.email) {
      toast({ title: "Error", description: "Name and email are required", status: "error" });
      return;
    }
    onSave(editData);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Edit Admin</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={4}>
            <FormControl isRequired>
              <FormLabel>Name</FormLabel>
              <Input
                name="name"
                value={getSafeString(editData.name, '')}
                onChange={handleChange}
                placeholder="Enter admin name"
              />
            </FormControl>
            <FormControl isRequired>
              <FormLabel>Email</FormLabel>
              <Input
                name="email"
                type="email"
                value={getSafeString(editData.email, '')}
                onChange={handleChange}
                placeholder="Enter admin email"
              />
            </FormControl>
            <FormControl>
              <FormLabel>Role</FormLabel>
              <Input
                name="role"
                value={getSafeString(editData.role, '')}
                onChange={handleChange}
                placeholder="Enter admin role"
              />
            </FormControl>
          </VStack>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            Save Changes
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};


export default function AdminProfile() {
  const toast = useAppToast();
  const navigate = useNavigate();
  const cardBg = useColorModeValue("white", "navy.800");
  const [adminData, setAdminData] = useState(getInitialAdminData());
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [currentView, setCurrentView] = useState("users");
  const [isEditingProfile, setIsEditingProfile] = useState(false);



  const [currentPage, setCurrentPage] = useState(1);
  const adminsPerPage = 5;
  const productsPerPage = 5;
  const usersPerPage = 5;

  // Get current user role
  const currentUserRole = adminData.role?.toLowerCase();

  // Check if current user is super admin
  const isSuperAdmin = currentUserRole === 'super admin' || currentUserRole === 'superadmin';

  const fetchAllAdmins = async () => {
    setDataLoading(true);
    try {
      const allAdmins = await getAllAdmins();
      const adminsArray = Array.isArray(allAdmins) ? allAdmins : (allAdmins.admins || []);

      const safeAdmins = adminsArray.map(admin => ({
        ...admin,
        name: getSafeString(admin.name),
        email: getSafeString(admin.email),
        role: getSafeString(admin.role),
        avatar: getSafeImage(admin.avatar || admin.profileImage || admin.image),
        createdAt: admin.createdAt || admin.created_date || new Date()
      }));

      setAdminData(prev => ({ ...prev, createdAdmins: safeAdmins }));
    } catch (err) {
      console.error("Error fetching admins:", err);
      toast({ title: "Error", description: "Failed to fetch admins", status: "error" });
    } finally {
      setDataLoading(false);
    }
  };

  const fetchAllUsers = async () => {
    setDataLoading(true);
    try {
      const allUsers = await getAllUsers();
      const usersArray = Array.isArray(allUsers) ? allUsers : (allUsers.users || allUsers.data || []);

      const safeUsers = usersArray.map(user => ({
        ...user,
        name: getSafeString(user.name || user.username),
        email: getSafeString(user.email),
        role: getSafeString(user.role) || 'user',
        avatar: getSafeImage(user.avatar || user.profileImage || user.image),
        status: getSafeString(user.status) || 'active',
        createdAt: user.createdAt || user.created_date || user.registeredAt || new Date()
      }));

      setAdminData(prev => ({ ...prev, allUsers: safeUsers }));
    } catch (err) {
      console.error("Error fetching users:", err);
      toast({ title: "Error", description: "Failed to fetch users", status: "error" });
    } finally {
      setDataLoading(false);
    }
  };

  const fetchAdminProducts = async () => {
    setDataLoading(true);
    try {
      const response = await getAllProducts();
      console.log("🔄 Fetching products... Raw response:", response);

      let products = [];
      if (Array.isArray(response)) {
        products = response;
      } else if (response && Array.isArray(response.products)) {
        products = response.products;
      } else if (response && Array.isArray(response.data)) {
        products = response.data;
      } else {
        const maybeArray = Object.values(response || {}).find((v) => Array.isArray(v));
        if (Array.isArray(maybeArray)) {
          products = maybeArray;
        }
      }

      console.log("📊 Processed products count:", products.length);

      const processedProducts = products.map(product => {
        const stock = product.variants?.[0]?.stock || product.stock || product.quantity || 0;
        console.log(`Product: ${product.name}, Stock: ${stock}`);

        return {
          id: product._id || product.id,
          name: getSafeString(product.name || product.title),
          category: getSafeCategory(product.category),
          price: product.variants?.[0]?.price || product.price || product.cost || 0,
          stock: stock,
          status: getSafeString(product.status) || (product.isActive !== false ? 'Active' : 'Inactive'),
          createdAt: product.createdAt || product.dateAdded || new Date(),
          description: getSafeString(product.description),
          image: getSafeImage(product.image || product.imageUrl || product.thumbnail)
        };
      });

      console.log("✅ Final processed products:", processedProducts);

      setAdminData(prev => ({ ...prev, adminProducts: processedProducts }));

      toast({
        title: "Data Updated",
        description: `Loaded ${processedProducts.length} products`,
        status: "success",
        duration: 2000
      });
    } catch (err) {
      console.error("❌ Error fetching products:", err);
      toast({
        title: "Error",
        description: "Failed to fetch products",
        status: "error"
      });
    } finally {
      setDataLoading(false);
    }
  };

  // Enhanced useEffect to handle product updates
  useEffect(() => {
    console.log(`🔄 Current view changed to: ${currentView}`);
    if (currentView === "users") {
      if (isSuperAdmin) {
        fetchAllAdmins();
      } else {
        fetchAllUsers();
      }
    } else if (currentView === "products" || currentView === "analytics") {
      fetchAdminProducts();
    }
  }, [currentView, isSuperAdmin]);

  // Add this function to force refresh products
  const refreshProductsData = async () => {
    await fetchAdminProducts();
  };

  const handleActionClick = async (action) => {
    console.log(`🖱️ Action clicked: ${action.label}`);
    if (action.label === "Manage Products") {
      setCurrentView("products");
      await fetchAdminProducts();
      setCurrentPage(1);
    } else if (action.label === "Manage Users") {
      setCurrentView("users");
      if (isSuperAdmin) {
        await fetchAllAdmins();
      } else {
        await fetchAllUsers();
      }
      setCurrentPage(1);
    } else if (action.label === "Product Stock Overview") {
      setCurrentView("analytics");
      await fetchAdminProducts();
    } else {
      setCurrentView("dashboard");
    }
  };

  const handleLogout = () => {
    removeAuthStorage();
    toast({ title: "Logged Out", status: "info", duration: 2000 });
    navigate("/auth/signin");
  };

  const handleSaveProfile = (updatedData) => {
    setAdminData(updatedData);
    setIsEditingProfile(false);
    toast({ title: "Profile updated", status: "success", duration: 2000 });
  };

  const handleCancelEdit = () => {
    setIsEditingProfile(false);
  };

  // Edit Admin functions
  const handleEditAdmin = (admin) => {
    setSelectedAdmin(admin);
    onEditAdminOpen();
  };

  const handleSaveAdmin = (updatedAdmin) => {
    const updatedAdmins = adminData.createdAdmins.map(admin =>
      admin._id === updatedAdmin._id ? { ...admin, ...updatedAdmin } : admin
    );

    setAdminData(prev => ({ ...prev, createdAdmins: updatedAdmins }));

    toast({
      title: "Admin Updated",
      description: `${updatedAdmin.name} has been updated successfully`,
      status: "success",
      duration: 3000
    });
  };

  // Pagination calculations
  const indexOfLastAdmin = currentPage * adminsPerPage;
  const currentAdmins = adminData.createdAdmins.slice(indexOfLastAdmin - adminsPerPage, indexOfLastAdmin);
  const totalAdminPages = Math.ceil(adminData.createdAdmins.length / adminsPerPage);

  const indexOfLastUser = currentPage * usersPerPage;
  const currentUsers = adminData.allUsers.slice(indexOfLastUser - usersPerPage, indexOfLastUser);
  const totalUserPages = Math.ceil(adminData.allUsers.length / usersPerPage);

  const indexOfLastProduct = currentPage * productsPerPage;
  const currentProducts = adminData.adminProducts.slice(indexOfLastProduct - productsPerPage, indexOfLastProduct);
  const totalProductPages = Math.ceil(adminData.adminProducts.length / productsPerPage);

  return (
    <Flex direction={{ base: "column", lg: "row" }} gap="20px" minW={0}>
      {/* Left Panel - Glass Profile Card */}
      <Card
        w={{ base: "100%", lg: "280px" }}
        flexShrink={0}
        p={5}
        position={{ base: "static", lg: "sticky" }}
        top="96px"
        alignSelf="flex-start"
      >
        <Flex direction="column" align="center">
          <Avatar
            size="xl"
            mb={3}
            name={adminData.name}
            bg="linear-gradient(135deg, #7c3aed, #a855f7)"
            color="white"
            boxShadow="0 0 0 3px #ffffff, 0 0 0 6px rgba(124, 58, 237, 0.25)"
          />

          <VStack spacing={2} align="center" w="100%">
            <Text fontSize="lg" fontWeight="bold" color="#1e1b3a">{adminData.name}</Text>
            <Badge bg="#f5f0ff" color="#5b21b6" fontSize="xs" px={3} py={1}>
              {adminData.role}
            </Badge>
            <Text fontSize="sm" color="#6b6890" mb={2}>{adminData.email}</Text>

            <Divider borderColor="rgba(124, 58, 237, 0.12)" my={3} />

            <VStack spacing={2} align="stretch" w="100%" mb={2}>
              {adminData.actions.map((action, idx) => {
                const isSelected =
                  (currentView === "users" && action.label === "Manage Users") ||
                  (currentView === "products" && action.label === "Manage Products") ||
                  (currentView === "analytics" && action.label === "Product Stock Overview");
                return (
                  <Button
                    key={idx}
                    variant={isSelected ? "primary" : "ghost"}
                    w="100%"
                    h="42px"
                    justifyContent="start"
                    borderRadius="12px"
                    leftIcon={
                      action.icon === "users" ? <FaUsers /> :
                        action.icon === "box" ? <FaBoxOpen /> :
                          <FaChartPie />
                    }
                    onClick={() => handleActionClick(action)}
                  >
                    {action.label}
                  </Button>
                );
              })}
            </VStack>
          </VStack>
        </Flex>
      </Card>

      {/* Right Panel */}
      <Grid templateColumns="1fr" gap={4} flex="1" minW={0}>
        {isEditingProfile && (
          <ProfileEditComponent
            adminData={adminData}
            onSave={handleSaveProfile}
            onCancel={handleCancelEdit}
          />
        )}

        {!isEditingProfile && (
          <>
            {currentView === "dashboard" && (
              <Card p={6}>
                <Text fontSize="lg" fontWeight="bold" color="#1e1b3a">Welcome, {adminData.name}!</Text>
                <Text mt={2} color="#6b6890">
                  Use the navigation menu to manage {isSuperAdmin ? 'admins' : 'users'}, products, or view stock analytics.
                </Text>
              </Card>
            )}

            {currentView === "users" && (
              <Card p={{ base: 3, md: 5 }} w="100%" overflowX="auto">
                <Text
                  fontSize={{ base: "md", md: "lg" }}
                  fontWeight="bold"
                  color="#1e1b3a"
                  mb={4}
                >
                  {isSuperAdmin ? "All Admins" : "All Users"}
                </Text>

                {dataLoading ? (
                  <Flex justify="center" py={8}>
                    <Spinner size="lg" color="#7c3aed" />
                  </Flex>
                ) : (
                  <>
                    <Box overflowX="auto">
                      <Table variant="simple" size="sm" minW="560px">
                        <Thead>
                          <Tr>
                            <Th>Avatar</Th>
                            <Th>Name</Th>
                            <Th>Email</Th>
                            <Th>Role</Th>
                            <Th>Status</Th>
                            <Th>Created</Th>
                          </Tr>
                        </Thead>

                        <Tbody>
                          {(isSuperAdmin ? currentAdmins : currentUsers).length > 0 ? (
                            (isSuperAdmin ? currentAdmins : currentUsers).map((person, i) => {
                              const displayName = person?.name ?
                                getSafeString(person.name) :
                                (person?.firstName || person?.lastName) ?
                                  getSafeString((person.firstName || "") + " " + (person.lastName || "")).trim() :
                                  "N/A";

                              return (
                                <Tr key={person._id || i}>
                                  <Td>
                                    <Avatar
                                      size="sm"
                                      name={displayName}
                                      bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                                      color="white"
                                    />
                                  </Td>
                                  <Td fontWeight="600" color="#1e1b3a">
                                    {displayName}
                                  </Td>
                                  <Td color="#6b6890">
                                    {getSafeString(person.email)}
                                  </Td>
                                  <Td>
                                    <Badge colorScheme={getRoleColor(getSafeString(person.role))}>
                                      {getSafeString(person.role)}
                                    </Badge>
                                  </Td>
                                  <Td>
                                    <Badge colorScheme={getStatusColor(person.status)}>
                                      {getSafeString(person.status) || "Active"}
                                    </Badge>
                                  </Td>
                                  <Td color="#6b6890">
                                    {person.createdAt
                                      ? new Date(person.createdAt).toLocaleDateString()
                                      : "N/A"}
                                  </Td>
                                </Tr>
                              );
                            })
                          ) : (
                            <Tr>
                              <Td colSpan={6} textAlign="center" py={8}>
                                <Text color="#6b6890">
                                  No {isSuperAdmin ? "admins" : "users"} found
                                </Text>
                              </Td>
                            </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>

                    {/* Pagination */}
                    {(isSuperAdmin ? adminData.createdAdmins.length : adminData.allUsers.length) >
                      (isSuperAdmin ? adminsPerPage : usersPerPage) && (
                        <Flex
                          justifyContent="space-between"
                          alignItems="center"
                          mt={4}
                          px={2}
                          gap={2}
                          flexWrap="wrap"
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                            isDisabled={currentPage === 1}
                          >
                            Previous
                          </Button>

                          <Text fontSize="sm" color="#6b6890" fontWeight="600">
                            Page {currentPage} of{" "}
                            {isSuperAdmin ? totalAdminPages : totalUserPages}
                          </Text>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setCurrentPage(p =>
                                Math.min(
                                  p + 1,
                                  isSuperAdmin ? totalAdminPages : totalUserPages
                                )
                              )
                            }
                            isDisabled={
                              currentPage ===
                              (isSuperAdmin ? totalAdminPages : totalUserPages)
                            }
                          >
                            Next
                          </Button>
                        </Flex>
                      )}
                  </>
                )}
              </Card>
            )}

            {currentView === "products" && (
              <Card p={{ base: 3, md: 5 }} w="100%" overflowX="auto">
                <Flex
                  justify="space-between"
                  align="center"
                  mb={4}
                  flexWrap="wrap"
                  gap={2}
                >
                  <Text fontSize={{ base: "md", md: "lg" }} fontWeight="bold" color="#1e1b3a">
                    Your Products
                  </Text>

                  <Badge colorScheme="green" fontSize="xs" px={3} py={1}>
                    Total: {adminData.adminProducts.length}
                  </Badge>
                </Flex>

                {dataLoading ? (
                  <Flex justify="center" py={8}>
                    <Spinner size="lg" color="#7c3aed" />
                  </Flex>
                ) : (
                  <>
                    <Box overflowX="auto">
                      <Table variant="simple" size="sm" minW="560px">
                        <Thead>
                          <Tr>
                            <Th>Name</Th>
                            <Th>Category</Th>
                            <Th>Price</Th>
                            <Th>Stock</Th>
                            <Th>Status</Th>
                            <Th>Created</Th>
                          </Tr>
                        </Thead>

                        <Tbody>
                          {currentProducts.length > 0 ? (
                            currentProducts.map((product, i) => (
                              <Tr key={i}>
                                <Td fontWeight="600" color="#1e1b3a">
                                  {getSafeString(product.name)}
                                </Td>
                                <Td>
                                  <Badge colorScheme="purple" variant="subtle">
                                    {getSafeString(product.category)}
                                  </Badge>
                                </Td>
                                <Td fontWeight="600">₹{product.price ?? "-"}</Td>
                                <Td>
                                  <Badge colorScheme={product.stock > 0 ? "green" : "red"}>
                                    {product.stock ?? 0} in stock
                                  </Badge>
                                </Td>
                                <Td>
                                  <Badge colorScheme={getStatusColor(product.status)}>
                                    {getSafeString(product.status)}
                                  </Badge>
                                </Td>
                                <Td color="#6b6890">
                                  {product.createdAt
                                    ? new Date(product.createdAt).toLocaleDateString()
                                    : "N/A"}
                                </Td>
                              </Tr>
                            ))
                          ) : (
                            <Tr>
                              <Td colSpan={6} textAlign="center" py={8}>
                                <Text color="#6b6890">No products added yet</Text>
                              </Td>
                            </Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>

                    {adminData.adminProducts.length > productsPerPage && (
                      <Flex
                        justifyContent="space-between"
                        alignItems="center"
                        mt={4}
                        px={2}
                        gap={2}
                        flexWrap="wrap"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                          isDisabled={currentPage === 1}
                        >
                          Previous
                        </Button>

                        <Text fontSize="sm" color="#6b6890" fontWeight="600">
                          Page {currentPage} of {totalProductPages}
                        </Text>

                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setCurrentPage(p => Math.min(p + 1, totalProductPages))
                          }
                          isDisabled={currentPage === totalProductPages}
                        >
                          Next
                        </Button>
                      </Flex>
                    )}
                  </>
                )}
              </Card>
            )}

            {currentView === "analytics" && (
              <StockAnalysisComponent
                products={adminData.adminProducts}
                refreshProducts={refreshProductsData}
              />
            )}
          </>
        )}
      </Grid>
    </Flex>
  );
}