import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import isUndefined from "lodash/isUndefined";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ValidatorsPredictionBox from "./ValidatorsPredictionBox";
import PredictionTargetFilter from "./PredictionTargetFilter";
import OwnStakeBoxPred from "./OwnStakeBoxPred";
import NodeVersionBoxPred from "./NodeVersionBoxPred";
import GradesWithFilterBoxPred from "./GradesWithFilterBoxPred";
import PredictionRoundBox from "./PredictionRoundBox";
import PredictionBlockBox from "./PredictionBlockBox";
import PredictionMinimalStakeBox from "./PredictionMinimalStakeBox";
import PredictionSumStakeBox from "./PredictionSumStakeBox";
import PredictionNominatorsPieBox from "./PredictionNominatorsPieBox";
import PredictionNominatorsStakePieBox from "./PredictionNominatorsStakePieBox";
import OnetWatermarkBox from "./OnetWatermarkBox";
import {
  selectAddress,
  addressChanged,
} from "../features/chain/chainSlice";
import {
  useGetPredictionByTargetQuery,
  useGetPredictionValidatorsQuery,
  selectPredictionSelected,
  predictionChanged,
} from "../features/api/predictionsSlice";
import {
  useGetBlockQuery,
  selectFinalizedBlock,
} from "../features/api/blocksSlice";
import { selectIsSocketConnected } from "../features/api/socketSlice";

export default function ValPredictioneSection() {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const [chartsHidden, setChartsHidden] = React.useState(false);
  const showCharts = isBelowMd ? true : !chartsHidden;
  const { stash } = useParams();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const selectedAddress = useSelector(selectAddress);
  const predictionTarget = useSelector(selectPredictionSelected);
  useGetBlockQuery({ blockId: "finalized", author: true, chain_key: "rc", stats: true });
  const activeSetSize = useSelector(
    (state) => selectFinalizedBlock(state)?.stats?.na,
  );
  const skip = isUndefined(predictionTarget);
  const { isSuccess: isSessionSuccess } = useGetPredictionByTargetQuery(
    { target: predictionTarget },
    { skip },
  );

  const { isSuccess } = useGetPredictionValidatorsQuery(
    {
      target: predictionTarget,
      profile: true,
    },
    { refetchOnMountOrArgChange: true, skip },
  );

  // default to the on-chain active set until the user picks another target
  React.useEffect(() => {
    if (isUndefined(predictionTarget) && !isUndefined(activeSetSize)) {
      dispatch(predictionChanged(activeSetSize));
    }
  }, [dispatch, predictionTarget, activeSetSize]);

  React.useEffect(() => {
    if (stash && stash !== selectedAddress) {
      dispatch(addressChanged(stash));
    }
  }, [dispatch, stash, selectedAddress]);

  if (skip || !isSocketConnected || !isSuccess || !isSessionSuccess) {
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
          <Typography variant="h4">Staking Miner Prediction</Typography>
          <Typography variant="subtitle">
            {`Prediction for a validator set of ${predictionTarget}`}
          </Typography>
        </Box>
        <PredictionTargetFilter />
      </Box>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={2} lg={1}>
          <PredictionRoundBox target={predictionTarget} />
        </Grid>
        <Grid item xs={6} sm={3} lg={2}>
          <PredictionBlockBox target={predictionTarget} />
        </Grid>
        <Grid item xs={6} sm={3} lg={2}>
          <PredictionMinimalStakeBox target={predictionTarget} />
        </Grid>
        <Grid item xs={6} sm={4} lg={2}>
          <PredictionSumStakeBox target={predictionTarget} />
        </Grid>
        <Grid item xs={6} lg={2}>
          <PredictionNominatorsPieBox target={predictionTarget} />
        </Grid>
        <Grid item xs={6} lg={3}>
          <PredictionNominatorsStakePieBox target={predictionTarget} />
        </Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={showCharts ? (isBelowXl ? (isBelowMd ? 12 : 9) : 10) : 12}>
          <ValidatorsPredictionBox
            target={predictionTarget}
            chartsHidden={chartsHidden}
            onToggleCharts={() => setChartsHidden(!chartsHidden)}
            hideToggleCharts={isBelowMd}
          />
        </Grid>
        {showCharts ? (
        <Grid item xs={isBelowXl ? (isBelowMd ? 12 : 3) : 2}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <GradesWithFilterBoxPred target={predictionTarget} />
            </Grid>
            <Grid item xs={12}>
              <OwnStakeBoxPred target={predictionTarget} />
            </Grid>
            <Grid item xs={12}>
              <NodeVersionBoxPred target={predictionTarget} />
            </Grid>
          </Grid>
        </Grid>
        ) : null}
      </Grid>
    </Box>
  );
}
