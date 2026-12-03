import * as React from 'react';
import { useSelector } from 'react-redux';
import isUndefined from 'lodash/isUndefined'
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { Typography } from '@mui/material';
import SectionDivider from './SectionDivider';
import ValAddressProfile from './ValAddressProfile';
import ValMvrBox from './ValMvrBox';
import ValMvrHistoryBox from './ValMvrHistoryBox';
import ValBarBox from './ValBarBox';
import ValBarHistoryBox from './ValBarHistoryBox';
import ValBackingPointsBox from './ValBackingPointsBox';
import ValBackingPointsHistoryBox from './ValBackingPointsHistoryBox';
import ValAuthoredBlocksBox from './ValAuthoredBlocksBox';
import ValSessionPointsBox from './ValSessionPointsBox';
import ValEraPointsBox from './ValEraPointsBox';
import ValEraPointsHistoryBox from './ValEraPointsHistoryBox';
import ValAuthoredBlocksHistoryBox from './ValAuthoredBlocksHistoryBox';
import ValInclusionBox from './ValInclusionBox';
import ValDisputesBox from './ValDisputesBox';
import ValDisputesHistoryBox from './ValDisputesHistoryBox';
import ValStateBox from './ValStateBox';
import ValParaInclusionBox from './ValParaInclusionBox';
import ValCollationHeader from './ValCollationHeader';
import {
  selectSessionByIndex,
  selectSessionCurrent,
} from '../features/api/sessionsSlice';
import {
  selectIsLiveMode,
  selectMaxHistorySessions,
  selectMaxHistoryEras
} from '../features/layout/layoutSlice';
import {
  selectValidatorBySessionAndAddress,
} from '../features/api/validatorsSlice';

export default function ValHeaderBox({address, sessionIndex, isLoading}) {
  const maxHistorySessions = useSelector(selectMaxHistorySessions);
  const maxHistoryEras = useSelector(selectMaxHistoryEras);
  const currentSession = useSelector(selectSessionCurrent);
  const isLiveMode = useSelector(selectIsLiveMode);
  const session = useSelector(state => selectSessionByIndex(state, currentSession))
  const loadedValidator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, address));
  const lastLoaded = React.useRef();
  const isLoaded = !isLoading && !isNaN(sessionIndex) && !isUndefined(loadedValidator);
  if (isLoaded) {
    lastLoaded.current = {address, sessionIndex};
  }
  const isStale = !isLoaded && lastLoaded.current?.address === address;
  const shownSession = isStale ? lastLoaded.current.sessionIndex : sessionIndex;
  const validator = useSelector(state => selectValidatorBySessionAndAddress(state, shownSession, address));
  const disputesTotal = validator?.para?.disputes?.length;

  // nothing loaded yet and nothing of the same address to keep showing
  const hasNothingToShow = !isLoaded && !isStale;

  if (isNaN(shownSession) || isUndefined(session) || isUndefined(validator) || hasNothingToShow) {
    return (
      <Skeleton
        variant="rounded"
        sx={{
          width: "100%",
          height: 237,
          borderRadius: 3,
          bgcolor: "grey.100",
        }}
      />
    )
  }

  return (
		<Box sx={{
        m: 0,
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}>
      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <ValAddressProfile address={address} maxSessions={maxHistorySessions} showGrade showSubset />
        </Grid>
        <Grid item xs={12} md={7}>
          <Box sx={{
            // pl: 2,
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            borderRadius: 3,
            // boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
            // background: theme.palette.gradients.light180,
            // border: `1px solid ${theme.palette.neutrals[200]}`,
            // boxShadow: 'rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(27, 31, 35, 0.15) 0px 0px 0px 1px;'
          }}>
            <Grid container spacing={2}>
              {/* first row */}
              <Grid item xs={12} md={3}>
                {isLiveMode ?
                  <ValStateBox address={address} sessionIndex={shownSession} /> :
                  <Box sx={{
                      p: 2,
                      display: 'flex',
                      flexDirection: 'column',
                      width: '100%',
                      height: 96,
                    }}>
                    <Typography variant="h6">History Stats</Typography>
                    <Typography variant="subtitle2">{`From last ${maxHistorySessions} sessions (${maxHistoryEras} eras)`}</Typography>
                  </Box> }
              </Grid>
              <Grid item xs={12} md={isLiveMode ? 3 : 3}>
                  {isLiveMode ?
                    <ValAuthoredBlocksBox address={address} /> :
                    <ValAuthoredBlocksHistoryBox address={address} maxSessions={maxHistorySessions} /> }
              </Grid>
              <Grid item xs={12} md={isLiveMode ? 3 : 3}>
                  {isLiveMode ?
                    <ValSessionPointsBox address={address} /> :
                    <ValEraPointsHistoryBox address={address} maxSessions={maxHistorySessions} /> }
              </Grid>
              <Grid item xs={12} md={3}>
                  {isLiveMode ?
                    <ValEraPointsBox address={address} /> :
                    <ValInclusionBox address={address} maxSessions={maxHistorySessions} /> }
              </Grid>
              {/* second row */}
              <Grid item xs={12} md={3}>
                {isLiveMode ?
                      <ValBarBox address={address} /> :
                      <ValBarHistoryBox address={address} maxSessions={maxHistorySessions} />
                      }
              </Grid>
              <Grid item xs={12} md={3}>
                {isLiveMode ?
                    <ValMvrBox address={address} /> :
                    <ValMvrHistoryBox address={address} maxSessions={maxHistorySessions} /> }
              </Grid>
              <Grid item xs={12} md={3}>
                {isLiveMode ?
                    <ValBackingPointsBox address={address} /> :
                    <ValBackingPointsHistoryBox address={address} maxSessions={maxHistorySessions} /> }
              </Grid>
              <Grid item xs={12} md={3}>
                { disputesTotal > 0 ? (
                    isLiveMode ?
                      <ValDisputesBox address={address} />  :
                      <ValDisputesHistoryBox address={address} maxSessions={maxHistorySessions}/>
                  ) : (
                    !isLiveMode ?
                      <ValParaInclusionBox address={address} maxSessions={maxHistorySessions} /> :
                      null
                  ) }
              </Grid>
            </Grid>
          </Box>
        </Grid>
        <Grid item xs={12}>
          <SectionDivider sx={{ mt: 1 }} />
        </Grid>
        {validator.is_collator ? (<ValCollationHeader
            address={address}
            isLiveMode={isLiveMode}
            maxSessions={maxHistorySessions}
        />) : null}
        {validator.is_collator ? (<Grid item xs={12}>
            <SectionDivider sx={{ mt: 1 }} />
          </Grid>
        ) : null}
      </Grid>
		</Box>
  );
}
