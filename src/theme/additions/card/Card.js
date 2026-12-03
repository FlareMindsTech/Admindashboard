const Card = {
  baseStyle: {
    p: "20px",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    minWidth: 0,
    position: "relative",
    wordWrap: "break-word",
    backgroundClip: "border-box",
    borderRadius: "20px",
    bg: "rgba(255, 255, 255, 0.62)",
    backdropFilter: "blur(18px) saturate(160%)",
    WebkitBackdropFilter: "blur(18px) saturate(160%)",
    border: "1px solid rgba(255, 255, 255, 0.85)",
    boxShadow: "0 8px 30px rgba(124, 58, 237, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
    transition: "all 0.25s ease",
  },
  variants: {
    panel: {
      bg: "rgba(255, 255, 255, 0.62)",
      _hover: {
        transform: "translateY(-3px)",
        boxShadow: "0 16px 40px rgba(124, 58, 237, 0.18)",
      },
    },
    glassStatic: {
      bg: "rgba(255, 255, 255, 0.62)",
    },
  },
  defaultProps: {
    variant: "panel",
  },
};

export const CardComponent = {
  components: {
    Card,
  },
};
