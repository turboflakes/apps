import * as React from "react";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Typography } from "@mui/material";
import isUndefined from "lodash/isUndefined";
import AvgBlockTime, { useAvgBlockTime } from "./AvgBlockTime";

export default function AvgBlockTimeBoxHeader({ dark, chain_key = "rc" }) {
  const theme = useTheme();
  const avgBlockTime = useAvgBlockTime(chain_key);

  return (
    <Box
      sx={{
        mx: 2,
        display: "flex",
        alignItems: "flex-start",
      }}
    >
      <Box
        sx={{
          mx: 2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
        }}
      >
        <Typography
          variant="caption1"
          color={dark ? theme.palette.text.secondary : "default"}
          sx={{ whiteSpace: "nowrap" }}
        >
          avg block time
        </Typography>
        <Typography
          variant="h6"
          color={
            dark ? theme.palette.text.secondary : theme.palette.text.primary
          }
        >
          {isUndefined(avgBlockTime) ? (
            <Skeleton
              variant="rounded"
              sx={{
                display: "inline-block",
                width: 64,
                height: 8,
                bgcolor: theme.palette.grey[100],
                borderRadius: 3,
              }}
            />
          ) : (
            <AvgBlockTime chainKey={chain_key} />
          )}
        </Typography>
      </Box>
    </Box>
  );
}
