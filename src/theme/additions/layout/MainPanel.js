const MainPanel = {
  baseStyle: {
    float: "none",
    maxWidth: "100%",
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    position: "relative",
    zIndex: 1,
    overflow: "visible",
    transition: "margin-left 0.3s ease, width 0.3s ease",
  },
  variants: {
    main: {
      float: "none",
    },
    rtl: {
      float: "none",
    },
  },
  defaultProps: {
    variant: "main",
  },
};

export const MainPanelComponent = {
  components: {
    MainPanel,
  },
};
