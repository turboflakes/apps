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
import ValGroupCard from './ValGroupCard';
import PaginationBox from './PaginationBox';
import { useGetValidatorsQuery } from '../features/api/validatorsSlice';
import {
  selectValGroupIdsBySessionSortedBy
 } from '../features/api/sessionsSlice';
import {
  selectIsLiveMode,
} from '../features/layout/layoutSlice';

const PAGE_SIZE = 16;
// number of cards shown while loading
const LOADING_CARDS = 8;

export default function ValGroupsGrid({ sessionIndex: requestedSession }) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const {isSuccess, isFetching} = useGetValidatorsQuery({session: requestedSession, role: 'authority', summary: true, profile: true, discovery: true});
  // the groups of the previous session are shown while the new session is loading
  const shownSession = React.useRef(requestedSession);
  const hasLoaded = React.useRef(false);
  if (isSuccess && !isFetching) {
    shownSession.current = requestedSession;
    hasLoaded.current = true;
  }
  const sessionIndex = shownSession.current;
  const [sortBy, setSortBy] = React.useState('group_id');
  const [orderBy, setOrderBy] = React.useState(false); // true -> asc; false -> desc
  const [page, setPage] = React.useState(0);
  const [identityFilter, setIdentityFilter] = React.useState('');
	const groupIds = useSelector(state => selectValGroupIdsBySessionSortedBy(state, sessionIndex, sortBy, orderBy, identityFilter));
  const isLiveMode = useSelector(selectIsLiveMode);

  const handleSort = (event, newSortBy) => {
    if (isNull(newSortBy)) {
      setOrderBy(!orderBy);
      return
    }
    setSortBy(newSortBy);
  };

  const handleIdentityFilter = (event) => {
    setIdentityFilter(event.target.value)
    if (page !== 0) {
      setPage(0)
    }
  }

  const handlePageChange = (page) => {
    setPage(page)
  }

  const subtitle = isLiveMode
    ? 'Attestations of Validity by Val. Groups'
    : `Attestations of Validity by Val. Groups at session ${sessionIndex?.format()}`;

  return (
		<Box sx={{ m: 0 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between'}}>
        <Box sx={{ p: 2, minWidth: 0 }}>
          <Typography variant="h4">Val. Groups</Typography>
          <Typography variant="subtitle" noWrap title={subtitle} sx={{ display: 'block' }}>
            {subtitle}
          </Typography>
        </Box>
        <SortToggle
          options={[
            { value: "backing_points", label: "Backing Points" },
            { value: "mvr", label: "Missed Vote Ratio" },
            { value: "group_id", label: "Val. Group ID" },
          ]}
          value={sortBy}
          orderBy={orderBy}
          onChange={handleSort}
        />
      </Box>
      <Box sx={{ mx: 2, mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
        <TextField
          sx={{
            borderRadius: 30,
            width: isBelowMd ? (isBelowSm ? 340 : 432) : 512
          }}
          variant="outlined"
          placeholder="Filter by Group ID or Validator Identity/Address"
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
        <PaginationBox page={page} totalSize={groupIds.length} pageSize={PAGE_SIZE} hideLabel={isBelowSm} onChange={handlePageChange} />
      </Box>
      <Grid container spacing={2}>
        {/* placeholders while loading */}
        {!hasLoaded.current ? Array.from({ length: LOADING_CARDS }, (_, i) => (
          <Grid item xs={12} md={6} lg={4} xl={3} key={i}>
            <ValGroupCard isLoading />
          </Grid>
        )) : groupIds.slice(page * PAGE_SIZE, (page * PAGE_SIZE) + PAGE_SIZE).map(groupId => (
          <Grid item xs={12} md={6} lg={4} xl={3} key={groupId}>
            <ValGroupCard sessionIndex={sessionIndex} groupId={groupId} />
          </Grid>
        ))}
      </Grid>
		</Box>
  );
}
