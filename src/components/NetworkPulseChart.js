import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Typography } from "@mui/material";
import OnetWatermarkBox from "./OnetWatermarkBox";
import { useAvgBlockTime } from "./AvgBlockTime";

import {
  useGetBlocksQuery,
  selectLastXBlocks,
} from "../features/api/blocksSlice";

// approximate duration of `seconds`, e.g. `~45min`, `~1hr` or `~1.5hr`.
// NOTE: from 55 minutes it is shown in hours
const formatDuration = (seconds) => {
  const minutes = Math.round(seconds / 60);
  return minutes < 55
    ? `~${minutes}min`
    : `~${Math.round(seconds / 360) / 10}hr`;
};

function LegendButton({ color, label, toggleLabel, onToggle }) {
  return (
    <Button
      title={toggleLabel}
      variant="text"
      disableElevation
      disableRipple
      onClick={onToggle}
    >
      <span style={{ marginRight: "8px", color }}>●</span>
      {label}
    </Button>
  );
}

const renderTooltip = (props, theme) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0] && payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: "#fff",
          p: 2,
          m: 0,
          borderRadius: 1,
          boxShadow:
            "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
        }}
      >
        <Box sx={{ mb: 2 }}>
          <Typography component="div" variant="caption" color="inherit">
            <b>Finalized block</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>{`#${data.block}`}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: "192px" }}>
          <Typography component="div" variant="caption" color="inherit">
            Backing Vote Ratio:{" "}
            <b>{Math.round(data.bvr * 1000000) / 1000000}</b>
          </Typography>
          <Typography
            component="div"
            variant="caption"
            color="inherit"
            gutterBottom
          >
            Bitfields Availability Ratio:{" "}
            <b>{Math.round(data.bar * 1000000) / 1000000}</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <span
              style={{
                marginRight: "8px",
                color: theme.palette.primary.main,
              }}
            >
              ●
            </span>
            Backing Votes: <b>{data.votes}</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <span
              style={{
                marginRight: "8px",
                color: theme.palette.grey[500],
              }}
            >
              ●
            </span>
            Bitfields Availability: <b>{data.bitfields}</b>
          </Typography>
        </Box>
      </Box>
    );
  }

  return null;
};

export default function NetworkPulseChart({ sessionIndex, skip }) {
  const theme = useTheme();
  const [dataKey, setDataKey] = React.useState("votes");
  const { isFetching: isFetchingCurrent } = useGetBlocksQuery(
    { session: sessionIndex, stats: true },
    { skip },
  );
  const { isFetching: isFetchingPrevious } = useGetBlocksQuery(
    { session: sessionIndex - 1, stats: true },
    { skip },
  );
  const blocks = useSelector(selectLastXBlocks);
  const avgBlockTime = useAvgBlockTime();

  if (isFetchingCurrent || isFetchingPrevious || blocks.length < 2) {
    return (
      <Box
        sx={{
          position: "relative",
          my: 1,
          width: "100%",
          height: 96,
          borderRadius: 3,
        }}
      >
        <OnetWatermarkBox size={48} />
      </Box>
    );
  }

  const timelineData = blocks
    .map((_, i) => {
      if (!isUndefined(blocks[i].stats) && !isUndefined(blocks[i - 1]?.stats)) {
        const votes =
          blocks[i].stats.ev + blocks[i].stats.iv + blocks[i].stats.mv;
        const previousVotes =
          blocks[i - 1].stats.ev +
          blocks[i - 1].stats.iv +
          blocks[i - 1].stats.mv;
        const bitfields = blocks[i].stats.ba;
        const previousBitfields = blocks[i - 1].stats.ba;
        return {
          block: blocks[i].block_number,
          bvr: 1 - blocks[i]._mvr,
          bar: blocks[i]._bar,
          votes: previousVotes < votes ? votes - previousVotes : 0,
          bitfields:
            previousBitfields < bitfields ? bitfields - previousBitfields : 0,
        };
      }
      return {
        block: blocks[i].block_number.format(),
        bvr: 1 - blocks[i]._mvr,
        bar: blocks[i]._bar,
        votes: 0,
        bitfields: 0,
      };
    })
    .filter((_, i) => !isUndefined(blocks[i]._mvr));

  // the series of the chart, toggled by the legend
  const isVotes = dataKey === "votes";
  const series = isVotes
    ? { label: "backing votes", color: theme.palette.primary.main }
    : { label: "bitfields availability", color: theme.palette.grey[500] };

  return (
    <Box
      sx={{
        my: 1,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 96,
        borderRadius: 3,
      }}
    >
      <Box
        sx={{
          mx: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ display: "flex" }}>
          <LegendButton
            color={series.color}
            label={series.label}
            toggleLabel={`show ${isVotes ? "bitfields availability" : "backing votes"}`}
            onToggle={() => setDataKey(isVotes ? "bitfields" : "votes")}
          />
        </Box>
        <Typography variant="caption" sx={{ alignSelf: "flex-end" }}>
          network pulse in the last{" "}
          {isUndefined(avgBlockTime)
            ? `${blocks.length} finalized blocks`
            : formatDuration(blocks.length * avgBlockTime)}
        </Typography>
      </Box>
      <Box sx={{ height: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={timelineData.slice(1)}
            margin={{ top: 5, right: 16, left: 16, bottom: 5 }}
          >
            <XAxis dataKey="block" hide={true} />
            <YAxis
              type="number"
              domain={["dataMin", "auto"]}
              yAxisId="yVotes"
              hide={true}
            />
            <Tooltip
              cursor={{ fill: theme.palette.divider }}
              offset={24}
              wrapperStyle={{ zIndex: 100 }}
              content={(props) => renderTooltip(props, theme)}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey={dataKey}
              yAxisId="yVotes"
              strokeWidth={1}
              stroke={series.color}
              fill="#F1F1F0"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
