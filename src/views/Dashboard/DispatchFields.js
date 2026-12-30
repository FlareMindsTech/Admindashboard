import React from "react";
import { Box, Collapse, Flex, FormControl, FormLabel, Input, Select, SimpleGrid, Switch, Text } from "@chakra-ui/react";
import { localDay } from "../utils/orderHelpers";
import {
  deliveryDaysLabel,
  dispatchDateLabel,
  dispatchError,
  dispatchPreview,
  dispatchTypeLabel,
  DISPATCH_TYPES,
  MAX_DELIVERY_DAYS,
  needsDispatchDate,
} from "../utils/dispatch";

// Bigger on phones and tablets, so they are easy to tap and iPhones do not zoom in
const field = { size: "sm", bg: "white", h: { base: "44px", lg: "32px" }, fontSize: { base: "16px", lg: "sm" } };

/** Dispatch section of the product form. value is the form state, see utils/dispatch. */
export function DispatchFields({ value, onChange, accent }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });
  const error = dispatchError(value);
  const isPast = Boolean(value.dispatchDate) && value.dispatchDate < localDay(new Date());

  return (
    <Box mb={4} p={3.5} borderRadius="md" border="1px solid" borderColor={`${accent}30`} bg="rgba(245, 240, 255, 0.35)">
      <Flex justify="space-between" align="center" wrap="wrap" columnGap={3}>
        <Box>
          <Text fontSize="sm" fontWeight="600" color="gray.700">Dispatch Information</Text>
          <Text fontSize="2xs" color="gray.600">Shows customers when this product is sent and delivered.</Text>
        </Box>
        <FormControl display="flex" alignItems="center" w="auto" minH="44px" flexShrink={0}>
          <FormLabel htmlFor="dispatch-enabled" m={0} mr={2} fontSize="xs" color="gray.700" cursor="pointer">
            Enable Dispatch Information: {value.enabled ? "ON" : "OFF"}
          </FormLabel>
          <Switch
            id="dispatch-enabled"
            colorScheme="purple"
            isChecked={value.enabled}
            onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          />
        </FormControl>
      </Flex>

      <Collapse in={value.enabled} animateOpacity unmountOnExit>
        <SimpleGrid columns={{ base: 1, md: 2, xl: 4 }} spacing={3} pt={3}>
          <FormControl>
            <FormLabel fontSize="xs" color="gray.700">Dispatch Type</FormLabel>
            <Select {...field} value={value.type} onChange={set("type")}>
              {DISPATCH_TYPES.map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </Select>
          </FormControl>
          <FormControl isRequired={needsDispatchDate(value.type)}>
            <FormLabel fontSize="xs" color="gray.700">Expected dispatch date</FormLabel>
            <Input {...field} type="date" value={value.dispatchDate} onChange={set("dispatchDate")} />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="xs" color="gray.700">Minimum delivery days</FormLabel>
            <Input
              {...field}
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_DELIVERY_DAYS}
              placeholder="e.g. 2"
              value={value.minDeliveryDays}
              onChange={set("minDeliveryDays")}
            />
          </FormControl>
          <FormControl>
            <FormLabel fontSize="xs" color="gray.700">Maximum delivery days</FormLabel>
            <Input
              {...field}
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_DELIVERY_DAYS}
              placeholder="e.g. 5"
              value={value.maxDeliveryDays}
              onChange={set("maxDeliveryDays")}
            />
          </FormControl>
        </SimpleGrid>
        <Text fontSize="2xs" color="gray.600" mt={2}>
          Estimated delivery time after dispatch{deliveryDaysLabel(value) && `: ${deliveryDaysLabel(value)}`}
        </Text>

        <Box mt={3} p={3} bg="white" borderRadius="md" border="1px solid" borderColor="gray.200">
          <Text fontSize="2xs" fontWeight="700" letterSpacing="wide" color="gray.500" mb={1}>DISPATCH PREVIEW</Text>
          {error ? (
            <Text fontSize="sm" color="red.500" role="alert">{error}</Text>
          ) : (
            dispatchPreview(value).map((line) => <Text key={line} fontSize="sm" color="gray.700">{line}</Text>)
          )}
          {!error && isPast && (
            <Text fontSize="xs" color="orange.600" mt={1}>
              This date has passed. Customers will still see it until you change it.
            </Text>
          )}
        </Box>
      </Collapse>
    </Box>
  );
}

/** Dispatch details saved with one order item. Information only: it never changes the shipment status. */
export function OrderItemDispatch({ dispatch }) {
  if (dispatch?.enabled !== true) return null;
  const rows = [
    ["Status", "Enabled"],
    ["Type", dispatchTypeLabel(dispatch.type)],
    ["Expected Dispatch", dispatchDateLabel(dispatch.dispatchDate) || "—"],
    ["Estimated Delivery", deliveryDaysLabel(dispatch) || "—"],
  ];
  return (
    <Box mt={3} pt={3} borderTop="1px solid" borderColor="gray.200">
      <Text fontSize="xs" fontWeight="bold" color="gray.500" mb={2}>DISPATCH INFORMATION</Text>
      <SimpleGrid columns={{ base: 2, md: 4 }} spacing={3}>
        {rows.map(([label, text]) => (
          <Box key={label}>
            <Text fontSize="xs" color="gray.500">{label}</Text>
            <Text fontSize="sm" fontWeight="medium" color="gray.800">{text}</Text>
          </Box>
        ))}
      </SimpleGrid>
    </Box>
  );
}
