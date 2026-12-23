import * as React from "react";
import { useSelector } from "react-redux";
import { useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import PoolHistoryToggle from "./PoolHistoryToggle";
import OnetWatermarkBox from "./OnetWatermarkBox";
import UpdatedAtBlockNumber from "./UpdatedAtBlockNumber";
import { useGetPoolsQuery } from "../features/api/poolsSlice";
import {
  selectPoolMembersBySessions,
  selectPoolStakedBySessions,
  selectPoolRewardBySessions,
  selectPoolAvailableSessionsBySessions,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { selectPoolBySessionAndPoolId } from "../features/api/poolsSlice";
import { selectMaxHistorySessions } from "../features/layout/layoutSlice";
import { selectChain, selectChainInfo } from "../features/chain/chainSlice";
import { stakeDisplay } from "../util/display";
import { getSessionsPerDayTarget } from "../constants";

const LABEL = {
  members: "Members",
  staked: "Staked",
  reward: "Pending Rewards",
};

const renderTooltip = (props, theme, selectedKey, selectedChainInfo) => {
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
            <b>Timeline</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>{`session #${data.session.format()}`}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: "192px" }}>
          <Typography component="div" variant="caption">
            <span
              style={{ marginRight: "8px", color: theme.palette.text.primary }}
            >
              ●
            </span>
            {LABEL[selectedKey]}:{" "}
            <b>
              {["reward", "staked"].includes(selectedKey)
                ? stakeDisplay(
                    data[selectedKey],
                    selectedChainInfo,
                    2,
                    true,
                    true,
                  )
                : data[selectedKey]}
            </b>
          </Typography>
        </Box>
      </Box>
    );
  }

  return null;
};

const buildChangeCaption = (values, key, chainInfo, sessionsPerDay) => {
  const firstValue = values[0];
  const lastValue = values[values.length - 1];
  const sessionsCount = values.length - 1;
  if (
    !Number.isFinite(firstValue) ||
    !Number.isFinite(lastValue) ||
    sessionsCount <= 0
  ) {
    return null;
  }
  const diff = lastValue - firstValue;
  const percentage = firstValue !== 0 ? (Math.abs(diff) / firstValue) * 100 : 0;
  const diffFormatted = ["reward", "staked"].includes(key)
    ? stakeDisplay(Math.abs(diff), chainInfo, 2, true, true, true)
    : Math.abs(diff).format();
  const hours = (sessionsCount * 24) / sessionsPerDay;
  const days = Math.round(hours / 24);
  const hoursRounded = Math.max(Math.round(hours), 1);
  const span =
    days >= 1
      ? `${days} day${days > 1 ? "s" : ""}`
      : `${hoursRounded} hour${hoursRounded > 1 ? "s" : ""}`;
  return {
    text:
      diff === 0
        ? `No change in the last ${span}`
        : `${diff > 0 ? "↑" : "↓"} ${diffFormatted}${
            firstValue !== 0 ? ` (${parseFloat(percentage.toFixed(1))}%)` : ""
          } in the last ${span}`,
    title: `${sessionsCount} session${sessionsCount > 1 ? "s" : ""}`,
  };
};

