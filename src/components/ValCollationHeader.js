import * as React from "react";
import { useSelector } from "react-redux";
import Grid from "@mui/material/Grid";
import CollatorSlotBox from "./CollatorSlotBox";
import ValCollationBlocksBox from "./ValCollationBlocksBox";
import ValCollationPointsBox from "./ValCollationPointsBox";
import ValCollationPointsHistoryBox from "./ValCollationPointsHistoryBox";
import ValCollationMcrBox from "./ValCollationMcrBox";
import ValCollationEraPointsBox from "./ValCollationEraPointsBox";
import ValCollationInclusionBox from "./ValCollationInclusionBox";
import ValCollationEraPointsHistoryBox from "./ValCollationEraPointsHistoryBox";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName, getCollationChainKeys } from "../constants";

export default function ValCollationHeader({
  address,
  isLiveMode,
  maxSessions,
}) {
  const selectedChain = useSelector(selectChain);
  const sessions = isLiveMode ? undefined : maxSessions;
  const chainKeys = getCollationChainKeys(selectedChain);
  return (
    <React.Fragment>
      <Grid item xs={12} md={5}>
        {isLiveMode ? (
          <Grid container spacing={2}>
          {chainKeys.map((chainKey) => (
            <Grid item xs={12} sm={4} md={12 / chainKeys.length} key={chainKey}>
                <CollatorSlotBox
                  address={address}
                  chainKey={chainKey}
                  name={getCollationChainName(selectedChain, chainKey)}
                />
              </Grid>
            ))}
          </Grid>
        ) : (
          <Grid container spacing={2} justifyContent="flex-end">
            <Grid item xs={12} md={4}>
              <ValCollationBlocksBox address={address} maxSessions={sessions} />
            </Grid>
          </Grid>
        )}
      </Grid>
      <Grid item xs={12} md={7}>
        <Grid container spacing={2}>
          {isLiveMode ? (
            <Grid item xs={4} sm={3}>
              <ValCollationBlocksBox address={address} maxSessions={sessions} />
            </Grid>
          ) : null}
          <Grid item xs={4} sm={3}>
            <ValCollationMcrBox address={address} maxSessions={sessions} />
          </Grid>
          {!isLiveMode ? (
            <Grid item xs={4} sm={3}>
                <ValCollationInclusionBox address={address} maxSessions={maxSessions} />
            </Grid>) : null }
          <Grid item xs={4} sm={3}>
            {isLiveMode ? (
              <ValCollationPointsBox address={address} />
            ) : (
              <ValCollationPointsHistoryBox
                address={address}
                maxSessions={maxSessions}
              />
            )}
          </Grid>
          <Grid item xs={12} sm={3}>
            {isLiveMode ? (
              <ValCollationEraPointsBox address={address} />
            ) : (
              <ValCollationEraPointsHistoryBox
                address={address}
                maxSessions={maxSessions}
              />
            )}
          </Grid>
        </Grid >
      </Grid >
    </React.Fragment>
  );
}
