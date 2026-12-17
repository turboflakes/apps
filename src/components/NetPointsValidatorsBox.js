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
import NetStatToggle from "./NetStatToggle";
import NetValChartLegend from "./NetValChartLegend";
import OnetWatermarkBox from "./OnetWatermarkBox";
import UpdatedAtBlockNumber from "./UpdatedAtBlockNumber";
import { useGetSessionsQuery } from "../features/api/sessionsSlice";

import { convertToIU } from "../util/display";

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
            <b>Era Points</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>{`session #${data.session.format()} (${data.sessionIndex})`}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: "192px" }}>
          <Typography component="div" variant="caption">
            <span
              style={{
                marginRight: "8px",
                color: theme.palette.grey[300],
              }}
            >
              ●
            </span>
            ALL: <b>{data.total.format()}</b>
          </Typography>
        </Box>
      </Box>
    );
  }

  return null;
};

export default function NetPointsValidatorsBox({ sessionIndex, maxSessions }) {
  const theme = useTheme();
  const { data, isSuccess, isFetching } = useGetSessionsQuery(
    {
      from: sessionIndex - maxSessions,
      to: sessionIndex - 1,
      netstats: true,
    },
    { skip: isNaN(sessionIndex) },
  );
  const [key, setKey] = React.useState("vals_points_total");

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

  // NOTE: the value is 0 while netstats are not yet available for the latest session,
  // in that case fall back to the most recent previous session that has it
  const sessionValue = (s) =>
    !isUndefined(s.netstats)
      ? s.netstats.subsets.map((m) => m["vals_points_total"]).reduce((a, b) => a + b, 0)
      : 0;

  const latest = data
    .filter((s) => s.six <= sessionIndex - 1 && sessionValue(s) > 0)
    .sort((a, b) => b.six - a.six)[0];

  const mainValue = !isUndefined(latest) ? sessionValue(latest) : 0;

  // sessions without values yet are not included in the timeline
  const timelineData = data
    .filter((s) => sessionValue(s) > 0)
    .map((s, i) => ({
      session: s.six,
      sessionIndex: s.esix,
      total: sessionValue(s),
    // c100: !isUndefined(s.netstats) ?
    //   (s.netstats.subsets.filter(f => f.subset === "C100").length > 0 ? s.netstats.subsets.filter(f => f.subset === "C100")[0][key] : 0) : 0,
    // tvp: !isUndefined(s.netstats) ?
    //   (s.netstats.subsets.filter(f => f.subset === "TVP").length > 0 ? s.netstats.subsets.filter(f => f.subset === "TVP")[0][key] : 0) : 0,
    // others: !isUndefined(s.netstats) ?
    //   (s.netstats.subsets.filter(f => f.subset === "NONTVP").length > 0 ? s.netstats.subsets.filter(f => f.subset === "NONTVP")[0][key] : 0) : 0,
  }));

  const handleStatChanged = (newValue) => {
    setKey(`vals_points_${newValue}`);
  };

  return (
    <Paper
      sx={{
        pt: 2,
        pl: 2,
        display: "flex",
        // justifyContent: 'space-between',
        flexDirection: "column",
        // alignItems: 'center',
        width: "100%",
        height: "100%",
        borderRadius: 3,
        // borderTopLeftRadius: '24px',
        // borderTopRightRadius: '24px',
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column", minWidth: 0,
            justifyContent: "flex-end",
          }}
        >
          <Typography variant="caption" gutterBottom noWrap>
            Total <b>Era Points</b> by the end of the previous epoch
          </Typography>
          <Typography variant="h4">
            {!isUndefined(mainValue) ? mainValue.format() : 0}
          </Typography>
        </Box>
        <NetStatToggle onChange={handleStatChanged} />
      </Box>
      <Box sx={{ height: "100%" }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            // width="100%"
            // height="100"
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
              angle={-30}
              tickMargin={8}
              style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <YAxis
              type="number"
              // domain={['dataMin', 'dataMax']}
              style={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
              tickFormatter={(a) => convertToIU(a, 0)}
            />
            <Tooltip
              cursor={{ fill: theme.palette.divider }}
              offset={24}
              wrapperStyle={{ zIndex: 100 }}
              content={(props) => renderTooltip(props, theme)}
            />
            {/* <Area
              type="monotone"
              stackId="1"
              dataKey="c100"
              strokeWidth={0}
              fill={theme.palette.grey[900]}
            />
            <Area
              type="monotone"
              stackId="1"
              dataKey="others"
              strokeWidth={0}
              fill={theme.palette.grey[200]}
            />
            <Area
              type="monotone"
              stackId="1"
              dataKey="tvp"
              strokeWidth={0}
              fill={theme.palette.semantics.blue}
            />*/}

            <Area
              type="monotone"
              stackId="1"
              dataKey="total"
              strokeWidth={2}
              stroke={theme.palette.text.primary}
              fill={theme.palette.grey[300]}
            />

            <Legend
              verticalAlign="top"
              content={() => NetValChartLegend({ theme })}
              height={24}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Box>
      <UpdatedAtBlockNumber
        blockNumber={latest?.netstats?.block_number}
      />
    </Paper>
  );
}
