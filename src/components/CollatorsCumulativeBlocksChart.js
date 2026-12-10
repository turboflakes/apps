import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import OnetWatermarkBox from "./OnetWatermarkBox";
import { useGetSlotsQuery } from "../features/api/slotsSlice";
import { selectAllSlotsAH } from "../features/api/slotsAHSlice";
import { selectAllSlotsPP } from "../features/api/slotsPPSlice";
import { selectAllSlotsBU } from "../features/api/slotsBUSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  isCollationAvailable,
  getCollationMaximumSlotsNumber,
  getCollationBlocksPerSlot,
} from "../constants";

// 1200 -> 1.2K
const compact = new Intl.NumberFormat("en", { notation: "compact" });

const selectSlots = {
  ah: selectAllSlotsAH,
  pp: selectAllSlotsPP,
  bu: selectAllSlotsBU,
};

const renderTooltip = (props) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: "#fff",
          p: 2,
          m: 0,
          minWidth: "160px",
          borderRadius: 1,
          boxShadow:
            "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
        }}
      >
        <Typography component="div" variant="caption" color="inherit">
          <b>Slot {data.ix.format()}</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit" paragraph>
          {data.blocks.format()} of {data.expectedBlocks.format()} blocks
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          {data.producedTotal.format()} of {data.expectedTotal.format()} blocks
          in total
        </Typography>
      </Box>
    );
  }
  return null;
};

export default function CollatorsCumulativeBlocksChart({ chainKey, onSwitch }) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  const maximumSlots = getCollationMaximumSlotsNumber(selectedChain);
  const blocksPerSlot = getCollationBlocksPerSlot(selectedChain, chainKey);
  // the same slots of the lane of the collators tab, requested only once
  useGetSlotsQuery(
    { chain_key: chainKey, number_last_slots: maximumSlots },
    { skip },
  );
  const slots = useSelector(
    (state) => selectSlots[chainKey]?.(state) ?? [],
    shallowEqual,
  );

  // a short slot expects the blocks it produced
  let producedTotal = 0;
  let expectedTotal = 0;
  const data = slots
    .slice(-maximumSlots)
    .map((slot) => {
      const blocks = slot.ab?.length ?? 0;
      const expectedBlocks = slot.is_short ? blocks : blocksPerSlot;
      producedTotal += blocks;
      expectedTotal += expectedBlocks;
      return {
        ix: slot.ix,
        blocks,
        expectedBlocks,
        producedTotal,
        expectedTotal,
      };
    });

  if (!data.length) {
    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: 320,
          borderRadius: 3,
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
        }}
      >
        <OnetWatermarkBox />
      </Box>
    );
  }

  return (
    <Paper
      sx={{
        position: "relative",
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 320,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box>
        <Typography variant="h6">Cumulative blocks</Typography>
        <Typography variant="subtitle2" sx={{ height: 16 }}>
          {`${producedTotal.format()} of ${expectedTotal.format()} blocks in the last ${data.length} slots`}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="1 4"
              vertical={false}
              horizontal={true}
            />
            <XAxis
              style={{ fontSize: "0.8rem" }}
              dataKey="ix"
              type="number"
              domain={["dataMin", "dataMax"]}
              tick={{ fontSize: 10 }}
              tickFormatter={(v) => Number(v).format()}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <YAxis
              style={{ fontSize: "0.8rem" }}
              allowDecimals={false}
              tickLine={false}
              width={48}
              tickFormatter={(v) => compact.format(v)}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <Tooltip content={renderTooltip} />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="expectedTotal"
              stroke={theme.palette.grey[500]}
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="producedTotal"
              stroke={theme.palette.text.primary}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
      {/* top right corner of the box */}
      {onSwitch && (
        <Box sx={{ position: "absolute", top: 8, right: 8, display: "flex" }}>
          <IconButton aria-label="switch-to-points" onClick={onSwitch}>
            <SwapHorizIcon fontSize="small" />
          </IconButton>
        </Box>
      )}
    </Paper>
  );
}
