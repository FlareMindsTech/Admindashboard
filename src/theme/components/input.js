const sharedFieldStyles = {
  bg: "rgba(255, 255, 255, 0.8)",
  border: "1px solid",
  borderColor: "rgba(124, 58, 237, 0.16)",
  borderRadius: "12px",
  color: "#1e1b3a",
  _placeholder: { color: "#a29fc4" },
  _hover: {
    borderColor: "rgba(124, 58, 237, 0.36)",
  },
  _focus: {
    borderColor: "#7c3aed",
    bg: "rgba(255, 255, 255, 0.96)",
    boxShadow: "0 0 0 3px rgba(124, 58, 237, 0.2)",
  },
};

export const inputStyles = {
  components: {
    Input: {
      baseStyle: {
        field: {
          fontWeight: 400,
          borderRadius: "12px",
        },
      },
      variants: {
        outline: {
          field: sharedFieldStyles,
        },
        auth: {
          field: {
            ...sharedFieldStyles,
            borderRadius: "12px",
          },
        },
        search: {
          field: {
            border: "none",
            bg: "transparent",
            borderRadius: "inherit",
            color: "#1e1b3a",
            _placeholder: { color: "#a29fc4" },
            _focus: {
              boxShadow: "none",
            },
          },
        },
      },
      defaultProps: {
        variant: "outline",
      },
    },
    Select: {
      baseStyle: {
        field: {
          fontWeight: 400,
          borderRadius: "12px",
        },
      },
      variants: {
        outline: {
          field: sharedFieldStyles,
        },
      },
      defaultProps: {
        variant: "outline",
      },
    },
    Textarea: {
      baseStyle: {
        fontWeight: 400,
        borderRadius: "12px",
      },
      variants: {
        outline: sharedFieldStyles,
      },
      defaultProps: {
        variant: "outline",
      },
    },
  },
};