export default function NetPoolHistoryBox({ sessionIndex, skip }) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const [key, setKey] = React.useState("members");
  const selectedChain = useSelector(selectChain);
  const selectedChainInfo = useSelector(selectChainInfo);
  const maxSessions = useSelector(selectMaxHistorySessions);
  const { isFetching, isSuccess } = useGetPoolsQuery(
    {
      from: sessionIndex - maxSessions,
      to: sessionIndex - 1,
      stats: true,
    },
    { skip },
  );
  const pool = useSelector((state) =>
    selectPoolBySessionAndPoolId(state, sessionIndex - 1, 1),
  );
  const historySessionIds = buildSessionIdsArrayHelper(
    sessionIndex - 1,
    maxSessions,
  );

  const availableHistorySessionIds = useSelector((state) =>
    selectPoolAvailableSessionsBySessions(state, historySessionIds),
  );

  const poolStats = {
    members: useSelector((state) =>
      selectPoolMembersBySessions(state, historySessionIds),
    ),
    staked: useSelector((state) =>
      selectPoolStakedBySessions(state, historySessionIds),
    ),
    reward: useSelector((state) =>
      selectPoolRewardBySessions(state, historySessionIds),
    ),
  };

  if (isFetching) {
    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: 409,
          borderRadius: 3,
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
        }}
      >
        <OnetWatermarkBox />
      </Box>
    );
  }

  if (!isSuccess) {
    return null;
  }

  const timelineData = availableHistorySessionIds.map((s, i) => ({
    session: s,
    members: poolStats[key][i],
    reward: poolStats[key][i],
    staked: poolStats[key][i],
  }));

  const yMax = Math.max(
    0,
    ...timelineData.map((d) => d[key]).filter((v) => Number.isFinite(v)),
  );
  const yTicks = yMax > 0 ? [0, yMax / 2, yMax] : undefined;

  const handleStatChanged = (newValue) => {
    setKey(newValue);
  };

  const mainValue = poolStats[key][availableHistorySessionIds.length - 1];
  const mainValueFormatted = !isUndefined(mainValue)
    ? ["reward", "staked"].includes(key)
      ? stakeDisplay(mainValue, selectedChainInfo, 4, true, true, true)
      : mainValue.format()
    : 0;

  const changeCaption = buildChangeCaption(
    timelineData.map((d) => d[key]),
    key,
    selectedChainInfo,
    getSessionsPerDayTarget(selectedChain),
  );

  return (
    <Paper
      sx={{
        pt: 2,
        pl: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 409,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
          }}
        >
          <Typography variant="caption" gutterBottom>
            Total {LABEL[key]}
          </Typography>
          <Box
            sx={{
              display: "flex",
              flexDirection: isBelowMd ? "column" : "row",
              alignItems: isBelowMd ? "flex-start" : "baseline",
              columnGap: 1,
            }}
          >
            <Typography variant={isBelowSm ? "h6" : "h4"}>
              {!isUndefined(mainValueFormatted) ? mainValueFormatted : 0}
            </Typography>
            {changeCaption ? (
              <Typography
                variant="caption"
                title={changeCaption.title}
                color={theme.palette.grey[700]}
              >
                {changeCaption.text}
              </Typography>
            ) : null}
          </Box>
        </Box>
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <PoolHistoryToggle onChange={handleStatChanged} />
        </Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={timelineData}
            margin={{
              top: 8,
              right: 32,
              left: -20,
              bottom: 16,
            }}
          >
            <CartesianGrid
              strokeDasharray="1 4"
              vertical={false}
              horizontal={true}
            />

            <XAxis
              dataKey="session"
              ticks={
                timelineData.length
                  ? [
                      ...new Set([
                        timelineData[0].session,
                        timelineData[Math.floor((timelineData.length - 1) / 2)]
                          .session,
                        timelineData[timelineData.length - 1].session,
                      ]),
                    ]
                  : undefined
              }
              tickMargin={8}
              style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />

            <YAxis
              type="number"
              angle={-30}
              yAxisId="axis_id"
              dataKey={key}
              domain={[0, "auto"]}
              ticks={yTicks}
              style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickFormatter={(a) =>
                ["reward", "staked"].includes(key)
                  ? stakeDisplay(a, selectedChainInfo, 0, true, false, true)
                  : a
              }
            />
            <Area
              yAxisId="axis_id"
              type="monotone"
              dataKey={key}
              strokeWidth={2}
              stroke={theme.palette.text.primary}
              fill={theme.palette.grey[200]}
            />
            <Tooltip
              cursor={{ fill: theme.palette.divider }}
              offset={24}
              wrapperStyle={{ zIndex: 100 }}
              content={(props) =>
                renderTooltip(props, theme, key, selectedChainInfo)
              }
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
      {/* the blocks of the pools are of the asset hub */}
      <UpdatedAtBlockNumber
        chainKey="ah"
        blockNumber={pool?.stats?.block_number}
      />
    </Paper>
  );
}
