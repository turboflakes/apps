import {
  createAction,
  createSlice,
  createEntityAdapter,
  createSelector,
  isAnyOf,
} from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import maxBy from "lodash/maxBy";
import apiSlice from "./apiSlice";
import { socketActions } from "./socketSlice";
import { calculateMCR } from "../../util/math";
import {
  selectCollatorsHistoryRange,
  selectIsHistoryMode,
} from "../layout/layoutSlice";

export const extendedApi = apiSlice.injectEndpoints({
  tagTypes: ["Collators"],
  endpoints: (builder) => ({
    getCollators: builder.query({
      query: ({
        chain,
        chain_key,
        session,
        stats,
        kind_counter,
        block_numbers,
        missed_slots,
      }) => ({
        url: `/collators`,
        params: {
          chain,
          chain_key,
          session,
          stats,
          kind_counter,
          block_numbers,
          missed_slots,
          },
      }),
      providesTags: (result, error, arg) => [{ type: "Collators", id: arg }],
      async onQueryStarted(params, { dispatch }) {
        // subscribe the current session of the system chain (the server
        // ignores duplicated subscriptions)
        const chainKey = params.chain_key ?? params.chain;
        if (
          !isUndefined(chainKey) &&
          (isUndefined(params.session) || params.session === "current")
        ) {
          dispatch(
            socketActions.messageQueued(
              JSON.stringify({
                method: "subscribe_collators",
                params: [chainKey],
              }),
            ),
          );
        }
      },
    }),
    getCollator: builder.query({
      query: ({
        address,
        chain_key,
        session,
        block_numbers,
        missed_slots,
        slots,
      }) => ({
        url: `/collators/${address}`,
        params: { chain_key, session, block_numbers, missed_slots, slots },
      }),
      // subscribes the collator of the current session of the system chain
      // when requested and unsubscribes when the cached request is removed
      async onCacheEntryAdded(
        { address, chain_key, session },
        { dispatch, cacheEntryRemoved },
      ) {
        if (isUndefined(chain_key) || !(isUndefined(session) || session === "current")) {
          return;
        }
        const message = (method) =>
          socketActions.messageQueued(
            JSON.stringify({ method, params: [chain_key, address] }),
          );
        dispatch(message("subscribe_collator"));
        await cacheEntryRemoved;
        dispatch(message("unsubscribe_collator"));
      },
    }),
  }),
});

export const { useGetCollatorsQuery, useGetCollatorQuery } = extendedApi;

export const socketCollatorsReceived = createAction(
  "collators/collatorsReceived",
);

export const matchCollatorsReceived = isAnyOf(
  socketCollatorsReceived,
  extendedApi.endpoints.getCollators.matchFulfilled,
);

// Slice
// NOTE: `session` is the session of the system chain (`chain_key`), not the
// relay chain session
const adapter = createEntityAdapter({
  selectId: (data) => `${data.chain_key}_${data.session}_${data.address}`,
});

const collatorsSlice = createSlice({
  name: "collators",
  initialState: adapter.getInitialState({
    // summary (stats) by `${chain_key}_${session}`
    summaries: {},
  }),
  reducers: {},
  extraReducers(builder) {
    builder.addMatcher(matchCollatorsReceived, (state, action) => {
      // `payload` is the response itself or the one pushed by the websocket
      // eslint-disable-next-line no-unused-vars
      // the kind counter is kept apart in the collation kind slice
      const { data, relay_six, kind_counter, ...summary } =
        action.payload;
      const { chain_key, session } = summary;
      state.summaries[`${chain_key}_${session}`] = {
        ...state.summaries[`${chain_key}_${session}`],
        ...summary,
        _ts: +new Date(),
      };
      adapter.upsertMany(
        state,
        (data || []).map((collator) => ({
          ...collator,
          chain_key,
          para_id: summary.para_id,
          session,
          _ts: +new Date(),
        })),
      );
    });
  },
});

export default collatorsSlice;

// Selectors
export const { selectAll: selectCollatorsAll, selectById: selectCollatorById } =
  adapter.getSelectors((state) => state.collators);

