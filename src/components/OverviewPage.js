import * as React from 'react';
import { useSelector, useDispatch, shallowEqual } from 'react-redux';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import OverviewTabs from './OverviewTabs';
import EraPointsBox from './EraPointsBox';
import SessionPointsBox from './SessionPointsBox';
import AuthoredBlocksBox from './AuthoredBlocksBox';
import BackingPointsBox from './BackingPointsBox';
import AuthoritiesBox from './AuthoritiesBox';
import GradesSmallBox from './GradesSmallBox';
import CollationAuthoritiesBox from './CollationAuthoritiesBox';
import CollationBlocksBox from './CollationBlocksBox';
import CollationEraPointsBox from './CollationEraPointsBox';
import CollationPointsBox from './CollationPointsBox';
import CollationGradesBox from './CollationGradesBox';
import CollationSlotBox from './CollationSlotBox';
import CollationHeader from './CollationHeader';

import {
  selectSessionHistory,
  selectSessionCurrent,
 } from '../features/api/sessionsSlice'
import { selectChain } from '../features/chain/chainSlice';
import { isCollationAvailable, getCollationChainKeys, getCollationChainName } from '../constants';
import {
  selectIsLiveMode,
  selectChainKey,
  selectCollationHidden,
  collationHiddenChanged,
} from '../features/layout/layoutSlice'
import {
  selectIsSocketConnected,
} from '../features/api/socketSlice'

export default function OverviewPage({tab}) {
  // const theme = useTheme();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const isLiveMode = useSelector(selectIsLiveMode);
  const selectedChain = useSelector(selectChain);
  const selectedChainKey = useSelector(selectChainKey);
  const isCollatorsTab = tab === 1;
  const isNotSelected = (chainKey) => isCollatorsTab && selectedChainKey !== chainKey;
  // the hidden chains stay mounted, the requests are made by them
  const hiddenIfNotSelected = (chainKey) => isNotSelected(chainKey) ? { display: 'none' } : undefined;
  const collationHidden = useSelector(state => ({
    ah: selectCollationHidden(state, 'ah'),
    pp: selectCollationHidden(state, 'pp'),
    bu: selectCollationHidden(state, 'bu'),
  }), shallowEqual);
  const chainKeys = getCollationChainKeys(selectedChain);
  const isAllHidden = chainKeys.every((k) => collationHidden[k]);
  const columns = isCollatorsTab ? 12 : 12 / (chainKeys.length || 1);
  // the button that hides or shows the details lives in the row of the last visible header
  const buttonChain = isCollatorsTab ? selectedChainKey : chainKeys[chainKeys.length - 1];

  const hiddenIfNotExpanded = (chainKey) => collationHidden[chainKey] ? { display: 'none' } : undefined;
  const historySession = useSelector(selectSessionHistory);
  const currentSession = useSelector(selectSessionCurrent);

  // hides or shows the details of the chains
  const hideButton = (
    <IconButton
      size="medium"
      sx={{ alignSelf: 'flex-start' }}
      onClick={() => dispatch(collationHiddenChanged(!isAllHidden))}
      aria-label={isAllHidden ? 'show details' : 'hide details'}
    >
      {isAllHidden ? <ExpandMoreIcon fontSize="small" /> : <ExpandLessIcon fontSize="small" />}
    </IconButton>
  );

  const sessionIndex = isLiveMode ? currentSession : (!!historySession ? historySession : currentSession);

  if (!isSocketConnected) {
    // TODO websocket/network disconnected page
    return (<Box sx={{ m: 2, minHeight: '100vh' }}></Box>)
  }

  return (
		<Box sx={{ m: 2, mt: 2, pt: 1, minHeight: '100vh'}}>
      <Grid container spacing={2}>

        <Grid item xs={12} md={2}>
          <AuthoritiesBox sessionIndex={currentSession} />
        </Grid>
        <Grid item xs={12} md={2}>
          <GradesSmallBox sessionIndex={currentSession} />
        </Grid>
         <Grid item xs={12} md={2}>
          <AuthoredBlocksBox />
        </Grid>
        <Grid item xs={12} md={2}>
          <BackingPointsBox />
        </Grid>
        <Grid item xs={12} md={2}>
          <SessionPointsBox />
        </Grid>
        <Grid item xs={12} md={2}>
          <EraPointsBox />
        </Grid>

        {isCollationAvailable(selectedChain) && (
          <>
            <Grid item xs={12}>
              <Divider sx={{
                mt: 1,
                opacity: 0.25,
                height: '1px',
                borderTop: '0px solid rgba(0, 0, 0, 0.08)',
                borderBottom: 'none',
                backgroundColor: 'transparent',
                backgroundImage: 'linear-gradient(to right, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0))'
                }} />
            </Grid>
            {chainKeys.map((chainKey) => {
              const name = getCollationChainName(selectedChain, chainKey);
              const size = isCollatorsTab ? 3 : 4;
              const detailsSx = hiddenIfNotExpanded(chainKey);
              return (
                <Grid item xs={12} md={columns} key={chainKey} sx={hiddenIfNotSelected(chainKey)}>
                  <Grid container spacing={1}>
                    <Grid item xs={12}>
                      {/* the button lives in the row of the last visible header */}
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ flexGrow: 1 }}>
                          <CollationHeader chainKey={chainKey} name={name} isCollatorsTab={isCollatorsTab} />
                        </Box>
                        {buttonChain === chainKey && hideButton}
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={size} sx={detailsSx}>
                      <CollationAuthoritiesBox chainKey={chainKey} />
                    </Grid>
                    <Grid item xs={12} md={size} sx={detailsSx}>
                      <CollationBlocksBox chainKey={chainKey} showAuthor={isCollatorsTab || chainKeys.length <= 2} />
                    </Grid>
                    <Grid item xs={12} md={size} sx={detailsSx}>
                      <CollationPointsBox chainKey={chainKey} />
                    </Grid>
                    {isCollatorsTab && (<Grid item xs={12} md={3} sx={detailsSx}>
                      <CollationEraPointsBox chainKey={chainKey} name={name.toLowerCase()} />
                    </Grid>)}
                    <Grid item xs={12} md={size} sx={detailsSx}>
                      <CollationGradesBox chainKey={chainKey} name={name.toLowerCase()} />
                    </Grid>
                    <Grid item xs={12} md={isCollatorsTab ? 9 : 8} sx={detailsSx}>
                      <CollationSlotBox chainKey={chainKey} />
                    </Grid>
                  </Grid>
                </Grid>
              );
            })}
          </>
        )}

        <Grid item xs={12}>
          <Divider sx={{
            opacity: 0.25,
            height: '1px',
            borderTop: '0px solid rgba(0, 0, 0, 0.08)',
            borderBottom: 'none',
            backgroundColor: 'transparent',
            backgroundImage: 'linear-gradient(to right, rgba(0, 0, 0, 0), rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0))'
            }} />
        </Grid>

        <Grid item xs={12}>
          <OverviewTabs sessionIndex={sessionIndex} tab={tab} />
        </Grid>

      </Grid>
		</Box>
  );
}
