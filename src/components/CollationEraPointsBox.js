import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  selectCollatorsSummaryLatest,
  selectIsCollationRelay,
} from "../features/api/collatorsSlice";
import { useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import {
  selectCollationStatsBySessionAndPid,
  selectEraPreviousCollationBySession,
} from "../features/api/collationStatsSlice";
import {
  selectSessionByIndexAH,
  selectEraPreviousPointsBySessionAH,
  selectEraPreviousBlocksBySessionAH,
} from "../features/api/sessionsAHSlice";
import {
  selectSessionByIndexPP,
  selectEraPreviousPointsBySessionPP,
  selectEraPreviousBlocksBySessionPP,
} from "../features/api/sessionsPPSlice";
import {
  selectSessionByIndexBU,
  selectEraPreviousPointsBySessionBU,
  selectEraPreviousBlocksBySessionBU,
} from "../features/api/sessionsBUSlice";
import {
  useGetSessionByIndexQuery,
  selectSessionByIndex as selectRelaySessionByIndex,
} from "../features/api/sessionsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";
import CollationEmptyBox from "./CollationEmptyBox";

const selectSessionByIndex = {
  ah: selectSessionByIndexAH,
  pp: selectSessionByIndexPP,
  bu: selectSessionByIndexBU,
};

const selectPreviousPoints = {
  ah: selectEraPreviousPointsBySessionAH,
  pp: selectEraPreviousPointsBySessionPP,
  bu: selectEraPreviousPointsBySessionBU,
};

const selectPreviousBlocks = {
  ah: selectEraPreviousBlocksBySessionAH,
  pp: selectEraPreviousBlocksBySessionPP,
  bu: selectEraPreviousBlocksBySessionBU,
};

// Collation points of the system chain (`chainKey`) since its era started: the
// previous sessions of the era plus the latest session (and its open slot)
export default function CollationEraPointsBox({ chainKey, name }) {
  const selectedChain = useSelector(selectChain);
  const isReady = isCollationAvailable(selectedChain);
  const isRelay = useSelector(selectIsCollationRelay);

  // latest session of the system chain (not the relay chain session)
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const stats = useSelector((state) =>
    selectCollationStatsBySessionAndPid(
      state,
      summary?.session,
      summary?.para_id,
      chainKey,
    ),
  );
  // open slot of the chain
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: !isReady });
  const slot = useSelector((state) => selectSlotCurrentByChain(state, chainKey));

  useGetSessionByIndexQuery(
    { index: "current", stats: true, chain_key: chainKey },
    // the current relay chain session is always loaded
    { skip: !isReady || isRelay },
  );
  // previous relay chain sessions of the era
  const relayPrevious = useSelector(
    (state) =>
      selectEraPreviousCollationBySession(
        state,
        summary?.session,
        summary?.para_id,
      ),
    shallowEqual,
  );
  const chainPreviousPoints = useSelector((state) =>
    selectPreviousPoints[chainKey]?.(state, summary?.session),
  );

  const chainPreviousBlocks = useSelector((state) =>
    selectPreviousBlocks[chainKey]?.(state, summary?.session),
  );

  // era of the latest session of the system chain
  const era = useSelector((state) =>
    isRelay
      ? selectRelaySessionByIndex(state, summary?.session)?.eix
      : selectSessionByIndex[chainKey]?.(state, summary?.session)?.eix,
  );
  const previousPoints = isRelay ? relayPrevious?.points : chainPreviousPoints;
  const previousBlocks = isRelay ? relayPrevious?.blocks : chainPreviousBlocks;

  if (
    !isReady ||
    isUndefined(stats) || isUndefined(previousPoints) ||
    isUndefined(previousBlocks)
  ) {
    return <CollationEmptyBox />;
  }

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
        <Typography
          variant="caption"
          color="textSecondary"
          noWrap
          title={`${name} era collation points`}
        >
          {name} era collation points
        </Typography>
        <Typography variant="h6" color="textSecondary">
          {(previousPoints + stats.pt + (slot?.pt ?? 0)).format()}
        </Typography>
        <Typography
          variant="subtitle2"
          color="textSecondary"
          noWrap
          title={`from ${(previousBlocks + stats.pb + (slot?.ab?.length ?? 0)).format()} blocks since era ${era?.format() ?? "-"} started`}
          sx={{ lineHeight: 0.875 }}
        >
          {`from ${(previousBlocks + stats.pb + (slot?.ab?.length ?? 0)).format()} blocks since era ${era?.format() ?? "-"} started`}
        </Typography>
      </Box>
    </Paper>
  );
}
