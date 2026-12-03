export const modalStyles = {
  components: {
    Modal: {
      baseStyle: {
        overlay: {
          bg: "rgba(30, 27, 58, 0.35)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
        },
        dialogContainer: {
          px: { base: "12px", md: "20px" },
        },
        dialog: {
          bg: "rgba(255, 255, 255, 0.86)",
          backdropFilter: "blur(20px) saturate(160%)",
          WebkitBackdropFilter: "blur(20px) saturate(160%)",
          border: "1px solid rgba(255, 255, 255, 0.9)",
          boxShadow: "0 20px 50px rgba(124, 58, 237, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.95)",
          borderRadius: "20px",
          color: "#1e1b3a",
          my: { base: "12px", md: "3.75rem" },
          maxH: "calc(100vh - 24px)",
          overflow: "hidden",
        },
        header: {
          color: "#1e1b3a",
          fontWeight: "700",
          borderBottom: "1px solid rgba(124, 58, 237, 0.10)",
        },
        body: {
          overflowY: "auto",
        },
        footer: {
          borderTop: "1px solid rgba(124, 58, 237, 0.10)",
        },
      },
    },
  },
};
