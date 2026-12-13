import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { useCollatorChainSessionsWindow } from "./CollatorChainDataGrid";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";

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
          <b>{data.name}</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit" paragraph>
          Session {data.six.format()}
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          {data.pb.format()} authored of {data.eb.format()} expected blocks
        </Typography>
      </Box>
    );
  }
  return null;
};

export default function CollatorChainBlocksLineChart({
  address,
  chainKey,
  isHistory = false,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const chainName = getCollationChainName(selectedChain, chainKey);
  const { sessions, maxSessions, selected } = useCollatorChainSessionsWindow(
    address,
    chainKey,
    isHistory,
  );

  // oldest to newest
  const data = sessions
    .filter((c) => !isUndefined(c.eb))
    .map((c) => ({ six: c.session, pb: c.pb, eb: c.eb, name: chainName }))
    .reverse();

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 448,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1 }}>
        <Typography variant="h6">Blocks per session</Typography>
        <Typography variant="subtitle2" sx={{ height: 16 }}>
          {isHistory && !isUndefined(selected)
            ? `At ${chainName} chain per ${chainName} session around session ${selected.format()}`
            : `At ${chainName} chain, current and previous ${maxSessions - 1} sessions`}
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
              dataKey="six"
              tickLine={true}
              tick={{ fontSize: 10 }}
              tickFormatter={(v) => Number(v).format()}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <YAxis
              style={{ fontSize: "0.8rem" }}
              allowDecimals={false}
              tickLine={false}
              width={32}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            {isHistory && data.some((d) => d.six === selected) ? (
              <ReferenceLine
                x={selected}
                stroke={theme.palette.grey[300]}
                strokeWidth={2}
              />
            ) : null}
            <Tooltip content={renderTooltip} />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="eb"
              stroke={theme.palette.grey[700]}
              strokeDasharray="4 4"
              dot={false}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="pb"
              stroke={theme.palette.text.primary}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}
