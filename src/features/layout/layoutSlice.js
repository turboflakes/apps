import { createSlice } from '@reduxjs/toolkit';
import { validateChain } from '../chain/chainSlice';

const initializePage = () => {
  const chainName = validateChain()
  let page = document.location.hash.replace(`#/one-t/${chainName}/`, '')
  const indexOfSearchParams = page.indexOf('?');
  if (indexOfSearchParams !== -1) {
    page = page.substring(0, indexOfSearchParams)
  }
  return page
}

const initialPage = initializePage();
// the router is a hash router: `#/collators` or `#/collators?para=1004`
const isCollatorsUrl = /^#\/collators([/?]|$)/.test(document.location.hash);

const initialState = {
  page: initialPage,
  mode: 'Live',
  maxHistoryEras: 16,
  identityFilter: '',
  subsetFilter: '',
  // columns hidden by the user in the insights grids: { [field]: false }
  insightsColumnVisibilityModel: {},
  // the collators page has no relay chain, so when it
  // is loaded (e.g. refreshed) it starts in Asset Hub
  chainKey: isCollatorsUrl ? 'ah' : 'rc',
  // the collation is shown per relay chain session (true) or per system chain
  // session (false)
  perRelaySession: true,
  // collation details hidden by the user, by system chain
  collationHidden: { ah: true, pp: true, bu: true },
  // range [from, to] of system chain sessions selected in the collators page
  // in history mode, by system chain (null until one is selected)
  collatorsHistoryRange: { ah: null, pp: null, bu: null },
  // system chain session selected in the collator history, by system chain
  // (null until one is selected)
  collationSessionHistory: { ah: null, pp: null, bu: null }
};

const layoutSlice = createSlice({
  name: 'layout',
  initialState,
  reducers: {
    pageChanged: (state, action) => {
      state.page = action.payload;
    },
    modeChanged: (state, action) => {
      state.mode = action.payload;
    },
    maxHistoryErasChanged: (state, action) => {
      state.maxHistoryEras = action.payload;
    },
    identityFilterChanged: (state, action) => {
      state.identityFilter = action.payload;
    },
    subsetFilterChanged: (state, action) => {
      state.subsetFilter = action.payload;
    },
    insightsColumnVisibilityModelChanged: (state, action) => {
      state.insightsColumnVisibilityModel = action.payload;
    },
    chainKeyChanged: (state, action) => {
      state.chainKey = action.payload;
    },
    perRelaySessionChanged: (state, action) => {
      state.perRelaySession = action.payload;
    },
    collatorsHistoryRangeChanged: (state, action) => {
      const { chainKey, range } = action.payload;
      state.collatorsHistoryRange[chainKey] = range;
    },
    collationSessionHistoryChanged: (state, action) => {
      const { chainKey, session } = action.payload;
      state.collationSessionHistory[chainKey] = session;
    },
    // hides (true) or shows (false) the collation details of all system chains
    collationHiddenChanged: (state, action) => {
      state.collationHidden = {
        ah: action.payload,
        pp: action.payload,
        bu: action.payload,
      };
    },
    // hides (true) or shows (false) the collation details of a single chain
    collationChainHiddenChanged: (state, action) => {
      const { chainKey, hidden } = action.payload;
      state.collationHidden[chainKey] = hidden;
    },
  },
});

export const selectPage = (state) => state.layout.page;
export const selectMode = (state) => state.layout.mode;
export const selectIsLiveMode = (state) => state.layout.mode === 'Live';
export const selectIsHistoryMode = (state) => state.layout.mode === 'History';
export const selectMaxHistoryEras = (state) => state.layout.maxHistoryEras;
export const selectMaxHistorySessions = (state) => state.layout.maxHistoryEras * 6;
export const selectIdentityFilter = (state) => state.layout.identityFilter;
export const selectSubsetFilter = (state) => state.layout.subsetFilter;
export const selectChainKey = (state) => state.layout.chainKey;
export const selectPerRelaySession = (state) => state.layout.perRelaySession;
export const selectCollatorsHistoryRange = (state, chainKey) =>
  state.layout.collatorsHistoryRange[chainKey];
export const selectCollationSessionHistory = (state, chainKey) =>
  state.layout.collationSessionHistory[chainKey];
export const selectCollationHidden = (state, chainKey) => state.layout.collationHidden[chainKey];
export const selectInsightsColumnVisibilityModel = (state) =>
  state.layout.insightsColumnVisibilityModel;

export const {
  pageChanged,
  modeChanged,
  maxHistoryErasChanged,
  identityFilterChanged,
  subsetFilterChanged,
  insightsColumnVisibilityModelChanged,
  chainKeyChanged,
  perRelaySessionChanged,
  collatorsHistoryRangeChanged,
  collationSessionHistoryChanged,
  collationHiddenChanged,
  collationChainHiddenChanged
 } = layoutSlice.actions;

export default layoutSlice;
