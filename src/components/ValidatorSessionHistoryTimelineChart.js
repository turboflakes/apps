import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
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
  ReferenceLine,
  ReferenceArea,
  CartesianGrid,
  Tooltip as TooltipChart,
  ResponsiveContainer,
  Rectangle,
  Legend,
} from "recharts";
import { Typography } from "@mui/material";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import CircleIcon from "@mui/icons-material/Circle";
import Spinner from "./Spinner";
import {
  useGetValidatorsQuery,
  selectValidatorsByAddressAndSessions,
  selectParaAuthoritySessionsByAddressAndSessions,
  selectCollatorsStatsBySessionAndAddress,
  withCollationStats,
} from "../features/api/validatorsSlice";
import { useGetCollatorsQuery } from "../features/api/collatorsSlice";
import { selectPointsShares } from "../features/api/pointsSharesSlice";
import { selectChain, selectChainInfo } from "../features/chain/chainSlice";
import {
  getCollationChainKeys,
  isCollationSessionRelayDefault,
} from "../constants";
import {
  selectSessionCurrent,
  selectSessionHistory,
  selectMVRBySessions,
  selectBARBySessions,
  selectSessionByIndex,
  sessionHistoryChanged,
  useGetSessionByIndexQuery,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { selectValProfileByAddress } from "../features/api/valProfilesSlice";
import { stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { gradeByRatios, gradeByValidator } from "../util/grade";
import {
  calculateMVR,
  calculateBAR,
  calculateMCR,
} from "../util/math";

const renderTooltip = (props, identiy, theme) => {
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
            <b>{identiy}</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>Session {data.session}</i>
          </Typography>
        </Box>
        {data.isAuth ? (
          <Box sx={{ minWidth: "192px" }}>
            {data.isPara ? (
              <Box>
                {data.collationPoints > 0 ? (
                  <Typography component="div" variant="caption" color="inherit">
                    <span
                      style={{
                        display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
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
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.grade[data.gradeValue],
                    }}
                  >
                    ❚
                  </span>
                  Backing Points: <b>{data.pvPoints.format()}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.secondary.main,
                    }}
                  >
                    ❚
                  </span>
                  Authored Block Points: <b>{data.abPoints.format()}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.red,
                    }}
                  >
                    ❚
                  </span>
                  Disputes: <b>{data.disputes.format()}</b>
                </Typography>
                {!isUndefined(data.collationMcr) ? (
                  <Typography component="div" variant="caption" color="inherit">
                    <span style={{ display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px", visibility: "hidden" }}>❚</span>
                    MCR: <b>{Math.round(data.collationMcr * 10000) / 10000}</b>
                  </Typography>
                ) : null}
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.primary.main,
                    }}
                  >
                    ●
                  </span>
                  MVR: <b>{Math.round(data.valMvr * 10000) / 10000}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.purple,
                    }}
                  >
                    ●
                  </span>
                  MVR (Val. Group {`${data.group}`}):{" "}
                  <b>{Math.round(data.valGroupMvr * 10000) / 10000}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.amber,
                    }}
                  >
                    ●
                  </span>
                  MVR (All Para-Authorities):{" "}
                  <b>{Math.round(data.sessionMvr * 10000) / 10000}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.darkBlue,
                    }}
                  >
                    ●
                  </span>
                  BAR: <b>{Math.round(data.valBar * 10000) / 10000}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.blue,
                    }}
                  >
                    ●
                  </span>
                  BAR (All Para-Authorities):{" "}
                  <b>{Math.round(data.sessionBar * 10000) / 10000}</b>
                </Typography>
                <Divider sx={{ my: 1 }} />
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography
                    component="div"
                    variant="subtitle2"
                    color="inherit"
                  >
                    Para-Authority
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Box
                      sx={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        bgcolor: theme.palette.grade[data.gradeValue],
                      }}
                    ></Box>
                    <Typography variant="caption" sx={{ ml: 1 }}>
                      <b>{data.gradeValue}</b>
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ) : (
              <Box>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.secondary.main,
                    }}
                  >
                    ❚
                  </span>
                  Authored Block Points: <b>{data.abPoints}</b>
                </Typography>
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                      color: theme.palette.semantics.amber,
                    }}
                  >
                    ●
                  </span>
                  MVR (All Para-Authorities):{" "}
                  <b>{Math.round(data.sessionMvr * 10000) / 10000}</b>
                </Typography>
                <Divider sx={{ my: 1 }} />
                <Typography component="div" variant="subtitle2" color="inherit">
                  Authority
                </Typography>
              </Box>
            )}
          </Box>
        ) : (
          <Box>
            <Box>
              <Typography component="div" variant="caption" color="inherit">
                <span
                  style={{
                    display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
                    color: theme.palette.semantics.amber,
                  }}
                >
                  ●
                </span>
                MVR (All Para-Authorities):{" "}
                <b>{Math.round(data.sessionMvr * 10000) / 10000}</b>
              </Typography>
              {data.collationPoints > 0 ? (
                <Typography component="div" variant="caption" color="inherit">
                  <span
                    style={{
                      display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px",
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
                {!isUndefined(data.collationMcr) ? (
                  <Typography component="div" variant="caption" color="inherit">
                    <span style={{ display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px", visibility: "hidden" }}>❚</span>
                    MCR: <b>{Math.round(data.collationMcr * 10000) / 10000}</b>
                  </Typography>
                ) : null}
            </Box>
            <Divider sx={{ my: 1 }} />
            <Typography component="div" variant="subtitle2" color="inherit">
              Not Authority
            </Typography>
          </Box>
        )}
      </Box>
    );
  }

  return null;
};

const renderLegend = (theme, hasCollation, collationGrade, backingGrade) => {
  return (
    <Box sx={{ mt: -1, mr: 9, display: "flex", justifyContent: "flex-end" }}>
      {hasCollation ? (
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{
              marginRight: "8px",
              color:
                theme.palette.grade[collationGrade] ?? theme.palette.grey[700],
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
            color: theme.palette.grade[backingGrade] ?? theme.palette.semantics.grey,
          }}
        >
          ❚
        </span>
        Backing Points
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.secondary.main }}
        >
          ❚
        </span>
        Authored Block Points
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.semantics.red }}
        >
          ❚
        </span>
        Disputes
      </Typography>
      {hasCollation ? (
        <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
          <span
            style={{ marginRight: "8px", color: theme.palette.semantics.green }}
          >
            ●
          </span>
          MCR
        </Typography>
      ) : null}
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span style={{ marginRight: "8px", color: theme.palette.primary.main }}>
          ●
        </span>
        MVR
      </Typography>
      <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
        <span
          style={{ marginRight: "8px", color: theme.palette.semantics.purple }}
        >
          ●
        </span>
        MVR (Val. Group)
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
          style={{
            marginRight: "8px",
            color: theme.palette.semantics.darkBlue,
          }}
        >
          ●
        </span>
        BAR
      </Typography>
      <Typography variant="caption" color="inherit">
        <span
          style={{ marginRight: "8px", color: theme.palette.semantics.blue }}
        >
          ●
        </span>
        BAR (All Para-Authorities)
      </Typography>
    </Box>
  );
};

