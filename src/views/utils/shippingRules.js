// The three shipping rules: form values, checks and wording. The server checks everything again.

export const isDynamicOn = (settings) =>
  Boolean(settings.shippingEnabled) && settings.shippingProvider === "shiprocket";

const DEFAULT_PROGRESS_MESSAGE = "Add {remaining} more to unlock FREE SHIPPING!";
const DEFAULT_SUCCESS_MESSAGE = "Woohoo! You've unlocked FREE SHIPPING! 🎉";

export const toFreeShippingForm = (data = {}) => ({
  freeShippingCalculationBasis: data.freeShippingCalculationBasis || "AFTER_DISCOUNT",
  freeShippingProgressMessage: data.freeShippingProgressMessage || DEFAULT_PROGRESS_MESSAGE,
  freeShippingSuccessMessage: data.freeShippingSuccessMessage || DEFAULT_SUCCESS_MESSAGE,
});

// The first problem to show the admin, or null
export const shippingRulesProblem = (form) => {
  if (form.freeShippingEnabled) {
    if (!(Number(form.freeShippingThreshold) > 0)) {
      return "Free Shipping Threshold is ON. Enter a minimum order amount greater than 0.";
    }
    const message = String(form.freeShippingProgressMessage || "").trim();
    if (message && !message.includes("{remaining}")) {
      return "The progress message must contain {remaining}.";
    }
  }
  if (form.fallbackShippingEnabled && !(Number(form.fallbackShippingFee) > 0)) {
    return "Fallback Shipping is ON. Enter an amount greater than 0.";
  }
  return null;
};

const SOURCES = {
  DYNAMIC: "DYNAMIC",
  FREE: "FREE SHIPPING",
  FALLBACK: "FALLBACK",
  FIXED: "FIXED FEE",
};

// Read from the order itself, never from today's settings. Older orders did not save a source.
export const orderShippingInfo = (order) => {
  const saved = order?.shipping;
  return {
    amount: Number(saved?.amount ?? order?.customerShippingFee ?? order?.shipping_amount ?? 0),
    source: SOURCES[saved?.source] || "Not recorded (older order)",
    threshold: saved?.freeShippingApplied ? Number(saved.threshold || 0) : null,
  };
};
