import * as React from 'react';
import { useSelector, useDispatch } from 'react-redux'
import { useTheme } from '@mui/material/styles'
import { useMediaQuery } from '@mui/material'
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import SortIcon from '@mui/icons-material/Sort';
import ClearIcon from '@mui/icons-material/Clear';
import InputAdornment from '@mui/material/InputAdornment';

import {
  selectIdentityFilter,
  identityFilterChanged,
} from '../features/layout/layoutSlice'

export default function SubsetFilter() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const identityFilter = useSelector(selectIdentityFilter);
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));


  const handleIdentityFilter = (event) => {
    dispatch(identityFilterChanged(event.target.value))
  }

  const handleClear = () => {
    dispatch(identityFilterChanged(''))
  }

  return (
    <TextField
      sx={{
        borderRadius: 30,
        width: isBelowXl ? 432 : 528
      }}
      variant="outlined"
      placeholder="Filter by Identity or Address"
      color="primary"
      value={identityFilter}
      onChange={handleIdentityFilter}
      size="small"
      fullWidth
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <IconButton sx={{ ml: 0}} size="small"
              // disabled={!isValidAddress(this.state.address)}
              >
              <SortIcon />
            </IconButton>
          </InputAdornment>
        ),
        endAdornment: identityFilter ? (
          <InputAdornment position="end">
            <IconButton sx={{ mr: 0 }} size="small" aria-label="clear filter"
              onClick={handleClear}>
              <ClearIcon fontSize="small" />
            </IconButton>
          </InputAdornment>
        ) : null,
        sx: {
          borderRadius: 30,
          '> .MuiOutlinedInput-input': {
            fontSize: "0.925rem",
            height: "24px",
            // fontSize: "0.825rem",
            // lineHeight: "1rem",
          },
        }
      }}
    />
  );
}