function usePrevious(value) {
  const ref = React.useRef();
  React.useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}

export default function ValidatorSessionHistoryTimelineChart({
  address,
  maxSessions,
  noBorderRadius,
  showDark,
  noDots,
}) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const currentSession = useSelector(selectSessionCurrent);
  const historySession = useSelector(selectSessionHistory);
  const { isFetching: isFetchingSession } = useGetSessionByIndexQuery({
    index: historySession,
  });
  const { isFetching } = useGetValidatorsQuery({
    address: address,
    number_last_sessions: maxSessions,
    summary: true,
    stats: false,
    fetch_peers: true,
  });
  const historySessionIds = buildSessionIdsArrayHelper(
    currentSession - 1,
    maxSessions,
  );
  const validators = useSelector((state) =>
    selectValidatorsByAddressAndSessions(state, address, historySessionIds),
  );
  // the collation by chain of the sessions, to grade a metanode with the
  // weights (only by relay chain session). At most three collation chains
  const selectedChain = useSelector(selectChain);
  const collationChainKeys = getCollationChainKeys(selectedChain);
  const skipCollators =
    isUndefined(address) || !isCollationSessionRelayDefault(selectedChain);
  const collatorsArgs = (i) => ({
    chain_key: collationChainKeys[i],
    address,
    number_last_sessions: maxSessions,
  });
  const collatorsOptions = (i) => ({
    skip: skipCollators || isUndefined(collationChainKeys[i]),
  });
  useGetCollatorsQuery(collatorsArgs(0), collatorsOptions(0));
  useGetCollatorsQuery(collatorsArgs(1), collatorsOptions(1));
  useGetCollatorsQuery(collatorsArgs(2), collatorsOptions(2));
  const collatorsStats = useSelector(selectCollatorsStatsBySessionAndAddress);
  const pointsShares = useSelector(selectPointsShares);
  const allMVRs = useSelector((state) =>
    selectMVRBySessions(state, historySessionIds),
  );
  const allBARs = useSelector((state) =>
    selectBARBySessions(state, historySessionIds),
  );

  const chainInfo = useSelector(selectChainInfo);
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const validatorName = valProfile?.identity
    ? valProfile._identity
    : stashDisplay(chainAddress(address, chainInfo?.ss58Format));
  const paraSessions = useSelector((state) =>
    selectParaAuthoritySessionsByAddressAndSessions(
      state,
      address,
      historySessionIds,
    ),
  );
  const prevCount = usePrevious(paraSessions.length);
  const historySessionSelected = useSelector((state) =>
    selectSessionByIndex(state, historySession),
  );

  if (
    isFetching ||
    isUndefined(paraSessions) ||
    isUndefined(historySessionSelected)
  ) {
    return (
      <Skeleton
        variant="rounded"
        sx={{
          width: "100%",
          minHeight: 400,
          borderRadius: noBorderRadius ? 0 : 3,
          boxShadow: showDark
            ? "rgba(149, 157, 165, 0) 0px 8px 24px"
            : "rgba(149, 157, 165, 0.2) 0px 8px 24px",
          bgcolor: showDark
            ? theme.palette.background.secondary
            : theme.palette.background.primary,
        }}
      />
    );
  }

  if (
    !isUndefined(prevCount) &&
    paraSessions.length > 0 &&
    prevCount !== paraSessions.length
  ) {
    setTimeout(
      () =>
        dispatch(sessionHistoryChanged(paraSessions[paraSessions.length - 1])),
      100,
    );
  }

  if (
    validators.filter((v) => !isUndefined(v)).length !== maxSessions ||
    allMVRs.length !== maxSessions
  ) {
    return null;
  }

  const data = validators.map((v, i) => {
    const mvr =
      v.is_para && !isUndefined(v.para_summary)
        ? calculateMVR(
            v.para_summary?.ev,
            v.para_summary?.iv,
            v.para_summary?.mv,
          )
        : 0;
    const bar =
      v.is_para && !isUndefined(v.para)
        ? calculateBAR(v.para?.bitfields?.ba, v.para?.bitfields?.bu)
        : 0;
    const mcr =
      v.is_collator && !isUndefined(v.collation_summary)
        ? calculateMCR(v.collation_summary.eb, v.collation_summary.pb)
        : undefined;
    const gradeValue = gradeByValidator(
      withCollationStats(v, collatorsStats),
      pointsShares,
    );
    return {
      session: v.session,
      isAuth: v.is_auth ? 1 : 0,
      isPara: v.is_para ? 1 : 0,
      abPoints: v.is_auth ? v.auth.ab.length * 20 : 0,
      pvPoints:
        v.is_para && v.auth.ep - v.auth.sp >= v.auth.ab.length * 20
          ? v.auth.ep - v.auth.sp - v.auth.ab.length * 20
          : 0,
      collationPoints: v.is_collator ? (v.collation_summary?.pt ?? 0) : 0,
      collationMcr: mcr,
      collationGrade: isUndefined(mcr)
        ? undefined
        : gradeByRatios(undefined, undefined, mcr),
      gradeValue: gradeValue,
      valMvr: mvr,
      valBar: bar,
      valGroupMvr: v.is_para ? v._val_group_mvr : 0,
      disputes:
        v.is_para && !isUndefined(v.para) && !isUndefined(v.para.disputes)
          ? v.para.disputes.length
          : 0,
      group: v.is_para ? v.para.group : "",
      sessionMvr: allMVRs[i],
      sessionBar: allBARs[i],
    };
  });

  const hasCollation = data.some((d) => d.collationPoints > 0);
  const selectedData = data.find((d) => d.session === historySession);
  const collationGrade = selectedData?.collationGrade;
  const backingGrade = selectedData?.gradeValue;

  const totalDisputes = validators
    .map((v) =>
      v.is_para && !isUndefined(v.para) && !isUndefined(v.para.disputes)
        ? v.para.disputes.length
        : 0,
    )
    .reduce((a, b) => a + b, 0);

  const handleClick = (newSession) => {
    if (historySession !== newSession) {
      setTimeout(() => dispatch(sessionHistoryChanged(newSession)), 50);
    }
  };

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minHeight: noDots ? 256 : 400,
        borderRadius: noBorderRadius ? 0 : 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          mb: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ minHeight: 42 }}>
          <Typography variant="h6">History Timeline of {validatorName}</Typography>
          <Typography variant="subtitle2">
            Session {historySessionSelected.six.format()} at Era{" "}
            {historySessionSelected.eix.format()} selected
          </Typography>
        </Box>
      </Box>
      <ResponsiveContainer width="100%" height={228}>
        <ComposedChart
          height={228}
          data={data}
          margin={{
            top: 8,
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
          {noDots || !data.some((d) => d.session === historySession) ? null : (
            <ReferenceArea
              x1={historySession}
              x2={historySession}
              fill={theme.palette.grey[300]}
              fillOpacity={0.5}
              ifOverflow="visible"
            />
          )}

          {/* is_authority */}
          <YAxis
            yAxisId="rightAuth"
            orientation="right"
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1, width: 100 }}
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

          <ReferenceLine
            x={historySession}
            stroke={theme.palette.grey[700]}
            strokeWidth={2}
          />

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
            width={64}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1, width: 100 }}
          />
          <Bar
            dataKey="abPoints"
            stackId="points"
            barSize={12}
            fill={theme.palette.semantics.grey}
          />
          <Bar
            dataKey="pvPoints"
            stackId="points"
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
                cursor="pointer"
                onClick={() => handleClick(entry.session)}
                fill={theme.palette.grade[entry.gradeValue]}
              />
            ))}
          </Bar>
          {/* the points of the collation on top of the others */}
          <Bar
            dataKey="collationPoints"
            stackId="points"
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
                cursor="pointer"
                onClick={() => handleClick(entry.session)}

                fill={
                  theme.palette.grade[entry.collationGrade] ??
                  theme.palette.grey[700]
                }
              />
            ))}
          </Bar>

          {/* mvr & group mvr */}
          <YAxis
            yAxisId="rightMVR"
            orientation="right"
            width={64}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1, width: 100 }}
          />
          <Line
            yAxisId="rightMVR"
            type="monotone"
            dataKey="valMvr"
            dot={false}
            stroke={theme.palette.primary.main}
            strokeWidth={2}
          />
          <Line
            yAxisId="rightMVR"
            type="monotone"
            dataKey="valGroupMvr"
            dot={false}
            stroke={theme.palette.semantics.purple}
            strokeWidth={2}
          />
          <Line
            yAxisId="rightMVR"
            type="monotone"
            dataKey="sessionMvr"
            dot={false}
            stroke={theme.palette.semantics.amber}
            strokeWidth={2}
          />

          {/* BAR */}
          <YAxis
            yAxisId="rightBAR"
            orientation="right"
            width={64}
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
            dataKey="valBar"
            dot={false}
            stroke={theme.palette.semantics.darkBlue}
            strokeWidth={2}
          />
          <Line
            yAxisId="rightBAR"
            type="monotone"
            dataKey="sessionBar"
            dot={false}
            stroke={theme.palette.semantics.blue}
            strokeWidth={2}
          />

          {hasCollation ? (
            <>
              <YAxis yAxisId="rightMCR" orientation="right" hide={true} />
              <Line
                yAxisId="rightMCR"
                type="monotone"
                dataKey="collationMcr"
                dot={false}
                stroke={theme.palette.semantics.green}
                strokeWidth={2}
              />
            </>
          ) : null}

          {/* disputes */}
          {totalDisputes > 0 ? (
            <YAxis
              type="number"
              yAxisId="rightDisputes"
              hide={true}
              width={64}
              style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1, width: 100 }}
            />
          ) : null}
          {totalDisputes > 0 ? (
            <Bar
              dataKey="disputes"
              yAxisId="rightDisputes"
              barSize={6}
              shape={<Rectangle radius={[8, 8, 0, 0]} />}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  cursor="pointer"
                  onClick={() => handleClick(entry.session)}
                  fill={theme.palette.semantics.red}
                />
              ))}
            </Bar>
          ) : null}

          <TooltipChart
            cursor={{ fill: theme.palette.divider }}
            offset={24}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) =>
              renderTooltip(
                props,
                validatorName,
                theme,
              )
            }
          />
          <Legend
            verticalAlign="top"
            content={() => renderLegend(theme, hasCollation, collationGrade, backingGrade)}
            height={24}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <Box sx={{ position: "relative", mt: noDots ? 1 : 2 }}>
        <Box
          sx={{
            position: "absolute",
            top: 0,
            right: 0,
            width: 128,
            height: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isFetchingSession ? <Spinner size={24} /> : null}
        </Box>
      {!noDots ? (
        <Box
          sx={{
            ml: "64px",
            mr: "128px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Box
            sx={{
              width: "100%",
              display: "flex",
              mb: "8px",
              minHeight: 44,
            }}
          >
            {data.map((d, i) => (
              <Box
                key={i}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                {d.isPara ? (
                  <Tooltip
                    title={`Grade ${d.gradeValue} at Session ${d.session.format()}`}
                  >
                    <IconButton
                      aria-label={d.session}
                      onClick={() => handleClick(d.session)}
                      size="small"
                      sx={{
                        width: "100%",
                        maxWidth: 24,
                        minWidth: 0,
                        aspectRatio: "1 / 1",
                        p: 0,
                        position: "relative",
                        ...(historySession === d.session && {
                          "&::after": {
                            content: '""',
                            position: "absolute",
                            left: "50%",
                            bottom: -4,
                            width: "50%",
                            height: 2,
                            transform: "translateX(-50%)",
                            borderRadius: 1,
                            bgcolor: theme.palette.text.primary,
                          },
                        }),
                      }}
                    >
                      <CircleIcon
                        fontSize="inherit"
                        sx={{
                          width: "75%",
                          height: "75%",
                          color: theme.palette.grade[d.gradeValue],
                        }}
                      />
                    </IconButton>
                  </Tooltip>
                ) : null}
                {d.isPara && historySession === d.session ? (
                  <Typography
                    variant="caption"
                    sx={{
                      mt: "6px",
                      fontSize: "0.8rem",
                      lineHeight: 1,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {d.session.format()}
                  </Typography>
                ) : null}
              </Box>
            ))}
          </Box>
        </Box>
      ) : <Box sx={{ height: 28 }} />}
      </Box>
    </Paper>
  );
}
