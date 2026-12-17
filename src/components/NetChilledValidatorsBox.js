import * as React from 'react';
// import { useSelector } from 'react-redux'
import { useTheme } from '@mui/material/styles';
import isUndefined from 'lodash/isUndefined'
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import OnetWatermarkBox from './OnetWatermarkBox';
import UpdatedAtBlockNumber, {
  latestNetstatsBlock,
} from './UpdatedAtBlockNumber';
import { ComposedChart, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  Bar, Rectangle, Cell, ResponsiveContainer } from 'recharts';

import {
  useGetSessionsQuery,
 } from '../features/api/sessionsSlice'

 const renderTooltip = (props, theme) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0] && payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: '#fff',
          p: 2,
          m: 0,
          borderRadius: 1,
          boxShadow: 'rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px'
         }}
      >
        <Box sx={{mb: 2}}>
          <Typography component="div" variant="caption" color="inherit">
            <b>Chilled Validators</b>
          </Typography>
          <Typography component="div" variant="caption" color="inherit">
            <i>{`session #${data.session.format()}`}</i>
          </Typography>
        </Box>
        <Box sx={{ minWidth: '192px'}}>
          <Typography component="div" variant="caption">
            <span style={{ marginRight: '8px', color: theme.palette.grey[300] }}>❚</span>Chilled: <b>{data.chilled} validators</b> ({Math.round((data.chilled * 10000 ) / data.total) / 100}%)
          </Typography>
        </Box>
      </Box>
    );
  }

  return null;
};

function ChartLegend({theme}) {
  return (
    <Box sx={{display: 'flex', justifyContent: 'flex-end', mr: 4}}>
      <Typography variant="caption" color="inherit">
        <span style={{ marginRight: '8px', color: theme.palette.grey[300] }}>❚</span>Chilled validators
      </Typography>
    </Box>
  );
}

export default function NetChilledValidatorsBox({sessionIndex, maxSessions}) {
  const theme = useTheme();
  const {data, isSuccess, isFetching} = useGetSessionsQuery({from: sessionIndex - maxSessions, to: sessionIndex - 1, stats: true, netstats: true}, {skip: isNaN(sessionIndex)});

  if (isFetching || isUndefined(data)) {
    return (
      // the same dimensions as the box
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 3,
          boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
        }}
      >
        <OnetWatermarkBox />
      </Box>
    )
  }

  if (!isSuccess) {
    return null
  }

  const mainValue = data.filter(s => s.six === sessionIndex - 1)
    .map(s => !isUndefined(s.netstats) ? s.netstats.total_vals_chilled : 0)[0];

  const timelineData = data.map((s, i) => ({
    session: s.six,
    total: !isUndefined(s.stats) ? s.stats.na : 0,
    chilled: !isUndefined(s.netstats) ? s.netstats.total_vals_chilled : 0,
  }))

  return (
    <Paper
      sx={{
        pt: 2,
        pl: 2,
        display: 'flex',
        // justifyContent: 'space-between',
        flexDirection: 'column',
        // alignItems: 'center',
        width: '100%',
        height: '100%',
        borderRadius: 3,
        // borderTopLeftRadius: '24px',
        // borderTopRightRadius: '24px',
        boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
      }}
      >
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0, justifyContent: 'flex-end'}}>
          <Typography variant="caption" gutterBottom noWrap>Total <b>Chilled Validators</b> by the end of the previous epoch</Typography>
          <Typography variant="h4">
            {mainValue}
          </Typography>
        </Box>
      </Box>
      <Box sx={{ height: '100%'}}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            // width="100%"
            // height="100"
            data={timelineData}
            margin={{
              top: 8,
              right: 32,
              left: -24,
              bottom: 16,
            }}
          >
            <CartesianGrid strokeDasharray="1 4" vertical={false} horizontal={true} />

            <XAxis dataKey="session" angle={-30} tickMargin={8}
              style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}
              axisLine={{stroke: theme.palette.grey[300], strokeWidth: 1}}
              tickLine={{stroke: theme.palette.grey[300], strokeWidth: 1}}
              />
            <YAxis type="number"
              domain={['dataMin', 'dataMax']}
              style={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}
              axisLine={{stroke: theme.palette.grey[300], strokeWidth: 1}}
              tickLine={{stroke: theme.palette.grey[300], strokeWidth: 1}}
              />
            {/* show chilled */}
            <Bar dataKey="chilled"
              barSize={8} shape={<Rectangle radius={[8, 8, 0, 0]} />} >
              {
                data.map((entry, index) => (
                <Cell key={`cell-${index}`} cursor="pointer"
                  fill={theme.palette.grey[300]} />))
              }
            </Bar>

            <Tooltip
                cursor={{fill: theme.palette.divider}}
                offset={24}
                wrapperStyle={{ zIndex: 100 }}
                content={props => renderTooltip(props, theme)} />
            <Legend verticalAlign="top" content={() => ChartLegend({theme})} height={24} />
          </ComposedChart>
        </ResponsiveContainer>
      </Box>
      <UpdatedAtBlockNumber
        blockNumber={latestNetstatsBlock(data)}
      />
    </Paper>
  );
}
