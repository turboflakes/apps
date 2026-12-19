import * as React from "react";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";

export default function PredictionStatBox({ label, value, caption, isFetching }) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down("xxl"));
  const height = isCompact ? 80 : 96;

  if (isFetching) {
    return (
      <Skeleton
        variant="rounded"
        sx={{
          width: "100%",
          height,
          borderRadius: 3,
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
          bgcolor: "white",
        }}
      />
    );
  }

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{ pl: 1, pr: 1, minWidth: 0, display: "flex", flexDirection: "column" }}
      >
        <Typography variant="caption" noWrap>
          {label}
        </Typography>
        <Typography variant={isCompact ? "h6" : "h5"} noWrap>
          {value ?? "-"}
        </Typography>
        {typeof caption === "string" ? (
          <Typography
            variant={isCompact ? "subtitle2" : "caption"}
            noWrap
            title={caption}
            sx={isCompact ? { lineHeight: 0.875 } : undefined}
          >
            {caption}
          </Typography>
        ) : (
          caption
        )}
      </Box>
    </Paper>
  );
}
