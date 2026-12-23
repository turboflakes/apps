import * as React from "react";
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
  Legend,
  ResponsiveContainer,
} from "recharts";
import NetValChartLegend from "./NetValChartLegend";
import OnetWatermarkBox from "./OnetWatermarkBox";
import UpdatedAtBlockNumber, {
  latestNetstatsBlock,
} from "./UpdatedAtBlockNumber";

import { useGetSessionsQuery } from "../features/api/sessionsSlice";

const seriesItems = (theme) => [
  { label: "Active", color: theme.palette.grey[500] },
  { label: "Total", color: theme.palette.grey[200] },
];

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
            <b>Validators</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>{`session #${data.session.format()}`}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: "192px" }}>
          {[
            { ...seriesItems(theme)[0], value: data.active },
            { ...seriesItems(theme)[1], value: data.total },
          ].map(({ label, color, value }) => (
            <Typography component="div" variant="caption" key={label}>
              <span style={{ marginRight: "8px", color }}>●</span>
              {label}: <b>{value}</b> ({Math.round((value * 100) / data.total)}
              %)
            </Typography>
          ))}
        </Box>
      </Box>
    );
  }

  return null;
};

export default function NetValidatorsBox({ sessionIndex, maxSessions }) {
  const theme = useTheme();
  const { data, isSuccess, isFetching } = useGetSessionsQuery(
    {
      from: sessionIndex - maxSessions,
      to: sessionIndex - 1,
      netstats: true,
    },
    { skip: isNaN(sessionIndex) },
  );

  if (isFetching || isUndefined(data)) {
    return (
      // the same dimensions as the box
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: "100%",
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

  // NOTE: the validators are 0 while netstats are not yet available for the
  // latest session, in that case fall back to the most recent previous session that has it
  const sumOf = (s, field) =>
    !isUndefined(s.netstats)
      ? s.netstats.subsets.map((m) => m[field]).reduce((a, b) => a + b, 0)
      : 0;
  const activeValidators = (s) => sumOf(s, "vals_active");
  const totalValidators = (s) => sumOf(s, "vals_total");

  const latest = data
    .filter((s) => s.six <= sessionIndex - 1 && totalValidators(s) > 0)
    .sort((a, b) => b.six - a.six)[0];

  const activeValue = !isUndefined(latest) ? activeValidators(latest) : 0;
  const totalValue = !isUndefined(latest) ? totalValidators(latest) : 0;

  // sessions without values yet are not included in the timeline
  const timelineData = data
    .filter((s) => totalValidators(s) > 0)
    .map((s) => ({
      session: s.six,
      active: activeValidators(s),
      total: totalValidators(s),
    }));

  return (
    <Paper
      sx={{
        pt: 2,
        pl: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            minWidth: 0,
            justifyContent: "flex-end",
          }}
        >
          <Typography variant="caption" gutterBottom noWrap>
            <b>Active</b> and <b>Total Validators</b> by the end of the previous
            epoch
          </Typography>
          <Box sx={{ display: "flex", alignItems: "baseline", columnGap: 1 }}>
            <Typography variant="h4">{activeValue.format()}</Typography>
            <Typography variant="caption" color={theme.palette.grey[700]}>
              of {totalValue.format()}
            </Typography>
          </Box>
        </Box>
      </Box>
      <Box sx={{ height: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={timelineData}
            margin={{
              top: 8,
              right: 32,
              left: -24,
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
              // only the first, the middle and the last session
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
              style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <Tooltip
              cursor={{ fill: theme.palette.divider }}
              offset={24}
              wrapperStyle={{ zIndex: 100 }}
              content={(props) => renderTooltip(props, theme)}
            />
            {/* total first, the active ones are drawn on top */}
            <Area
              type="monotone"
              dataKey="total"
              strokeWidth={2}
              stroke={theme.palette.text.primary}
              fill={theme.palette.grey[200]}
            />
            <Area
              type="monotone"
              dataKey="active"
              strokeWidth={2}
              stroke={theme.palette.text.primary}
              fill={theme.palette.grey[500]}
            />
            <Legend
              verticalAlign="top"
              content={() =>
                NetValChartLegend({ theme, items: seriesItems(theme) })
              }
              height={24}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
      <UpdatedAtBlockNumber blockNumber={latestNetstatsBlock(data)} />
    </Paper>
  );
}
