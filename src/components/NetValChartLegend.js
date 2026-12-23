import * as React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function NetValChartLegend({
  theme,
  items = [{ label: "ALL", color: theme.palette.grey[300] }],
}) {
  return (
    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
      {items.map(({ label, color }) => (
        <Typography
          key={label}
          variant="caption"
          color="inherit"
          sx={{ mr: 1 }}
        >
          <span style={{ marginRight: "8px", color }}>●</span>
          {label}
        </Typography>
      ))}
    </Box>
  );
}
