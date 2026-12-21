import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import isNull from 'lodash/isNull';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { initialsDisplay } from '../util/display';

const OPTIONS = [
  { value: "members", label: "members" },
  { value: "staked", label: "staked" },
  { value: "reward", label: "rewards" },
];

export default function PoolHistoryToggle({onChange}) {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down('md'));
  const [value, setValue] = React.useState("members");

  const handleChange = (event, newValue) => {
    if (isNull(newValue)) {
      return
    }
    setValue(newValue)
    onChange(newValue)
  };

  return (
    <Box sx={{ mb: 1}}>
      <ToggleButtonGroup
        size="small"
        sx={{mx: 2}}
        value={value}
        exclusive
        onChange={handleChange}
        aria-label="pool history"
      >
        {OPTIONS.map(({ value: optionValue, label }, i) => {
          const isLast = i === OPTIONS.length - 1;
          const groupedSelector = isLast
            ? '&.MuiToggleButtonGroup-grouped:not(:first-of-type)'
            : '&.MuiToggleButtonGroup-grouped:not(:last-of-type)';
          return (
            <ToggleButton
              key={optionValue}
              value={optionValue}
              aria-label={label}
              title={label}
              disableRipple
              disableFocusRipple
              sx={isBelowMd ? {
                width: 40,
                minWidth: 40,
                height: 40,
                p: 0,
                mr: isLast ? 0 : 1,
                border: 0,
                fontSize: "0.625rem",
                borderRadius: "50%",
                '&.Mui-selected': { borderRadius: "50%" },
                [groupedSelector]: { borderRadius: "50%" },
              } : {
                minWidth: 48,
                mr: isLast ? 0 : 1,
                border: 0,
                fontSize: "0.625rem",
                '&.Mui-selected': { borderRadius: 16, pr: 2 },
                [groupedSelector]: { borderRadius: 16 },
              }}>
              {isBelowMd ? initialsDisplay(label) : label}
            </ToggleButton>
          );
        })}
      </ToggleButtonGroup>
    </Box>
  );
}
