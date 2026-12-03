/* eslint-disable */
import {
  Box,
  Button,
  Drawer,
  DrawerBody,
  DrawerCloseButton,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Text,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useToast,
} from "@chakra-ui/react";
import { GLASS_SURFACE_PROPS } from "components/Layout/GlassBackdrop";
import AadviLogo from "assets/img/Aadvi-logo.391cb09fed9e3ccf27bb.png";
import React, { useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { removeAuthStorage } from "views/utils/axiosInstance";

const renderNavIcon = (icon) => (
  <Flex w="18px" h="18px" align="center" justify="center" flexShrink={0}>
    {React.isValidElement(icon)
      ? React.cloneElement(icon, { color: "currentColor", w: "18px", h: "18px" })
      : icon}
  </Flex>
);

const BrandHeader = ({ logo }) => (
  <Flex align="center" gap="10px" px="20px" pt="22px" pb="14px">
    <Flex
      w="42px"
      h="42px"
      borderRadius="full"
      bg="rgba(255, 255, 255, 0.95)"
      border="1px solid rgba(124, 58, 237, 0.18)"
      align="center"
      justify="center"
      boxShadow="0 6px 16px rgba(124, 58, 237, 0.22)"
      overflow="hidden"
      p="2px"
      flexShrink={0}
    >
      {logo || (
        <Box
          as="img"
          src={AadviLogo}
          alt="Label Aadvi"
          w="100%"
          h="100%"
          objectFit="contain"
        />
      )}
    </Flex>
    <Box lineHeight="1.15">
      <Text fontSize="18px" fontWeight="800" letterSpacing="-0.02em" color="#1e1b3a">
        Label{" "}
        <Text as="span" color="#7c3aed">
          Aadvi
        </Text>
      </Text>
      <Text fontSize="10px" fontWeight="600" letterSpacing="0.08em" textTransform="uppercase" color="#a29fc4">
        Designer Studio
      </Text>
    </Box>
  </Flex>
);

function Sidebar(props) {
  const { routes, logo } = props;
  const mainPanel = React.useRef();

  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isSigninPromptOpen, setIsSigninPromptOpen] = useState(false);
  const logoutCancelRef = useRef();
  const signinCancelRef = useRef();
  const toast = useToast();

  const openLogout = () => setIsLogoutOpen(true);
  const closeLogout = () => setIsLogoutOpen(false);
  const openSigninPrompt = () => setIsSigninPromptOpen(true);
  const closeSigninPrompt = () => setIsSigninPromptOpen(false);

  const handleConfirmLogout = () => {
    try {
      closeLogout();
      removeAuthStorage();
      toast({
        title: "Logged out successfully",
        description: "Redirecting to the sign-in page...",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      const base = window.location.origin + window.location.pathname;
      window.location.replace(`${base}#/auth/signin`);
    } catch (err) {
      toast({
        title: "Logout failed",
        description: err?.message || "Please try again.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    }
  };

  const handleGoToSignIn = () => {
    closeSigninPrompt();
    const base = window.location.origin + window.location.pathname;
    window.location.replace(`${base}#/auth/signin`);
  };

  const handleLogoutClick = () => {
    const user = localStorage.getItem("user") || sessionStorage.getItem("user");
    if (!user) {
      openSigninPrompt();
      return;
    }
    openLogout();
  };

  const navRoutes = routes.filter((r) => r.path !== "/logout");
  const logoutRoute = routes.find((r) => r.path === "/logout");

  const createLinks = (routeList) =>
    routeList.map((prop, key) => {
      if (prop.redirect) return null;

      if (prop.category) {
        return (
          <React.Fragment key={key}>
            <Text
              fontSize="11px"
              fontWeight="700"
              letterSpacing="0.1em"
              color="#a29fc4"
              textTransform="uppercase"
              px="12px"
              pt="10px"
              pb="8px"
            >
              {document.documentElement.dir === "rtl" ? prop.rtlName : prop.name}
            </Text>
            {createLinks(prop.views)}
          </React.Fragment>
        );
      }

      if (!prop.icon) return null;

      return (
        <NavLink to={prop.layout + prop.path} key={key} style={{ textDecoration: "none" }}>
          {({ isActive }) => (
            <Flex
              align="center"
              gap="12px"
              h="44px"
              px="12px"
              borderRadius="14px"
              mb="4px"
              w="100%"
              cursor="pointer"
              fontWeight={isActive ? "600" : "500"}
              fontSize="14px"
              bg={isActive ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "transparent"}
              color={isActive ? "#ffffff" : "#6b6890"}
              boxShadow={isActive ? "0 8px 20px rgba(124, 58, 237, 0.35)" : "none"}
              transition="all 0.2s ease"
              _hover={
                isActive
                  ? { bg: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#ffffff" }
                  : { bg: "#f5f0ff", color: "#5b21b6", transform: "translateX(2px)" }
              }
            >
              {renderNavIcon(prop.icon)}
              <Text noOfLines={1} fontSize="14px">
                {document.documentElement.dir === "rtl" ? prop.rtlName : prop.name}
              </Text>
            </Flex>
          )}
        </NavLink>
      );
    });

  return (
    <Box ref={mainPanel}>
      {/* Desktop Floating Glass Sidebar (>=1024px) */}
      <Flex
        as="aside"
        display={{ base: "none", lg: "flex" }}
        flexDirection="column"
        position="fixed"
        top="16px"
        bottom="16px"
        left="16px"
        w="248px"
        zIndex={30}
        {...GLASS_SURFACE_PROPS}
      >
        <BrandHeader logo={logo} />

        <Box flex="1" px="12px" py="8px" overflowY="auto">
          <Text
            fontSize="11px"
            fontWeight="700"
            letterSpacing="0.1em"
            color="#a29fc4"
            textTransform="uppercase"
            px="12px"
            pt="10px"
            pb="8px"
          >
            Menu
          </Text>
          {createLinks(navRoutes)}
        </Box>

        {logoutRoute && (
          <Button
            variant="ghost"
            justifyContent="flex-start"
            alignItems="center"
            gap="12px"
            h="42px"
            mx="12px"
            mb="14px"
            px="12px"
            borderRadius="12px"
            color="#6b6890"
            fontWeight="500"
            fontSize="14px"
            bg="transparent"
            _hover={{ bg: "#fef2f2", color: "#b91c1c" }}
            _active={{ bg: "#fee2e2", color: "#b91c1c" }}
            _focus={{ boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)" }}
            onClick={handleLogoutClick}
          >
            {renderNavIcon(logoutRoute.icon)}
            <Text fontSize="14px">
              {document.documentElement.dir === "rtl" ? logoutRoute.rtlName : "Sign out"}
            </Text>
          </Button>
        )}
      </Flex>

      {/* Sign-in prompt dialog */}
      <AlertDialog
        isOpen={isSigninPromptOpen}
        leastDestructiveRef={signinCancelRef}
        onClose={closeSigninPrompt}
        isCentered
      >
        <AlertDialogOverlay bg="rgba(30, 27, 58, 0.35)" backdropFilter="blur(4px)">
          <AlertDialogContent
            bg="rgba(255, 255, 255, 0.88)"
            backdropFilter="blur(20px) saturate(160%)"
            borderRadius="20px"
            border="1px solid rgba(255, 255, 255, 0.9)"
            boxShadow="0 20px 50px rgba(124, 58, 237, 0.20)"
            mx="12px"
          >
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="#1e1b3a">
              Not signed in
            </AlertDialogHeader>
            <AlertDialogBody color="#6b6890">
              You are not signed in yet. Do you want to go to the Sign-in page?
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={signinCancelRef} onClick={closeSigninPrompt} variant="ghost">
                Cancel
              </Button>
              <Button variant="primary" onClick={handleGoToSignIn} ml={3}>
                Go to Sign In
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>

      {/* Logout confirmation dialog */}
      <AlertDialog
        isOpen={isLogoutOpen}
        leastDestructiveRef={logoutCancelRef}
        onClose={closeLogout}
        isCentered
      >
        <AlertDialogOverlay bg="rgba(30, 27, 58, 0.35)" backdropFilter="blur(4px)">
          <AlertDialogContent
            bg="rgba(255, 255, 255, 0.88)"
            backdropFilter="blur(20px) saturate(160%)"
            borderRadius="20px"
            border="1px solid rgba(255, 255, 255, 0.9)"
            boxShadow="0 20px 50px rgba(124, 58, 237, 0.20)"
            mx="12px"
          >
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="#1e1b3a">
              Confirm Logout
            </AlertDialogHeader>
            <AlertDialogBody color="#6b6890">
              Are you sure you want to log out?
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={logoutCancelRef} onClick={closeLogout} variant="ghost">
                Cancel
              </Button>
              <Button colorScheme="red" onClick={handleConfirmLogout} ml={3}>
                Sign Out
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
}

export function SidebarResponsive(props) {
  const { routes, isOpen, onClose, logo } = props;
  const mainPanel = React.useRef();

  const [isLogoutOpenResp, setIsLogoutOpenResp] = useState(false);
  const [isSigninPromptOpenResp, setIsSigninPromptOpenResp] = useState(false);
  const logoutCancelRefResp = useRef();
  const signinCancelRefResp = useRef();
  const toastResp = useToast();

  const openLogoutResp = () => setIsLogoutOpenResp(true);
  const closeLogoutResp = () => setIsLogoutOpenResp(false);
  const openSigninPromptResp = () => setIsSigninPromptOpenResp(true);
  const closeSigninPromptResp = () => setIsSigninPromptOpenResp(false);

  const handleConfirmLogoutResp = () => {
    try {
      closeLogoutResp();
      if (onClose) onClose();
      removeAuthStorage();
      toastResp({
        title: "Logged out successfully",
        description: "Redirecting to the sign-in page...",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
      const base = window.location.origin + window.location.pathname;
      window.location.replace(`${base}#/auth/signin`);
    } catch (err) {
      toastResp({
        title: "Logout failed",
        description: err?.message || "Please try again.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    }
  };

  const handleGoToSignInResp = () => {
    closeSigninPromptResp();
    if (onClose) onClose();
    const base = window.location.origin + window.location.pathname;
    window.location.replace(`${base}#/auth/signin`);
  };

  const handleLogoutClickResp = () => {
    const user = localStorage.getItem("user") || sessionStorage.getItem("user");
    if (!user) {
      openSigninPromptResp();
      return;
    }
    openLogoutResp();
  };

  const navRoutes = routes.filter((r) => r.path !== "/logout");
  const logoutRoute = routes.find((r) => r.path === "/logout");

  const createLinks = (routeList) =>
    routeList.map((prop, key) => {
      if (prop.redirect) return null;
      if (prop.category) {
        return (
          <React.Fragment key={key}>
            <Text
              fontSize="11px"
              fontWeight="700"
              letterSpacing="0.1em"
              color="#a29fc4"
              textTransform="uppercase"
              px="12px"
              pt="10px"
              pb="8px"
            >
              {document.documentElement.dir === "rtl" ? prop.rtlName : prop.name}
            </Text>
            {createLinks(prop.views)}
          </React.Fragment>
        );
      }
      if (!prop.icon) return null;

      return (
        <NavLink
          to={prop.layout + prop.path}
          key={key}
          onClick={onClose}
          style={{ textDecoration: "none" }}
        >
          {({ isActive }) => (
            <Flex
              align="center"
              gap="12px"
              h="44px"
              px="12px"
              borderRadius="14px"
              mb="4px"
              w="100%"
              cursor="pointer"
              fontWeight={isActive ? "600" : "500"}
              fontSize="14px"
              bg={isActive ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "transparent"}
              color={isActive ? "#ffffff" : "#6b6890"}
              boxShadow={isActive ? "0 8px 20px rgba(124, 58, 237, 0.35)" : "none"}
              transition="all 0.2s ease"
              _hover={
                isActive
                  ? { bg: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#ffffff" }
                  : { bg: "#f5f0ff", color: "#5b21b6", transform: "translateX(2px)" }
              }
            >
              {renderNavIcon(prop.icon)}
              <Text noOfLines={1} fontSize="14px">
                {document.documentElement.dir === "rtl" ? prop.rtlName : prop.name}
              </Text>
            </Flex>
          )}
        </NavLink>
      );
    });

  return (
    <Flex display={{ base: "flex", lg: "none" }} ref={mainPanel} alignItems="center">
      <Drawer
        isOpen={isOpen}
        onClose={onClose}
        placement={document.documentElement.dir === "rtl" ? "right" : "left"}
      >
        <DrawerOverlay bg="rgba(30, 27, 58, 0.35)" backdropFilter="blur(3px)" />
        <DrawerContent
          w="min(300px, 86vw)"
          maxW="min(300px, 86vw)"
          bg="rgba(255, 255, 255, 0.86)"
          backdropFilter="blur(18px) saturate(160%)"
          sx={{ WebkitBackdropFilter: "blur(18px) saturate(160%)" }}
          border="1px solid rgba(255, 255, 255, 0.85)"
          boxShadow="0 8px 30px rgba(124, 58, 237, 0.16)"
          borderRadius="20px"
          my="12px"
          mx="12px"
          h="calc(100vh - 24px)"
          maxH="calc(100vh - 24px)"
          overflow="hidden"
        >
          <DrawerCloseButton
            color="#6b6890"
            top="18px"
            right="14px"
            borderRadius="10px"
            _hover={{ bg: "#f5f0ff", color: "#5b21b6" }}
            _focus={{ boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)" }}
          />
          <DrawerBody p={0} display="flex" flexDirection="column" overflow="hidden">
            <BrandHeader logo={logo} />

            <Box flex="1" px="12px" py="8px" overflowY="auto">
              <Text
                fontSize="11px"
                fontWeight="700"
                letterSpacing="0.1em"
                color="#a29fc4"
                textTransform="uppercase"
                px="12px"
                pt="10px"
                pb="8px"
              >
                Menu
              </Text>
              {createLinks(navRoutes)}
            </Box>

            {logoutRoute && (
              <Button
                variant="ghost"
                justifyContent="flex-start"
                alignItems="center"
                gap="12px"
                h="42px"
                mx="12px"
                mb="14px"
                px="12px"
                borderRadius="12px"
                color="#6b6890"
                fontWeight="500"
                fontSize="14px"
                bg="transparent"
                _hover={{ bg: "#fef2f2", color: "#b91c1c" }}
                _active={{ bg: "#fee2e2", color: "#b91c1c" }}
                onClick={handleLogoutClickResp}
              >
                {renderNavIcon(logoutRoute.icon)}
                <Text fontSize="14px">
                  {document.documentElement.dir === "rtl" ? logoutRoute.rtlName : "Sign out"}
                </Text>
              </Button>
            )}
          </DrawerBody>

          {/* Responsive signin prompt dialog */}
          <AlertDialog
            isOpen={isSigninPromptOpenResp}
            leastDestructiveRef={signinCancelRefResp}
            onClose={closeSigninPromptResp}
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
                  Not signed in
                </AlertDialogHeader>
                <AlertDialogBody color="#6b6890">
                  You are not signed in yet. Do you want to go to the Sign-in page?
                </AlertDialogBody>
                <AlertDialogFooter>
                  <Button ref={signinCancelRefResp} onClick={closeSigninPromptResp} variant="ghost">
                    Cancel
                  </Button>
                  <Button variant="primary" onClick={handleGoToSignInResp} ml={3}>
                    Go to Sign In
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialogOverlay>
          </AlertDialog>

          {/* Responsive logout confirmation dialog */}
          <AlertDialog
            isOpen={isLogoutOpenResp}
            leastDestructiveRef={logoutCancelRefResp}
            onClose={closeLogoutResp}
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
                  Confirm Logout
                </AlertDialogHeader>
                <AlertDialogBody color="#6b6890">
                  Are you sure you want to logout?
                </AlertDialogBody>
                <AlertDialogFooter>
                  <Button ref={logoutCancelRefResp} onClick={closeLogoutResp} variant="ghost">
                    Cancel
                  </Button>
                  <Button colorScheme="red" onClick={handleConfirmLogoutResp} ml={3}>
                    Sign Out
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialogOverlay>
          </AlertDialog>
        </DrawerContent>
      </Drawer>
    </Flex>
  );
}

export default Sidebar;
