import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export default function ValStatsHistoryBox({ maxSessions, maxEras }) {
  return (
    <Box sx={{
      p: 2,
      display: 'flex',
      justifyContent: 'space-between',
      height: 96,
    }}>
      <Box sx={{
        px: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}>
        <Typography variant="h5" noWrap title="History Stats">History Stats</Typography>
        <Typography variant="subtitle2" noWrap title={`From last ${maxSessions} sessions (${maxEras} eras)`}>{`From last ${maxSessions} sessions (${maxEras} eras)`}</Typography>
      </Box>
    </Box>
  );
}