export const selectCollatorByChainSessionAndAddress = (
  state,
  chainKey,
  session,
  address,
) => selectCollatorById(state, `${chainKey}_${session}_${address}`);

export const selectCollatorsByChainAndSession = createSelector(
  [selectCollatorsAll, (_, chainKey) => chainKey, (_, __, session) => session],
  (all, chainKey, session) =>
    all.filter((c) => c.chain_key === chainKey && c.session === session),
);

export const selectCollatorsSummaryByChainAndSession = (
  state,
  chainKey,
  session,
) => state.collators.summaries[`${chainKey}_${session}`];

// Summary of the latest session loaded for a system chain
export const selectCollatorsSummaryLatest = (state, chainKey) =>
  maxBy(
    Object.values(state.collators.summaries).filter(
      (s) => s.chain_key === chainKey,
    ),
    (s) => s.session,
  );

export const selectCollatorsNumberByChain = (state, chainKey) => {
  const summary = selectCollatorsSummaryLatest(state, chainKey);
  return isUndefined(summary) ? undefined : summary.stats?.nc;
};

// Sums the values of the collators of the sessions of a range
// (`[from, to]`) of the system chain (`chainKey`). The kind is the one of the
// latest session of the collator.
const sumCollatorsByRange = (all, chainKey, range) => {
  if (!range) {
    return [];
  }
  const byAddress = {};
  all
    .filter(
      (c) =>
        c.chain_key === chainKey &&
        c.session >= range[0] &&
        c.session <= range[1],
    )
    .sort((a, b) => a.session - b.session)
    .forEach((c) => {
      const acc = byAddress[c.address] ?? {
        chain_key: c.chain_key,
        address: c.address,
        os: 0,
        eb: 0,
        pb: 0,
        pt: 0,
        ms: 0,
      };
      byAddress[c.address] = {
        ...acc,
        kind: c.kind,
        os: acc.os + (c.os ?? 0),
        eb: acc.eb + (c.eb ?? 0),
        pb: acc.pb + (c.pb ?? 0),
        pt: acc.pt + (c.pt ?? 0),
        ms: acc.ms + (c.ms ?? 0),
      };
    });
  return Object.values(byAddress);
};

// Collators of the system chain (`chainKey`) in its latest session, or the
// ones accumulated in the sessions of the range selected in history mode
export const selectChainCollators = createSelector(
  [
    selectCollatorsAll,
    (_, chainKey) => chainKey,
    (state) => selectIsHistoryMode(state),
    (state, chainKey) => selectCollatorsHistoryRange(state, chainKey),
    (state, chainKey) => selectCollatorsSummaryLatest(state, chainKey)?.session,
  ],
  (all, chainKey, isHistoryMode, range, session) =>
    isHistoryMode
      ? sumCollatorsByRange(all, chainKey, range)
      : all.filter((c) => c.chain_key === chainKey && c.session === session),
);

const CHAIN_KEYS = ["ah", "pp", "bu"];

// Collators of the latest session of a system chain
const selectCollatorsLatestByChain = (state, chainKey) =>
  selectCollatorsByChainAndSession(
    state,
    chainKey,
    selectCollatorsSummaryLatest(state, chainKey)?.session,
  );

// Last block authored by the address in a system chain (undefined if none)
export const selectLastAuthoredBlockByChainAndAddress = (
  state,
  chainKey,
  address,
) =>
  selectCollatorsLatestByChain(state, chainKey).find(
    (c) => c.address === address,
  )?.lab;

// Average MCR of the collators of the system chains where the address is a
// collator (0 if there are none)
export const selectAverageMcrByAddress = (state, address) => {
  const mcrs = CHAIN_KEYS.flatMap((chainKey) => {
    const collators = selectCollatorsLatestByChain(state, chainKey);
    return collators.some((c) => c.address === address)
      ? collators
          .map((c) => calculateMCR(c.eb, c.pb))
          .filter((mcr) => !isUndefined(mcr))
      : [];
  });
  return mcrs.length ? mcrs.reduce((a, b) => a + b, 0) / mcrs.length : 0;
};
