import * as React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams } from "react-router-dom";
import { isUndefined } from 'lodash';
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import ValidatorSessionHistoryTimelineChart from './ValidatorSessionHistoryTimelineChart';
import OverviewNavTabs from './OverviewNavTabs';
import ModeSwitch from './ModeSwitch';
import HistoryErasToggle from "./HistoryErasToggle";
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
  selectMaxHistorySessions,
  selectMode,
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

// the loading page is only shown when the app is loaded in the validator page
// (refresh, or a change of the chain, which reloads the app). Moving between
// validators inside the app shows the page while the data is loading.
let isAppLoadingValidator = document.location.hash.startsWith('#/validator/');

function PageMessage({ children }) {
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
          {/* the room of two lines, so the logo is in the same place in every message */}
          <Box sx={{display: "flex", flexDirection: "column", alignItems: "center", minHeight: 72}}>
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
  )
}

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
  const selectedMode = useSelector(selectMode);
  const sessionIndex = isLiveMode ? currentSession : (!!historySession ? historySession : currentSession);
  const isValid = isValidAddress(stash);
  const { currentData, isError } = useGetValidatorByAddressQuery({
    address: stash,
    session: sessionIndex,
    summary: true,
    stats: true,
    discovery: true
  }, { skip: !isValid || isNaN(sessionIndex) });
  const hasData = !isUndefined(currentData);
  const { isError: isProfileError } = useGetValidatorProfileByAddressQuery(stash, {skip: !isValid})
  const validator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, isValid ? addressSS58(stash) : undefined))
  const chainKey = useSelector(selectChainKey);
  const lastLoaded = React.useRef();
  if (hasData) {
    lastLoaded.current = { stash, sessionIndex };
  }
  const isStale = !hasData && lastLoaded.current?.stash === stash;
  const shownSession = isStale ? lastLoaded.current.sessionIndex : sessionIndex;
  const shownValidator = useSelector(state => selectValidatorBySessionAndAddress(state, shownSession, isValid ? addressSS58(stash) : undefined))

  React.useEffect(() => {
    if (isValidAddress(stash) && addressSS58(stash) !== selectedAddress) {
      dispatch(addressChanged(addressSS58(stash)));
    }
  }, [dispatch, stash, selectedAddress]);

  React.useEffect(() => {
    if (hasData || isError) {
      isAppLoadingValidator = false;
    }
  }, [hasData, isError]);

  if (!isValid || isError || isProfileError || (hasData && isUndefined(validator))) {
    return (
      <PageMessage>
        <Typography variant="h6" sx={{color: theme.palette.neutrals[200]}}>The stash address was not found.</Typography>
        <Typography variant="h6" sx={{color: theme.palette.neutrals[200]}}>{document.location.href}</Typography>
      </PageMessage>
    )
  }

  if (!isSocketConnected || (isAppLoadingValidator && (!hasData || isUndefined(validator)))) {
    return (
      <PageMessage>
        <Typography variant="h6" sx={{color: theme.palette.neutrals[200]}}>loading...</Typography>
      </PageMessage>
    )
  }

  return (
		<Box sx={{ m: 2, mt: 2, pt: 1, minHeight: '100vh'}}>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <ValHeaderBox address={selectedAddress} sessionIndex={shownSession} isLoading={!hasData && !isStale} />
        </Grid>
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <OverviewNavTabs tab={6} isProfile />
            <Box sx={{ display: "flex", alignItems: "center" }}>
              {isHistoryMode ? <HistoryErasToggle /> : null}
              <ModeSwitch mode={selectedMode} />
            </Box>
          </Box>
        </Grid>
      </Grid>
      <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
        {isHistoryMode ? <ValidatorSessionHistoryTimelineChart address={selectedAddress}
          maxSessions={maxHistorySessions} />
            : null}
        {(hasData || isStale) && ["rc"].includes(chainKey) ?
          <ValBodySection address={selectedAddress} sessionIndex={shownSession} />
          : null}
        {(hasData || isStale) && shownValidator?.is_collator &&
         ["ah", "pp", "bu"].includes(chainKey) ?
          <ValCollatorSection address={selectedAddress} sessionIndex={shownSession} />
          : null}
      </Box>
		</Box>
  );
}
