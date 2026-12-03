/*eslint-disable*/
import { Flex, Link, Text } from "@chakra-ui/react";
import { GLASS_SURFACE_PROPS } from "components/Layout/GlassBackdrop";
import React from "react";

export default function Footer() {
  return (
    <Flex
      as="footer"
      mt="auto"
      mx={{ base: "12px", lg: "24px" }}
      mb={{ base: "12px", lg: "16px" }}
      px="20px"
      py="14px"
      flexDirection={{ base: "column", md: "row" }}
      alignItems="center"
      justifyContent="space-between"
      gap={{ base: "4px", md: "12px" }}
      fontSize="12px"
      color="#6b6890"
      {...GLASS_SURFACE_PROPS}
    >
      <Text textAlign={{ base: "center", md: "left" }}>
        &copy; {1900 + new Date().getYear()},{" "}
        <Text as="span">
          {document.documentElement.dir === "rtl"
            ? " مصنوع من  بواسطة"
            : "Made by "}
        </Text>
        <Link
          color="#7c3aed"
          fontWeight="600"
          href="https://flaremindstech.com/"
          target="_blank"
          rel="noopener noreferrer"
          _hover={{ color: "#5b21b6", textDecoration: "underline" }}
        >
          {document.documentElement.dir === "rtl"
            ? " توقيت الإبداعية"
            : "Flarminds"}
        </Link>
      </Text>
      <Text color="#6b6890" fontWeight="500">
        Admin Console
      </Text>
    </Flex>
  );
}
