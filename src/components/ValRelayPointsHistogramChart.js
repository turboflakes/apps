import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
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
import {
  useGetValidatorsQuery,
  selectValidatorBySessionAndAddress,
} from "../features/api/validatorsSlice";
import {
  selectSessionByIndex,
  selectSessionCurrent,
} from "../features/api/sessionsSlice";
import { selectChainInfo } from "../features/chain/chainSlice";
import { selectValProfileByAddress } from "../features/api/valProfilesSlice";
import { elapsedDisplay, stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { useSessionElapsed } from "./SessionElapsed";
import { toBuckets, renderTooltip } from "./ValChainPointsHistogramChart";

const relayPoints = (validator) =>
  validator?.is_auth && validator.auth
    ? validator.auth.ep - validator.auth.sp
    : undefined;

export default function ValRelayPointsHistogramChart({
  address,
  sessionIndex,
}) {
  const theme = useTheme();
  const currentSession = useSelector(selectSessionCurrent);
  const isHistory = !isUndefined(sessionIndex);
  const session = isHistory ? sessionIndex : currentSession;
  useGetValidatorsQuery(
    { session, role: "authority", summary: true },
    { skip: isNaN(session) },
  );
  const elapsed = useSessionElapsed("rc", isHistory ? undefined : session);
  const values = useSelector(
    (state) =>
      (selectSessionByIndex(state, session)?._stashes ?? [])
        .map((stash) =>
          relayPoints(
            selectValidatorBySessionAndAddress(state, session, stash),
          ),
        )
        .filter((pts) => !isUndefined(pts)),
    shallowEqual,
  );
  const points =
    useSelector((state) =>
      relayPoints(selectValidatorBySessionAndAddress(state, session, address)),
    ) ?? 0;
  const chainInfo = useSelector(selectChainInfo);
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const name = valProfile?.identity
    ? valProfile._identity
    : stashDisplay(chainAddress(address, chainInfo?.ss58Format));

  const data = toBuckets(values).map((b) => ({
    ...b,
    isStash: points >= b.from && points <= b.to,
  }));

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
      <Box sx={{ px: 1 }}>
        <Typography variant="h6">Points distribution</Typography>
        <Typography variant="subtitle2">
          {!values.length || isNaN(session)
            ? " "
            : isHistory
              ? `Relay points during session ${session.format()}`
              : `Relay points since the session ${session.format()} started${!isUndefined(elapsed) ? ` (~${elapsedDisplay(elapsed)} ago)` : ""}`}
        </Typography>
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
            content={(props) => renderTooltip(props, name, "validator")}
          />
        </BarChart>
      </ResponsiveContainer>
    </Paper>
  );
}
