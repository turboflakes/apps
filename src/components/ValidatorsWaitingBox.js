import * as React from "react";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Paper from "@mui/material/Paper";
import ValidatorsWaitingDataGrid from "./ValidatorsWaitingDataGrid";

export default function ValidatorsWaitingBox({
  sessionIndex,
  skip,
  chartsHidden,
  onToggleCharts,
  hideToggleCharts,
}) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: isBelowSm ? "656px" : "1040px",
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <ValidatorsWaitingDataGrid
        sessionIndex={sessionIndex}
        skip={skip}
        chartsHidden={chartsHidden}
        onToggleCharts={onToggleCharts}
        hideToggleCharts={hideToggleCharts}
      />
    </Paper>
  );
}
