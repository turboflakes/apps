import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useTheme } from "@mui/material/styles";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import CircleIcon from "@mui/icons-material/Circle";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Cell,
  ReferenceLine,
  ReferenceArea,
  CartesianGrid,
  Tooltip as TooltipChart,
  ResponsiveContainer,
  Legend,
  Rectangle,
} from "recharts";
import {
  useCollatorChainSessions,
} from "./CollatorChainDataGrid";
import { selectChain } from "../features/chain/chainSlice";
import {
  selectSessionHistory,
  sessionHistoryChanged,
} from "../features/api/sessionsSlice";
import {
  selectMaxHistorySessions,
  selectCollationSessionHistory,
  collationSessionHistoryChanged,
} from "../features/layout/layoutSlice";
import {
  getCollationChainName,
  isCollationSessionRelayDefault,
} from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";
import { nameDisplay, stashDisplay } from "../util/display";
import { selectCollatorIdentityByAddress } from "../features/api/collatorProfilesSlice";

const renderTooltip = ({ active, payload }, identiy, theme) => {
  if (!active || !payload || !payload.length) {
    return null;
  }
  const data = payload[0].payload;
  return (
    <Box
      sx={{
        bgcolor: "#fff",
        p: 2,
        m: 0,
        minWidth: "192px",
        borderRadius: 1,
        boxShadow:
          "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
      }}
    >
      <Typography component="div" variant="caption" color="inherit">
        <b>{identiy}</b>
      </Typography>
      <Typography component="div" variant="caption" color="inherit" sx={{ mb: 2 }}>
        <i>Session {data.session.format()}</i>
      </Typography>
      <Typography component="div" variant="caption" color="inherit">
        <span
          style={{ display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px", color: theme.palette.grade[data.grade] }}
        >
          ❚
        </span>
        Authored Blocks: <b>{data.pb.format()}</b>
      </Typography>
      <Typography component="div" variant="caption" color="inherit">
        <span
          style={{ display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px", color: theme.palette.semantics.red }}
        >
          ❚
        </span>
        Missed Blocks: <b>{data.mb.format()}</b>
      </Typography>
      <Typography component="div" variant="caption" color="inherit">
        <span style={{ display: "inline-block", width: "16px", textAlign: "center", marginRight: "8px", color: theme.palette.primary.main }}>
          ●
        </span>
        MCR: <b>{Math.round(data.mcr * 10000) / 10000}</b>
      </Typography>
      <Divider sx={{ my: 1 }} />
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography component="div" variant="subtitle2" color="inherit">
          {"Collation"}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Box
            sx={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              bgcolor: theme.palette.grade[data.grade],
            }}
          ></Box>
          <Typography variant="caption" sx={{ ml: 1 }}>
            <b>{data.grade}</b>
          </Typography>
        </Box>
      </Box>

    </Box>
  );
};

const renderLegend = (theme, grade) => (
  <Box sx={{ mt: -1, mr: 9, display: "flex", justifyContent: "flex-end" }}>
    <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
      <span
        style={{
          marginRight: "8px",
          color: theme.palette.grade[grade] ?? theme.palette.semantics.grey,
        }}
      >
        ❚
      </span>
      Authored Blocks
    </Typography>
    <Typography variant="caption" color="inherit" sx={{ mr: 1 }}>
      <span style={{ marginRight: "8px", color: theme.palette.semantics.red }}>
        ❚
      </span>
      Missed Blocks
    </Typography>
    <Typography variant="caption" color="inherit">
      <span style={{ marginRight: "8px", color: theme.palette.primary.main }}>
        ●
      </span>
      MCR
    </Typography>
  </Box>
);

export default function CollatorSessionHistoryTimelineChart({
  address,
  chainKey,
}) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const isRelay = isCollationSessionRelayDefault(selectedChain);
  const historySession = useSelector(selectSessionHistory);
  const chainSession = useSelector((state) =>
    selectCollationSessionHistory(state, chainKey),
  );
  const selectedSession = isRelay ? historySession : chainSession;
  const handleClick = (session) =>
    dispatch(
      isRelay
        ? sessionHistoryChanged(session)
        : collationSessionHistoryChanged({ chainKey, session }),
    );
  const chainName = getCollationChainName(selectedChain, chainKey);
  const maxSessions = useSelector(selectMaxHistorySessions);
  const sessions = useCollatorChainSessions(
    address,
    chainKey,
    maxSessions,
    true,
  );
  const identity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, address),
  );

  const collatorName = identity
    ? nameDisplay(identity, 32)
    : stashDisplay(address, 4);

  const data = sessions
    .filter((c) => !isUndefined(c.eb))
    .map((c) => {
      const mcr = calculateMCR(c.eb, c.pb);
      return {
        session: c.session,
        kind: c.kind,
        pb: c.pb,
        eb: c.eb,
        mb: Math.max(c.eb - c.pb, 0),
        mcr,
        grade: gradeByRatios(undefined, undefined, mcr),
      };
    })
    .reverse();

  const selected =
    data.find((d) => d.session === selectedSession) ?? data[data.length - 1];

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        minHeight: 400,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ mb: 2, minHeight: 42 }}>
        <Typography variant="h6">History Timeline of {collatorName}</Typography>
        <Typography variant="subtitle2">
          {selected
            ? `Session ${selected.session.format()} at ${chainName} selected`
            : `At ${chainName}`}
        </Typography>
      </Box>
      <ResponsiveContainer width="100%" height={228}>
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 0, left: 0, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray="1 4"
            vertical={false}
            horizontal={true}
          />
          {selected ? (
            <ReferenceArea
              x1={selected.session}
              x2={selected.session}
              fill={theme.palette.grey[300]}
              fillOpacity={0.5}
              ifOverflow="visible"
            />
          ) : null}
          {selected ? (
            <ReferenceLine
              x={selected.session}
              stroke={theme.palette.grey[700]}
              strokeWidth={2}
            />
          ) : null}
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
            allowDecimals={false}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <Bar
            dataKey="mb"
            stackId="blocks"
            barSize={12}
            fill={theme.palette.semantics.red}
            shape={(props) => (
              <Rectangle
                {...props}
                radius={props.payload.pb > 0 ? 0 : [8, 8, 0, 0]}
              />
            )}
          >
            {data.map((entry) => (
              <Cell
                key={`cell-missed-${entry.session}`}
                cursor="pointer"
                onClick={() => handleClick(entry.session)}
              />
            ))}
          </Bar>
          <Bar
            dataKey="pb"
            stackId="blocks"
            barSize={12}
            shape={<Rectangle radius={[8, 8, 0, 0]} />}
          >
            {data.map((entry) => (
              <Cell
                key={`cell-${entry.session}`}
                cursor="pointer"
                onClick={() => handleClick(entry.session)}
                fill={theme.palette.grade[entry.grade]}
              />
            ))}
          </Bar>
          <YAxis
            yAxisId="rightMCR"
            orientation="right"
            width={64}
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <Line
            yAxisId="rightMCR"
            type="monotone"
            dataKey="mcr"
            dot={false}
            stroke={theme.palette.primary.main}
            strokeWidth={2}
          />
          <TooltipChart
            cursor={{ fill: theme.palette.divider }}
            offset={24}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) => renderTooltip(props, collatorName, theme)}
          />
          <Legend
            verticalAlign="top"
            content={() => renderLegend(theme, selected?.grade)}
            height={24}
          />
        </ComposedChart>
      </ResponsiveContainer>
      {/* the grade of each session, aligned with the plot area */}
      <Box
        sx={{
          ml: "64px",
          mr: "64px",
          mt: 2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Box sx={{ width: "100%", display: "flex", mb: "8px", minHeight: 44 }}>
          {data.map((d) => (
            <Box
              key={d.session}
              sx={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <Tooltip
                title={`Grade ${d.grade} at Session ${d.session.format()}`}
              >
                <IconButton
                  aria-label={`${d.session}`}
                  onClick={() => handleClick(d.session)}
                  size="small"
                  sx={{
                    width: "100%",
                    maxWidth: 24,
                    minWidth: 0,
                    aspectRatio: "1 / 1",
                    p: 0,
                    position: "relative",
                    ...(selected?.session === d.session && {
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
                      color: theme.palette.grade[d.grade],
                    }}
                  />
                </IconButton>
              </Tooltip>
              {selected?.session === d.session ? (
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
    </Paper>
  );
}
