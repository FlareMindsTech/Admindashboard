// Dispatch details of a product: form values, checks and wording. The server checks everything again.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_DELIVERY_DAYS = 365;

export const DISPATCH_TYPES = [
  ["READY_TO_SHIP", "Ready to Ship"],
  ["MADE_TO_ORDER", "Made to Order"],
  ["PRE_ORDER", "Pre-Order"],
  ["CUSTOM_DISPATCH", "Custom Dispatch"],
];
const TITLES = { READY_TO_SHIP: "📦 Ready to ship", MADE_TO_ORDER: "🧵 Made to order", PRE_ORDER: "✨ Pre-order" };

export const EMPTY_DISPATCH = {
  enabled: false,
  type: "READY_TO_SHIP",
  dispatchDate: "",
  minDeliveryDays: "",
  maxDeliveryDays: "",
};

export const needsDispatchDate = (type) => type !== "READY_TO_SHIP";
export const dispatchTypeLabel = (type) => (DISPATCH_TYPES.find(([key]) => key === type) || [])[1] || "—";

// Saved dispatch -> form values. The date is a calendar day at midnight UTC, so its first 10 characters are that day.
export const toDispatchForm = (dispatch) =>
  dispatch?.enabled === true
    ? {
        enabled: true,
        type: dispatch.type || EMPTY_DISPATCH.type,
        dispatchDate: String(dispatch.dispatchDate || "").slice(0, 10),
        minDeliveryDays: dispatch.minDeliveryDays ?? "",
        maxDeliveryDays: dispatch.maxDeliveryDays ?? "",
      }
    : EMPTY_DISPATCH;

const isBlank = (value) => value === undefined || value === null || String(value).trim() === "";
const toDays = (value) => {
  const days = isBlank(value) ? NaN : Number(value);
  return Number.isInteger(days) && days >= 0 && days <= MAX_DELIVERY_DAYS ? days : null;
};

/** First problem in the form, or "" when it can be saved. */
export const dispatchError = (form) => {
  if (!form.enabled) return "";
  if (needsDispatchDate(form.type) && !form.dispatchDate) return "Choose a dispatch date.";
  if (isBlank(form.minDeliveryDays) && isBlank(form.maxDeliveryDays)) return "";
  if (isBlank(form.minDeliveryDays) || isBlank(form.maxDeliveryDays)) {
    return "Enter both minimum and maximum delivery days, or leave both empty.";
  }
  const min = toDays(form.minDeliveryDays);
  const max = toDays(form.maxDeliveryDays);
  if (min === null || max === null) return `Delivery days must be whole numbers from 0 to ${MAX_DELIVERY_DAYS}.`;
  return max < min ? "Maximum delivery days cannot be less than the minimum." : "";
};

export const toDispatchPayload = (form) =>
  form.enabled
    ? {
        enabled: true,
        type: form.type,
        dispatchDate: form.dispatchDate || null,
        minDeliveryDays: toDays(form.minDeliveryDays),
        maxDeliveryDays: toDays(form.maxDeliveryDays),
      }
    : { enabled: false };

const parseDay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
  return match ? new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))) : null;
};
const dayOf = (date) => String(date.getUTCDate()).padStart(2, "0");
const formatDay = (date) => `${dayOf(date)} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
const formatRange = (from, to) => {
  if (from.getTime() === to.getTime()) return formatDay(to);
  if (from.getUTCFullYear() !== to.getUTCFullYear()) return `${formatDay(from)} – ${formatDay(to)}`;
  if (from.getUTCMonth() !== to.getUTCMonth()) {
    return `${dayOf(from)} ${MONTHS[from.getUTCMonth()]} – ${formatDay(to)}`;
  }
  return `${dayOf(from)}–${formatDay(to)}`;
};

export const dispatchDateLabel = (value) => {
  const date = parseDay(value);
  return date ? formatDay(date) : "";
};

export const deliveryDaysLabel = ({ minDeliveryDays, maxDeliveryDays }) => {
  const min = toDays(minDeliveryDays);
  const max = toDays(maxDeliveryDays);
  if (min === null || max === null || max < min) return "";
  return `${min === max ? max : `${min}–${max}`} business day${max === 1 ? "" : "s"}`;
};

/** What the customer will read. Same wording as the store's product page. */
export const dispatchPreview = (form) => {
  const date = parseDay(form.dispatchDate);
  const lines = [TITLES[form.type]];
  if (date) lines.push(`📦 Dispatches from ${formatDay(date)}`);
  else if (form.type === "READY_TO_SHIP") lines.push("Usually dispatches within 1–2 business days");

  const days = deliveryDaysLabel(form);
  if (days) {
    const after = (count) => new Date(date.getTime() + Number(count) * DAY_MS);
    lines.push(
      `🚚 Estimated delivery: ${
        date ? formatRange(after(form.minDeliveryDays), after(form.maxDeliveryDays)) : `${days} after dispatch`
      }`
    );
  }
  return lines.filter(Boolean);
};
