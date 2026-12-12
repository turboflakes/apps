import * as React from "react";
import { useSelector, useDispatch, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import isEqual from "lodash/isEqual";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Divider from '@mui/material/Divider';
import Typography from "@mui/material/Typography";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { selectCollatorsByChainAndSession } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable, getCollationChainName } from "../constants";
import { elapsedDisplay, stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { selectChainInfo } from "../features/chain/chainSlice";
import { selectValProfileByAddress } from "../features/api/valProfilesSlice";
import {
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryLatest,
  selectEraChainSessionIds,
  selectIsCollationRelay,
  loadChainSessions,
  loadEraChainSessions,
  selectEraCollatorsPoints,
} from "../features/api/collatorsSlice";
import { selectEraRelayIds } from "../features/api/validatorsSlice";
import { useGetSessionByIndexQuery } from "../features/api/sessionsSlice";
import { useChainOpenSlot } from "./ValChainPointsChart";
import { useSessionElapsed } from "./SessionElapsed";

const MAX_BUCKETS = 10;

function useChainSessionPoints(address, chainKey) {
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  const open = useChainOpenSlot(address, chainKey, skip);
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  const chainSession = summary?.session;
  const stash = useSelector((state) =>
    selectCollatorByChainSessionAndAddress(state, chainKey, chainSession, address),
  );

  const stats = summary?.stats;
  const points = (stash?.pt ?? 0) + open.pt;
  const avg = stats?.nc > 0 ? Math.round(stats.pt / stats.nc) : 0;
  const diff =
    avg > 0 ? Math.round(((points * 100) / avg - 100) * 10) / 10 : undefined;
  return { chainSession, points, avg, diff };
}

// Groups the points of the collators in equal width buckets
const toBuckets = (values) => {
  if (!values.length) {
    return [];
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const count = Math.min(MAX_BUCKETS, new Set(values).size);
  const width = Math.max(Math.ceil((max - min + 1) / count), 1);
  return Array.from({ length: count }, (_, i) => {
    const from = min + i * width;
    const to = from + width - 1;
    return {
      from,
      to,
      label: width > 1 ? `${from.format()}-${to.format()}` : from.format(),
      collators: values.filter((v) => v >= from && v <= to).length,
    };
  });
};

const renderTooltip = (props, name) => {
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
          <b>Bucket points</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          [{data.label}]: {data.collators} {data.collators === 1 ? "collator" : "collators"}
        </Typography>
        {data.isStash ? (
          <>
            <Divider sx={{ my: 1 }} />
            <Typography component="div" variant="caption" color="inherit">
              <b>{name} is in this bucket</b>
            </Typography>
          </>
        ) : null}
      </Box>
    );
  }
  return null;
};

export default function ValChainPointsHistogramChart({
  address,
  chainKey,
  sessionIndex,
}) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  const isHistory = !isUndefined(sessionIndex);
  const { chainSession, points: livePoints } = useChainSessionPoints(
    address,
    chainKey,
  );
  const isRelay = useSelector(selectIsCollationRelay);
  const elapsed = useSessionElapsed(
    isRelay ? "rc" : chainKey,
    isHistory ? undefined : chainSession,
  );

  const era = useSelector(
    (state) => selectEraRelayIds(state, sessionIndex).session?.eix,
  );
  useGetSessionByIndexQuery({ index: sessionIndex }, { skip: !isHistory });
  React.useEffect(() => {
    if (!skip && isHistory && !isUndefined(era)) {
      dispatch(loadEraChainSessions(chainKey, era));
    }
  }, [skip, isHistory, chainKey, era, dispatch]);
  const eraChainIds = useSelector(
    (state) => selectEraChainSessionIds(state, chainKey, era, false),
    shallowEqual,
  );
  // loads the sessions of the chain that are not loaded yet
  const eraChainIdsKey = isHistory ? eraChainIds.join() : "";
  React.useEffect(() => {
    if (!skip && eraChainIdsKey) {
      dispatch(
        loadChainSessions(chainKey, eraChainIdsKey.split(",").map(Number)),
      );
    }
  }, [skip, chainKey, eraChainIdsKey, dispatch]);
  const eraPoints = useSelector(
    (state) => selectEraCollatorsPoints(state, chainKey, era),
    isEqual,
  );
  const points = isHistory
    ? (eraPoints.find((c) => c.address === address)?.pt ?? 0)
    : livePoints;
  const chainInfo = useSelector(selectChainInfo);
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const name = valProfile?.identity
    ? valProfile._identity
    : stashDisplay(chainAddress(address, chainInfo?.ss58Format));
  const collators = useSelector(
    (state) => selectCollatorsByChainAndSession(state, chainKey, chainSession),
    shallowEqual,
  );

  const values = isHistory
    ? eraPoints.map((c) => c.pt)
    : collators.map((c) => c.pt ?? 0);
  const data = toBuckets(values).map((b) => ({
    ...b,
    isStash: points >= b.from && points <= b.to,
  }));
  // share of the collators with less points than the stash
  const percentile = values.length
    ? Math.round(
        (values.filter((v) => v < points).length / values.length) * 100,
      )
    : undefined;

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 256,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1, display: "flex", justifyContent: "space-between" }}>
        <Box>
          <Typography variant="h6">Points distribution</Typography>
          <Typography variant="subtitle2">
            {isHistory
              ? isUndefined(era) || isUndefined(percentile)
                ? " "
                : `At ${getCollationChainName(selectedChain, chainKey)} during era ${era.format()}`
              : isUndefined(chainSession) || isUndefined(percentile)
                ? " "
                : `Since the ${getCollationChainName(selectedChain, chainKey)} session ${chainSession.format()} started${!isUndefined(elapsed) ? ` (~${elapsedDisplay(elapsed)} ago)` : ""}`}
          </Typography>
        </Box>
      </Box>
      <ResponsiveContainer width="100%">
        <BarChart
          data={data}
          barCategoryGap={2}
          margin={{ top: 16, right: 16, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="1 4"
            vertical={false}
            horizontal={true}
          />
          <XAxis
            dataKey="label"
            interval="preserveStartEnd"
            style={{ fontSize: "0.8rem" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <YAxis
            allowDecimals={false}
            width={32}
            tickLine={false}
            style={{ fontSize: "0.8rem" }}
            axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
          />
          <Bar dataKey="collators" radius={[4, 4, 0, 0]}>
            {data.map((entry) => (
              <Cell
                key={entry.label}
                fill={
                  entry.isStash
                    ? theme.palette.grey[700]
                    : theme.palette.grey[300]
                }
              />
            ))}
          </Bar>
          <Tooltip
            cursor={{ fill: theme.palette.divider }}
            wrapperStyle={{ zIndex: 100 }}
            content={(props) => renderTooltip(props, name)}
          />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
}
