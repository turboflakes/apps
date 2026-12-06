import * as React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
// import { useTheme } from '@mui/material/styles';
import isUndefined from 'lodash/isUndefined'
import Paper from '@mui/material/Paper';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import {
  selectFinalizedBlock,
} from '../features/api/blocksSlice';
import {
  selectAuthorDisplayByAddress,
  useGetValidatorProfileByAddressQuery,
} from '../features/api/valProfilesSlice';
import { addressChanged } from '../features/chain/chainSlice';
import { pageChanged } from '../features/layout/layoutSlice';

export default function AuthoredBlocksBox() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const block = useSelector(selectFinalizedBlock);
  useGetValidatorProfileByAddressQuery(block?.author, { skip: !block?.author });
  const author = useSelector(state => selectAuthorDisplayByAddress(state, block?.author));

  const handleAddressClick = (address) => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`validator/${address}`));
    navigate(`/validator/${address}`);
  };

  if (isUndefined(block) || isUndefined(block.stats)) {
    return null
  }

  return (
    <Paper sx={{
        p: 2,
        display: 'flex',
        // flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        height: 96,
        borderRadius: 3,
        boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px'
      }}>
      <Box sx={{ px: 1, width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'left'}}>
        <Typography variant="caption" sx={{whiteSpace: 'nowrap'}}>authored blocks</Typography>
        <Typography variant="h5">
          {!isUndefined(block.stats.ab) ? block.stats.ab : '-'}
        </Typography>
        <Typography variant="subtitle2" noWrap sx={{ lineHeight: 1.25 }}
          title={`last #${block.block_number}${author ? ` by ${author}` : ''}`}>
          {`last #${block.block_number}`}
          {author ? (
            <React.Fragment>
              {' by '}
              <Box component="span" onClick={() => handleAddressClick(block.author)}
                sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}>
                {author}
              </Box>
            </React.Fragment>
          ) : null}
        </Typography>
      </Box>
    </Paper>
  );
}
