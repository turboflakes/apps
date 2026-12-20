import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import NetTotalValidatorsBox from './NetTotalValidatorsBox';
import NetActiveValidatorsBox from './NetActiveValidatorsBox';
import NetPointsValidatorsBox from './NetPointsValidatorsBox';
import NetOwnStakeValidatorsBox from './NetOwnStakeValidatorsBox';
import NetChilledValidatorsBox from './NetChilledValidatorsBox';
import NetDisputesInitiatedBox from './NetDisputesInitiatedBox';


const TABS = [
  { label: 'Active Val.', initials: 'AV' },
  { label: 'Total Val.', initials: 'TV' },
  { label: 'Own Stake', initials: 'OS' },
  { label: 'Era Points', initials: 'EP' },
  { label: 'Chilled Val.', initials: 'CV' },
  { label: 'Disputes Ini.', initials: 'DI' },
];

function a11yProps(index) {
  return {
    id: `vertical-tab-${index}`,
    'aria-controls': `vertical-tabpanel-${index}`,
  };
}

const TAB_WIDTH = 136;
const BUTTON_SIZE = 40;

export default function NetVerticalTabs({sessionIndex, maxSessions, onChange}) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('xxl'));
  const isInside = useMediaQuery(theme.breakpoints.down('lg'));
  const [value, setValue] = React.useState(0);
  const gap = parseInt(theme.spacing(2), 10);
  const tabsWidth = (isCompact ? BUTTON_SIZE : TAB_WIDTH) + gap;

  const handleChange = (event, newValue) => {
    setValue(newValue);
    if (onChange) {
      onChange(newValue)
    }
  };

  return (
    <Box
      sx={{ display: 'flex', height: 459, ml: isInside ? 0 : `-${tabsWidth}px` }}
    >
      <Tabs
        orientation="vertical"
        aria-label="Vertical tabs example"
        textColor="inherit"
        sx={{ width: tabsWidth, flexShrink: 0 }}
        TabIndicatorProps={isCompact ? { sx: { display: 'none' } } : undefined}
        value={value} onChange={handleChange}
      >
        {TABS.map(({ label, initials }, index) => (
          <Tab
            key={label}
            sx={isCompact ? {
              my: 1,
              mr: 'auto',
              width: BUTTON_SIZE,
              height: BUTTON_SIZE,
              minWidth: 0,
              minHeight: 0,
              p: 0,
              borderRadius: '50%',
              bgcolor: value === index ? theme.palette.grey[900] : theme.palette.grey[100],
              color: value === index ? theme.palette.common.white : theme.palette.text.primary,
              '&.Mui-selected': { color: theme.palette.common.white },
            } : { my: 1, mr: `${gap}px`, width: TAB_WIDTH }}
            label={isCompact ? initials : label}
            title={label}
            {...a11yProps(index)}
            disableRipple
            disableFocusRipple
          />
        ))}
      </Tabs>

      {/* the chart takes the width left by the tabs, whichever is selected */}
      <Box sx={{ flex: 1, minWidth: 0, height: '100%' }}>
        { value === 0 ? <NetActiveValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
        { value === 1 ? <NetTotalValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
        {/* { value === 2 ? <NetOversubscribedValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null } */}
        { value === 2 ? <NetOwnStakeValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
        { value === 3 ? <NetPointsValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
        { value === 4 ? <NetChilledValidatorsBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
        { value === 5 ? <NetDisputesInitiatedBox sessionIndex={sessionIndex} maxSessions={maxSessions} /> : null }
      </Box>

    </Box>
  );
}
