export const buttonStyles = {
  components: {
    Button: {
      baseStyle: {
        fontWeight: "600",
        borderRadius: "12px",
        transition: "all 0.2s ease",
        _focus: {
          boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)",
        },
      },
      variants: {
        primary: {
          bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
          color: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 6px 18px rgba(124, 58, 237, 0.30)",
          _hover: {
            bg: "linear-gradient(135deg, #6d28d9, #9333ea)",
            boxShadow: "0 10px 24px rgba(124, 58, 237, 0.38)",
            transform: "translateY(-1px)",
            _disabled: {
              bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
              transform: "none",
            },
          },
          _focus: {
            bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
            boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.25)",
          },
          _active: {
            bg: "linear-gradient(135deg, #5b21b6, #7c3aed)",
            transform: "translateY(0)",
          },
        },
        solid: (props) => {
          if (
            props.colorScheme === "red" ||
            props.colorScheme === "green" ||
            props.colorScheme === "orange" ||
            props.colorScheme === "yellow" ||
            props.colorScheme === "gray"
          ) {
            return {};
          }
          return {
            bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
            color: "#ffffff",
            boxShadow: "0 6px 18px rgba(124, 58, 237, 0.26)",
            _hover: {
              bg: "linear-gradient(135deg, #6d28d9, #9333ea)",
              boxShadow: "0 10px 24px rgba(124, 58, 237, 0.34)",
              _disabled: {
                bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
              },
            },
            _active: {
              bg: "linear-gradient(135deg, #5b21b6, #7c3aed)",
            },
          };
        },
        outline: (props) => {
          if (
            props.colorScheme === "red" ||
            props.colorScheme === "green" ||
            props.colorScheme === "orange"
          ) {
            return {};
          }
          return {
            color: "#7c3aed",
            bg: "rgba(255, 255, 255, 0.72)",
            border: "1px solid",
            borderColor: "rgba(124, 58, 237, 0.32)",
            _hover: {
              bg: "#f5f0ff",
              borderColor: "#7c3aed",
              color: "#5b21b6",
            },
            _active: {
              bg: "#ede9fe",
            },
          };
        },
        outlined: {
          color: "#7c3aed",
          bg: "rgba(255, 255, 255, 0.72)",
          border: "1px solid",
          borderColor: "rgba(124, 58, 237, 0.32)",
          _hover: {
            bg: "#f5f0ff",
            borderColor: "#7c3aed",
            color: "#5b21b6",
          },
          _active: {
            bg: "#ede9fe",
          },
        },
        ghost: (props) => {
          if (props.colorScheme === "red") {
            return {};
          }
          return {
            color: "#6b6890",
            _hover: {
              bg: "#f5f0ff",
              color: "#5b21b6",
            },
            _active: {
              bg: "#ede9fe",
            },
          };
        },
        navy: {
          bg: "#1e1b3a",
          color: "#ffffff",
          _hover: { bg: "#5b21b6" },
          _focus: { bg: "#5b21b6" },
          _active: { bg: "#1e1b3a" },
        },
        "no-effects": {
          _hover: "none",
          _active: "none",
          _focus: "none",
        },
        danger: {
          color: "white",
          bg: "#ef4444",
          _hover: { bg: "#dc2626" },
          _focus: { bg: "#dc2626", boxShadow: "0 0 0 3px rgba(239, 68, 68, 0.2)" },
          _active: { bg: "#b91c1c" },
        },
        dark: {
          color: "white",
          bg: "linear-gradient(135deg, #7c3aed, #a855f7)",
          boxShadow: "0 6px 18px rgba(124, 58, 237, 0.28)",
          _hover: { bg: "linear-gradient(135deg, #6d28d9, #9333ea)" },
          _focus: { bg: "linear-gradient(135deg, #6d28d9, #9333ea)" },
          _active: { bg: "#5b21b6" },
        },
        light: {
          color: "#1e1b3a",
          bg: "#f5f0ff",
          _hover: { bg: "#ede9fe" },
          _focus: { bg: "#ede9fe" },
          _active: { bg: "#ddd6fe" },
        },
      },
    },
  },
};
