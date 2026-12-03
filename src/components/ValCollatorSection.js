import * as React from "react";
import { useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import {
  selectChainKey,
  selectIsHistoryMode,
} from "../features/layout/layoutSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";
import ChainToggle from "./ChainToggle";
import ValChainPointsChart from "./ValChainPointsChart";
import ValChainPointsHistogramChart from "./ValChainPointsHistogramChart";
import ValChainDataGrid from "./ValChainDataGrid";
import ValChainBlocksLineChart from "./ValChainBlocksLineChart";

export default function ValCollatorSection({ address, sessionIndex }) {
  const selectedChain = useSelector(selectChain);
  const chainKey = useSelector(selectChainKey);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  return (
    <Box sx={{ m: 0 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box sx={{ p: 2 }}>
          <Typography variant="h4">Collation</Typography>
          <Typography variant="subtitle">
           {isHistoryMode
             ? `At ${getCollationChainName(selectedChain, chainKey)} chain in the relay session ${sessionIndex?.format() ?? ""}`.trim()
             : `At ${getCollationChainName(selectedChain, chainKey)} chain for the current session`}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <ChainToggle />
        </Box>
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <ValChainPointsChart
            address={address}
            sessionIndex={isHistoryMode ? sessionIndex : undefined}
          />
        </Grid>
        {!isHistoryMode ? (
          <>
            <Grid item xs={12} md={6}>
              <ValChainPointsHistogramChart address={address} chainKey={chainKey} />
            </Grid>
            <Grid item xs={12} md={8}>
              <ValChainDataGrid address={address} chainKey={chainKey} />
            </Grid>
            <Grid item xs={12} md={4}>
              <ValChainBlocksLineChart address={address} chainKey={chainKey} />
            </Grid>
          </>
        ) : (
          <>
            <Grid item xs={12} md={6}>
              <ValChainPointsHistogramChart
                address={address}
                chainKey={chainKey}
                sessionIndex={sessionIndex}
              />
            </Grid>
            <Grid item xs={12} md={8}>
              <ValChainDataGrid
                address={address}
                chainKey={chainKey}
                sessionIndex={sessionIndex}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <ValChainBlocksLineChart
                address={address}
                chainKey={chainKey}
                sessionIndex={sessionIndex}
              />
            </Grid>
          </>
        )}
      </Grid>
    </Box>
  );
}
