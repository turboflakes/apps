import * as React from "react";
import { useSelector } from "react-redux";
import Paper from "@mui/material/Paper";
import ValidatorsHistoryDataGrid from "./ValidatorsHistoryDataGrid";
import { selectChain } from "../features/chain/chainSlice";
import { Typography } from "@mui/material";

export default function ValidatorsHistoryInsights({ skip, chartsHidden, onToggleCharts }) {
  const selectedChain = useSelector(selectChain);
  return (
    <Paper
      sx={{
        position: "relative",
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: selectedChain === "polkadot" ? "1104px" : "1474px",
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <ValidatorsHistoryDataGrid
        chartsHidden={chartsHidden}
        onToggleCharts={onToggleCharts}
      />
    </Paper>
  );
}
