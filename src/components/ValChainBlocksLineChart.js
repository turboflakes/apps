import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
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
import { useChainOpenSlot } from "./ValChainPointsChart";
import {
  useGetValidatorsQuery,
  selectEraRelayIds,
  selectEraRelayValidators,
} from "../features/api/validatorsSlice";
import { useGetSessionByIndexQuery } from "../features/api/sessionsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable, getCollationChainName } from "../constants";

const renderTooltip = (props, chainName) => {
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
          <b>{chainName}</b>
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

// Blocks authored and expected by a stash in a system chain on each relay
// session of the era, from the same data as `ValChainBlocksDonutChart`
export default function ValChainBlocksLineChart({
  address,
  chainKey,
  sessionIndex,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  const { isHistory, session, relayIds, previousSessions } = useSelector(
    (state) => selectEraRelayIds(state, sessionIndex),
  );
  useGetSessionByIndexQuery({ index: sessionIndex }, { skip: !isHistory });
  useGetValidatorsQuery(
    {
      address,
      number_last_sessions: previousSessions,
      stats: true,
      summary: false,
      fetch_peers: true,
    },
    { skip: skip || isUndefined(session) || previousSessions < 1 },
  );
  const relayValidators = useSelector(
    (state) => selectEraRelayValidators(state, address, sessionIndex),
    shallowEqual,
  );
  const { paraId } = useChainOpenSlot(address, chainKey, skip);

  if (isUndefined(session)) {
    return null;
  }

  const data = relayIds
    .map((six, i) => ({
      six,
      stats: relayValidators[i]?.collation_stats?.[paraId],
    }))
    .filter((d) => !isUndefined(d.stats))
    .map(({ six, stats }) => ({ six, pb: stats.pb, eb: stats.eb }));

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
          {`At ${getCollationChainName(selectedChain, chainKey)} per Relay session ${isHistory ? "during" : "since"} era ${session.eix.format()}${isHistory ? "" : " started"}`}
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
            {isHistory && data.some((d) => d.six === sessionIndex) ? (
              <ReferenceLine
                x={sessionIndex}
                stroke={theme.palette.grey[300]}
                strokeWidth={2}
              />
            ) : null}
            <Tooltip
              content={(props) =>
                renderTooltip(
                  props,
                  getCollationChainName(selectedChain, chainKey),
                )
              }
            />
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
