import * as React from "react";
import { useSelector } from "react-redux";
import Box from "@mui/material/Box";
import InsightsGrid from "./InsightsGrid";
import ValGroupsGrid from "./ValGroupsGrid";
import CoresGrid from "./CoresGrid";
import ParachainsGrid from "./ParachainsGrid";
import ValWaitingSection from "./ValWaitingSection";
import ValPredictionSection from "./ValPredictionSection";
import CollatorsSection from "./CollatorsSection";
import CollatorsHistoryTimeline from "./CollatorsHistoryTimeline";
import OverviewNavTabs from "./OverviewNavTabs";
import LiveHistoryToggle from "./LiveHistoryToggle";
import HistoryErasToggle from "./HistoryErasToggle";
import SessionHistoryTimelineChart from "./SessionHistoryTimelineChart";
import { useGetValidatorsQuery } from "../features/api/validatorsSlice";

import {
  selectChainKey,
  selectIsHistoryMode,
  selectMaxHistorySessions,
} from "../features/layout/layoutSlice";

export default function OverviewTabs({ sessionIndex, tab }) {
  const chainKey = useSelector(selectChainKey);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const maxHistorySessions = useSelector(selectMaxHistorySessions);

  const { isSuccess, isFetching } = useGetValidatorsQuery(
    {
      session: sessionIndex,
      role: "authority",
      summary: true,
      profile: true,
      discovery: true,
    },
    // the session is not a number until the current session is loaded
    { refetchOnMountOrArgChange: true, skip: isNaN(sessionIndex) },
  );

  // NOTE: `isSuccess` is false for one render when `sessionIndex` changes (the
  // new request is not started yet), the content is only hidden until the
  // first success so that it is not unmounted (and its requests repeated)
  const hasLoaded = React.useRef(false);
  if (isSuccess) {
    hasLoaded.current = true;
  }
  if (!hasLoaded.current) {
    return null;
  }

  return (
    <Box>
      <Box
        sx={{
          mb: 2,
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
          gap: { xs: 1, sm: 0 },
        }}
      >
        <OverviewNavTabs tab={tab} />
        {tab !== 4 && tab !== 5 ? (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              alignSelf: { xs: "flex-end", sm: "auto" },
            }}
          >
            {isHistoryMode && tab >= 0 && tab <= 3 ? <HistoryErasToggle /> : null}
            <LiveHistoryToggle />
          </Box>
        ) : null}
      </Box>

      {isHistoryMode && (tab === 0 || tab === 2 || tab === 3) ? (
        <Box sx={{ my: 2 }}>
          <SessionHistoryTimelineChart
            maxSessions={maxHistorySessions}
            selection={tab === 0 ? "range" : "session"}
            isFetching={isFetching}
          />
        </Box>
      ) : null}
      {isHistoryMode && tab === 1 ? (
        <Box sx={{ my: 2 }}>
          <CollatorsHistoryTimeline
            chainKey={chainKey}
            maxSessions={maxHistorySessions}
          />
        </Box>
      ) : null}
      {tab === 0 ? (
        <InsightsGrid />
      ) : tab === 1 ? (
        <CollatorsSection />
      ) : tab === 2 ? (
        <ParachainsGrid sessionIndex={sessionIndex} />
      ) : tab === 3 ? (
        <ValGroupsGrid sessionIndex={sessionIndex} />
      ) : tab === 4 ? (
        <ValWaitingSection />
      ) : tab === 5 ? (
        <ValPredictionSection />
      )
      : (
        <CoresGrid sessionIndex={sessionIndex} />
      )}
    </Box>
  );
}
