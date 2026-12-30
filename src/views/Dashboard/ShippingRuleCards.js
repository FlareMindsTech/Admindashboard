import React from "react";
import {
  Badge,
  Box,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  SimpleGrid,
  Switch,
  Text,
  VStack,
} from "@chakra-ui/react";
import { isDynamicOn } from "views/utils/shippingRules";

const RuleCard = ({ id, title, description, isOn, onToggle, children }) => (
  <Box p={4} borderRadius="14px" border="1px solid rgba(124, 58, 237, 0.18)" bg="rgba(255, 255, 255, 0.78)">
    <Flex justify="space-between" align="flex-start" gap={3}>
      <Box minW={0}>
        <Heading as="label" htmlFor={id} size="xs" fontWeight="700" color="#1e1b3a" cursor="pointer">
          {title}
        </Heading>
        <Text fontSize="xs" color="#6b6890" mt={1}>
          {description}
        </Text>
      </Box>
      <Flex align="center" gap={2} flexShrink={0}>
        <Badge colorScheme={isOn ? "green" : "gray"} borderRadius="full" px={2.5} py={0.5} fontSize="11px">
          {isOn ? "ON" : "OFF"}
        </Badge>
        <Switch id={id} colorScheme="purple" isChecked={isOn} onChange={(e) => onToggle(e.target.checked)} />
      </Flex>
    </Flex>
    {children && <Box mt={4}>{children}</Box>}
  </Box>
);

const Field = ({ label, help, children }) => (
  <FormControl>
    <FormLabel fontSize="xs" fontWeight="600" color="#1e1b3a">
      {label}
    </FormLabel>
    {children}
    {help && <FormHelperText fontSize="11px">{help}</FormHelperText>}
  </FormControl>
);

const RupeeInput = (props) => (
  <InputGroup size="sm">
    <InputLeftElement pointerEvents="none" color="#6b6890">
      ₹
    </InputLeftElement>
    <Input type="number" step="0.01" min={0} bg="white" {...props} />
  </InputGroup>
);

// How shipping is priced, when it becomes free, and what happens when pricing fails: one card each
export default function ShippingRuleCards({ form, setForm }) {
  const set = (changes) => setForm((prev) => ({ ...prev, ...changes }));
  const onInput = (field) => (e) => set({ [field]: e.target.value });
  const dynamicOn = isDynamicOn(form);

  return (
    <VStack spacing={4} align="stretch">
      <RuleCard
        id="dynamic-shipping-switch"
        title="Dynamic Shipping"
        description="Calculate shipping dynamically based on the configured shipping rules, customer address, PIN code, weight, zone, or shipping provider."
        isOn={dynamicOn}
        onToggle={(on) => set(on ? { shippingEnabled: true, shippingProvider: "shiprocket" } : { shippingEnabled: false })}
      >
        {!dynamicOn && (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <Field label="Fixed Shipping Fee" help="Charged on every order while Dynamic Shipping is OFF. 0 means no charge.">
              <RupeeInput aria-label="Fixed Shipping Fee" value={form.shippingFee} onChange={onInput("shippingFee")} />
            </Field>
          </SimpleGrid>
        )}
      </RuleCard>

      <RuleCard
        id="free-shipping-switch"
        title="Free Shipping Threshold"
        description="Free shipping above a minimum order amount."
        isOn={form.freeShippingEnabled}
        onToggle={(on) => set({ freeShippingEnabled: on })}
      >
        {form.freeShippingEnabled && (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <Field label="Minimum Order Amount" help="Orders at or above this amount ship free.">
              <RupeeInput
                aria-label="Minimum Order Amount"
                placeholder="2999"
                value={form.freeShippingThreshold}
                onChange={onInput("freeShippingThreshold")}
              />
            </Field>
            <Field label="Calculation Basis" help="Whether coupons count when checking the minimum. Recommended: After Discount.">
              <Select
                size="sm"
                bg="white"
                aria-label="Calculation Basis"
                value={form.freeShippingCalculationBasis}
                onChange={onInput("freeShippingCalculationBasis")}
              >
                <option value="BEFORE_DISCOUNT">Before Discount</option>
                <option value="AFTER_DISCOUNT">After Discount</option>
              </Select>
            </Field>
            <Field label="Progress Message" help="{remaining} is replaced with the amount still needed.">
              <Input
                size="sm"
                bg="white"
                maxLength={160}
                aria-label="Progress Message"
                value={form.freeShippingProgressMessage}
                onChange={onInput("freeShippingProgressMessage")}
              />
            </Field>
            <Field label="Success Message" help="Shown once the cart reaches the minimum.">
              <Input
                size="sm"
                bg="white"
                maxLength={160}
                aria-label="Success Message"
                value={form.freeShippingSuccessMessage}
                onChange={onInput("freeShippingSuccessMessage")}
              />
            </Field>
          </SimpleGrid>
        )}
      </RuleCard>

      <RuleCard
        id="fallback-shipping-switch"
        title="Fallback Shipping"
        description={
          form.fallbackShippingEnabled
            ? "Use a backup shipping charge when the primary shipping calculation fails."
            : "Use a backup shipping charge when the primary shipping calculation fails. While OFF, checkout is blocked until shipping can be calculated."
        }
        isOn={form.fallbackShippingEnabled}
        onToggle={(on) => set({ fallbackShippingEnabled: on })}
      >
        {form.fallbackShippingEnabled && (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
            <Field label="Fallback Shipping Amount" help="Only charged when the courier service cannot be reached.">
              <RupeeInput
                aria-label="Fallback Shipping Amount"
                placeholder="100"
                value={form.fallbackShippingFee}
                onChange={onInput("fallbackShippingFee")}
              />
            </Field>
          </SimpleGrid>
        )}
      </RuleCard>
    </VStack>
  );
}
