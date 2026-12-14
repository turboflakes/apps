import * as React from "react";
import { useSelector, useDispatch, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useTheme } from "@mui/material/styles";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import {
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  Cell,
  ReferenceArea,
  ReferenceLine,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Rectangle,
  Legend,
} from "recharts";
import { Typography } from "@mui/material";
import ValidatorsHistorySessionBox from "./ValidatorsHistorySessionBox";
import ValidatorsHistoryRangeBox from "./ValidatorsHistoryRangeBox";
import {
  selectSessionCurrent,
  selectSessionHistory,
  selectSessionHistoryRange,
  selectSessionByIndex,
  selectSessionsByIds,
  useGetSessionsQuery,
  selectMVRBySessions,
  selectBARBySessions,
  selectBackingPointsBySessions,
  selectAuthoredBlocksBySessions,
  selectDisputesBySessions,
  sessionHistoryChanged,
  sessionHistoryRangeChanged,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { gradeByRatios, collationScore } from "../util/grade";
import {
  selectCollationStatsBySession,
  selectCollationPointsBySession,
} from "../features/api/collationStatsSlice";
import { selectPointsShares } from "../features/api/pointsSharesSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationSessionRelayDefault } from "../constants";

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
            <b>History</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>Session {data.session?.format() ?? "-"}</i>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>Era {data.era?.format() ?? "-"}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: "192px" }}>
          <Box>
            {!isUndefined(data.collationPoints) ? (
              <Typography component="div" variant="caption" color="inherit">
                <span
                  style={{
                    display: "inline-block",
                    width: "16px",
                    textAlign: "center",
                    marginRight: "8px",
                    color:
                      theme.palette.grade[data.collationGrade] ??
                      theme.palette.grey[700],
                  }}
                >
                  ❚
                </span>
                Collation Points: <b>{data.collationPoints.format()}</b>
              </Typography>
            ) : null}
            <Typography component="div" variant="caption" color="inherit">
              <span
                style={{
                  display: "inline-block",
                  width: "16px",
                  textAlign: "center",
                  marginRight: "8px",
                  color:
                    theme.palette.grade[data.gradeValue] ??
                    theme.palette.semantics.grey,
                }}
              >
                ❚
              </span>
              Backing Points:{" "}
              <b>{!isUndefined(data.pvPoints) ? data.pvPoints.format() : ""}</b>
            </Typography>
            <Typography component="div" variant="caption" color="inherit">
              <span
                style={{
                  display: "inline-block",
                  width: "16px",
                  textAlign: "center",
                  marginRight: "8px",
                  color: theme.palette.semantics.grey,
                }}
              >
                ❚
              </span>
              Authored Block Points:{" "}
              <b>{!isUndefined(data.abPoints) ? data.abPoints.format() : ""}</b>
            </Typography>
            <Typography component="div" variant="caption" color="inherit">
              <span
                style={{
                  display: "inline-block",
                  width: "16px",
                  textAlign: "center",
                  marginRight: "8px",
                  color: theme.palette.semantics.amber,
                }}
              >
                ●
              </span>
              MVR (All Para-Authorities):{" "}
              <b>{Math.round(data.mvr * 10000) / 10000}</b>
            </Typography>
            <Typography component="div" variant="caption" color="inherit">
              <span
                style={{
                  display: "inline-block",
                  width: "16px",
                  textAlign: "center",
                  marginRight: "8px",
                  color: theme.palette.semantics.blue,
                }}
              >
                ●
              </span>
              BAR (All Para-Authorities):{" "}
              <b>{Math.round(data.bar * 10000) / 10000}</b>
            </Typography>
            {!isUndefined(data.mcr) ? (
              <Typography component="div" variant="caption" color="inherit">
                <span
                  style={{
                    display: "inline-block",
                    width: "16px",
                    textAlign: "center",
                    marginRight: "8px",
                    color: theme.palette.semantics.green,
                  }}
                >
                  ●
                </span>
                MCR (All Collators):{" "}
                <b>{Math.round(data.mcr * 10000) / 10000}</b>
              </Typography>
            ) : null}
            <Typography component="div" variant="caption" color="inherit">
              <span
                style={{
                  display: "inline-block",
                  width: "16px",
                  textAlign: "center",
                  marginRight: "8px",
                  color: theme.palette.semantics.red,
                  fontWeight: 600,
                }}
              >
                ❚
              </span>
              Disputes:{" "}
              <b>{!isUndefined(data.disputes) ? data.disputes.format() : ""}</b>
            </Typography>
          </Box>
        </Box>
      </Box>
    );
  }

  return null;
};

