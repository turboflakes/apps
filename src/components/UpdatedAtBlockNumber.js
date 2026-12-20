import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import isUndefined from "lodash/isUndefined";
import findLast from "lodash/findLast";
import Typography from "@mui/material/Typography";
import { useAvgBlockTime } from "./AvgBlockTime";
import { selectBestBlock } from "../features/api/blocksSlice";
import { selectBestBlockAH } from "../features/api/blocksAHSlice";
import { elapsedDisplay } from "../util/display";

export const latestNetstatsBlock = (sessions) =>
  findLast(sessions, (s) => !isUndefined(s.netstats?.block_number))?.netstats
    .block_number;

export default function UpdatedAtBlockNumber({ blockNumber, chainKey = "rc" }) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const avgBlockTime = useAvgBlockTime(chainKey);
  const best = useSelector(
    chainKey === "ah" ? selectBestBlockAH : selectBestBlock,
  );

  const ago =
    !isUndefined(blockNumber) &&
    !isUndefined(best) &&
    !isUndefined(avgBlockTime)
      ? ` (~${elapsedDisplay(Math.max(best.block_number - blockNumber, 0) * avgBlockTime)} ago)`
      : "";

  return (
    <Typography
      variant="caption"
      align="right"
      sx={{ mb: 1, mr: 3, color: theme.palette.grey[400] }}
    >
      {!isUndefined(blockNumber)
        ? `updated${isBelowSm ? "" : " at block"}${ago}`
        : ""}
    </Typography>
  );
}
