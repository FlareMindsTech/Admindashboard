import { extendTheme } from "@chakra-ui/react";
import { globalStyles } from "./styles";
import { breakpoints } from "./foundations/breakpoints";
import { buttonStyles } from "./components/button";
import { badgeStyles } from "./components/badge";
import { linkStyles } from "./components/link";
import { inputStyles } from "./components/input";
import { modalStyles } from "./components/modal";
import { tableStyles } from "./components/table";
import { CardComponent } from "./additions/card/Card";
import { MainPanelComponent } from "./additions/layout/MainPanel";
import { PanelContentComponent } from "./additions/layout/PanelContent";
import { PanelContainerComponent } from "./additions/layout/PanelContainer";

export default extendTheme(
  {
    config: {
      initialColorMode: "light",
      useSystemColorMode: false,
    },
    breakpoints,
  },
  globalStyles,
  buttonStyles,
  badgeStyles,
  linkStyles,
  inputStyles,
  modalStyles,
  tableStyles,
  CardComponent,
  MainPanelComponent,
  PanelContentComponent,
  PanelContainerComponent
);