const AXIS_WIDTH = 64;

const renderLegend = (theme, isCollation, collationGrade, backingGrade) => {
  return (
    <Box sx={{ mt: -1, mr: 9, display: "flex", justifyContent: "flex-end" }}>
      {isCollation ? (
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{
              marginRight: "8px",
              color:
                theme.palette.grade[collationGrade] ?? theme.palette.primary.main,
            }}
          >
            ❚
          </span>
          Collation Points
        </Typography>
      ) : null}
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{
            marginRight: "8px",
            color:
              theme.palette.grade[backingGrade] ?? theme.palette.primary.main,
          }}
        >
          ❚
        </span>
        Backing Points
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.primary.main }}
        >
          ❚
        </span>
        Authored Block Points
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.semantics.amber }}
        >
          ●
        </span>
        MVR (All Para-Authorities)
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.semantics.blue }}
        >
          ●
        </span>
        BAR (All Para-Authorities)
      </Typography>
      {isCollation ? (
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{ marginRight: "8px", color: theme.palette.semantics.green }}
          >
            ●
          </span>
          MCR (All Collators)
        </Typography>
      ) : null}
      <Typography variant="caption" color="inherit">
        <span
          style={{
            marginRight: "8px",
            color: theme.palette.semantics.red,
            fontWeight: 600,
          }}
        >
          ❚
        </span>
        Disputes
      </Typography>
    </Box>
  );
};

