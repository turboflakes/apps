import * as React from 'react';
import { useSelector } from 'react-redux';
import isUndefined from 'lodash/isUndefined';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import ValGroupSection from './ValGroupSection';
import ValChainPointsChart from './ValChainPointsChart';
import ValRelayPointsHistogramChart from './ValRelayPointsHistogramChart';
import ChainToggle from './ChainToggle';
import {
  selectValidatorBySessionAndAddress,
} from '../features/api/validatorsSlice';
import { selectChain } from '../features/chain/chainSlice';
import { selectIsHistoryMode } from '../features/layout/layoutSlice';
import { isCollationAvailable } from '../constants';
import onetSVG from '../assets/onet.svg';

function ValBody({address, sessionIndex}) {
	const validator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, address))
  if (isUndefined(validator)) {
    return null
  }

  if (validator.is_auth && validator.is_para && !isUndefined(validator.para_summary)) {
    return (<ValGroupSection address={address} sessionIndex={sessionIndex} />)
  }

  const status = validator.is_auth && validator.is_para ?
    `The validator is PARA-AUTHORITY at session ${validator.session}.` :
      (validator.is_auth ?
        `The validator is AUTHORITY at session ${validator.session}.`  :
          `The validator is NOT AUTHORITY at session ${validator.session}.`);

  if ((validator.is_auth && !validator.is_para) ||
      (validator.is_auth && validator.is_para && isUndefined(validator.para_summary)) ||
      !validator.is_auth) {

    return (
      <Box sx={{display: "flex", justifyContent:"center",
                alignItems: "center", height: "50vh", }}>
        <Box sx={{display: "flex", flexDirection: "column", alignItems: "center"}}>
          <img src={onetSVG} style={{
              margin: "32px",
              opacity: 0.1,
              width: 256,
              height: 256 }} alt={"ONE-T logo"}/>
          <Typography variant="h6" noWrap>{status}</Typography>
        </Box>
      </Box>
    )
  }

  return null

}

export default function ValBodySection({address, sessionIndex}) {
  const selectedChain = useSelector(selectChain);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const validator = useSelector(state => selectValidatorBySessionAndAddress(state, sessionIndex, address))
  const isCollation = !!validator?.is_collator && isCollationAvailable(selectedChain);

  if (!isCollation) {
    return <ValBody address={address} sessionIndex={sessionIndex} />
  }

  return (
    <Box sx={{ m: 0}}>
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", sm: "center" },
        }}
      >
        <Box sx={{ p: 2, pb: { xs: 0, sm: 2 } }}>
          <Typography variant="h4">Validation</Typography>
          <Typography variant="subtitle">
            At session {sessionIndex?.format()}
          </Typography>
        </Box>
        <Box sx={{ px: { xs: 2, sm: 0 }, pb: { xs: 1, sm: 0 } }}>
          <ChainToggle />
        </Box>
      </Box>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <ValChainPointsChart
            address={address}
            sessionIndex={isHistoryMode ? sessionIndex : undefined} />
        </Grid>
        <Grid item xs={12} md={6}>
          <ValRelayPointsHistogramChart
            address={address}
            sessionIndex={isHistoryMode ? sessionIndex : undefined} />
        </Grid>
      </Grid>
      <ValBody address={address} sessionIndex={sessionIndex} />
    </Box>
  )
}
