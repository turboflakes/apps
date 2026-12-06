import * as React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import onetSVG from "../assets/onet.svg";

export default function OnetWatermarkBox({ size = 64, bgcolor }) {
  return (
    <Box
      role="status"
      aria-label="watermark"
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 2,
        p: 2,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "flex-end",
        borderRadius: "inherit",
        bgcolor: bgcolor ?? ((theme) => theme.palette.grey[50]),
      }}
    >
      <Box sx={{ display: "flex", opacity: 0.1, mb: 1 }}>
        <img src={onetSVG} width={size} height={size} alt="ONE-T logo" />
      </Box>
      <Typography variant="caption" sx={{ opacity: 0.1 }}>
        Loading..
      </Typography>
    </Box>
  );
}
