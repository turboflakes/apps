import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import ChainToggle from "./ChainToggle";
import Typography from "@mui/material/Typography";
import ValidatorsInsights from "./ValidatorsInsights";
import ValidatorsHistoryInsights from "./ValidatorsHistoryInsights";
import ValidatorsCumulativePointsChart from "./ValidatorsCumulativePointsChart";
import CommissionBox from "./CommissionBox";
import OwnStakeBox from "./OwnStakeBox";
import NodeVersionBox from "./NodeVersionBox";
// import SubsetFilter from "./SubsetFilter";
import GradesWithFilterBox from "./GradesWithFilterBox";
import {
  selectAddress,
  addressChanged,
  selectChain,
} from "../features/chain/chainSlice";
import {
  selectSessionHistory,
  selectSessionCurrent,
  selectSessionHistoryRangeIds,
} from "../features/api/sessionsSlice";
import {
  selectIsLiveMode,
  selectIsHistoryMode,
  selectInsightsColumnVisibilityModel,
} from "../features/layout/layoutSlice";
import { selectIsSocketConnected } from "../features/api/socketSlice";
import { isCollationAvailable } from "../constants";

export default function InsightsGrid() {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const { stash } = useParams();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const selectedAddress = useSelector(selectAddress);
  const historySession = useSelector(selectSessionHistory);
  const currentSession = useSelector(selectSessionCurrent);
  const isLiveMode = useSelector(selectIsLiveMode);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const historySessionRangeIds = useSelector(selectSessionHistoryRangeIds);
  const selectedChain = useSelector(selectChain);
  const columnVisibilityModel = useSelector(
    selectInsightsColumnVisibilityModel,
  );
  // the boxes follow the columns of the grids
  const isGradesBoxVisible = columnVisibilityModel.score !== false;
  const isVersionBoxVisible = columnVisibilityModel.node_version !== false;
  const isOwnStakeBoxVisible = columnVisibilityModel.own_stake !== false;
  const isCommissionBoxVisible =
    selectedChain !== "polkadot" && columnVisibilityModel.commission !== false;
  const [chartsHidden, setChartsHidden] = React.useState(false);
  const hasCharts =
    isGradesBoxVisible ||
    isVersionBoxVisible ||
    isOwnStakeBoxVisible ||
    isCommissionBoxVisible;
  const showCharts = isBelowMd ? true : hasCharts && !chartsHidden;
  const sessionIndex = isLiveMode
    ? currentSession
    : !!historySession
      ? historySession
      : currentSession;

  // the distribution boxes that follow the columns are shown one at a time
  const [distribution, setDistribution] = React.useState("version");
  const distributions = [
    isVersionBoxVisible && "version",
    isOwnStakeBoxVisible && "own_stake",
    isCommissionBoxVisible && "commission",
  ].filter(Boolean);
  const shownDistribution = distributions.includes(distribution)
    ? distribution
    : distributions[0];
  const distributionProps = {
    sessionIndex,
    isHistoryMode,
    onSwitch:
      distributions.length > 1
        ? () =>
            setDistribution(
              distributions[
                (distributions.indexOf(shownDistribution) + 1) %
                  distributions.length
              ],
            )
        : undefined,
  };

  React.useEffect(() => {
    if (stash && stash !== selectedAddress) {
      dispatch(addressChanged(stash));
    }
  }, [stash, selectedAddress, dispatch]);

  if (!isSocketConnected) {
    // TODO websocket/network disconnected page
    return <Box sx={{ m: 2, minHeight: "100vh" }}></Box>;
  }

  return (
    <Box sx={{ m: 0 }}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
        }}
      >
        <Box sx={{ p: 2, pb: { xs: 0, sm: 2 } }}>
          <Typography variant="h4">Validator Insights</Typography>
          <Typography variant="subtitle">
            {isLiveMode
              ? `Active validators in the current session ${sessionIndex?.format()}`
              : `Active validators between session ${historySessionRangeIds[0].format()} and ${historySessionRangeIds[historySessionRangeIds.length - 1].format()}`}
          </Typography>
        </Box>
        {isCollationAvailable(selectedChain) ? (
          <Box sx={{ px: { xs: 2, sm: 0 }, pb: { xs: 1, sm: 0 } }}>
            <ChainToggle />
          </Box>
        ) : null}
        {/* TODO: Review subset filter */}
        {/* <SubsetFilter />*/}
      </Box>
      <Grid container spacing={2}>
        {isLiveMode ? (
          <Grid item xs={showCharts ? (isBelowXl ? (isBelowMd ? 12: 9) : 10) : 12}>
            <ValidatorsInsights
              sessionIndex={sessionIndex}
              skip={isNaN(sessionIndex)}
              chartsHidden={chartsHidden}
              onToggleCharts={
                hasCharts ? () => setChartsHidden(!chartsHidden) : undefined
              }
              hideToggleCharts={isBelowMd}
            />
          </Grid>
        ) : null}
        {isHistoryMode ? (
          <Grid item xs={showCharts ? (isBelowXl ? (isBelowMd ? 12: 9) : 10) : 12}>
            <ValidatorsHistoryInsights
              skip={isNaN(sessionIndex)}
              chartsHidden={chartsHidden}
              onToggleCharts={
                hasCharts ? () => setChartsHidden(!chartsHidden) : undefined
              }
              hideToggleCharts={isBelowMd}
            />
          </Grid>
        ) : null}
        {showCharts ? (
          <Grid item xs={(isBelowXl ? (isBelowMd ? 12: 3) : 2)}>
            <Grid container spacing={2}>
              {isGradesBoxVisible ? (
                <Grid item xs={12}>
                  <GradesWithFilterBox
                    sessionIndex={sessionIndex}
                    isHistoryMode={isHistoryMode}
                  />
                </Grid>
              ) : null}
              {/* one distribution box at a time, the button cycles them */}
              {shownDistribution ? (
                <Grid item xs={12}>
                  {shownDistribution === "version" ? (
                    <NodeVersionBox {...distributionProps} />
                  ) : shownDistribution === "own_stake" ? (
                    <OwnStakeBox {...distributionProps} />
                  ) : (
                    <CommissionBox {...distributionProps} />
                  )}
                </Grid>
              ) : null}
              {isLiveMode ? (
                <Grid item xs={12}>
                  <ValidatorsCumulativePointsChart sessionIndex={sessionIndex} />
                </Grid>
              ) : null}
            </Grid>
          </Grid>
        ) : null}
      </Grid>
    </Box>
  );
}
