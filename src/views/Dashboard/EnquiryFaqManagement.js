import React, { useState, useEffect } from "react";
import { Button, Flex } from "@chakra-ui/react";
import { FaEnvelope, FaQuestionCircle } from "react-icons/fa";
import InquiriesManagement from "views/Dashboard/InquiriesManagement";
import FaqManagement from "views/Dashboard/FaqManagement";
import {
  getStoredAdminUser,
  hasAdminModulePermission,
} from "views/utils/adminPermissions";

/**
 * Combined Enquiry & FAQs view with a unified glass tab switcher.
 */
export default function EnquiryFaqManagement({ initialTab = "enquiry" } = {}) {
  const adminUser = getStoredAdminUser();
  const canViewEnquiry = hasAdminModulePermission(adminUser, "inquiries");
  const canViewFaqs = hasAdminModulePermission(adminUser, "faqs");

  const resolveAllowedTab = (requested) => {
    if (requested === "faqs" && canViewFaqs) return "faqs";
    if (requested === "enquiry" && canViewEnquiry) return "enquiry";
    if (canViewEnquiry) return "enquiry";
    if (canViewFaqs) return "faqs";
    return requested;
  };

  const [activeTab, setActiveTab] = useState(() => resolveAllowedTab(initialTab));

  useEffect(() => {
    if (initialTab === "faqs" && canViewFaqs) {
      setActiveTab("faqs");
    } else if (initialTab === "enquiry" && canViewEnquiry) {
      setActiveTab("enquiry");
    } else if (canViewEnquiry) {
      setActiveTab("enquiry");
    } else if (canViewFaqs) {
      setActiveTab("faqs");
    } else {
      setActiveTab(initialTab);
    }
  }, [initialTab, canViewEnquiry, canViewFaqs]);

  return (
    <Flex flexDirection="column" minW={0} gap="20px">
      {canViewEnquiry && canViewFaqs && (
        <Flex
          p="6px"
          borderRadius="16px"
          bg="rgba(255, 255, 255, 0.62)"
          backdropFilter="blur(18px) saturate(160%)"
          border="1px solid rgba(255, 255, 255, 0.85)"
          boxShadow="0 8px 30px rgba(124, 58, 237, 0.10)"
          w="fit-content"
          maxW="100%"
          gap="6px"
          flexWrap="wrap"
        >
          <Button
            size="sm"
            h="36px"
            px={4}
            borderRadius="12px"
            leftIcon={<FaEnvelope />}
            variant={activeTab === "enquiry" ? "primary" : "ghost"}
            onClick={() => setActiveTab("enquiry")}
          >
            Enquiry
          </Button>
          <Button
            size="sm"
            h="36px"
            px={4}
            borderRadius="12px"
            leftIcon={<FaQuestionCircle />}
            variant={activeTab === "faqs" ? "primary" : "ghost"}
            onClick={() => setActiveTab("faqs")}
          >
            FAQs
          </Button>
        </Flex>
      )}

      {activeTab === "faqs" && canViewFaqs ? <FaqManagement /> : <InquiriesManagement />}
    </Flex>
  );
}
