import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Divider from '@mui/material/Divider';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Rectangle,
  ReferenceArea,
} from "recharts";
import {
  selectSessionCurrent,
} from "../features/api/sessionsSlice";
import { useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import { selectValidatorBySessionAndAddress } from "../features/api/validatorsSlice";
import {
  useGetCollatorsQuery,
  selectCollatorsByChainAndSession,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { selectChainKey } from "../features/layout/layoutSlice";
import {
  isCollationAvailable,
  isCollationChainAvailable,
  getCollationChainKeys,
  getCollationChainName,
} from "../constants";
import { elapsedDisplay } from "../util/display";
import { gradeByRatios } from "../util/grade";
import { calculateMVR, calculateBUR, calculateMCR } from "../util/math";
import { useSessionElapsed } from "./SessionElapsed";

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
        <Typography component="div" variant="caption" color="inherit">
          <b>{data.name}</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit" paragraph>
          {data.detail}
        </Typography>
        <Divider sx={{ my: 1 }} />
        <Typography component="div" variant="caption" color="inherit">
          <b>Total points: {data.points.format()}</b>
        </Typography>
        {data.missed > 0 ? (
          <Typography component="div" variant="caption" color="inherit">
            <span style={{ marginRight: "8px", color: data.missedFill }}>●</span>
            {data.missed.format()} points missed
          </Typography>
        ) : null}
      </Box>
    );
  }
  return null;
};

export function useChainOpenSlot(address, chainKey, skip) {
  const selectedChain = useSelector(selectChain);
  const isSkipped =
    skip || !isCollationChainAvailable(selectedChain, chainKey);
  useGetCollatorsQuery(
    { chain_key: chainKey, stats: true },
    { skip: isSkipped },
  );
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: isSkipped });
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const collators = useSelector((state) =>
    selectCollatorsByChainAndSession(state, chainKey, summary?.session),
  );
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );
  const collator = collators.find((c) => c.address === address);
  const isOwner =
    !skip &&
    !isUndefined(slot) &&
    !isUndefined(collator) &&
    slot.address === address;
  return {
    paraId: summary?.para_id,
    pt: isOwner ? slot.pt : 0,
    pb: isOwner ? (slot.ab?.length ?? 0) : 0,
    isOwner,
    pointsPerBlock:
      summary?.stats?.pb > 0 ? summary.stats.pt / summary.stats.pb : undefined,
  };
}

export default function ValChainPointsChart({ address, sessionIndex }) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const currentSession = useSelector(selectSessionCurrent);
  const chainKey = useSelector(selectChainKey);
  const isHistory = !isUndefined(sessionIndex);
  const session = isHistory ? sessionIndex : currentSession;
  const skip = !isCollationAvailable(selectedChain);
  const validator = useSelector((state) =>
    selectValidatorBySessionAndAddress(state, session, address),
  );
  const elapsed = useSessionElapsed("rc", isHistory ? undefined : session);
  const open = {
    ah: useChainOpenSlot(address, "ah", skip || isHistory),
    pp: useChainOpenSlot(address, "pp", skip || isHistory),
    bu: useChainOpenSlot(address, "bu", skip || isHistory),
  };

  if (isUndefined(validator)) {
    return null;
  }

  const selectedName =
    chainKey === "rc" ? "Relay" : getCollationChainName(selectedChain, chainKey);

  // all the chains of the network are always listed, with no points if there is no data
  const data = [
    {
      name: "Relay",
      points:
        validator.is_auth && !isUndefined(validator.auth)
          ? Math.max(validator.auth.ep - validator.auth.sp, 0)
          : 0,
      detail: "Backing and authored block points",
      fill:
        validator.is_para && !isUndefined(validator.para_summary)
          ? (theme.palette.grade[
              gradeByRatios(
                calculateMVR(
                  validator.para_summary.ev,
                  validator.para_summary.iv,
                  validator.para_summary.mv,
                ),
                calculateBUR(
                  validator.para?.bitfields?.ba,
                  validator.para?.bitfields?.bu,
                ),
              )
            ] ?? theme.palette.grey[300])
          : theme.palette.grey[300],
    },
    ...getCollationChainKeys(selectedChain).map((chainKey) => {
      const name = getCollationChainName(selectedChain, chainKey);
      const { paraId, pt, pointsPerBlock } = open[chainKey];
      const stats = validator.collation_stats?.[paraId];
      const expected =
        !isUndefined(stats) && !isUndefined(pointsPerBlock)
          ? Math.round(stats.eb * pointsPerBlock)
          : 0;
      const missed = !isUndefined(stats)
        ? Math.max(expected - stats.pt, 0)
        : 0;
      return {
        name,
        missed,
        expected,
        missedFill: theme.palette.semantics.red,
        points: !isUndefined(stats) ? stats.pt + pt : 0,
        detail: !isUndefined(stats)
          ? stats.eb > 0
            ? `${stats.pb.format()} blocks authored (${Math.round((stats.pb * 10000) / stats.eb) / 100}%)`
            : `${stats.pb.format()} blocks authored`
          : "No collation in this session",
        fill: !isUndefined(stats)
          ? (theme.palette.grade[
              gradeByRatios(undefined, undefined, calculateMCR(stats.eb, stats.pb))
            ] ?? theme.palette.grey[300])
          : theme.palette.grey[300],
      };
    }),
  ];

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 96 + data.length * 40,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1 }}>
        <Typography variant="h6">Points per service</Typography>
        <Typography variant="subtitle2">
          {isHistory
            ? `During the Relay session ${session.format()}`
            : `Since the Relay session ${session.format()}${
                !isUndefined(elapsed) ? ` started (~${elapsedDisplay(elapsed)} ago)` : ""
              }`}
        </Typography>
      </Box>
      <ResponsiveContainer width="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 16, right: 32, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="1 4"
            vertical={true}
            horizontal={false}
          />
          <XAxis
            style={{ fontSize: "0.8rem" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            type="number"
          />
          <YAxis
            style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
            dataKey="name"
            type="category"
            tickLine={false}
            width={96}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <ReferenceArea
            y1={selectedName}
            y2={selectedName}
            fill={theme.palette.grey[300]}
            fillOpacity={0.5}
          />
          <Bar
            dataKey="missed"
            stackId="points"
            barSize={12}
            shape={(props) => (
              <Rectangle
                {...props}
                radius={props.payload.points > 0 ? 0 : [0, 8, 8, 0]}
              />
            )}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={theme.palette.semantics.red} />
            ))}
          </Bar>
          <Bar
            dataKey="points"
            stackId="points"
            barSize={12}
            shape={<Rectangle radius={[0, 8, 8, 0]} />}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
          <Tooltip
            cursor={{ fill: theme.palette.divider }}
            offset={24}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) => renderTooltip(props, theme)}
          />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
}
