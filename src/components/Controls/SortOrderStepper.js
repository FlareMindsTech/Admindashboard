import React from "react";
import { Flex, IconButton, Text } from "@chakra-ui/react";
import { FaMinus, FaPlus } from "react-icons/fa";

/**
 * Given existing items, compute minimal non-colliding sortOrder shifts for items at or after `targetOrder`
 * when an item is inserted or moved to `targetOrder`. Returns `{ item, sortOrder }[]` for changed items
 * in descending new-order sequence so updates don't collide on unique constraints.
 */
export function buildShiftedSortOrders(items = [], targetOrder, excludeId = null) {
  const numTarget = Number(targetOrder);
  if (!Number.isInteger(numTarget) || numTarget < 1) return [];

  const others = (items || [])
    .filter((item) => item && (!excludeId || String(item._id) !== String(excludeId)))
    .sort((a, b) => (Number(a.sortOrder) || 1) - (Number(b.sortOrder) || 1));

  const hasConflict = others.some((item) => (Number(item.sortOrder) || 1) === numTarget);
  if (!hasConflict) return [];

  const updates = [];
  let nextAvailable = numTarget + 1;

  for (const item of others) {
    const currentOrder = Number(item.sortOrder) || 1;
    if (currentOrder < numTarget) continue;

    if (currentOrder < nextAvailable) {
      updates.push({ item, sortOrder: nextAvailable });
      nextAvailable += 1;
    } else {
      nextAvailable = currentOrder + 1;
    }
  }

  return updates.reverse();
}

/**
 * Stepper-only control for Sort Order (prevents free-form typing; increment/decrement only).
 */
export default function SortOrderStepper({
  value,
  onChange,
  isInvalid = false,
  min = 1,
  max = Infinity,
}) {
  const parsed = parseInt(value, 10);
  const clamped = Number.isInteger(parsed)
    ? Math.min(max, Math.max(min, parsed))
    : min;

  return (
    <Flex
      align="center"
      justify="space-between"
      h="32px"
      px="4px"
      bg="rgba(255, 255, 255, 0.85)"
      border="1px solid"
      borderColor={isInvalid ? "red.400" : "rgba(124, 58, 237, 0.2)"}
      borderRadius="12px"
      transition="border-color 0.2s, box-shadow 0.2s"
      _hover={{ borderColor: isInvalid ? "red.500" : "rgba(124, 58, 237, 0.45)" }}
    >
      <IconButton
        type="button"
        aria-label="Decrease sort order"
        icon={<FaMinus size={10} />}
        size="xs"
        w="24px"
        h="24px"
        minW="24px"
        borderRadius="8px"
        bg="#f5f0ff"
        color="#5b21b6"
        _hover={{ bg: "rgba(124, 58, 237, 0.16)" }}
        _disabled={{ opacity: 0.4, cursor: "not-allowed", _hover: { bg: "#f5f0ff" } }}
        isDisabled={clamped <= min}
        onClick={() => onChange(String(Math.max(min, clamped - 1)))}
      />
      <Text
        fontSize="sm"
        fontWeight="700"
        color="#1e1b3a"
        userSelect="none"
        textAlign="center"
        px={2}
      >
        {clamped}
      </Text>
      <IconButton
        type="button"
        aria-label="Increase sort order"
        icon={<FaPlus size={10} />}
        size="xs"
        w="24px"
        h="24px"
        minW="24px"
        borderRadius="8px"
        bg="#f5f0ff"
        color="#5b21b6"
        _hover={{ bg: "rgba(124, 58, 237, 0.16)" }}
        _disabled={{ opacity: 0.4, cursor: "not-allowed", _hover: { bg: "#f5f0ff" } }}
        isDisabled={clamped >= max}
        onClick={() => onChange(String(Math.min(max, clamped + 1)))}
      />
    </Flex>
  );
}
