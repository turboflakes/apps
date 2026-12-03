import * as React from "react";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function ValCollationMetricBox({
  caption,
  value,
  subtitle,
  children,
}) {
  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: 80,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "left",
        }}
      >
        <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>
          {caption}
        </Typography>
        <Typography variant="h6" sx={{ width: "fit-content" }}>
          {value}
        </Typography>
        {children ?? (
          <Typography
            variant="subtitle2"
            sx={{ whiteSpace: "nowrap", lineHeight: 0.875, minHeight: "0.875em" }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
