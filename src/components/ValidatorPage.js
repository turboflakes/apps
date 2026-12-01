import * as React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams } from "react-router-dom";
import { isUndefined } from 'lodash';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ValidatorSessionHistoryTimelineChart from './ValidatorSessionHistoryTimelineChart';
import ValHeaderBox from './ValHeaderBox';
import ValBodySection from './ValBodySection';
import ValCollatorSection from './ValCollatorSection';
import onetSVG from '../assets/onet.svg';
import { selectChainKey } from "../features/layout/layoutSlice";
import { isValidAddress, addressSS58 } from '../util/crypto'
import {
  selectAddress,
  addressChanged
} from '../features/chain/chainSlice';
import {
  selectSessionHistory,
  selectSessionCurrent,
 } from '../features/api/sessionsSlice';
import {
  selectIsLiveMode,
  selectIsHistoryMode,
  selectMaxHistorySessions
} from '../features/layout/layoutSlice';
import {
  selectIsSocketConnected,
} from '../features/api/socketSlice';
import {
  useGetValidatorByAddressQuery,
  selectValidatorBySessionAndAddress
} from '../features/api/validatorsSlice';
import {
  useGetValidatorProfileByAddressQuery,
} from '../features/api/valProfilesSlice';
import Spinner from './Spinner';

export default function ValidatorPage() {
	const theme = useTheme();
  const { stash } = useParams();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const selectedAddress = useSelector(selectAddress);
  const historySession = useSelector(selectSessionHistory);
  const currentSession = useSelector(selectSessionCurrent);
  const isLiveMode = useSelector(selectIsLiveMode);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const maxHistorySessions = useSelector(selectMaxHistorySessions);
  const sessionIndex = isLiveMode ? currentSession : (!!historySession ? historySession : currentSession);
  const {isSuccess, isError} = useGetValidatorByAddressQuery({address: stash, session: sessionIndex, summary: true, stats: true, discovery: true});
  const {isError: isProfileError} = useGetValidatorProfileByAddressQuery(stash)
  const validator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, addressSS58(stash)))
  const chainKey = useSelector(selectChainKey);

  React.useEffect(() => {
    if (isValidAddress(stash) && addressSS58(stash) !== selectedAddress) {
      dispatch(addressChanged(addressSS58(stash)));
    }
  }, [dispatch, stash, selectedAddress]);

  if (!isSocketConnected) {
    // TODO websocket/network disconnected page
    return (<Box sx={{ m: 2, minHeight: '100vh' }}></Box>)
  }

  if (isError || isProfileError || (isSuccess && isUndefined(validator))) {
    return (
      <Box sx={{ m: 2, mt: 2, pt: 1, minHeight: '100vh'}}>
        <Box sx={{display: "flex", justifyContent:"center",
          alignItems: "center", height: "80vh", }}>
          <Box sx={{display: "flex", flexDirection: "column", alignItems: "center"}}>
            <img src={onetSVG} style={{
                margin: "32px",
                opacity: 0.2,
                width: 256,
                height: 256 }} alt={"ONE-T logo"}/>
            <Typography variant="h6" sx={{color: theme.palette.neutrals[200]}}>The stash address was not found.</Typography>
            <Typography variant="h6" sx={{color: theme.palette.neutrals[200]}}>{document.location.href}</Typography>
          </Box>
        </Box>
      </Box>
    )
  }

  return (
		<Box sx={{ m: 2, mt: 2, pt: 1, minHeight: '100vh'}}>
      <Grid container spacing={2}>

        <Grid item xs={12}>
          {isSuccess ?
            <ValHeaderBox address={selectedAddress} sessionIndex={sessionIndex} /> :
            <Box sx={{
              width: '100%',
              height: 232,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center'
            }}><Spinner size={32}/></Box>}
        </Grid>

        {isSuccess && isLiveMode && validator?.is_collator &&
         ["ah", "pp", "bu"].includes(chainKey) ?
          <Grid item xs={12}>
            <ValCollatorSection address={selectedAddress} />
          </Grid> : null}

        {isHistoryMode ?
          <Grid item xs={12}>
            <ValidatorSessionHistoryTimelineChart address={selectedAddress} maxSessions={maxHistorySessions} />
          </Grid> : null }

        {isSuccess && ["rc"].includes(chainKey) ?
          <Grid item xs={12}>
            <ValBodySection address={selectedAddress} sessionIndex={sessionIndex} />
          </Grid> : null}

      </Grid>
		</Box>
  );
}
