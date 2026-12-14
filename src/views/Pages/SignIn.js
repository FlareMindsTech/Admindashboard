import React, { useState } from "react";
import { ViewIcon, ViewOffIcon } from "@chakra-ui/icons";
import {
  Flex,
  Button,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputRightElement,
  Text,
  useColorModeValue,
  Icon,
  Box,
  VStack,
  HStack,
  keyframes,
  Image,
} from "@chakra-ui/react";
import { MdAdminPanelSettings } from "react-icons/md";
import AadviLogo from "assets/img/Aadvi-logo.391cb09fed9e3ccf27bb.png";
import axios from "axios";

import { useNavigate } from "react-router-dom";
import { SERVER_BASE_URL as BASE_URL } from "../utils/axiosInstance";
import { getFirstAllowedAdminPath } from "../utils/adminPermissions";
import routes from "../../routes";
import useAppToast from "components/Toast/AppToast";

function AdminLogin() {
  const navigate = useNavigate();
  const isMountedRef = React.useRef(true);

  React.useEffect(() => {
    isMountedRef.current = true;
    const token = localStorage.getItem("token");
    if (token) {
      navigate("/admin/dashboard", { replace: true });
    }
    return () => {
      isMountedRef.current = false;
    };
  }, [navigate]);

  const bgForm = "rgba(255, 255, 255, 0.72)";
  const titleColor = "#7c3aed";
  const toast = useAppToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d).{8,}$/;

  // Animations
  const floatAnimation = keyframes`
    0%, 100% { transform: translateY(0px) scale(1); }
    50% { transform: translateY(-10px) scale(1.05); }
  `;

  const shimmerAnimation = keyframes`
    0% { background-position: -200px 0; }
    100% { background-position: 200px 0; }
  `;

  const slideIn = keyframes`
    0% { opacity: 0; transform: translateY(20px); }
    100% { opacity: 1; transform: translateY(0); }
  `;

  const handleLogin = async () => {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = (password || "").trim();

    if (!cleanEmail || !cleanPassword) {
      toast({
        title: "Missing fields",
        description: "Email and password are required",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!emailRegex.test(cleanEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        status: "warning",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!passwordRegex.test(cleanPassword)) {
      toast({
        title: "Invalid Password",
        description:
          "Password must be at least 8 characters, include uppercase, lowercase, and a number",
        status: "warning",
        duration: 4000,
        isClosable: true,
      });
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post(
        `${BASE_URL}/api/admins/login`,
        { email: cleanEmail, password: cleanPassword },
        { headers: { "Content-Type": "application/json" } }
      );

      const {
        token,
        id,
        _id,
        name,
        role,
        status,
        hasCustomPermissions,
        permissions,
      } = res.data;

      const userRecord = {
        id: id || _id,
        _id: _id || id,
        name,
        email: cleanEmail,
        role,
        status,
        hasCustomPermissions: Boolean(hasCustomPermissions),
        permissions: Array.isArray(permissions) ? permissions : undefined,
      };

      // ✅ Store token and user info in localStorage     
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userRecord));

      toast({
        title: "Login Successful",
        description: `Welcome, ${name}!`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      navigate(getFirstAllowedAdminPath(userRecord, routes), { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      const serverMessage = err.response?.data?.message || err.response?.data?.error;
      toast({
        title: "Login Failed",
        description: serverMessage || (err.response?.status === 400 ? "Invalid email or password" : "Server error"),
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <Flex
      w="100%"
      flex="1"
      alignItems="center"
      justifyContent="center"
      px={{ base: "12px", md: "24px" }}
      py={{ base: "28px", md: "48px" }}
      position="relative"
      zIndex={1}
    >
      {/* Main Login Glass Container */}
      <Flex
        direction="column"
        w="100%"
        maxW="460px"
        bg={bgForm}
        backdropFilter="blur(18px) saturate(160%)"
        sx={{ WebkitBackdropFilter: "blur(18px) saturate(160%)" }}
        border="1px solid rgba(255, 255, 255, 0.85)"
        borderRadius="20px"
        boxShadow="0 20px 50px rgba(124, 58, 237, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.9)"
        overflow="hidden"
        animation={`${slideIn} 0.5s ease-out`}
      >
        {/* Header Section */}
        <Flex
          bg="linear-gradient(120deg, #6d28d9, #8b5cf6 55%, #c084fc)"
          color="white"
          p={{ base: "24px", md: "32px" }}
          direction="column"
          align="center"
          textAlign="center"
          position="relative"
          overflow="hidden"
          _before={{
            content: '""',
            position: "absolute",
            width: "180px",
            height: "180px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.14)",
            right: "-40px",
            top: "-70px",
          }}
          _after={{
            content: '""',
            position: "absolute",
            width: "120px",
            height: "120px",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.12)",
            left: "-30px",
            bottom: "-50px",
          }}
        >
          <Flex
            w="72px"
            h="72px"
            bg="rgba(255,255,255,0.95)"
            border="1px solid rgba(255,255,255,0.6)"
            borderRadius="full"
            align="center"
            justify="center"
            boxShadow="0 8px 25px rgba(91, 33, 182, 0.25)"
            overflow="hidden"
            p="4px"
            position="relative"
            zIndex={1}
          >
            <Image src={AadviLogo} alt="Label Aadvi" w="100%" h="100%" objectFit="contain" />
          </Flex>

          <Text
            fontSize={{ base: "22px", md: "26px" }}
            fontWeight="800"
            letterSpacing="-0.02em"
            mt={3}
            position="relative"
            zIndex={1}
          >
            Label Aadvi
          </Text>
          <Text fontSize="13px" opacity={0.9} mt={1} position="relative" zIndex={1}>
            Label Aadvi Admin Console
          </Text>
        </Flex>

        {/* Form Section */}
        <Flex direction="column" justify="center" p={{ base: "22px", md: "32px" }}>
          <VStack spacing="20px" align="stretch">
            <FormControl>
              <FormLabel
                fontSize="13px"
                fontWeight="600"
                color="#1e1b3a"
                display="flex"
                alignItems="center"
                gap="8px"
              >
                <Flex
                  w="22px"
                  h="22px"
                  bg="#f5f0ff"
                  color="#7c3aed"
                  borderRadius="full"
                  align="center"
                  justify="center"
                >
                  <Text fontSize="11px">📧</Text>
                </Flex>
                Email Address
              </FormLabel>
              <Input
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                h="46px"
                px="14px"
                borderRadius="12px"
                border="1px solid"
                borderColor="rgba(124, 58, 237, 0.18)"
                bg="rgba(255, 255, 255, 0.85)"
                color="#1e1b3a"
                _hover={{ borderColor: "rgba(124, 58, 237, 0.4)" }}
                _focus={{
                  borderColor: "#7c3aed",
                  boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)",
                  bg: "#ffffff",
                }}
                transition="all 0.2s ease"
              />
            </FormControl>

            <FormControl>
              <FormLabel
                fontSize="13px"
                fontWeight="600"
                color="#1e1b3a"
                display="flex"
                alignItems="center"
                gap="8px"
              >
                <Flex
                  w="22px"
                  h="22px"
                  bg="#f5f0ff"
                  color="#7c3aed"
                  borderRadius="full"
                  align="center"
                  justify="center"
                >
                  <Text fontSize="11px">🔒</Text>
                </Flex>
                Password
              </FormLabel>
              <InputGroup>
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  h="46px"
                  px="14px"
                  pr="48px"
                  borderRadius="12px"
                  border="1px solid"
                  borderColor="rgba(124, 58, 237, 0.18)"
                  bg="rgba(255, 255, 255, 0.85)"
                  color="#1e1b3a"
                  _hover={{ borderColor: "rgba(124, 58, 237, 0.4)" }}
                  _focus={{
                    borderColor: "#7c3aed",
                    boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)",
                    bg: "#ffffff",
                  }}
                  transition="all 0.2s ease"
                />
                <InputRightElement h="46px" w="48px">
                  <Button
                    h="32px"
                    w="32px"
                    minW="32px"
                    p={0}
                    bg="#f5f0ff"
                    color={titleColor}
                    _hover={{ bg: "#ede9fe" }}
                    onClick={() => setShowPassword(!showPassword)}
                    borderRadius="10px"
                  >
                    {showPassword ? <ViewIcon /> : <ViewOffIcon />}
                  </Button>
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <Button
              w="100%"
              h="48px"
              borderRadius="12px"
              bg="linear-gradient(135deg, #7c3aed, #a855f7)"
              color="white"
              onClick={handleLogin}
              isLoading={loading}
              loadingText="Authenticating..."
              fontSize="15px"
              fontWeight="700"
              boxShadow="0 8px 24px rgba(124, 58, 237, 0.32)"
              _hover={{
                bg: "linear-gradient(135deg, #6d28d9, #9333ea)",
                transform: "translateY(-1px)",
                boxShadow: "0 12px 30px rgba(124, 58, 237, 0.4)",
              }}
              _active={{
                transform: "translateY(0)",
                boxShadow: "0 6px 18px rgba(124, 58, 237, 0.3)",
              }}
              _disabled={{
                opacity: 0.7,
                cursor: "not-allowed",
                transform: "none",
              }}
              transition="all 0.2s ease"
            >
              {loading ? "Authenticating..." : "Sign In to Dashboard"}
            </Button>

            {/* Security Footer */}
            <HStack justify="center" spacing="8px" pt="4px">
              <Box
                w="10px"
                h="10px"
                bg="#10b981"
                borderRadius="50%"
                animation={`${floatAnimation} 2s ease-in-out infinite`}
              />
              <Text fontSize="13px" color="#6b6890" fontWeight="500">
                Secure • Encrypted • Protected
              </Text>
            </HStack>
          </VStack>
        </Flex>
      </Flex>
    </Flex>
  );
}

export default AdminLogin;