export default function SessionHistoryTimelineChart({
  address,
  maxSessions,
  selection = "session",
  isFetching,
}) {
  const isRange = selection === "range";
  const theme = useTheme();
  const dispatch = useDispatch();
  const currentSession = useSelector(selectSessionCurrent);
  const historySession = useSelector(selectSessionHistory);
  const isCollation = !!isCollationSessionRelayDefault(
    useSelector(selectChain),
  );
  // loads the stats (and the collation stats by chain) of the sessions of the
  // timeline
  useGetSessionsQuery({
    number_last_sessions: maxSessions,
    stats: true,
    collation_stats: isCollation || undefined,
  });
  const historySessionIds = buildSessionIdsArrayHelper(
    currentSession - 1,
    maxSessions,
  );
  const allBackingPoints = useSelector((state) =>
    selectBackingPointsBySessions(state, historySessionIds),
  );
  const allAuthoredBlocks = useSelector((state) =>
    selectAuthoredBlocksBySessions(state, historySessionIds),
  );
  const allMvrs = useSelector((state) =>
    selectMVRBySessions(state, historySessionIds),
  );
  const allBars = useSelector((state) =>
    selectBARBySessions(state, historySessionIds),
  );
  const allDisputes = useSelector((state) =>
    selectDisputesBySessions(state, historySessionIds),
  );
  const historyRange = useSelector(selectSessionHistoryRange);
  // MCR of all the collators of a relay session, as in the grades: the one of
  // each chain averaged by the shares of the chains
  const pointsShares = useSelector(selectPointsShares);
  const allCollationPoints = useSelector(
    (state) =>
      historySessionIds.map((id) =>
        isCollation ? selectCollationPointsBySession(state, id) : undefined,
      ),
    shallowEqual,
  );
  const allMcrs = useSelector(
    (state) =>
      historySessionIds.map((id) => {
        const stats = isCollation
          ? selectCollationStatsBySession(state, id)
          : undefined;
        return stats
          ? collationScore(
              Object.fromEntries(stats.map((s) => [s.pid, s])),
              pointsShares,
            )?.mcr
          : undefined;
      }),
    shallowEqual,
  );

  // NOTE: shallowEqual, as the selector returns a new array on every call
  const allSessions = useSelector(
    (state) => selectSessionsByIds(state, historySessionIds),
    shallowEqual,
  );

  const data = historySessionIds.map((sessionId, i) => ({
    session: sessionId,
    era: allSessions[i]?.eix,
    gradeValue: gradeByRatios(allMvrs[i], 1 - allBars[i]),
    pvPoints: allBackingPoints[i],
    abPoints: allAuthoredBlocks[i] * 20,
    disputes: allDisputes[i],
    mvr: allMvrs[i],
    bar: allBars[i],
    mcr: allMcrs[i],
    collationPoints: allCollationPoints[i],
    collationGrade: isUndefined(allMcrs[i])
      ? undefined
      : gradeByRatios(undefined, undefined, allMcrs[i]),
  }));
  const hasDisputes = data.some((d) => d.disputes > 0);
  const selectedData = !isRange
    ? data.find((d) => d.session === historySession)
    : undefined;

  const handleClick = (state) => {
    const session = state?.activeLabel;
    if (isUndefined(session)) {
      return;
    }
    if (isRange) {
      dispatch(sessionHistoryRangeChanged([session, session]));
    } else if (historySession !== session) {
      dispatch(sessionHistoryChanged(session));
    }
  };

  const historySessionSelected = useSelector((state) =>
    selectSessionByIndex(state, historySession),
  );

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
      <Box>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Box>
            <Typography variant="h6">History Timeline</Typography>
            <Typography variant="subtitle2">
              {!isRange
                ? `Session ${historySessionSelected?.six?.format() ?? ""} at Era ${historySessionSelected?.eix?.format() ?? ""} selected`
                : historyRange[0] === historyRange[1]
                  ? `Session ${historyRange[0].format()} selected`
                  : `Sessions ${historyRange[0].format()} to ${historyRange[1].format()} selected`}
            </Typography>
          </Box>
        </Box>
      </Box>
      <ResponsiveContainer width="100%" height={228}>
        <ComposedChart
          onClick={handleClick}
          height={292}
          data={data}
          margin={{
            top: 0,
            right: 0,
            left: 0,
            bottom: 8,
          }}
        >
          <CartesianGrid
            strokeDasharray="1 4"
            vertical={false}
            horizontal={true}
          />

          {/* is_authority */}
          <YAxis
            yAxisId="rightAuth"
            orientation="right"
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.grey[300],
              strokeWidth: 1,
              width: 100,
            }}
            hide={true}
          />
          <Area
            yAxisId="rightAuth"
            type="step"
            dataKey="isAuth"
            activeDot={false}
            dot={false}
            fill={theme.palette.grey[100]}
            strokeWidth={0}
          />

          {/* background of the selected session (or range of sessions) */}
          <ReferenceArea
            x1={isRange ? historyRange[0] : historySession}
            x2={isRange ? historyRange[1] : historySession}
            fill={theme.palette.grey[300]}
            fillOpacity={0.5}
          />
          {!isRange ? (
            <ReferenceLine
              x={historySession}
              stroke={theme.palette.grey[700]}
              strokeWidth={2}
            />
          ) : null}

          {/* points */}
          <XAxis
            style={{ fontSize: "0.8rem" }}
            dataKey="session"
            type="category"
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            angle={-30}
            tickMargin={8}
          />
          <YAxis
            type="number"
            width={AXIS_WIDTH}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.grey[300],
              strokeWidth: 1,
              width: 100,
            }}
          />

          {/* points stacked: authored blocks, backing and collation */}
          <Bar
            dataKey="abPoints"
            stackId="points"
            cursor="pointer"
            barSize={12}
            fill={theme.palette.semantics.grey}
          />
          <Bar
            dataKey="pvPoints"
            stackId="points"
            cursor="pointer"
            barSize={12}
            shape={(props) => (
              <g>
                <Rectangle
                  {...props}
                  radius={props.payload.collationPoints > 0 ? 0 : [8, 8, 0, 0]}
                />
                {props.height > 0 && props.payload.abPoints > 0 ? (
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
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={theme.palette.grade[entry.gradeValue]}
              />
            ))}
          </Bar>
          {isCollation ? (
            <Bar
              dataKey="collationPoints"
              stackId="points"
              cursor="pointer"
              barSize={12}
              shape={(props) => (
                <g>
                  <Rectangle {...props} radius={[8, 8, 0, 0]} />
                  {props.height > 0 ? (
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
              {data.map((entry, index) => (
                <Cell
                  key={`cell-collation-${index}`}
                  fill={
                    theme.palette.grade[entry.collationGrade] ??
                    theme.palette.grey[700]
                  }
                />
              ))}
            </Bar>
          ) : null}

          {/* mvr & group mvr */}
          <YAxis
            yAxisId="rightMVR"
            orientation="right"
            width={AXIS_WIDTH}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.semantics.amber,
              strokeWidth: 1,
              width: 100,
            }}
          />
          {/* <Line yAxisId="rightMVR" type="monotone" dataKey="valMvr" dot={false} stroke={theme.palette.primary.main} />
          <Line yAxisId="rightMVR" type="monotone" dataKey="valGroupMvr" dot={false} stroke={theme.palette.semantics.purple} /> */}
          <Line
            yAxisId="rightMVR"
            type="monotone"
            dataKey="mvr"
            dot={false}
            stroke={theme.palette.semantics.amber}
            strokeWidth={2}
          />

          {/* BAR */}
          <YAxis
            yAxisId="rightBAR"
            orientation="right"
            width={AXIS_WIDTH}
            domain={["auto", "auto"]}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.semantics.blue,
              strokeWidth: 1,
              width: 100,
            }}
          />
          <Line
            yAxisId="rightBAR"
            type="monotone"
            dataKey="bar"
            dot={false}
            stroke={theme.palette.semantics.blue}
            strokeWidth={2}
          />

          {/* MCR of the collators (hidden axis, not to move the range slider) */}
          {isCollation ? (
            <>
              <YAxis yAxisId="rightMCR" orientation="right" hide={true} />
              <Line
                yAxisId="rightMCR"
                type="monotone"
                dataKey="mcr"
                dot={false}
                stroke={theme.palette.semantics.green}
                strokeWidth={2}
              />
            </>
          ) : null}

          {/* disputes */}
          <YAxis
            type="number"
            yAxisId="rightDisputes"
            hide={true}
            width={64}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{
              stroke: theme.palette.grey[300],
              strokeWidth: 1,
              width: 100,
            }}
          />
          {/* only drawn when there are disputes, so that it does not take a share of the width of the bars */}
          {hasDisputes ? (
            <Bar
              dataKey="disputes"
              yAxisId="rightDisputes"
              cursor="pointer"
              barSize={12}
              shape={<Rectangle radius={[8, 8, 0, 0]} />}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={theme.palette.semantics.red}
                />
              ))}
            </Bar>
          ) : null}

          <Tooltip
            cursor={{ fill: theme.palette.divider }}
            offset={24}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) => renderTooltip(props, theme)}
          />
          <Legend
            verticalAlign="top"
            content={() =>
              renderLegend(
                theme,
                isCollation,
                selectedData?.collationGrade,
                selectedData?.gradeValue,
              )
            }
            height={24}
          />
        </ComposedChart>
      </ResponsiveContainer>
      {isRange ? (
        <ValidatorsHistoryRangeBox
          maxSessions={maxSessions}
          insetLeft={AXIS_WIDTH}
          insetRight={2 * AXIS_WIDTH}
        />
      ) : (
        <ValidatorsHistorySessionBox
          maxSessions={maxSessions}
          insetLeft={AXIS_WIDTH}
          insetRight={2 * AXIS_WIDTH}
          isFetching={isFetching}
        />
      )}
    </Paper>
  );
}
