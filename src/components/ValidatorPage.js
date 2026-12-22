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
import LiveHistoryToggle from './LiveHistoryToggle';
import HistoryErasToggle from "./HistoryErasToggle";
import ValHeaderBox from './ValHeaderBox';
import ValBodySection from './ValBodySection';
import ValCollatorSection from './ValCollatorSection';
import PageMessage from './PageMessage';
import { selectChainKey, chainKeyChanged } from "../features/layout/layoutSlice";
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
    if (hasData && !isUndefined(validator) && !validator.is_collator && chainKey !== 'rc') {
      dispatch(chainKeyChanged('rc'));
    }
  }, [dispatch, hasData, validator, chainKey]);

  React.useEffect(() => {
    if (hasData || isError) {
      isAppLoadingValidator = false;
    }
  }, [hasData, isError]);

  if (!isValid || isError || isProfileError || (hasData && isUndefined(validator))) {
    return (
      <PageMessage>
        <Typography variant="h6" sx={{color: theme.palette.grey[300]}} noWrap>The stash address was not found.</Typography>
        <Typography variant="h6" sx={{color: theme.palette.grey[300]}} noWrap>{document.location.href}</Typography>
      </PageMessage>
    )
  }

  if (!isSocketConnected || (isAppLoadingValidator && (!hasData || isUndefined(validator)))) {
    return (
      <PageMessage>
        <Typography variant="h6" sx={{color: theme.palette.grey[300]}}>loading...</Typography>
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
          <Box sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: { xs: 1, sm: 0 },
          }}>
            <OverviewNavTabs tab={6} isProfile />
            <Box sx={{ display: "flex", alignItems: "center", alignSelf: { xs: "flex-end", sm: "auto" } }}>
              {isHistoryMode ? <HistoryErasToggle /> : null}
              <LiveHistoryToggle />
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
