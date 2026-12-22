import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import Link from '@mui/material/Link';
import {
  addressChanged,
  selectChain
} from '../features/chain/chainSlice';
import {
  selectValProfileByAddress,
} from '../features/api/valProfilesSlice';
import {
  selectCollatorProfileByAddress,
} from '../features/api/collatorProfilesSlice';
import {
  pageChanged,
} from '../features/layout/layoutSlice';
import {
  chainAddress
} from '../util/crypto';
import {
  stashDisplay
} from '../util/display';
import {
  getNetworkSS58Format
} from '../constants'

export default function GridIdentityLink({address, page = 'validator'}) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedChain = useSelector(selectChain);
  const isCollator = page === 'collator'
  const valProfile = useSelector(state => selectValProfileByAddress(state, address));
  const collatorProfile = useSelector(state => selectCollatorProfileByAddress(state, address));
  const profile = isCollator ? collatorProfile : valProfile

  // NOTE: always navigates, the address of the last profile visited is still
  // the selected one when coming back from another page
  const handleOnClick = () => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`${page}/${address}`));
    navigate(`/${page}/${address}`)
  };

  return (
    <Link color="inherit" underline="none" noWrap onClick={handleOnClick} sx={{
      cursor: 'pointer',
      display: 'block',
      maxWidth: '100%',
      '&:hover': {
        textDecoration: 'underline'
      }
    }}>
      {profile?.identity ? profile._identity : stashDisplay(chainAddress(address, getNetworkSS58Format(selectedChain)))}
    </Link>
  )
}
