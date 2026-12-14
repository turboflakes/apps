import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import DashboardGradesChart from "./DashboardGradesChart";
import { selectSessionCurrent } from "../features/api/sessionsSlice";

// a page with only the dashboard grades chart, centered
export default function GradesChartPage() {
  const theme = useTheme();
  const currentSession = useSelector(selectSessionCurrent);

  return (
    <Box
      sx={{
        // solid background, covering the hidden toolbar space of the layout
        mt: "-72px",
        pt: "72px",
        boxSizing: "border-box",
        height: "100vh",
        bgcolor: theme.palette.grey[50],
        // inverted colors, the hue rotation keeps the original hues
        filter: "invert(1) hue-rotate(180deg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <DashboardGradesChart sessionIndex={currentSession} showLegend={false} />
    </Box>
  );
}
