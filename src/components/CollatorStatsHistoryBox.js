import * as React from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function CollatorStatsHistoryBox({ maxSessions }) {
  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        height: 96,
      }}
    >
      <Box
        sx={{ px: 1, display: "flex", flexDirection: "column", width: "100%" }}
      >
        <Typography variant="h5" sx={{ whiteSpace: "nowrap" }}>
          History Stats
        </Typography>
        <Typography variant="subtitle2" sx={{ whiteSpace: "nowrap" }}>
          {`From previous ${maxSessions.format()} sessions`}
        </Typography>
      </Box>
    </Box>
  );
}
