import React, { useEffect, useState } from "react";
import {
  Badge, Box, Button, Flex, FormControl, FormLabel, Input, Modal, ModalBody, ModalContent,
  ModalFooter, ModalHeader, ModalOverlay, Select, Text,
} from "@chakra-ui/react";
import useAppToast from "components/Toast/AppToast";
import { cancelOrderAdmin, refundOrder, updateOrderReturnStatus } from "../utils/axiosInstance";
import { refundableAmount } from "../utils/orderHelpers";

const RETURN_STATUSES = [
  ["requested", "Return requested"],
  ["approved", "Return approved"],
  ["pickup_scheduled", "Pickup scheduled"],
  ["received", "Item received"],
  ["qc_passed", "Checked: item is fine"],
  ["qc_failed", "Checked: item is damaged"],
  ["restocked", "Put back in stock"],
];
const CANCELLABLE = ["pending_payment", "pending", "confirmed", "processing"];
const rupees = (value) => `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** Refund, cancel and return steps for one order. onDone runs after a change so the list can reload. */
export default function OrderActions({ order, onDone }) {
  const toast = useAppToast();
  const [dialog, setDialog] = useState(null); // "refund" | "cancel"
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [returnStatus, setReturnStatus] = useState(order?.returnStatus || "none");

  useEffect(() => {
    setReturnStatus(order?.returnStatus || "none");
  }, [order]);

  if (!order) return null;

  const left = refundableAmount(order);
  const hasLeft = ["shipped", "out-for-delivery", "delivered"].includes(order.shipmentStatus);
  const canCancel = CANCELLABLE.includes(order.status) && !hasLeft;
  const wasDelivered =
    order.shipmentStatus === "delivered" ||
    ["delivered", "returned"].includes(order.status) ||
    (order.returnStatus && order.returnStatus !== "none");
  const value = Number(amount);
  const isAmountValid = Number.isFinite(value) && value > 0 && value <= left;

  const open = (kind) => {
    setAmount(String(left));
    setReason("");
    setDialog(kind);
  };

  const run = async (action, title) => {
    setBusy(true);
    try {
      const result = await action();
      toast({ title, description: result?.message, status: "success", duration: 5000, isClosable: true });
      setDialog(null);
      await onDone();
    } catch (err) {
      const message = err?.response?.data?.message;
      toast({
        title: "Not done",
        description: message || "No answer from the server. Reload the order and check it before trying again.",
        status: "error",
        duration: 8000,
        isClosable: true,
      });
    } finally {
      setBusy(false);
    }
  };

  const confirm = () =>
    dialog === "refund"
      ? run(() => refundOrder(order._id, value, reason.trim() || "Refund by admin"), "Refund sent")
      : run(() => cancelOrderAdmin(order._id, reason.trim() || "Cancelled by admin"), "Order cancelled");

  if (!left && !canCancel && !wasDelivered) return null;

  return (
    <Box p={4} border="1px solid" borderColor="gray.100" borderRadius="xl">
      <Text fontSize="md" fontWeight="bold" mb={3}>Refund, cancel or return</Text>
      <Flex gap={3} wrap="wrap" align="flex-end">
        {left > 0 && (
          <Button size="sm" colorScheme="red" variant="outline" onClick={() => open("refund")}>
            Refund
          </Button>
        )}
        {canCancel && (
          <Button size="sm" colorScheme="red" variant="outline" onClick={() => open("cancel")}>
            Cancel order
          </Button>
        )}
        {wasDelivered && (
          <>
            <FormControl w="auto" minW="220px">
              <FormLabel fontSize="xs" color="gray.500" mb={1}>Return</FormLabel>
              <Select size="sm" bg="white" value={returnStatus} onChange={(e) => setReturnStatus(e.target.value)}>
                <option value="none" disabled>No return</option>
                {RETURN_STATUSES.map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </Select>
            </FormControl>
            <Button
              size="sm"
              variant="outline"
              isLoading={busy && !dialog}
              isDisabled={returnStatus === (order.returnStatus || "none")}
              onClick={() => run(() => updateOrderReturnStatus(order._id, returnStatus), "Return updated")}
            >
              Save return
            </Button>
          </>
        )}
        {Number(order.refundedAmount) > 0 && (
          <Badge colorScheme="orange" py={1} px={2}>Refunded so far: {rupees(order.refundedAmount)}</Badge>
        )}
      </Flex>
      {wasDelivered && (
        <Text fontSize="xs" color="gray.500" mt={2}>
          A return does not send money back. Use Refund for that.
        </Text>
      )}

      <Modal isOpen={Boolean(dialog)} onClose={() => !busy && setDialog(null)} isCentered>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{dialog === "refund" ? "Refund this order" : "Cancel this order"}</ModalHeader>
          <ModalBody>
            {dialog === "refund" ? (
              <FormControl isInvalid={!isAmountValid} mb={4}>
                <FormLabel>Amount to send back (up to {rupees(left)})</FormLabel>
                <Input
                  type="number"
                  min="0"
                  max={left}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </FormControl>
            ) : (
              <Text mb={4}>
                {left > 0
                  ? `The customer has paid. Cancelling sends ${rupees(left)} back and returns the items to stock.`
                  : "This order is unpaid. Cancelling returns the items to stock."}
              </Text>
            )}
            <FormControl>
              <FormLabel>Reason</FormLabel>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Shown in the order history" />
            </FormControl>
            <Text fontSize="sm" color="gray.600" mt={4}>This cannot be undone.</Text>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" onClick={() => setDialog(null)} isDisabled={busy}>Go back</Button>
            <Button
              colorScheme="red"
              onClick={confirm}
              isLoading={busy}
              isDisabled={dialog === "refund" && !isAmountValid}
            >
              {dialog === "refund" ? `Refund ${isAmountValid ? rupees(value) : ""}` : "Cancel order"}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
