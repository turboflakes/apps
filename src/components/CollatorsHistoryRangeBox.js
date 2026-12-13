import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import isEqual from "lodash/isEqual";
import Box from "@mui/material/Box";
import Spinner from "./Spinner";
import { snapRangeToEras } from "../util/eras";
import SessionSliderRange from "./SessionSliderRange";
import { useGetSessionsQuery } from "../features/api/sessionsSlice";
import {
  useCollatorsRange,
  selectIsCollationRelay,
  selectCollationSessions,
  selectCollationSessionCurrent,
  collationSessionsArgs,
} from "../features/api/collatorsSlice";
import {
  selectCollatorsHistoryRange,
  collatorsHistoryRangeChanged,
} from "../features/layout/layoutSlice";

export const useCollatorsHistorySessions = (chainKey, maxSessions) => {
  const sessions = useSelector((state) =>
    selectCollationSessions(state, chainKey),
  );
  const currentSession = useSelector((state) =>
    selectCollationSessionCurrent(state, chainKey),
  );
  return React.useMemo(
    () =>
      sessions
        .filter((s) => s.six < currentSession)
        .sort((a, b) => a.six - b.six)
        .slice(-maxSessions),
    [sessions, currentSession, maxSessions],
  );
};

const SLIDER_MARGIN_LEFT = 8;
const SLIDER_MARGIN_RIGHT = 24;

export default function CollatorsHistoryRangeBox({
  chainKey,
  maxSessions,
  insetLeft = SLIDER_MARGIN_LEFT,
  insetRight = SLIDER_MARGIN_RIGHT,
}) {
  const dispatch = useDispatch();
  const isRelay = useSelector(selectIsCollationRelay);
  const { isFetching: isFetchingSessions } = useGetSessionsQuery(
    collationSessionsArgs(isRelay, chainKey, maxSessions),
  );
  const sessions = useCollatorsHistorySessions(chainKey, maxSessions);
  const range = useSelector((state) =>
    selectCollatorsHistoryRange(state, chainKey),
  );

  const snapRange = React.useCallback(
    (newRange) => (isRelay ? snapRangeToEras(newRange, sessions) : newRange),
    [isRelay, sessions],
  );

  // by default the latest era (6 sessions) of the timeline is selected
  React.useEffect(() => {
    if (!range && sessions.length) {
      dispatch(
        collatorsHistoryRangeChanged({
          chainKey,
          range: snapRange([
            sessions[Math.max(0, sessions.length - 6)].six,
            sessions[sessions.length - 1].six,
          ]),
        }),
      );
    }
  }, [range, sessions, chainKey, snapRange, dispatch]);

  React.useEffect(() => {
    if (range && sessions.length) {
      const snapped = snapRange(range);
      if (!isEqual(snapped, range)) {
        dispatch(collatorsHistoryRangeChanged({ chainKey, range: snapped }));
      }
    }
  }, [range, sessions, chainKey, snapRange, dispatch]);

  // loads the collators of the sessions of the range
  const isFetching = useCollatorsRange(
    [chainKey],
    range?.[0],
    range?.[1],
    !range,
  );

  if (!range || !sessions.length) {
    return null;
  }

  const isLoading = isFetching || isFetchingSessions;

  return (
    <Box
      sx={{
        my: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {/* the slider has a margin of 8px on the left and 24px on the right */}
      <Box
        sx={{
          flex: 1,
          ml: `${Math.max(0, insetLeft - SLIDER_MARGIN_LEFT)}px`,
          mr: `-${SLIDER_MARGIN_RIGHT}px`,
        }}
      >
        <SessionSliderRange
          isFetching={isLoading}
          sessions={sessions}
          range={range}
          onRangeChange={(newRange) =>
            dispatch(
              collatorsHistoryRangeChanged({
                chainKey,
                range: snapRange(newRange),
              }),
            )
          }
        />
      </Box>
      {/* the spinner takes the space of the axes on the right, centered with
          the slider track (the slider has a bottom margin of 20px because its
          marks have labels) */}
      <Box
        sx={{
          width: `${insetRight}px`,
          display: "flex",
          justifyContent: "center",
          mb: "20px",
        }}
      >
        {isLoading ? <Spinner size={24} /> : null}
      </Box>
    </Box>
  );
}
