import * as React from "react";
import Box from "@mui/material/Box";
import onetSVG from "../assets/onet.svg";

export default function OnetWatermarkBox({ size = 64 }) {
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
        justifyContent: "flex-end",
        alignItems: "flex-end",
        borderRadius: "inherit",
        bgcolor: theme => theme.palette.grey[100],
      }}
    >
      <Box sx={{ display: "flex", opacity: 0.1 }}>
        <img src={onetSVG} width={size} height={size} alt="ONE-T logo" />
      </Box>
    </Box>
  );
}
