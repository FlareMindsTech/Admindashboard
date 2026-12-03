export const badgeStyles = {
  components: {
    Badge: {
      baseStyle: {
        borderRadius: "9999px",
        px: "10px",
        py: "3px",
        fontSize: "12px",
        fontWeight: "600",
        textTransform: "capitalize",
        letterSpacing: "0.01em",
      },
      variants: {
        subtle: (props) => {
          if (props.colorScheme === "purple") {
            return {
              bg: "#f5f0ff",
              color: "#5b21b6",
            };
          }
          if (props.colorScheme === "green") {
            return {
              bg: "#dcfce7",
              color: "#166534",
            };
          }
          if (props.colorScheme === "orange" || props.colorScheme === "yellow") {
            return {
              bg: "#fef3c7",
              color: "#92400e",
            };
          }
          if (props.colorScheme === "red") {
            return {
              bg: "#fee2e2",
              color: "#991b1b",
            };
          }
          return {};
        },
      },
    },
  },
};
