export const tableStyles = {
  components: {
    Table: {
      baseStyle: {
        table: {
          width: "100%",
          borderCollapse: "collapse",
        },
        th: {
          bg: "#f8f5ff",
          color: "#8a86ad",
          fontSize: "11px",
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: "0.06em",
          textAlign: "left",
          py: "10px",
          px: "12px",
          borderBottom: "1px solid rgba(124, 58, 237, 0.12)",
          whiteSpace: "nowrap",
        },
        td: {
          py: "14px",
          px: "12px",
          borderBottom: "1px solid rgba(124, 58, 237, 0.07)",
          color: "#1e1b3a",
        },
      },
      variants: {
        simple: {
          th: {
            bg: "#f8f5ff",
            color: "#8a86ad",
            borderColor: "rgba(124, 58, 237, 0.12)",
          },
          td: {
            borderColor: "rgba(124, 58, 237, 0.07)",
          },
          tbody: {
            tr: {
              transition: "background 0.15s ease",
              _hover: {
                bg: "rgba(245, 240, 255, 0.6)",
              },
            },
          },
        },
      },
    },
  },
};
