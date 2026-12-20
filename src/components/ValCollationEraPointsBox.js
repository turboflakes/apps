import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import { selectOpenSlotsPointsByAddress, useGetSlotCurrentQuery } from "../features/api/slotsSlice";
import {
  selectSessionByIndex,
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { useGetCollatorsQuery } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationChainAvailable } from "../constants";

// Collation points of the validator in the system chains (Asset Hub, People and
// Bulletin) since the era started: the relay sessions of the era so far, with
// the open slot
export default function ValCollationEraPointsBox({ address }) {
  const currentSession = useSelector(selectSessionCurrent);
  const selectedChain = useSelector(selectChain);
  const session = useSelector((state) =>
    selectSessionByIndex(state, currentSession),
  );

  // subscribes to the updates of the chains (the open slots)
  useGetCollatorsQuery(
    { chain_key: "ah", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetCollatorsQuery(
    { chain_key: "pp", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetCollatorsQuery(
    { chain_key: "bu", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "bu") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "ah" },
    { skip: !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "pp" },
    { skip: !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "bu" },
    { skip: !isCollationChainAvailable(selectedChain, "bu") },
  );

  // the sessions of the era before the current one (`esix` starts at 1)
  const previousSessions = Math.max((session?.esix ?? 1) - 1, 0);
  const { isFetching } = useGetValidatorsQuery(
    {
      address,
      number_last_sessions: previousSessions,
      summary: true,
      stats: false,
      fetch_peers: true,
    },
    { skip: previousSessions < 1 },
  );
  const eraSessionIds = [
    ...buildSessionIdsArrayHelper(currentSession - 1, previousSessions),
    currentSession,
  ];
  const collation = useSelector(
    (state) =>
      selectCollationSummaryByAddressAndSessions(state, address, eraSessionIds),
    shallowEqual,
  );
  const openPt = useSelector((state) =>
    selectOpenSlotsPointsByAddress(state, address),
  );

  if (isUndefined(session)) {
    return null;
  }

  // unknown while the sessions of the era are loading
  const isLoading = isFetching || isUndefined(collation);

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: 80,
        borderRadius: 3,
        bgcolor: (theme) => theme.palette.background.secondary,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <Typography variant="caption" color="textSecondary" noWrap>
          era collation points
        </Typography>
        <Typography variant="h6" color="textSecondary" noWrap>
          {isLoading ? "-" : (collation.pt + openPt).format()}
        </Typography>
        <Typography
          variant="subtitle2"
          color="textSecondary"
          noWrap
          title={`since era ${session.eix.format()} started`}
          sx={{ lineHeight: 0.875 }}
        >
          {`since era ${session.eix.format()} started`}
        </Typography>
      </Box>
    </Paper>
  );
}
