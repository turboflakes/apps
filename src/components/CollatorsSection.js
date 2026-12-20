import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import CollatorsDataGrid from "./CollatorsDataGrid";
import CollatorsGradesBox from "./CollatorsGradesBox";
import CollatorsKindBox from "./CollatorsKindBox";
import CollatorsPointsBox from "./CollatorsPointsBox";
import CollatorsCumulativePointsChart from "./CollatorsCumulativePointsChart";
import CollatorsCumulativeBlocksChart from "./CollatorsCumulativeBlocksChart";
import ChainToggle from "./ChainToggle";
import {
  useGetCollatorsQuery,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  selectChainKey,
  selectCollatorsHistoryRange,
  selectIsHistoryMode,
} from "../features/layout/layoutSlice";
import { getCollationChainName, isCollationChainAvailable } from "../constants";

export default function CollatorsSection() {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const chainKey = useSelector(selectChainKey);
  const [chartsHidden, setChartsHidden] = React.useState(false);
  const [distribution, setDistribution] = React.useState("kind");
  const [cumulative, setCumulative] = React.useState("blocks");
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  // below md the charts are always shown, below the grid
  const showCharts = isBelowMd ? true : !chartsHidden;

  // range of sessions selected in history mode
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const historyRange = useSelector((state) =>
    selectCollatorsHistoryRange(state, chainKey),
  );

  // latest session of the selected system chain
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  // the collators of the current session of each system chain (also
  // subscribes to the updates of each chain)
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

  const subtitle = isHistoryMode
    ? `${getCollationChainName(selectedChain, chainKey)} collators ${
        !historyRange
          ? ""
          : historyRange[0] === historyRange[1]
            ? `in session ${historyRange[0].format()}`
            : `accumulated in sessions ${historyRange[0].format()} to ${historyRange[1].format()}`
      }`.trim()
    : `${getCollationChainName(selectedChain, chainKey)} collators in the current session ${summary?.session?.format() ?? ""}`.trim();

  return (
    <Box sx={{ m: 0 }}>
      <Box
        sx={{
          display: "flex",
          // below sm the chain toggle is in the row below the title
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "stretch" },
        }}
      >
        <Box sx={{ p: 2, pb: { xs: 0, sm: 2 }, minWidth: 0, maxWidth: "100%" }}>
          <Typography variant="h4">Collators</Typography>
          <Typography
            variant="subtitle"
            noWrap
            title={subtitle}
            sx={{ display: "block" }}
          >
            {subtitle}
          </Typography>
        </Box>
        <Box
          sx={{
            px: { xs: 2, sm: 0 },
            pb: { xs: 1, sm: 0 },
          }}
        >
          <ChainToggle />
        </Box>
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={showCharts ? (isBelowXl ? (isBelowMd ? 12 : 9) : 10) : 12}>
          <Paper
            sx={{
              position: "relative",
              p: 2,
              display: "flex",
              flexDirection: "column",
              width: "100%",
              height: isBelowSm ? "656px" : "1040px",
              borderRadius: 3,
              boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
            }}
          >
            <CollatorsDataGrid
              chainKey={chainKey}
              chartsHidden={chartsHidden}
              onToggleCharts={() => setChartsHidden(!chartsHidden)}
              hideToggleCharts={isBelowMd}
            />
          </Paper>
        </Grid>
        {showCharts && (
        <Grid item xs={isBelowXl ? (isBelowMd ? 12 : 3) : 2}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CollatorsGradesBox chainKey={chainKey} />
            </Grid>
            <Grid item xs={12}>
              {distribution === "points" ? (
                <CollatorsPointsBox
                  chainKey={chainKey}
                  onSwitch={() => setDistribution("kind")}
                />
              ) : (
                <CollatorsKindBox
                  chainKey={chainKey}
                  onSwitch={() => setDistribution("points")}
                />
              )}
            </Grid>
            {!isHistoryMode && (
              <Grid item xs={12}>
                {cumulative === "points" ? (
                  <CollatorsCumulativePointsChart
                    chainKey={chainKey}
                    onSwitch={() => setCumulative("blocks")}
                  />
                ) : (
                  <CollatorsCumulativeBlocksChart
                    chainKey={chainKey}
                    onSwitch={() => setCumulative("points")}
                  />
                )}
              </Grid>
            )}
          </Grid>
        </Grid>
        )}

      </Grid>
    </Box>
  );
}
