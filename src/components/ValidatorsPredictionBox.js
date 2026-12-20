import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Paper from "@mui/material/Paper";
import ValidatorsPredictionDataGrid from "./ValidatorsPredictionDataGrid";
import { selectChain } from "../features/chain/chainSlice";

export default function ValidatorsPredictionBox({
  target,
  skip,
  chartsHidden,
  onToggleCharts,
  hideToggleCharts,
}) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const selectedChain = useSelector(selectChain);
  return (
    <Paper
      sx={{
        p: 2,
        // m: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: isBelowSm ? "656px" : selectedChain === "polkadot" ? "1104px" : "1474px",
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <ValidatorsPredictionDataGrid
        target={target}
        skip={skip}
        chartsHidden={chartsHidden}
        onToggleCharts={onToggleCharts}
        hideToggleCharts={hideToggleCharts}
      />
    </Paper>
  );
}
