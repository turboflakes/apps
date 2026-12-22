import * as React from 'react';
import { useSelector, useDispatch, shallowEqual } from 'react-redux';
import { useTheme } from '@mui/material';
import { useMediaQuery } from '@mui/material';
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
import CollationSlotsBox from './CollationSlotsBox';
import { selectIsCollationRelay } from '../features/api/collatorsSlice';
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
  collationChainHiddenChanged,
} from '../features/layout/layoutSlice'
import {
  selectIsSocketConnected,
} from '../features/api/socketSlice'

export default function OverviewPage({ tab }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const isLiveMode = useSelector(selectIsLiveMode);
  const selectedChain = useSelector(selectChain);
  const isRelay = useSelector(selectIsCollationRelay);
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
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const isBelowLg = useMediaQuery(theme.breakpoints.down("lg"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const isBelowXxl = useMediaQuery(theme.breakpoints.down("xxl"));

  const renderDetailsToggle = (chainKey) => {
    const isHidden = isBelowMd ? collationHidden[chainKey] : isAllHidden;
    return (
      <IconButton
        size="medium"
        sx={{ alignSelf: 'flex-start' }}
        onClick={() => dispatch(isBelowMd
          ? collationChainHiddenChanged({ chainKey, hidden: !isHidden })
          : collationHiddenChanged(!isHidden))}
        aria-label={isHidden ? 'show details' : 'hide details'}
      >
        {isHidden ? <ExpandMoreIcon fontSize="small" /> : <ExpandLessIcon fontSize="small" />}
      </IconButton>
    );
  };

  const sessionIndex = isLiveMode ? currentSession : (!!historySession ? historySession : currentSession);

  if (!isSocketConnected) {
    // TODO websocket/network disconnected page
    return (<Box sx={{ m: 2, minHeight: '100vh' }}></Box>)
  }

  return (
		<Box sx={{ m: 2, mt: 2, pt: 1, minHeight: '100vh'}}>
       <Grid container spacing={2}>
         <Grid item xs={6} md={3} lg={2}>
            <AuthoritiesBox sessionIndex={currentSession} />
          </Grid>
          <Grid item xs={6} md={3} lg={2}>
            <GradesSmallBox sessionIndex={currentSession} />
          </Grid>
           <Grid item xs={6} md={3} lg={2}>
            <AuthoredBlocksBox />
          </Grid>
          {!isBelowLg ?
            <Grid item xs={12} md={2}>
              <BackingPointsBox />
          </Grid> : null}
          {!isBelowLg ?
            <Grid item xs={12} md={2}>
              <SessionPointsBox />
            </Grid> : null}
          <Grid item xs={6} md={3} lg={2}>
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
              const small = isCollatorsTab ? size - 1 : size;
              const boxesByKey = {
                authorities: [
                  "authorities",
                  isRelay ? size : small,
                  <CollationAuthoritiesBox chainKey={chainKey} />,
                ],
                blocks: [
                  "blocks",
                  isRelay ? size : small,
                  <CollationBlocksBox
                    chainKey={chainKey}
                    showAuthor={isCollatorsTab || chainKeys.length <= 2}
                  />,
                ],
                grades: [
                  "grades",
                  isRelay ? size : small,
                  <CollationGradesBox
                    chainKey={chainKey}
                    name={name.toLowerCase()}
                  />,
                ],
                points: [
                  "points",
                  small,
                  <CollationPointsBox chainKey={chainKey} />,
                ],
                slots: [
                  "slots",
                  small,
                  <CollationSlotsBox
                    chainKey={chainKey}
                    showElapsed={isCollatorsTab}
                  />,
                ],
                eraPoints: [
                  "era-points",
                  small,
                  <CollationEraPointsBox
                    chainKey={chainKey}
                    name={name.toLowerCase()}
                  />,
                ],
              };
              const { authorities, blocks, grades, points, slots, eraPoints } =
                boxesByKey;
              const boxes = isRelay
                ? [
                    authorities,
                    blocks,
                    points,
                    ...(isCollatorsTab ? [slots, eraPoints] : []),
                    grades,
                  ]
                : isCollatorsTab
                  ? [authorities, grades, blocks, slots]
                  : [authorities, blocks, slots, grades];

              const hideSlots = isCollatorsTab ? isBelowMd : isBelowXl;
              const mainBoxes = boxes.filter(
                ([key]) => key !== "grades" && !(hideSlots && key === "slots"),
              );
              const laneBase = isCollatorsTab ? (isRelay ? 9 : 4) : 8;
              const gradesBase = grades[1];
              const shift = Math.min(
                isBelowXxl ? (isBelowXl ? 2 : 1) : 0,
                Math.floor((laneBase - gradesBase) / 2),
              );
              const laneSize = laneBase - shift;
              return (
                <Grid item xs={12} md={columns} key={chainKey} sx={hiddenIfNotSelected(chainKey)}>
                  <Grid container spacing={1}>
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Box sx={{ flexGrow: 1 }}>
                          <CollationHeader chainKey={chainKey} name={name} isCollatorsTab={isCollatorsTab} />
                        </Box>
                        {(isBelowMd || buttonChain === chainKey) && renderDetailsToggle(chainKey)}
                      </Box>
                    </Grid>
                    {mainBoxes.map(([key, md, box]) => (
                      <Grid
                        item
                        xs={6}
                        md={
                          isBelowLg
                            ? 12 / mainBoxes.length
                            : hideSlots
                              ? mainBoxes.length === 2
                                ? 6
                                : 4
                              : md
                        }
                        key={key}
                        sx={detailsSx}
                      >
                        {box}
                      </Grid>
                    ))}
                    {boxes
                      .filter(([key]) => key === "grades")
                      .map(([key, md, box]) => (
                        <Grid item xs={6} md={isCollatorsTab ? 4 : 6} lg={md + shift} key={key} sx={detailsSx}>
                          {box}
                        </Grid>
                      ))}
                    <Grid item xs={6} md={isCollatorsTab ? 8 : 6} lg={isCollatorsTab ? true : laneSize} sx={detailsSx}>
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
