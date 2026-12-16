import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import isNull from "lodash/isNull";
import { useTheme } from "@mui/material/styles";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  ComposedChart,
  Bar,
  Cell,
  Line,
  ReferenceArea,
  ReferenceLine,
  Rectangle,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { calculateMCR } from "../util/math";
import { gradeByRatios } from "../util/grade";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";
import { useGetSessionsQuery } from "../features/api/sessionsSlice";
import {
  selectIsCollationRelay,
  collationSessionsArgs,
} from "../features/api/collatorsSlice";
import CollatorsHistoryRangeBox, {
  useCollatorsHistorySessions,
} from "./CollatorsHistoryRangeBox";
import {
  selectCollatorsHistoryRange,
  collatorsHistoryRangeChanged,
} from "../features/layout/layoutSlice";

// width (px) of the axes of the chart
const AXIS_WIDTH = 64;

const renderLegend = (theme, isRelay) => (
  <Box sx={{ mt: -1, mr: 9, display: "flex", justifyContent: "flex-end" }}>
    {isRelay ? (
      <>
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{
              marginRight: "8px",
              color: theme.palette.semantics.purple,
            }}
          >
            ●
          </span>
          Collation Era Points
        </Typography>
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span style={{ marginRight: "8px", color: theme.palette.grey[300] }}>
            ❚
          </span>
          Collation Points
        </Typography>
      </>
    ) : (
      <>
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span style={{ marginRight: "8px", color: theme.palette.grey[500] }}>
            ❚
          </span>
          Authored Blocks
        </Typography>
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{ marginRight: "8px", color: theme.palette.semantics.red }}
          >
            ❚
          </span>
          Missed Blocks
        </Typography>
      </>
    )}
    <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
      <span style={{ marginRight: "8px", color: theme.palette.primary.main }}>
        ●
      </span>
      MCR
    </Typography>
  </Box>
);

const renderTooltip = ({ theme, chainName, isRelay, active, payload }) => {
  if (!active || !payload || !payload.length) {
    return null;
  }
  const data = payload[0].payload;
  return (
    <Box
      sx={{
        bgcolor: "#fff",
        p: 2,
        borderRadius: 1,
        boxShadow:
          "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
      }}
    >
      <Box sx={{ mb: 2 }}>
        <Typography component="div" variant="caption" color="inherit">
          <b>{chainName ? `${chainName} ` : ""}History</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          <i>Session {data.session.format()}</i>
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          <i>Era {data.era?.format() ?? "-"}</i>
        </Typography>
      </Box>
      {isRelay ? (
        <>
          <Typography component="div" variant="caption">
            <span
              style={{
                display: "inline-block",
                width: "16px",
                textAlign: "center",
                marginRight: "8px",
                color: theme.palette.grey[700],
              }}
            >
              ●
            </span>
            Collation Era Points: <b>{data.eraTotal.format()}</b>
          </Typography>
          <Typography component="div" variant="caption">
            <span
              style={{
                display: "inline-block",
                width: "16px",
                textAlign: "center",
                marginRight: "8px",
                color: theme.palette.grey[300],
              }}
            >
              ❚
            </span>
            Collation Points: <b>{data.points.format()}</b>
          </Typography>
        </>
      ) : (
        <>
          <Typography component="div" variant="caption">
            <span
              style={{
                display: "inline-block",
                width: "16px",
                textAlign: "center",
                marginRight: "8px",
                color:
                  theme.palette.grade[data.grade] ?? theme.palette.grey[500],
              }}
            >
              ❚
            </span>
            Authored Blocks: <b>{data.pb.format()}</b>
          </Typography>
          <Typography component="div" variant="caption">
            <span
              style={{
                display: "inline-block",
                width: "16px",
                textAlign: "center",
                marginRight: "8px",
                color: theme.palette.semantics.red,
              }}
            >
              ❚
            </span>
            Missed Blocks: <b>{data.mb.format()}</b>
          </Typography>
        </>
      )}
      <Typography component="div" variant="caption">
        <span
          style={{
            display: "inline-block",
            width: "16px",
            textAlign: "center",
            marginRight: "8px",
            color: theme.palette.primary.main,
          }}
        >
          ●
        </span>
        MCR:{" "}
        <b>
          {!isUndefined(data.mcr) ? Math.round(data.mcr * 10000) / 10000 : "-"}
        </b>
      </Typography>
    </Box>
  );
};

