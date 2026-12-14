import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Flex,
  Grid,
  Text,
  Heading,
  Stat,
  StatLabel,
  StatNumber,
  SimpleGrid,
  Badge,
  VStack,
  HStack,
  Spinner,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Image,
  Divider,
  useBreakpointValue,
} from '@chakra-ui/react';
import { FiShoppingCart, FiMapPin, FiPackage, FiRefreshCw, FiEye } from 'react-icons/fi';
import { MdCurrencyRupee } from 'react-icons/md';
import ReactApexChart from 'react-apexcharts';

// Import your order data function
import {
  getAllCategories,
  getAllOrders,
  getDashboardSummary,
  getDashboardProducts,
  getDashboardCategories,
} from '../utils/axiosInstance';

// Import your custom Card components
import Card from "components/Card/Card.js";
import CardBody from "components/Card/CardBody.js";

// Helper function to match city names to districts
const matchDistrictFromCity = (cityName) => {
  if (!cityName) return 'Other Districts';

  const cityLower = cityName.toLowerCase();

  const cityToDistrictMap = {
    "chennai": "Chennai",
    "madras": "Chennai",
    "coimbatore": "Coimbatore",
    "covai": "Coimbatore",
    "madurai": "Madurai",
    "salem": "Salem",
    "tiruchirappalli": "Tiruchirappalli",
    "trichy": "Tiruchirappalli",
    "tiruchi": "Tiruchirappalli",
    "tiruppur": "Tiruppur",
    "tirupur": "Tiruppur",
    "erode": "Erode",
    "vellore": "Vellore",
    "thoothukudi": "Thoothukudi",
    "tuticorin": "Thoothukudi",
    "tirunelveli": "Tirunelveli",
    "dindigul": "Dindigul",
    "thanjavur": "Thanjavur",
    "tanjore": "Thanjavur",
    "kanchipuram": "Kanchipuram",
    "kanchi": "Kanchipuram",
    "cuddalore": "Cuddalore",
    "virudhunagar": "Virudhunagar",
    "kanyakumari": "Kanyakumari",
    "nagercoil": "Kanyakumari"
  };

  return cityToDistrictMap[cityLower] || 'Other Districts';
};

// Enhanced function to extract district from address
const extractDistrictFromAddress = (order) => {
  if (order.city) {
    const cityDistrict = matchDistrictFromCity(order.city);
    if (cityDistrict !== 'Other Districts') {
      return cityDistrict;
    }
  }

  if (order.district) {
    const directDistrict = matchDistrictFromCity(order.district);
    if (directDistrict !== 'Other Districts') {
      return directDistrict;
    }
  }

  let addressText = '';

  if (order.address && typeof order.address === 'object') {
    addressText = order.address.street ||
      order.address.addressLine1 ||
      order.address.fullAddress ||
      order.address.city ||
      JSON.stringify(order.address);
  }
  else if (order.shippingAddress && typeof order.shippingAddress === 'object') {
    addressText = order.shippingAddress.street ||
      order.shippingAddress.addressLine1 ||
      order.shippingAddress.fullAddress ||
      order.shippingAddress.city ||
      JSON.stringify(order.shippingAddress);
  }
  else if (typeof order.address === 'string') {
    addressText = order.address;
  }
  else if (typeof order.shippingAddress === 'string') {
    addressText = order.shippingAddress;
  }

  if (!addressText) {
    return 'Unknown';
  }

  const addressLower = addressText.toLowerCase();

  const districtKeywords = {
    "Chennai": ["chennai", "madras"],
    "Coimbatore": ["coimbatore", "covai"],
    "Madurai": ["madurai"],
    "Salem": ["salem"],
    "Tiruchirappalli": ["tiruchirappalli", "trichy", "tiruchi"],
    "Tiruppur": ["tiruppur", "tirupur"],
    "Erode": ["erode"],
    "Vellore": ["vellore"],
    "Thoothukudi": ["thoothukudi", "tuticorin"],
    "Tirunelveli": ["tirunelveli"],
    "Dindigul": ["dindigul"],
    "Thanjavur": ["thanjavur", "tanjore"],
    "Kanchipuram": ["kanchipuram", "kanchi"],
    "Cuddalore": ["cuddalore"],
    "Virudhunagar": ["virudhunagar"],
    "Kanyakumari": ["kanyakumari", "nagercoil"]
  };

  for (const [district, keywords] of Object.entries(districtKeywords)) {
    if (keywords.some(keyword => addressLower.includes(keyword))) {
      return district;
    }
  }

  return 'Other Districts';
};

// Enhanced function to extract category and product information with category mapping
const extractProductInfo = (item, categoriesMap = {}) => {
  console.log("Processing item:", item);

  // Try different possible category paths
  let categoryId = null;
  let categoryName = 'uncategorized';
  let productName = 'Unknown Product';

  // Check for category in different possible locations
  if (item.category) {
    categoryId = item.category;
  } else if (item.productId?.category) {
    categoryId = item.productId.category;
  } else if (item.product?.category) {
    categoryId = item.product.category;
  } else if (item.productDetails?.category) {
    categoryId = item.productDetails.category;
  }

  // Check for product name in different possible locations
  if (item.name) {
    productName = item.name;
  } else if (item.productId?.name) {
    productName = item.productId.name;
  } else if (item.product?.name) {
    productName = item.product.name;
  } else if (item.productDetails?.name) {
    productName = item.productDetails.name;
  } else if (item.title) {
    productName = item.title;
  }

  // Map category ID to category name
  if (categoryId && categoriesMap[categoryId]) {
    categoryName = categoriesMap[categoryId];
  } else if (categoryId) {
    // If category ID exists but not in map, use the ID as fallback
    categoryName = typeof categoryId === 'string' ? categoryId : 'uncategorized';
  }

  // Clean up category name
  categoryName = categoryName.toLowerCase().trim();
  if (categoryName === '' || categoryName === 'undefined' || categoryName === 'null') {
    categoryName = 'uncategorized';
  }

  const finalCategoryName = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);

  console.log("Extracted - Category ID:", categoryId, "Category Name:", finalCategoryName, "Product:", productName);

  return {
    categoryId: categoryId,
    category: finalCategoryName,
    productName: productName,
    price: item.price || item.unitPrice || 0,
    quantity: item.quantity || item.qty || 1
  };
};

