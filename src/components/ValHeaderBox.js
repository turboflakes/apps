import * as React from 'react';
import { useSelector } from 'react-redux';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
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
import ValStatsHistoryBox from './ValStatsHistoryBox';
import ValParaInclusionBox from './ValParaInclusionBox';
import ValCollationHeader from './ValCollationHeader';
import OnetWatermarkBox from './OnetWatermarkBox';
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
  const isLiveMode = useSelector(selectIsLiveMode);
  const validator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, address));
  const disputesTotal = validator?.para?.disputes?.length;

  return (
		<Box sx={{
        m: 0,
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}>
      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <ValAddressProfile address={address} maxSessions={maxHistorySessions} showGrade showSubset />
        </Grid>
        <Grid item xs={12} md={8}>
          <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            width: '100%',
            borderRadius: 3,
            // boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
            // background: theme.palette.gradients.light180,
            // border: `1px solid ${theme.palette.grey[300]}`,
            // boxShadow: 'rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(27, 31, 35, 0.15) 0px 0px 0px 1px;'
          }}>
            {isLiveMode && isLoading ? (
              <Box sx={{ position: 'relative', width: '100%', height: 208, borderRadius: 3 }}>
                <OnetWatermarkBox />
              </Box>
            ) : (
              <Grid container spacing={2} justifyContent="flex-end">
                {/* first row */}
                {isLiveMode && !(disputesTotal > 0) ? (
                  <Grid item xs={6} sm={4} md={3} sx={{ display: { xs: 'none', md: 'block' } }} />
                ) : null}
                <Grid item xs={6} sm={4} md={3}>
                  {isLiveMode ?
                    <ValStateBox address={address} sessionIndex={sessionIndex} /> :
                    <ValStatsHistoryBox maxSessions={maxHistorySessions} maxEras={maxHistoryEras} /> }
                </Grid>
                <Grid item xs={6} sm={4} md={isLiveMode ? 3 : 3}>
                    {isLiveMode ?
                      <ValAuthoredBlocksBox address={address} /> :
                      <ValAuthoredBlocksHistoryBox address={address} maxSessions={maxHistorySessions} /> }
                </Grid>
                {disputesTotal > 0 ? (
                  <Grid item xs={6} sm={4} md={3}>
                    {isLiveMode ?
                      <ValDisputesBox address={address} /> :
                      <ValDisputesHistoryBox address={address} maxSessions={maxHistorySessions} />}
                  </Grid>
                ) : (
                  !isLiveMode ? (
                    <Grid item xs={6} sm={4} md={3}>
                      <ValInclusionBox address={address} maxSessions={maxHistorySessions} />
                    </Grid>
                  ) : null
                )}
                <Grid item xs={12} sm={4} md={3}>
                    {isLiveMode ?
                    <ValEraPointsBox address={address} /> :
                    <ValParaInclusionBox address={address} maxSessions={maxHistorySessions} /> }
                </Grid>
                {/* second row */}
                <Grid item xs={6} sm={4} md={3} sx={{ display: { xs: 'none', xxl: 'block' } }}>
                  {isLiveMode ?
                        <ValBarBox address={address} /> :
                        <ValBarHistoryBox address={address} maxSessions={maxHistorySessions} />
                        }
                </Grid>
                <Grid item xs={6} sm={4} md={3}>
                  {isLiveMode ?
                      <ValMvrBox address={address} /> :
                      <ValMvrHistoryBox address={address} maxSessions={maxHistorySessions} /> }
                </Grid>
                <Grid item xs={6} sm={4} md={3}>
                  {isLiveMode ?
                      <ValBackingPointsBox address={address} /> :
                      <ValBackingPointsHistoryBox address={address} maxSessions={maxHistorySessions} /> }
                </Grid>
                <Grid item xs={6} sm={4} md={3}>
                  {isLiveMode ?
                      <ValSessionPointsBox address={address} /> :
                      <ValEraPointsHistoryBox address={address} maxSessions={maxHistorySessions} /> }
                </Grid>
              </Grid>
            )}
          </Box>
        </Grid>
        {validator?.is_collator ? (<ValCollationHeader
            address={address}
            isLiveMode={isLiveMode}
            maxSessions={maxHistorySessions}
        />) : null}
        <Grid item xs={12}>
          <SectionDivider sx={{ my: 0 }} />
        </Grid>
      </Grid>
		</Box>
  );
}
