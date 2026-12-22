import * as React from "react";
import isUndefined from "lodash/isUndefined";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import {
  selectChainKey,
  selectIsHistoryMode,
} from "../features/layout/layoutSlice";
import { selectChain } from "../features/chain/chainSlice";
import { selectCollatorsSummaryLatest } from "../features/api/collatorsSlice";
import { getCollationChainName } from "../constants";
import PageMessage from "./PageMessage";
import ChainToggle from "./ChainToggle";
import ValChainPointsChart from "./ValChainPointsChart";
import ValChainPointsHistogramChart from "./ValChainPointsHistogramChart";
import ValChainDataGrid from "./ValChainDataGrid";
import CollatorChainDataGrid from "./CollatorChainDataGrid";
import CollatorChainBlocksLineChart from "./CollatorChainBlocksLineChart";
import ValChainBlocksLineChart from "./ValChainBlocksLineChart";

export default function ValCollatorSection({
  address,
  sessionIndex,
  kind,
  isCollatorProfile = false,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const chainKey = useSelector(selectChainKey);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const chainSession = useSelector(
    (state) => selectCollatorsSummaryLatest(state, chainKey)?.session,
  );
  const isChainLoaded = !isUndefined(chainSession);
  const isCollating = !isCollatorProfile || !!kind;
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
          <Typography variant="h4">Collation</Typography>
          <Typography variant="subtitle">
           {isCollatorProfile
             ? `At ${getCollationChainName(selectedChain, chainKey)} chain, current ${chainSession?.format() ?? ""} session`
             : isHistoryMode
                ? `At ${getCollationChainName(selectedChain, chainKey)} chain in the relay session ${sessionIndex?.format() ?? ""}`
                : `At ${getCollationChainName(selectedChain, chainKey)} chain, current relay session ${sessionIndex?.format() ?? ""}`}
          </Typography>
        </Box>
        <Box sx={{ px: { xs: 2, sm: 0 }, pb: { xs: 1, sm: 0 } }}>
          <ChainToggle hideRelay={isCollatorProfile} />
        </Box>
      </Box>
      {!isCollating ? (
        <PageMessage inline>
          <Typography variant="h6" sx={{ color: theme.palette.grey[300] }}>
            {isChainLoaded
              ? `This address is not a collator at ${getCollationChainName(selectedChain, chainKey)}.`
              : "loading..."}
          </Typography>
        </PageMessage>
      ) : null}
      {isCollating ? (
      <Grid container spacing={2}>
        {!isCollatorProfile && (
          <Grid item xs={12} md={6}>
            <ValChainPointsChart
              address={address}
              sessionIndex={isHistoryMode ? sessionIndex : undefined}
            />
          </Grid>
        )}
        {!isHistoryMode ? (
          <>
            {!isCollatorProfile && (
              <Grid item xs={12} md={6}>
                <ValChainPointsHistogramChart address={address} chainKey={chainKey} />
              </Grid>
            )}
            <Grid item xs={12} md={8}>
              {isCollatorProfile ? (
                <CollatorChainDataGrid address={address} chainKey={chainKey} />
              ) : (
                <ValChainDataGrid address={address} chainKey={chainKey} />
              )}
            </Grid>
            <Grid item xs={12} md={4}>
              {isCollatorProfile ? (
                <CollatorChainBlocksLineChart
                  address={address}
                  chainKey={chainKey}
                />
              ) : (
                <ValChainBlocksLineChart
                  address={address}
                  chainKey={chainKey}
                />
              )}
            </Grid>
          </>
        ) : (
          <>
            {!isCollatorProfile && (
              <Grid item xs={12} md={6}>
                <ValChainPointsHistogramChart
                  address={address}
                  chainKey={chainKey}
                  sessionIndex={sessionIndex}
                />
              </Grid>
            )}
            <Grid item xs={12} md={8}>
              {isCollatorProfile ? (
                <CollatorChainDataGrid
                  address={address}
                  chainKey={chainKey}
                  isHistory
                />
              ) : (
                <ValChainDataGrid
                  address={address}
                  chainKey={chainKey}
                  sessionIndex={sessionIndex}
                />
              )}
            </Grid>
            <Grid item xs={12} md={4}>
              {isCollatorProfile ? (
                <CollatorChainBlocksLineChart
                  address={address}
                  chainKey={chainKey}
                  isHistory
                />
              ) : (
                <ValChainBlocksLineChart
                  address={address}
                  chainKey={chainKey}
                  sessionIndex={sessionIndex}
                />
              )}
            </Grid>
          </>
        )}
      </Grid>
      ) : null}
    </Box>
  );
}
