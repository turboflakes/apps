import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ValidatorsWaitingBox from "./ValidatorsWaitingBox";
import CommissionBox from "./CommissionBox";
import OwnStakeBox from "./OwnStakeBox";
import OnetWatermarkBox from "./OnetWatermarkBox";
import {
  selectAddress,
  addressChanged,
  selectChain,
} from "../features/chain/chainSlice";
import {
  useGetSessionByIndexQuery,
  selectSessionCurrent,
} from "../features/api/sessionsSlice";
import { selectIsSocketConnected } from "../features/api/socketSlice";
import { useGetValidatorsQuery } from "../features/api/validatorsSlice";

export default function ValWaitingSection() {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const [chartsHidden, setChartsHidden] = React.useState(false);
  const showCharts = isBelowMd ? true : !chartsHidden;
  const { stash } = useParams();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const selectedAddress = useSelector(selectAddress);
  const currentSession = useSelector(selectSessionCurrent);
  const selectedChain = useSelector(selectChain);
  const lastSession = currentSession - 1;

  const waitingParams = { role: "waiting", profile: true };

  const { data: lastData, isSuccess: isLastSuccess } = useGetValidatorsQuery(
    { session: lastSession, ...waitingParams },
    { refetchOnMountOrArgChange: true },
  );

  // the waiting validators might not be available yet for the last session,
  // if that is the case the ones from the previous session are presented
  const isLastEmpty = isLastSuccess && lastData?.data?.length === 0;
  const previousSession = lastSession - 1;
  const { isSuccess: isPreviousSuccess } = useGetValidatorsQuery(
    { session: previousSession, ...waitingParams },
    { refetchOnMountOrArgChange: true, skip: !isLastEmpty },
  );

  const sessionIndex = isLastEmpty ? previousSession : lastSession;
  const isSuccess = isLastEmpty ? isPreviousSuccess : isLastSuccess;

  const { isSuccess: isSessionSuccess } = useGetSessionByIndexQuery({
    index: sessionIndex,
  });

  React.useEffect(() => {
    if (stash && stash !== selectedAddress) {
      dispatch(addressChanged(stash));
    }
  }, [dispatch, stash, selectedAddress]);

  if (!isSocketConnected || !isSuccess || !isSessionSuccess) {
    // TODO websocket/network disconnected page
    return (
      <Box sx={{ position: "relative", m: 2, height: "80vh", borderRadius: 3 }}>
        <OnetWatermarkBox />
      </Box>
    );
  }

  return (
    <Box sx={{ m: 0 }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="h4">Waiting Validators</Typography>
          <Typography variant="subtitle">
            {`Waiting validators at the end of session ${sessionIndex?.format()}`}
          </Typography>
        </Box>
        {/* TODO: Review subset filter */}
        {/* <SubsetFilter />*/}
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={showCharts ? (isBelowXl ? (isBelowMd ? 12 : 9) : 10) : 12}>
          <ValidatorsWaitingBox
            sessionIndex={sessionIndex}
            skip={isNaN(sessionIndex)}
            chartsHidden={chartsHidden}
            onToggleCharts={() => setChartsHidden(!chartsHidden)}
            hideToggleCharts={isBelowMd}
          />
        </Grid>
        {showCharts ? (
        <Grid item xs={isBelowXl ? (isBelowMd ? 12 : 3) : 2}>
          <Grid container spacing={2}>
            {selectedChain !== "polkadot" ? (
              <Grid item xs={12}>
                <CommissionBox
                  sessionIndex={sessionIndex}
                  isHistoryMode={false}
                />
              </Grid>
            ) : null}
            <Grid item xs={12}>
              <OwnStakeBox sessionIndex={sessionIndex} isHistoryMode={false} />
            </Grid>
            <Grid item xs={12}></Grid>
          </Grid>
        </Grid>
        ) : null}
      </Grid>
    </Box>
  );
}
