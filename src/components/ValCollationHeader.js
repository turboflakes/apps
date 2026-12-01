import * as React from "react";
import { useSelector } from "react-redux";
import Grid from "@mui/material/Grid";
import ValCollationSlotBox from "./ValCollationSlotBox";
import ValCollationBlocksBox from "./ValCollationBlocksBox";
import ValCollationPointsBox from "./ValCollationPointsBox";
import ValCollationMcrBox from "./ValCollationMcrBox";
import ValCollationEraPointsBox from "./ValCollationEraPointsBox";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";

const CHAIN_KEYS = ["ah", "pp", "bu"];

export default function ValCollationHeader({ address, isLiveMode, maxSessions }) {
  const selectedChain = useSelector(selectChain);
  const sessions = isLiveMode ? undefined : maxSessions;
  return (
    <React.Fragment>
      <Grid item xs={12} md={5}>
        {isLiveMode ? (
          <Grid container spacing={2}>
          {CHAIN_KEYS.map((chainKey) => (
              <Grid item xs={12} md={4} key={chainKey}>
                <ValCollationSlotBox
                  address={address}
                  chainKey={chainKey}
                  name={getCollationChainName(selectedChain, chainKey)}
                />
              </Grid>
            ))}
          </Grid>
      ) : null}
      </Grid>
      <Grid item xs={12} md={7}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <ValCollationBlocksBox address={address} maxSessions={sessions} />
          </Grid>
          <Grid item xs={12} md={3}>
            <ValCollationPointsBox address={address} maxSessions={sessions} />
          </Grid>
          <Grid item xs={12} md={3}>
            <ValCollationMcrBox address={address} maxSessions={sessions} />
          </Grid>
          {isLiveMode ? (
            <Grid item xs={12} md={3}>
              <ValCollationEraPointsBox address={address} />
            </Grid>
            ) : null}
          </Grid >
      </Grid >
    </React.Fragment>
  );
}