// Process orders data for categories and districts
const processOrdersData = (orders, categories = []) => {
  if (!orders || !Array.isArray(orders)) {
    return {
      totalOrders: 0,
      totalRevenue: 0,
      districts: [],
      topDistricts: [],
      recentOrders: [],
      categories: {},
      categoryStats: {
        labels: [],
        series: [],
        totalAmount: 0,
        colors: [],
        details: []
      },
      productStats: {
        labels: [],
        series: [],
        totalAmount: 0,
        colors: [],
        details: []
      },
      lineChartData: {
        series: [],
        categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      }
    };
  }

  // Create categories map for ID to name mapping
  const categoriesMap = {};
  categories.forEach(cat => {
    if (cat._id) categoriesMap[cat._id] = cat.name || 'Unknown Category';
    if (cat.id) categoriesMap[cat.id] = cat.name || 'Unknown Category';
  });

  console.log("Categories map:", categoriesMap);

  const districtOrders = {};
  const categoryData = {};
  const productData = {};
  const monthlyProductSales = {};
  let totalOrders = 0;
  let totalRevenue = 0;
  const recentOrders = [];

  // Generate dynamic colors
  const generateColors = (count) => {
    const baseColors = [
      '#DC2626', '#EA580C', '#D97706', '#CA8A04', '#65A30D',
      '#059669', '#0891B2', '#7C3AED', '#DB2777', '#475569',
      '#DC2626', '#EA580C', '#D97706', '#CA8A04', '#65A30D',
      '#059669', '#0891B2', '#7C3AED', '#DB2777', '#475569'
    ];
    return baseColors.slice(0, count);
  };

  console.log("Total orders to process:", orders.length);

  orders.forEach((order, orderIndex) => {
    console.log(`Processing order ${orderIndex + 1}:`, order);

    if (order.status && (order.status.toLowerCase() === 'confirmed' ||
      order.status.toLowerCase() === 'completed' ||
      order.status.toLowerCase() === 'delivered' ||
      order.status.toLowerCase() === 'pending')) {
      totalOrders++;
      const orderAmount = order.totalAmount || order.price || order.total_amount || 0;
      totalRevenue += orderAmount;

      // Process district data
      const district = extractDistrictFromAddress(order);
      if (!districtOrders[district]) {
        districtOrders[district] = 0;
      }
      districtOrders[district]++;

      let hasItems = false;

      // Process category and product data from order items
      const processItemArray = (items, source) => {
        if (!items || !Array.isArray(items)) return;

        console.log(`Found ${items.length} items in ${source}:`, items);

        items.forEach((item, itemIndex) => {
          hasItems = true;
          const { categoryId, category, productName, price, quantity } = extractProductInfo(item, categoriesMap);
          const itemAmount = price * quantity;

          console.log(`Item ${itemIndex + 1}:`, { categoryId, category, productName, price, quantity, itemAmount });

          // Category data - now using category name instead of ID
          if (!categoryData[category]) {
            categoryData[category] = {
              count: 0,
              amount: 0,
              items: []
            };
          }
          categoryData[category].count += quantity;
          categoryData[category].amount += itemAmount;
          categoryData[category].items.push({
            name: productName,
            quantity: quantity,
            price: price,
            amount: itemAmount
          });

          // Product data
          const productKey = `${productName} - ${category}`;
          if (!productData[productKey]) {
            productData[productKey] = {
              name: productName,
              category: category,
              count: 0,
              amount: 0,
              items: []
            };
          }
          productData[productKey].count += quantity;
          productData[productKey].amount += itemAmount;
          productData[productKey].items.push({
            name: productName,
            quantity: quantity,
            price: price,
            amount: itemAmount
          });

          // Monthly sales data for line chart
          const orderDate = order.createdAt || order.orderDate || order.date || new Date();
          const month = new Date(orderDate).getMonth(); // 0-11 for Jan-Dec

          if (!monthlyProductSales[productName]) {
            monthlyProductSales[productName] = Array(12).fill(0);
          }
          monthlyProductSales[productName][month] += itemAmount;
        });
      };

      // Try different possible item array names
      processItemArray(order.items, 'items');
      processItemArray(order.orderItems, 'orderItems');
      processItemArray(order.products, 'products');
      processItemArray(order.orderProducts, 'orderProducts');

      // If no items found, try to find any array that might contain items
      if (!hasItems) {
        console.log("No standard item arrays found, searching for any array...");
        Object.keys(order).forEach(key => {
          if (Array.isArray(order[key]) && order[key].length > 0) {
            const firstItem = order[key][0];
            // Check if this looks like an item (has price, quantity, or name)
            if (firstItem && (firstItem.price !== undefined || firstItem.quantity !== undefined || firstItem.name)) {
              console.log(`Found potential items array in key: ${key}`, order[key]);
              processItemArray(order[key], key);
            }
          }
        });
      }

      // If still no items, create a generic entry from order data
      if (!hasItems) {
        console.log("No items found, creating generic entry from order data");
        const orderCategoryId = order.category;
        let categoryName = 'general';

        // Map order category ID to name
        if (orderCategoryId && categoriesMap[orderCategoryId]) {
          categoryName = categoriesMap[orderCategoryId];
        } else if (orderCategoryId) {
          categoryName = typeof orderCategoryId === 'string' ? orderCategoryId : 'general';
        }

        categoryName = categoryName.charAt(0).toUpperCase() + categoryName.slice(1);
        const productName = order.productName || 'Order Item';

        if (!categoryData[categoryName]) {
          categoryData[categoryName] = {
            count: 0,
            amount: 0,
            items: []
          };
        }
        categoryData[categoryName].count += 1;
        categoryData[categoryName].amount += orderAmount;
        categoryData[categoryName].items.push({
          name: productName,
          quantity: 1,
          price: orderAmount,
          amount: orderAmount
        });

        // Product data for order-level items
        const productKey = `${productName} - ${categoryName}`;
        if (!productData[productKey]) {
          productData[productKey] = {
            name: productName,
            category: categoryName,
            count: 0,
            amount: 0,
            items: []
          };
        }
        productData[productKey].count += 1;
        productData[productKey].amount += orderAmount;
        productData[productKey].items.push({
          name: productName,
          quantity: 1,
          price: orderAmount,
          amount: orderAmount
        });

        // Monthly sales data for line chart
        const orderDate = order.createdAt || order.orderDate || order.date || new Date();
        const month = new Date(orderDate).getMonth();

        if (!monthlyProductSales[productName]) {
          monthlyProductSales[productName] = Array(12).fill(0);
        }
        monthlyProductSales[productName][month] += orderAmount;
      }

      // Process recent orders
      let displayAddress = 'No address provided';
      if (order.address) {
        if (typeof order.address === 'object') {
          displayAddress = order.address.street ||
            order.address.addressLine1 ||
            order.address.fullAddress ||
            `${order.address.city || ''} ${order.address.state || ''} ${order.address.pincode || ''}`.trim() ||
            'Address object';
        } else {
          displayAddress = order.address;
        }
      } else if (order.shippingAddress) {
        if (typeof order.shippingAddress === 'object') {
          displayAddress = order.shippingAddress.street ||
            order.shippingAddress.addressLine1 ||
            order.shippingAddress.fullAddress ||
            `${order.shippingAddress.city || ''} ${order.shippingAddress.state || ''} ${order.shippingAddress.pincode || ''}`.trim() ||
            'Shipping address object';
        } else {
          displayAddress = order.shippingAddress;
        }
      }

      recentOrders.push({
        id: order.id || order._id || Math.random().toString(36).substr(2, 9),
        address: displayAddress,
        amount: orderAmount,
        status: order.status,
        district: district,
        rawOrder: order,
      });
    }
  });

  console.log("Processed category data:", categoryData);
  console.log("Processed product data:", productData);
  console.log("Monthly product sales:", monthlyProductSales);

  // Process districts data
  const districts = Object.keys(districtOrders)
    .filter(district => !['Unknown', 'Other Districts'].includes(district))
    .map(district => {
      const ordersCount = districtOrders[district];
      const percentage = totalOrders > 0 ? (ordersCount / totalOrders) * 100 : 0;

      return {
        name: district,
        orders: ordersCount,
        percentage: parseFloat(percentage.toFixed(1))
      };
    })
    .sort((a, b) => b.orders - a.orders);

  const topDistricts = districts.slice(0, 4);

  // Process category data for chart - now using category names
  const categoryArray = Object.entries(categoryData)
    .map(([categoryName, data]) => ({
      name: categoryName,
      value: data.amount,
      count: data.count,
      items: data.items,
      color: ''
    }))
    .sort((a, b) => b.value - a.value);

  const categoryColors = generateColors(categoryArray.length);
  categoryArray.forEach((category, index) => {
    category.color = categoryColors[index] || '#6B7280';
  });

  const categoryStats = {
    labels: categoryArray.map(cat => cat.name),
    series: categoryArray.map(cat => parseFloat(cat.value.toFixed(2))),
    totalAmount: categoryArray.reduce((sum, cat) => sum + cat.value, 0),
    colors: categoryArray.map(cat => cat.color),
    details: categoryArray
  };

  // Process product data for chart
  const productArray = Object.entries(productData)
    .map(([productKey, data]) => ({
      name: data.name,
      category: data.category,
      value: data.amount,
      count: data.count,
      items: data.items,
      color: ''
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10); // Show top 10 products

  const productColors = generateColors(productArray.length);
  productArray.forEach((product, index) => {
    product.color = productColors[index] || '#6B7280';
  });

  const productStats = {
    labels: productArray.map(prod => prod.name),
    series: productArray.map(prod => parseFloat(prod.value.toFixed(2))),
    totalAmount: productArray.reduce((sum, prod) => sum + prod.value, 0),
    colors: productArray.map(prod => prod.color),
    details: productArray
  };

  // Process line chart data
  const topProductsForLineChart = Object.entries(monthlyProductSales)
    .map(([productName, monthlyData]) => ({
      name: productName,
      data: monthlyData.map(amount => parseFloat(amount.toFixed(2)))
    }))
    .sort((a, b) => {
      const totalA = a.data.reduce((sum, val) => sum + val, 0);
      const totalB = b.data.reduce((sum, val) => sum + val, 0);
      return totalB - totalA;
    })
    .slice(0, 5); // Top 5 products for line chart

  const lineChartData = {
    series: topProductsForLineChart,
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  };

  console.log("Final category stats:", categoryStats);
  console.log("Final product stats:", productStats);
  console.log("Line chart data:", lineChartData);

  return {
    totalOrders,
    totalRevenue,
    districts,
    topDistricts,
    recentOrders: recentOrders.slice(0, 5),
    categories: categoryData,
    categoryStats,
    productStats,
    lineChartData
  };
};

const PURPLE_CHART_PALETTE = [
  '#6d28d9',
  '#7c3aed',
  '#8b5cf6',
  '#a855f7',
  '#c084fc',
  '#d8b4fe',
];

// Modern 3D City Map Component (simplified for brevity)
const ModernCityMap = ({ districts, onDistrictHover, hoveredDistrict, loading }) => {
  if (loading) {
    return (
      <Flex justify="center" align="center" height="100%" bg="rgba(245, 240, 255, 0.5)" borderRadius="16px">
        <VStack spacing={3}>
          <Spinner size="lg" color="#7c3aed" />
          <Text color="#6b6890" fontSize="sm">Loading city data...</Text>
        </VStack>
      </Flex>
    );
  }

  return (
    <Box position="relative" width="100%" minH="240px">
      <Flex justify="center" align="center" minH="240px" p={4} bg="rgba(245, 240, 255, 0.45)" borderRadius="16px">
        <VStack spacing={4} w="100%">
          <Text fontSize="md" fontWeight="700" color="#1e1b3a">
            Order Distribution Map
          </Text>
          <Text color="#6b6890" fontSize="sm" textAlign="center">
            Visualizing orders across {districts.length} districts
          </Text>
          {districts.length > 0 ? (
            <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3} w="100%">
              {districts.slice(0, 6).map((district) => (
                <Flex
                  key={district.name}
                  p={3}
                  bg="rgba(255, 255, 255, 0.8)"
                  borderRadius="12px"
                  border="1px solid rgba(124, 58, 237, 0.12)"
                  justify="space-between"
                  align="center"
                >
                  <Text fontWeight="600" color="#1e1b3a" fontSize="sm">{district.name}</Text>
                  <Badge bg="#f5f0ff" color="#5b21b6" fontSize="xs">
                    {district.orders} orders
                  </Badge>
                </Flex>
              ))}
            </SimpleGrid>
          ) : (
            <Text color="#a29fc4" fontSize="sm">No data yet</Text>
          )}
        </VStack>
      </Flex>
    </Box>
  );
};

// Extract ordered items list from either a summary row or a full order object
const extractItemsFromOrder = (orderObj) => {
  if (!orderObj) return [];
  const source = orderObj.rawOrder || orderObj;
  const candidateArrays = [
    source.orderItems,
    source.items,
    source.products,
    source.orderProducts,
    orderObj.orderItems,
    orderObj.items,
    orderObj.products,
  ];
  for (const arr of candidateArrays) {
    if (Array.isArray(arr) && arr.length > 0) return arr;
  }
  return [];
};

// Recent Orders Component
const RecentOrders = ({ orders, loading }) => {
  const accent = '#7c3aed';
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [resolvedOrder, setResolvedOrder] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const ordersCacheRef = useRef(null);

  const getStatusBadgeProps = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
      case 'completed':
        return { bg: '#dcfce7', color: '#166534' };
      case 'confirmed':
      case 'pending':
        return { bg: '#fef3c7', color: '#92400e' };
      case 'cancelled':
      case 'refunded':
        return { bg: '#fee2e2', color: '#991b1b' };
      default:
        return { bg: '#f5f0ff', color: '#5b21b6' };
    }
  };

  const truncateAddress = (address, maxLength = 35) => {
    if (!address || address.length <= maxLength) return address || 'No address';
    return address.substring(0, maxLength) + '...';
  };

  const handleViewProductDetails = async (order) => {
    setSelectedOrder(order);
    const existingItems = extractItemsFromOrder(order);
    if (existingItems.length > 0 || order.rawOrder) {
      setResolvedOrder(order.rawOrder || order);
      setModalLoading(false);
      return;
    }

    setResolvedOrder(order);
    setModalLoading(true);
    try {
      let fullOrders = ordersCacheRef.current;
      if (!Array.isArray(fullOrders)) {
        const res = await getAllOrders({ limit: 500 });
        if (Array.isArray(res)) fullOrders = res;
        else if (Array.isArray(res?.orders)) fullOrders = res.orders;
        else if (Array.isArray(res?.data)) fullOrders = res.data;
        else fullOrders = Object.values(res || {}).find((v) => Array.isArray(v)) || [];
        ordersCacheRef.current = fullOrders;
      }

      const targetId = String(order._id || order.id || '');
      const matched = fullOrders.find(
        (o) => String(o._id || o.id || '') === targetId
      );
      if (matched) {
        setResolvedOrder(matched);
      }
    } catch (err) {
      console.error('Failed to load order product details:', err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedOrder(null);
    setResolvedOrder(null);
    setModalLoading(false);
  };

  const modalOrder = resolvedOrder || selectedOrder;
  const modalItems = extractItemsFromOrder(modalOrder);
  const modalStatusStyle = getStatusBadgeProps(modalOrder?.status || selectedOrder?.status);
  const modalTotal =
    modalOrder?.total_amount ??
    modalOrder?.totalAmount ??
    modalOrder?.price ??
    selectedOrder?.amount ??
    0;

  if (loading) {
    return (
      <Flex justify="center" align="center" py={8}>
        <Spinner size="md" color={accent} />
      </Flex>
    );
  }

  return (
    <>
      <Box overflowX="auto">
        <Table variant="simple" minW="640px">
          <Thead>
            <Tr>
              <Th>Order</Th>
              <Th>Address</Th>
              <Th>District</Th>
              <Th>Amount</Th>
              <Th>Status</Th>
              <Th textAlign="right">Actions</Th>
            </Tr>
          </Thead>
          <Tbody>
            {orders.length === 0 ? (
              <Tr>
                <Td colSpan={6} textAlign="center" color="#6b6890" py="28px">
                  No orders yet
                </Td>
              </Tr>
            ) : (
              orders.map((order) => {
                const badgeStyle = getStatusBadgeProps(order.status);
                return (
                  <Tr key={order.id || order._id}>
                    <Td fontWeight="600" color="#1e1b3a" whiteSpace="nowrap">
                      #{String(order.id || order._id || '').slice(-6) || '—'}
                    </Td>
                    <Td color="#6b6890" maxW="240px" isTruncated>
                      {truncateAddress(order.address)}
                    </Td>
                    <Td whiteSpace="nowrap">
                      <Badge bg="#f5f0ff" color="#5b21b6">
                        {order.district || '—'}
                      </Badge>
                    </Td>
                    <Td fontWeight="700" color="#1e1b3a" whiteSpace="nowrap">
                      ₹{(order.amount || 0).toLocaleString()}
                    </Td>
                    <Td whiteSpace="nowrap">
                      <Badge bg={badgeStyle.bg} color={badgeStyle.color} textTransform="capitalize">
                        {order.status || '—'}
                      </Badge>
                    </Td>
                    <Td textAlign="right" whiteSpace="nowrap">
                      <Button
                        size="xs"
                        variant="outline"
                        leftIcon={<FiEye />}
                        onClick={() => handleViewProductDetails(order)}
                      >
                        View
                      </Button>
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </Box>

      {/* Order Product Details Modal */}
      <Modal isOpen={Boolean(selectedOrder)} onClose={handleCloseModal} size="lg" scrollBehavior="inside" isCentered>
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent borderRadius="20px">
          <ModalHeader borderBottom="1px solid rgba(124, 58, 237, 0.12)" pb={3}>
            <Flex justify="space-between" align="center" pr={8} flexWrap="wrap" gap={2}>
              <Box>
                <Text fontSize="md" fontWeight="700" color="#1e1b3a">
                  Order #{String(selectedOrder?.id || selectedOrder?._id || '').slice(-6) || '—'} — Product Details
                </Text>
                {(modalOrder?.createdAt || modalOrder?.orderDate) && (
                  <Text fontSize="xs" color="#6b6890" fontWeight="500" mt={0.5}>
                    {new Date(modalOrder.createdAt || modalOrder.orderDate).toLocaleString()}
                  </Text>
                )}
              </Box>
              {(modalOrder?.status || selectedOrder?.status) && (
                <Badge bg={modalStatusStyle.bg} color={modalStatusStyle.color} textTransform="capitalize">
                  {modalOrder?.status || selectedOrder?.status}
                </Badge>
              )}
            </Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody py={5}>
            {modalLoading ? (
              <Flex justify="center" align="center" py={10} gap={3}>
                <Spinner size="md" color={accent} />
                <Text fontSize="sm" color="#6b6890">Loading product details...</Text>
              </Flex>
            ) : (
              <VStack align="stretch" spacing={4}>
                {/* Customer & Delivery Info */}
                <Box
                  p={3.5}
                  borderRadius="14px"
                  bg="#faf8ff"
                  border="1px solid rgba(124, 58, 237, 0.12)"
                >
                  <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={2.5} fontSize="xs">
                    {(modalOrder?.user?.email || modalOrder?.user?.name || modalOrder?.user?.firstName) && (
                      <Box>
                        <Text color="#8a86ad" fontWeight="700" textTransform="uppercase" fontSize="10px">
                          Customer
                        </Text>
                        <Text color="#1e1b3a" fontWeight="600">
                          {modalOrder.user?.name ||
                            `${modalOrder.user?.firstName || ''} ${modalOrder.user?.lastName || ''}`.trim() ||
                            modalOrder.user?.email}
                        </Text>
                      </Box>
                    )}
                    <Box>
                      <Text color="#8a86ad" fontWeight="700" textTransform="uppercase" fontSize="10px">
                        District
                      </Text>
                      <Text color="#1e1b3a" fontWeight="600">
                        {selectedOrder?.district || modalOrder?.district || '—'}
                      </Text>
                    </Box>
                    <Box gridColumn={{ sm: 'span 2' }}>
                      <Text color="#8a86ad" fontWeight="700" textTransform="uppercase" fontSize="10px">
                        Delivery Address
                      </Text>
                      <Text color="#6b6890" fontWeight="500">
                        {selectedOrder?.address || '—'}
                      </Text>
                    </Box>
                  </SimpleGrid>
                </Box>

                {/* Ordered Products */}
                <Box>
                  <Flex justify="space-between" align="center" mb={2.5}>
                    <Text fontSize="xs" fontWeight="700" textTransform="uppercase" color="#8a86ad" letterSpacing="0.06em">
                      Ordered Products ({modalItems.length})
                    </Text>
                  </Flex>

                  {modalItems.length === 0 ? (
                    <Box
                      p={6}
                      textAlign="center"
                      borderRadius="14px"
                      bg="rgba(245, 240, 255, 0.45)"
                      border="1px dashed rgba(124, 58, 237, 0.25)"
                    >
                      <Text fontSize="sm" color="#6b6890">
                        No product details available for this order.
                      </Text>
                    </Box>
                  ) : (
                    <VStack align="stretch" spacing={2.5}>
                      {modalItems.map((item, idx) => {
                        const itemName =
                          item.name ||
                          item.product?.name ||
                          item.productId?.name ||
                          item.productDetails?.name ||
                          item.title ||
                          'Order Item';
                        const itemImg =
                          item.image ||
                          item.product?.images?.[0]?.url ||
                          item.productId?.images?.[0]?.url ||
                          (typeof item.product?.images?.[0] === 'string' ? item.product.images[0] : null);
                        const itemQty = Number(item.qty ?? item.quantity ?? 1);
                        const itemPrice = Number(item.price ?? item.unitPrice ?? 0);
                        const itemColor = item.colorName || item.color || item.variant?.color;
                        const itemSize = item.size || item.variant?.size;
                        const itemSku = item.sku || item.variant?.sku;

                        return (
                          <Flex
                            key={item._id || idx}
                            justify="space-between"
                            align="center"
                            gap={3}
                            p={3}
                            borderRadius="14px"
                            bg="rgba(255, 255, 255, 0.85)"
                            border="1px solid rgba(124, 58, 237, 0.14)"
                          >
                            <HStack spacing={3} minW={0} flex="1">
                              {itemImg ? (
                                <Image
                                  src={itemImg}
                                  alt={itemName}
                                  boxSize="52px"
                                  objectFit="cover"
                                  borderRadius="10px"
                                  flexShrink={0}
                                />
                              ) : (
                                <Flex
                                  boxSize="52px"
                                  align="center"
                                  justify="center"
                                  bg="#f5f0ff"
                                  color="#7c3aed"
                                  borderRadius="10px"
                                  flexShrink={0}
                                >
                                  <FiPackage size={20} />
                                </Flex>
                              )}
                              <Box minW={0}>
                                <Text fontSize="sm" fontWeight="700" color="#1e1b3a" noOfLines={1}>
                                  {itemName}
                                </Text>
                                <HStack spacing={1.5} mt={1} flexWrap="wrap">
                                  {itemColor && (
                                    <Badge bg="#f5f0ff" color="#5b21b6" fontSize="10px" borderRadius="full" px={2}>
                                      {itemColor}
                                    </Badge>
                                  )}
                                  {itemSize && (
                                    <Badge bg="#ede9fe" color="#6d28d9" fontSize="10px" borderRadius="full" px={2}>
                                      Size: {Array.isArray(itemSize) ? itemSize.join(', ') : itemSize}
                                    </Badge>
                                  )}
                                  {itemSku && (
                                    <Text fontSize="11px" color="#8a86ad">
                                      SKU: {itemSku}
                                    </Text>
                                  )}
                                </HStack>
                                <Text fontSize="xs" color="#6b6890" mt={1}>
                                  ₹{itemPrice.toLocaleString()} × {itemQty}
                                </Text>
                              </Box>
                            </HStack>

                            <Text fontSize="sm" fontWeight="700" color="#1e1b3a" flexShrink={0}>
                              ₹{(itemPrice * itemQty).toLocaleString()}
                            </Text>
                          </Flex>
                        );
                      })}
                    </VStack>
                  )}
                </Box>

                <Divider borderColor="rgba(124, 58, 237, 0.14)" />

                <Flex justify="space-between" align="center" px={1}>
                  <Text fontSize="sm" fontWeight="700" color="#6b6890">
                    Order Total
                  </Text>
                  <Text fontSize="lg" fontWeight="700" color="#7c3aed">
                    ₹{Number(modalTotal || 0).toLocaleString()}
                  </Text>
                </Flex>
              </VStack>
            )}
          </ModalBody>
          <ModalFooter borderTop="1px solid rgba(124, 58, 237, 0.12)" pt={3}>
            <Button size="sm" variant="primary" onClick={handleCloseModal}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

// Enhanced Category Donut Chart Component with Product Details
const CategoryDonutChart = ({ categoryStats, productStats, loading, activeView, onViewChange }) => {
  const accent = '#7c3aed';
  const isMobile = useBreakpointValue({ base: true, sm: false });

  const currentStats = activeView === 'categories' ? categoryStats : productStats;
  const chartTitle = activeView === 'categories' ? 'Sales by category' : 'Top products';
  const purpleColors = currentStats.labels.map(
    (_, idx) => PURPLE_CHART_PALETTE[idx % PURPLE_CHART_PALETTE.length]
  );

  // Chart options
  const donutChartOptions = {
    chart: {
      type: 'donut',
      animations: {
        enabled: true,
        speed: 800
      }
    },
    labels: currentStats.labels,
    colors: purpleColors,
    legend: { show: false },
    dataLabels: {
      enabled: true,
      formatter: function (val) {
        return Math.round(val) + "%";
      },
      dropShadow: {
        enabled: true,
        top: 1,
        left: 1,
        blur: 1,
        color: '#1e1b3a',
        opacity: 0.35
      }
    },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            name: { show: true },
            value: {
              show: true,
              formatter: function (val) {
                return '₹' + Math.round(val).toLocaleString();
              }
            },
            total: {
              show: true,
              label: 'Total',
              formatter: function (w) {
                return '₹' + w.globals.seriesTotals.reduce((a, b) => a + b, 0).toLocaleString();
              }
            }
          }
        }
      }
    },
    tooltip: {
      y: {
        formatter: function (value) {
          return '₹' + value.toLocaleString();
        }
      }
    },
    responsive: [{
      breakpoint: 480,
      options: {
        chart: { width: 200 },
        legend: { position: 'bottom' }
      }
    }]
  };

  if (loading) {
    return (
      <Flex justify="center" align="center" minH="240px">
        <Spinner size="lg" color={accent} />
      </Flex>
    );
  }

  return (
    <Flex direction="column" h="100%">
      {/* View Toggle */}
      <Flex justify="space-between" align="center" gap="8px" mb="14px" flexWrap="wrap">
        <Heading as="h3" fontSize="15px" fontWeight="700" color="#1e1b3a">{chartTitle}</Heading>
        <HStack spacing="4px" bg="#f5f0ff" p="3px" borderRadius="10px">
          <Button
            size="xs"
            borderRadius="8px"
            px="10px"
            h="26px"
            fontWeight="600"
            bg={activeView === 'categories' ? '#ffffff' : 'transparent'}
            color={activeView === 'categories' ? '#7c3aed' : '#6b6890'}
            boxShadow={activeView === 'categories' ? '0 2px 6px rgba(124, 58, 237, 0.15)' : 'none'}
            _hover={{ color: '#5b21b6', bg: activeView === 'categories' ? '#ffffff' : 'rgba(255,255,255,0.5)' }}
            onClick={() => activeView !== 'categories' && onViewChange()}
          >
            Categories
          </Button>
          <Button
            size="xs"
            borderRadius="8px"
            px="10px"
            h="26px"
            fontWeight="600"
            bg={activeView === 'products' ? '#ffffff' : 'transparent'}
            color={activeView === 'products' ? '#7c3aed' : '#6b6890'}
            boxShadow={activeView === 'products' ? '0 2px 6px rgba(124, 58, 237, 0.15)' : 'none'}
            _hover={{ color: '#5b21b6', bg: activeView === 'products' ? '#ffffff' : 'rgba(255,255,255,0.5)' }}
            onClick={() => activeView !== 'products' && onViewChange()}
          >
            Products
          </Button>
        </HStack>
      </Flex>

      {currentStats.series.length === 0 ? (
        <Flex justify="center" align="center" minH="240px" direction="column" textAlign="center" color="#6b6890">
          <Text fontSize="sm" fontWeight="500">No data yet</Text>
        </Flex>
      ) : (
        <Flex direction={{ base: "column", sm: "row", xl: "column" }} align="center" justify="space-between" gap="14px" flex="1">
          <Box w={isMobile ? "100%" : { base: "55%", xl: "100%" }} maxW="240px" h="200px">
            <ReactApexChart
              options={donutChartOptions}
              series={currentStats.series}
              type="donut"
              height="100%"
            />
          </Box>
          <VStack spacing={2} align="stretch" w="100%">
            <Flex justify="space-between" align="center" pb={1} borderBottom="1px solid rgba(124, 58, 237, 0.10)">
              <Text fontSize="xs" color="#6b6890">Total Sales</Text>
              <Text fontWeight="700" fontSize="md" color="#1e1b3a">
                ₹{currentStats.totalAmount.toLocaleString()}
              </Text>
            </Flex>
            <VStack spacing={2} align="stretch" maxH="140px" overflowY="auto" w="100%">
              {currentStats.details.map((item, i) => (
                <HStack key={item.name} spacing={3} w="100%" justify="space-between">
                  <HStack spacing={2} flex="1" minW={0}>
                    <Box
                      w="10px"
                      h="10px"
                      bg={purpleColors[i]}
                      borderRadius="4px"
                      flexShrink={0}
                    />
                    <VStack spacing={0} align="flex-start" flex="1" minW={0}>
                      <Text fontSize="13px" color="#1e1b3a" noOfLines={1} fontWeight="500">
                        {item.name}
                      </Text>
                      {activeView === 'products' && (
                        <Text fontSize="11px" color="#6b6890" noOfLines={1}>
                          {item.category}
                        </Text>
                      )}
                    </VStack>
                  </HStack>
                  <VStack spacing={0} align="flex-end" flexShrink={0}>
                    <Text fontSize="13px" fontWeight="600" color="#1e1b3a">
                      ₹{item.value.toLocaleString()}
                    </Text>
                    <Text fontSize="11px" color="#6b6890">
                      {item.count} items
                    </Text>
                  </VStack>
                </HStack>
              ))}
            </VStack>
          </VStack>
        </Flex>
      )}
    </Flex>
  );
};

// Product Details Component
const ProductDetailsChart = ({ productStats, loading }) => {
  const accent = '#7c3aed';

  if (loading) {
    return (
      <Flex justify="center" align="center" minH="240px">
        <Spinner size="lg" color={accent} />
      </Flex>
    );
  }

  if (productStats.details.length === 0) {
    return (
      <Flex justify="center" align="center" minH="240px" direction="column" textAlign="center" color="#6b6890">
        <Text fontSize="sm" fontWeight="500">No data yet</Text>
      </Flex>
    );
  }

  return (
    <Box maxH="280px" overflowY="auto">
      <VStack spacing={3} align="stretch">
        {productStats.details.map((product, index) => (
          <Box
            key={product.name}
            p={3}
            borderRadius="14px"
            bg="rgba(255, 255, 255, 0.72)"
            border="1px solid rgba(124, 58, 237, 0.12)"
            _hover={{ bg: 'rgba(245, 240, 255, 0.65)' }}
            transition="background 0.2s ease"
          >
            <Flex justify="space-between" align="start" mb={2} gap={2}>
              <VStack align="start" spacing={1} flex="1" minW={0}>
                <Text fontSize="sm" fontWeight="700" color="#1e1b3a" noOfLines={1}>
                  {product.name}
                </Text>
                <Badge bg="#f5f0ff" color="#5b21b6" fontSize="xs">
                  {product.category}
                </Badge>
              </VStack>
              <Text fontSize="sm" fontWeight="700" color={accent} flexShrink={0}>
                ₹{product.value.toLocaleString()}
              </Text>
            </Flex>

            <Flex justify="space-between" align="center">
              <Text fontSize="xs" color="#6b6890">
                {product.count} items sold
              </Text>
              <Box
                w="8px"
                h="8px"
                bg={PURPLE_CHART_PALETTE[index % PURPLE_CHART_PALETTE.length]}
                borderRadius="full"
                flexShrink={0}
              />
            </Flex>
          </Box>
        ))}
      </VStack>
    </Box>
  );
};

// Area chart configuration - Purple shades & gradient fill
const getLineChartOptions = (categories) => ({
  chart: {
    height: 260,
    type: 'area',
    zoom: { enabled: false },
    toolbar: { show: false }
  },
  colors: PURPLE_CHART_PALETTE,
  stroke: { width: 3, curve: 'smooth' },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.45,
      opacityTo: 0.05,
      stops: [0, 95, 100],
    },
  },
  dataLabels: { enabled: false },
  markers: { size: 3 },
  xaxis: {
    categories: categories,
    axisBorder: { show: false },
    axisTicks: { show: false },
    labels: {
      style: {
        colors: '#8a86ad',
        fontSize: '12px'
      }
    }
  },
  yaxis: {
    min: 0,
    labels: {
      formatter: (val) => '₹' + val.toLocaleString(),
      style: {
        colors: '#8a86ad',
        fontSize: '12px'
      }
    }
  },
  grid: {
    borderColor: 'rgba(124, 58, 237, 0.10)',
    strokeDashArray: 4
  },
  legend: {
    position: 'bottom',
    horizontalAlign: 'center',
    fontSize: '12px',
    labels: {
      colors: '#6b6890'
    }
  },
  tooltip: {
    y: {
      formatter: function (value) {
        return '₹' + value.toLocaleString();
      }
    }
  }
});

let aggregationEndpointUnsupported = false;

export default function EcommerceDashboard() {
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const accent = '#7c3aed';

  const [hoveredDistrict, setHoveredDistrict] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [activeChartView, setActiveChartView] = useState('categories'); // 'categories' or 'products'
  const [orderData, setOrderData] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    districts: [],
    topDistricts: [],
    recentOrders: [],
    categories: {},
    categoryStats: {
      labels: [],
      series: [],
      totalAmount: 0,
      colors: [],
      details: []
    },
    productStats: {
      labels: [],
      series: [],
      totalAmount: 0,
      colors: [],
      details: []
    },
    lineChartData: {
      series: [],
      categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    }
  });

  const fetchCategoriesData = async () => {
    try {
      console.log("Fetching categories data...");
      const response = await getAllCategories();

      let categoriesData = [];
      if (Array.isArray(response)) {
        categoriesData = response;
      } else if (response && Array.isArray(response.categories)) {
        categoriesData = response.categories;
      } else if (response && Array.isArray(response.data)) {
        categoriesData = response.data;
      } else {
        // Try to find array in response object
        const maybeArray = Object.values(response || {}).find((v) => Array.isArray(v));
        if (Array.isArray(maybeArray)) {
          categoriesData = maybeArray;
        }
      }

      console.log("Categories data:", categoriesData);
      if (isMountedRef.current) setCategories(categoriesData);
      return categoriesData;
    } catch (err) {
      console.error("Error fetching categories:", err);
      return [];
    }
  };

  const fetchOrdersData = async () => {
    try {
      if (isMountedRef.current) setLoading(true);
      const categoriesData = await fetchCategoriesData();

      let usedLegacyFallback = false;
      try {
        const enableServerAggregation =
          process.env.REACT_APP_ENABLE_DASHBOARD_AGGREGATION === "true";

        if (!enableServerAggregation || aggregationEndpointUnsupported) {
          const notSupportedErr = new Error("Aggregation endpoint disabled or unsupported");
          notSupportedErr.response = { status: 404 };
          throw notSupportedErr;
        }

        // Probe summary first so pre-deploy servers don't emit 3 parallel 404s
        const summaryRes = await getDashboardSummary();
        const [productsRes, categoriesRes] = await Promise.all([
          getDashboardProducts({ limit: 10 }),
          getDashboardCategories(),
        ]);

        if (!isMountedRef.current) return;

        const s = summaryRes?.summary || {};
        const prodRows = productsRes?.products || [];
        const catRows = categoriesRes?.categories || [];

        const chartPalette = [
          '#DC2626', '#EA580C', '#D97706', '#CA8A04', '#65A30D',
          '#059669', '#0891B2', '#7C3AED', '#DB2777', '#475569',
        ];

        const catDetails = catRows.map((c, idx) => ({
          name: c.category || 'Uncategorized',
          value: Number((c.amount || 0).toFixed(2)),
          count: c.count || 0,
          color: chartPalette[idx % chartPalette.length],
        }));

        const categoryStats = {
          labels: catDetails.map((c) => c.name),
          series: catDetails.map((c) => c.value),
          totalAmount: catDetails.reduce((sum, c) => sum + c.value, 0),
          colors: catDetails.map((c) => c.color),
          details: catDetails,
        };

        const prodDetails = prodRows.map((p, idx) => ({
          name: p.name || 'Unknown Product',
          category: p.sku || 'Product',
          value: Number((p.amount || 0).toFixed(2)),
          count: p.count || 0,
          color: chartPalette[idx % chartPalette.length],
        }));

        const productStats = {
          labels: prodDetails.map((p) => p.name),
          series: prodDetails.map((p) => p.value),
          totalAmount: prodDetails.reduce((sum, p) => sum + p.value, 0),
          colors: prodDetails.map((p) => p.color),
          details: prodDetails,
        };

        const districts = (s.districts || []).map((d) => ({
          name: d.district || 'Other Districts',
          orders: d.count || 0,
          amount: d.amount || 0,
        }));

        const categoriesMapObj = {};
        catRows.forEach((c) => {
          categoriesMapObj[c.category || 'Uncategorized'] = {
            count: c.count || 0,
            amount: c.amount || 0,
          };
        });

        const monthlyRevenue = Array.isArray(s.monthlyRevenue) && s.monthlyRevenue.length === 12
          ? s.monthlyRevenue
          : Array(12).fill(0);

        setOrderData({
          totalOrders: s.totalOrders || 0,
          totalRevenue: s.totalRevenue || 0,
          districts,
          topDistricts: districts.slice(0, 5),
          recentOrders: (s.recentOrders || []).slice(0, 5),
          categories: categoriesMapObj,
          categoryStats,
          productStats,
          lineChartData: {
            series: [{ name: 'Monthly Revenue', data: monthlyRevenue }],
            categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          },
        });
      } catch (aggErr) {
        // Fallback when deployed backend does not yet expose /api/admin/dashboard/* (404)
        if (aggErr?.response?.status === 404 || aggErr?.response?.status === 501) {
          aggregationEndpointUnsupported = true;
          usedLegacyFallback = true;
          const response = await getAllOrders({ limit: 500 });
          if (!isMountedRef.current) return;

          let orders = [];
          if (Array.isArray(response)) orders = response;
          else if (response && Array.isArray(response.orders)) orders = response.orders;
          else if (response && Array.isArray(response.data)) orders = response.data;
          else {
            const maybeArray = Object.values(response || {}).find((v) => Array.isArray(v));
            if (Array.isArray(maybeArray)) orders = maybeArray;
          }

          const processedData = processOrdersData(orders, categoriesData);
          if (isMountedRef.current) setOrderData(processedData);
        } else {
          throw aggErr;
        }
      }

      if (usedLegacyFallback) {
        return;
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      console.error("Error fetching dashboard metrics:", err);
      setOrderData({
        totalOrders: 0,
        totalRevenue: 0,
        districts: [],
        topDistricts: [],
        recentOrders: [],
        categories: {},
        categoryStats: {
          labels: [],
          series: [],
          totalAmount: 0,
          colors: [],
          details: []
        },
        productStats: {
          labels: [],
          series: [],
          totalAmount: 0,
          colors: [],
          details: []
        },
        lineChartData: {
          series: [],
          categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        }
      });
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  };

  const handleRefreshData = () => {
    fetchOrdersData();
  };

  useEffect(() => {
    fetchOrdersData();
  }, []);

  const handleDistrictHover = (districtName) => {
    setHoveredDistrict(districtName);
  };

  const toggleChartView = () => {
    setActiveChartView(activeChartView === 'categories' ? 'products' : 'categories');
  };

  const lineChartOptions = getLineChartOptions(orderData.lineChartData.categories);

  return (
    <Box minW={0}>
      {/* Hero Banner */}
      <Flex
        justify="space-between"
        align={{ base: "flex-start", md: "center" }}
        direction={{ base: "column", md: "row" }}
        gap="20px"
        p={{ base: "22px", md: "28px" }}
        borderRadius="24px"
        color="#ffffff"
        mb="20px"
        position="relative"
        overflow="hidden"
        bg="linear-gradient(120deg, #6d28d9, #8b5cf6 55%, #c084fc)"
        boxShadow="0 20px 50px rgba(124, 58, 237, 0.35)"
        _before={{
          content: '""',
          position: "absolute",
          width: "220px",
          height: "220px",
          borderRadius: "full",
          bg: "rgba(255, 255, 255, 0.14)",
          right: "-50px",
          top: "-90px",
        }}
        _after={{
          content: '""',
          position: "absolute",
          width: "140px",
          height: "140px",
          borderRadius: "full",
          bg: "rgba(255, 255, 255, 0.14)",
          right: "120px",
          bottom: "-80px",
        }}
      >
        <Box position="relative" zIndex={1}>
          <Heading
            as="h2"
            fontSize={{ base: "20px", md: "24px" }}
            fontWeight="700"
            letterSpacing="-0.02em"
            mb="6px"
          >
            Welcome back 👋
          </Heading>
          <Text fontSize="14px" opacity={0.88} maxW="460px">
            Your live summary appears here once data loads.
          </Text>
        </Box>
        <Button
          position="relative"
          zIndex={1}
          leftIcon={<FiRefreshCw />}
          onClick={handleRefreshData}
          isLoading={loading}
          border="1px solid rgba(255, 255, 255, 0.5)"
          bg="rgba(255, 255, 255, 0.2)"
          backdropFilter="blur(8px)"
          color="#ffffff"
          borderRadius="12px"
          h="40px"
          px="18px"
          fontWeight="600"
          whiteSpace="nowrap"
          _hover={{ bg: "rgba(255, 255, 255, 0.3)" }}
          _active={{ bg: "rgba(255, 255, 255, 0.25)" }}
        >
          Refresh
        </Button>
      </Flex>

      {/* 4 Stat Cards Row (1 col mobile, 2 col <1440px, 4 col >=1440px) */}
      <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing="20px" mb="20px">
        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="flex-start" gap="12px">
              <Stat minW={0}>
                <StatLabel color="#6b6890" fontSize="13px" fontWeight="500">
                  Active Orders
                </StatLabel>
                <StatNumber fontSize="26px" fontWeight="700" letterSpacing="-0.02em" color="#1e1b3a" my="4px">
                  {loading ? <Spinner size="sm" color={accent} /> : orderData.totalOrders}
                </StatNumber>
                <Text fontSize="12px" color="#6b6890">
                  {loading ? 'Loading...' : `${orderData.districts.length} districts`}
                </Text>
                {orderData.ordersGrowth !== undefined && (
                  <Badge mt={1} bg="#dcfce7" color="#15803d" fontSize="12px">
                    {orderData.ordersGrowth}
                  </Badge>
                )}
              </Stat>
              <Flex
                align="center"
                justify="center"
                w="46px"
                h="46px"
                borderRadius="14px"
                flexShrink={0}
                color="#ffffff"
                bg="linear-gradient(135deg, #7c3aed, #a855f7)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.35)"
              >
                <FiShoppingCart size={20} />
              </Flex>
            </Flex>
          </CardBody>
        </Card>

        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="flex-start" gap="12px">
              <Stat minW={0}>
                <StatLabel color="#6b6890" fontSize="13px" fontWeight="500">
                  Total Revenue
                </StatLabel>
                <StatNumber fontSize="26px" fontWeight="700" letterSpacing="-0.02em" color="#1e1b3a" my="4px">
                  {loading ? <Spinner size="sm" color={accent} /> : `₹${orderData.totalRevenue.toLocaleString()}`}
                </StatNumber>
                <Text fontSize="12px" color="#6b6890">
                  From all orders
                </Text>
                {orderData.revenueGrowth !== undefined && (
                  <Badge mt={1} bg="#dcfce7" color="#15803d" fontSize="12px">
                    {orderData.revenueGrowth}
                  </Badge>
                )}
              </Stat>
              <Flex
                align="center"
                justify="center"
                w="46px"
                h="46px"
                borderRadius="14px"
                flexShrink={0}
                color="#ffffff"
                bg="linear-gradient(135deg, #8b5cf6, #c084fc)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.35)"
              >
                <MdCurrencyRupee size={22} />
              </Flex>
            </Flex>
          </CardBody>
        </Card>

        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="flex-start" gap="12px">
              <Stat minW={0}>
                <StatLabel color="#6b6890" fontSize="13px" fontWeight="500">
                  Categories
                </StatLabel>
                <StatNumber fontSize="26px" fontWeight="700" letterSpacing="-0.02em" color="#1e1b3a" my="4px">
                  {loading ? <Spinner size="sm" color={accent} /> : orderData.categoryStats.details.length}
                </StatNumber>
                <Text fontSize="12px" color="#6b6890">
                  Product categories
                </Text>
              </Stat>
              <Flex
                align="center"
                justify="center"
                w="46px"
                h="46px"
                borderRadius="14px"
                flexShrink={0}
                color="#ffffff"
                bg="linear-gradient(135deg, #6d28d9, #a855f7)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.35)"
              >
                <FiMapPin size={20} />
              </Flex>
            </Flex>
          </CardBody>
        </Card>

        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="flex-start" gap="12px">
              <Stat minW={0}>
                <StatLabel color="#6b6890" fontSize="13px" fontWeight="500">
                  Top Products
                </StatLabel>
                <StatNumber fontSize="26px" fontWeight="700" letterSpacing="-0.02em" color="#1e1b3a" my="4px">
                  {loading ? <Spinner size="sm" color={accent} /> : orderData.productStats.details.length}
                </StatNumber>
                <Text fontSize="12px" color="#6b6890">
                  Best selling products
                </Text>
              </Stat>
              <Flex
                align="center"
                justify="center"
                w="46px"
                h="46px"
                borderRadius="14px"
                flexShrink={0}
                color="#ffffff"
                bg="linear-gradient(135deg, #a855f7, #d8b4fe)"
                boxShadow="0 8px 18px rgba(124, 58, 237, 0.35)"
              >
                <FiPackage size={20} />
              </Flex>
            </Flex>
          </CardBody>
        </Card>
      </SimpleGrid>

      {/* Chart Row (2fr / 1fr on >=1440px, stacked below) */}
      <Grid templateColumns={{ base: "1fr", xl: "2fr 1fr" }} gap="20px" mb="20px">
        {/* Sales Trend Area Chart */}
        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="center" gap="8px" mb="14px" flexWrap="wrap">
              <Heading as="h3" fontSize="15px" fontWeight="700" color="#1e1b3a">
                Sales trend
              </Heading>
              <Badge bg="#f5f0ff" color="#5b21b6" fontSize="12px">
                Monthly Revenue
              </Badge>
            </Flex>
            <Box minH="240px" h="260px">
              {loading ? (
                <Flex justify="center" align="center" height="100%">
                  <Spinner size="lg" color={accent} />
                </Flex>
              ) : orderData.lineChartData.series.length > 0 ? (
                <ReactApexChart
                  options={lineChartOptions}
                  series={orderData.lineChartData.series}
                  type="area"
                  height="100%"
                />
              ) : (
                <Flex justify="center" align="center" height="100%" direction="column" textAlign="center" color="#6b6890">
                  <Text fontSize="sm" fontWeight="500">No data yet</Text>
                  <Text fontSize="xs" color="#a29fc4" mt={1}>Charts appear when data loads</Text>
                </Flex>
              )}
            </Box>
          </CardBody>
        </Card>

        {/* Sales by Category / Top Products Donut Chart */}
        <Card>
          <CardBody p={0}>
            <CategoryDonutChart
              categoryStats={orderData.categoryStats}
              productStats={orderData.productStats}
              loading={loading}
              activeView={activeChartView}
              onViewChange={toggleChartView}
            />
          </CardBody>
        </Card>
      </Grid>

      {/* Recent Orders Table */}
      <Card mb="20px">
        <CardBody p={0}>
          <Flex justify="space-between" align="center" gap="8px" mb="14px">
            <Heading as="h3" fontSize="15px" fontWeight="700" color="#1e1b3a">
              Recent orders
            </Heading>
            <Badge bg="#f5f0ff" color="#5b21b6" fontSize="12px">
              {orderData.recentOrders.length} recent
            </Badge>
          </Flex>
          <RecentOrders orders={orderData.recentOrders} loading={loading} />
        </CardBody>
      </Card>

      {/* District Map & Top Products Performance */}
      <Grid templateColumns={{ base: "1fr", xl: "1fr 1fr" }} gap="20px">
        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="center" mb="14px">
              <Heading as="h3" fontSize="15px" fontWeight="700" color="#1e1b3a">
                Order Distribution Map
              </Heading>
              <Badge bg="#f5f0ff" color="#5b21b6" fontSize="12px">
                Total Orders: {loading ? '...' : orderData.totalOrders}
              </Badge>
            </Flex>
            <Box borderRadius="16px" border="1px solid rgba(124, 58, 237, 0.12)" overflow="hidden">
              <ModernCityMap
                districts={orderData.districts}
                onDistrictHover={handleDistrictHover}
                hoveredDistrict={hoveredDistrict}
                loading={loading}
              />
            </Box>
          </CardBody>
        </Card>

        <Card>
          <CardBody p={0}>
            <Flex justify="space-between" align="center" mb="14px">
              <Heading as="h3" fontSize="15px" fontWeight="700" color="#1e1b3a">
                Top Products Performance
              </Heading>
              <Badge bg="#f5f0ff" color="#5b21b6" fontSize="12px">
                {orderData.productStats.details.length} items
              </Badge>
            </Flex>
            <ProductDetailsChart productStats={orderData.productStats} loading={loading} />
          </CardBody>
        </Card>
      </Grid>
    </Box>
  );
}