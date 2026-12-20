import * as React from 'react';
import isNull from 'lodash/isNull';
import Box from '@mui/material/Box';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

const OPTIONS = ["Open", "Blocked", "Destroying"];

export default function PoolsStateToggle({onChange}) {
  const [value, setValue] = React.useState("Open");

  const handleChange = (event, newValue) => {
    if (isNull(newValue)) {
      return
    }
    setValue(newValue)
    onChange(newValue)
  };

  return (
    <Box>
      <ToggleButtonGroup
        size="small"
        sx={{
          mx: 2,
        }}
        value={value}
        exclusive
        onChange={handleChange}
        aria-label="pool state"
      >
        {OPTIONS.map((option, i) => (
          <ToggleButton
            key={option}
            value={option}
            aria-label={option}
            title={option}
            disableRipple
            disableFocusRipple
            sx={{ minWidth: 48, mr: 1, border: 0,
              fontSize: "0.625rem",
              '&.Mui-selected' : {borderRadius: 16, pr: 2},
              [i === OPTIONS.length - 1
                ? '&.MuiToggleButtonGroup-grouped:not(:first-of-type)'
                : '&.MuiToggleButtonGroup-grouped:not(:last-of-type)']: {borderRadius: 16}}}>
            {option}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}