export default function CollatorsHistoryTimeline({ chainKey, maxSessions }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const chainName = getCollationChainName(selectedChain, chainKey);
  const isRelay = useSelector(selectIsCollationRelay);
  useGetSessionsQuery(collationSessionsArgs(isRelay, chainKey, maxSessions));
  const sessions = useCollatorsHistorySessions(chainKey, maxSessions);
  const range = useSelector((state) =>
    selectCollatorsHistoryRange(state, chainKey),
  );

  const data = React.useMemo(() => {
    const closed = sessions.map((s) => ({
      session: s.six,
      era: s.eix,
      points: s.stats?.pt ?? 0,
      pb: s.stats?.pb ?? 0,
      eb: s.stats?.eb ?? 0,
      mb: Math.max((s.stats?.eb ?? 0) - (s.stats?.pb ?? 0), 0),
      mcr: calculateMCR(s.stats?.eb, s.stats?.pb),
      grade: gradeByRatios(
        undefined,
        undefined,
        calculateMCR(s.stats?.eb, s.stats?.pb),
      ),
    }));
    return closed.map((s) => ({
      ...s,
      eraTotal: closed
        .filter((c) => c.era === s.era)
        .reduce((acc, c) => acc + c.points, 0),
    }));
  }, [sessions]);

  // sessions of the range selected
  const isSelected = (session) =>
    !isUndefined(range) &&
    !isNull(range) &&
    session >= range[0] &&
    session <= range[1];
  const selectedData = data.filter((d) => isSelected(d.session));

  const handleClick = (state) => {
    const session = state?.activeLabel;
    if (!isUndefined(session)) {
      dispatch(
        collatorsHistoryRangeChanged({ chainKey, range: [session, session] }),
      );
    }
  };

  const subtitle = !selectedData.length
    ? "\u00a0"
    : selectedData.length === 1
      ? `Session ${selectedData[0].session.format()} at Era ${selectedData[0].era?.format() ?? "-"} selected`
      : `Sessions ${selectedData[0].session.format()} to ${selectedData[selectedData.length - 1].session.format()} selected (${selectedData.length} sessions)`;

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box>
          <Typography variant="h6">
            History Timeline{chainName ? ` of ${chainName}` : ""}
          </Typography>
          <Typography variant="subtitle2">{subtitle}</Typography>
        </Box>
      </Box>
      <ResponsiveContainer width="100%" height={228}>
        <ComposedChart
          data={data}
          onClick={handleClick}
          margin={{ top: 8, right: 0, left: 0, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="1 4" vertical={false} />
          {selectedData.length ? (
            <ReferenceArea
              x1={selectedData[0].session}
              x2={selectedData[selectedData.length - 1].session}
              fill={theme.palette.grey[300]}
              fillOpacity={0.5}
            />
          ) : null}
          {selectedData.length === 1 ? (
            <ReferenceLine
              x={selectedData[0].session}
              stroke={theme.palette.grey[700]}
              strokeWidth={2}
            />
          ) : null}
          <XAxis
            dataKey="session"
            style={{ fontSize: "0.8rem" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            angle={-30}
            tickMargin={8}
          />
          <YAxis
            width={AXIS_WIDTH}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <Tooltip
            cursor={{ fill: theme.palette.divider }}
            offset={24}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) =>
              renderTooltip({ ...props, theme, chainName, isRelay })
            }
          />
          <Legend
            verticalAlign="top"
            content={() => renderLegend(theme, isRelay)}
            height={24}
          />
          {isRelay ? (
            <>
              <Bar
                dataKey="points"
                cursor="pointer"
                barSize={12}
                fill={theme.palette.grey[300]}
                radius={[8, 8, 0, 0]}
              >
                {data.map((entry) => (
                  <Cell
                    key={`cell-${entry.session}`}
                    fill={
                      theme.palette.grade[entry.grade] ??
                      theme.palette.grey[300]
                    }
                  />
                ))}
              </Bar>
              <YAxis
                yAxisId="rightPoints"
                orientation="right"
                width={AXIS_WIDTH}
                style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
                axisLine={{
                  stroke: theme.palette.semantics.purple,
                  strokeWidth: 1,
                }}
              />
              <Line
                yAxisId="rightPoints"
                type="step"
                dataKey="eraTotal"
                dot={false}
                stroke={theme.palette.semantics.purple}
                strokeWidth={2}
              />
            </>
          ) : (
            <>
              <Bar
                dataKey="mb"
                stackId="blocks"
                cursor="pointer"
                barSize={12}
                fill={theme.palette.semantics.red}
                shape={(props) => (
                  <Rectangle
                    {...props}
                    radius={props.payload.pb > 0 ? 0 : [8, 8, 0, 0]}
                  />
                )}
              />
              <Bar
                dataKey="pb"
                stackId="blocks"
                cursor="pointer"
                barSize={12}
                shape={(props) => (
                  <g>
                    <Rectangle {...props} radius={[8, 8, 0, 0]} />
                    {props.height > 0 && props.payload.mb > 0 ? (
                      <line
                        x1={props.x}
                        x2={props.x + props.width}
                        y1={props.y + props.height}
                        y2={props.y + props.height}
                        stroke={theme.palette.background.paper}
                        strokeWidth={1}
                      />
                    ) : null}
                  </g>
                )}
              >
                {data.map((entry) => (
                  <Cell
                    key={`cell-blocks-${entry.session}`}
                    fill={
                      theme.palette.grade[entry.grade] ??
                      theme.palette.grey[500]
                    }
                  />
                ))}
              </Bar>
            </>
          )}
          {/* mcr */}
          <YAxis
            yAxisId="rightMCR"
            orientation="right"
            width={AXIS_WIDTH}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.primary.main,
              strokeWidth: 1,
            }}
          />
          <Line
            yAxisId="rightMCR"
            type="monotone"
            dataKey="mcr"
            dot={false}
            stroke={theme.palette.primary.main}
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <CollatorsHistoryRangeBox
        chainKey={chainKey}
        maxSessions={maxSessions}
        insetLeft={AXIS_WIDTH}
        insetRight={(isRelay ? 2 : 1) * AXIS_WIDTH}
      />
    </Paper>
  );
}
