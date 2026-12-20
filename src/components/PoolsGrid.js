import * as React from 'react';
import { useSelector } from 'react-redux';
import { useTheme } from '@mui/material/styles';
import { useMediaQuery } from '@mui/material';
import isNull from 'lodash/isNull';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import SortToggle from './SortToggle';
import SortIcon from '@mui/icons-material/Sort';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import PoolCard from './PoolCard';
import PoolsStateToggle from './PoolsStateToggle';
import PaginationBox from './PaginationBox';
import {
  selectPoolIdsBySessionSortedBy,
 } from '../features/api/sessionsSlice';

const PAGE_SIZE = 16;

export default function PoolsGrid({ sessionIndex }) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const [sortBy, setSortBy] = React.useState('pool_id');
  const [orderBy, setOrderBy] = React.useState(false); // true -> asc; false -> desc
  const [stateFilter, setStateFilter] = React.useState('Open');
  const [identityFilter, setIdentityFilter] = React.useState('');
  const [page, setPage] = React.useState(0);
	const poolIds = useSelector(state => selectPoolIdsBySessionSortedBy(state, sessionIndex, sortBy, orderBy, identityFilter, stateFilter));

  const handleSort = (event, newSortBy) => {
    if (isNull(newSortBy)) {
      setOrderBy(!orderBy);
      return
    }
    setSortBy(newSortBy);
  };

  const handleStateChanged = (newValue) => {
    setStateFilter(newValue)
  }

  const handleIdentityFilter = (event) => {
    setIdentityFilter(event.target.value)
    if (page !== 0) {
      setPage(0)
    }
  }

  const handlePageChange = (page) => {
    setPage(page)
  }

  const filter = (
    <TextField
      sx={{
        borderRadius: 30,
        width: isBelowMd ? (isBelowSm ? 340 : 432) : 512
      }}
      variant="outlined"
      placeholder="Filter by Pool Name or Nominee Identity"
      color="primary"
      value={identityFilter}
      onChange={handleIdentityFilter}
      size="small"
      fullWidth
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <IconButton sx={{ ml: 1}} size="small">
              <SortIcon />
            </IconButton>
          </InputAdornment>
        ),
        sx: {
          borderRadius: 30,
          paddingLeft: '4px',
          '> .MuiOutlinedInput-input': {
            fontSize: "0.925rem",
            height: "24px",
          },
        }
      }}
    />
  );
  const stateToggle = <PoolsStateToggle onChange={handleStateChanged} />;
  const pagination = (
    <PaginationBox page={page} totalSize={poolIds.length} pageSize={PAGE_SIZE} onChange={handlePageChange} />
  );

  return (
		<Box sx={{ m: 0 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between'}}>
        <Box sx={{ p: 2 }}>
          <Typography variant="h4">Nomination Pools</Typography>
        </Box>
        <SortToggle
          options={[
            { value: "points", label: "Points" },
            { value: "members", label: "Members" },
            { value: "pool_id", label: "POOL ID" },
          ]}
          value={sortBy}
          orderBy={orderBy}
          onChange={handleSort}
        />
      </Box>
      {isBelowMd ? (
        <Box sx={{ mx: 2, mb: 2, display: 'flex', flexDirection: 'column' }}>
          {filter}
          <Box sx={{ mt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box sx={{ ml: -2 }}>{stateToggle}</Box>
            {pagination}
          </Box>
        </Box>
      ) : (
        <Box sx={{ mx: 2, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <Box sx={{ display: 'flex', alignItems: 'center'}}>
            {filter}
            {stateToggle}
          </Box>
          {pagination}
        </Box>
      )}
      <Grid container spacing={2}>
        {poolIds.slice(page * PAGE_SIZE, (page * PAGE_SIZE) + PAGE_SIZE).map(poolId => (
          <Grid item xs={12} sm={6} lg={4} xl={3} key={poolId}>
            <PoolCard sessionIndex={sessionIndex} poolId={poolId} />
          </Grid>
        ))}
      </Grid>
		</Box>
  );
}
