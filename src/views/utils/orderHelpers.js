// Read an order the same way on every screen, bill and export

const PAID = ["paid", "partially_refunded"];

const toDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

// Calendar day on this computer, not in UTC: an order placed at 2 AM in India belongs to that day
export const localDay = (value) => {
  const date = toDate(value);
  if (!date) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const itemQty = (item) => Number(item?.quantity || item?.qty || 1);

export const itemName = (item) =>
  item?.productName || item?.name || item?.product?.name || item?.productId?.name || "Unnamed item";

export const itemOptions = (item) =>
  [item?.size && `Size: ${item.size}`, item?.color && `Colour: ${item.color}`].filter(Boolean).join(", ");

// Name with size and colour, so the right piece gets packed
export const itemLabel = (item) => {
  const options = itemOptions(item);
  return options ? `${itemName(item)} (${options})` : itemName(item);
};

export const itemsSummary = (order, separator = "; ") =>
  (order?.orderItems || []).map((item) => `${itemLabel(item)} x${itemQty(item)}`).join(separator);

export const isSale = (order) =>
  PAID.includes(order?.payment?.status) && !["cancelled", "expired", "refunded"].includes(order?.status);

export const refundableAmount = (order) => {
  if (!PAID.includes(order?.payment?.status)) return 0;
  const refunded = Number(order.payment.refundedAmount ?? order.refundedAmount ?? 0);
  return Math.max(0, Number((Number(order.total_amount || 0) - refunded).toFixed(2)));
};

export const netAmount = (order) =>
  Math.max(0, Number(order?.total_amount || 0) - Number(order?.refundedAmount || 0));

// Where the parcel goes: the address saved with the order, not one the customer changed later
export const shipTo = (order) => {
  const address = order?.shippingAddress?.street ? order.shippingAddress : order?.address || {};
  const user = order?.user || {};
  return {
    name: address.name || address.fullName || `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email || "Customer",
    phone: address.phone || user.phone || "",
    text: [address.street, address.city, address.state, address.pincode, address.country].filter(Boolean).join(", "),
  };
};

// The lines between the items and the total
export const totalLines = (order) =>
  [
    ["Subtotal", Number(order?.subtotal || 0)],
    ["Discount", -Number(order?.couponDiscount || 0)],
    ["Tax", Number(order?.tax_amount || 0)],
    ["Shipping", Number(order?.shipping_amount || 0)],
    ["Refunded", -Number(order?.refundedAmount || 0)],
  ].filter(([, amount]) => amount !== 0);

// Read every page: one request returns 500 rows at most
export const fetchAllPages = async (load, key, params = {}) => {
  const rows = [];
  let page = 1;
  let totalPages = 1;
  do {
    const res = await load({ ...params, limit: 500, page });
    const list = Array.isArray(res) ? res : res?.[key] || res?.data?.[key] || res?.data || [];
    rows.push(...(Array.isArray(list) ? list : []));
    totalPages = Number(res?.pagination?.totalPages || res?.totalPages || 1);
    page += 1;
  } while (page <= totalPages);
  return rows;
};
