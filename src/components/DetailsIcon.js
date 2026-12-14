import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import IconButton from '@mui/material/IconButton';
import SearchIcon from '@mui/icons-material/Search';
import {
  addressChanged,
} from '../features/chain/chainSlice';
import {
  pageChanged,
} from '../features/layout/layoutSlice';

export default function DetailsIcon({address, page = 'validator'}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const handleOnClick = () => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`${page}/${address}`));
    navigate(`/${page}/${address}`)
    // navigate(`/one-t/${selectedChain}/validator/${address}`)
  };

  return (
    <IconButton color="primary" onClick={handleOnClick} align="right">
      <SearchIcon />
    </IconButton>
  )
}
