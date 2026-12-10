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
import { extendedApi as sessionsApi } from "./sessionsSlice";
import { selectAllSessionsAH } from "./sessionsAHSlice";
import { selectAllSessionsPP } from "./sessionsPPSlice";
import { selectAllSessionsBU } from "./sessionsBUSlice";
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
        address,
        number_last_sessions,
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
          address,
          number_last_sessions,
          profile:
            isUndefined(address) && (isUndefined(session) || session === "current")
              ? true
              : undefined,
        },
      }),
      providesTags: (result, error, arg) => [{ type: "Collators", id: arg }],
      async onQueryStarted(params, { dispatch }) {
        // subscribe the current session of the system chain (the server
        // ignores duplicated subscriptions)
        const chainKey = params.chain_key ?? params.chain;
        if (
          !isUndefined(chainKey) &&
          isUndefined(params.address) &&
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
      if (!isUndefined(session)) {
        state.summaries[`${chain_key}_${session}`] = {
          ...state.summaries[`${chain_key}_${session}`],
          ...summary,
          _ts: +new Date(),
        };
      }
      adapter.upsertMany(
        state,
        (data || []).map((entry) => {
          const { lab, ...history } = entry;
          const collator = isUndefined(entry.session) ? entry : history;
          return {
            ...collator,
            chain_key,
            para_id: summary.para_id,
            session: entry.session ?? session,
            _ts: +new Date(),
          };
        }),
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

export const loadEraChainSessions = (chainKey, eix) => async (dispatch, getState) => {
  await Promise.all([
    dispatch(
      extendedApi.endpoints.getCollators.initiate(
        { chain_key: chainKey, stats: true },
        { subscribe: false },
      ),
    ),
    dispatch(
      sessionsApi.endpoints.getSessions.initiate(
        { chain_key: chainKey, number_last_sessions: 12, stats: true },
        { subscribe: false },
      ),
    ),
  ]);
  const summary = selectCollatorsSummaryLatest(getState(), chainKey);
  const range = selectEraChainRange(getState(), chainKey, eix);
  if (!range) {
    return;
  }
  dispatch(
    sessionsApi.endpoints.getSessions.initiate(
      {
        chain_key: chainKey,
        from: range.from - 1,
        to: Math.min(range.to + 1, summary.session),
        stats: true,
      },
      { subscribe: false },
    ),
  );
};

export const loadChainSessions = (chainKey, sessions) => (dispatch, getState) => {
  sessions.forEach((session) => {
    if (!selectCollatorsSummaryByChainAndSession(getState(), chainKey, session)) {
      dispatch(
        extendedApi.endpoints.getCollators.initiate(
          { chain_key: chainKey, session, stats: true },
          { subscribe: false },
        ),
      );
    }
  });
};

// NOTE: wrapped, the slices import each other
const SELECT_ALL_SESSIONS = {
  ah: (state) => selectAllSessionsAH(state),
  pp: (state) => selectAllSessionsPP(state),
  bu: (state) => selectAllSessionsBU(state),
};

// Sessions of the system chain (`chainKey`) in an era (`eix`), sorted. The
// latest session of the chain is only part of them with `includeLatest`, as
// long as it is of the era (it is open until the next one starts).
export const selectEraChainSessionIds = createSelector(
  [
    (state, chainKey) => SELECT_ALL_SESSIONS[chainKey]?.(state),
    (_state, _chainKey, eix) => eix,
    (state, chainKey) => selectCollatorsSummaryLatest(state, chainKey),
    (_state, _chainKey, _eix, includeLatest) => includeLatest,
  ],
  (sessions = [], eix, summary, includeLatest) => {
    const ids = sessions.filter((s) => s.eix === eix).map((s) => s.six);
    if (
      includeLatest &&
      !isUndefined(eix) &&
      summary?.stats?.eix === eix &&
      !ids.includes(summary.session)
    ) {
      ids.push(summary.session);
    }
    return ids.sort((a, b) => a - b);
  },
);

// First and last session (`{ from, to }`) of the system chain (`chainKey`) in an
// era (`eix`).
export const selectEraChainRange = createSelector(
  [
    (state, chainKey) => SELECT_ALL_SESSIONS[chainKey]?.(state),
    (state, chainKey) => selectCollatorsSummaryLatest(state, chainKey),
    (_state, _chainKey, eix) => eix,
  ],
  (sessions = [], summary, eix) => {
    const latest = summary?.stats;
    if (
      isUndefined(eix) ||
      isUndefined(summary?.session) ||
      isUndefined(latest?.eix) ||
      isUndefined(latest?.esix)
    ) {
      return undefined;
    }
    const eras = {};
    sessions
      .filter((s) => s.eix < latest.eix)
      .forEach((s) => {
        eras[s.eix] = [...(eras[s.eix] ?? []), s.esix];
      });
    const complete = Object.values(eras)
      .map((all) => ({ base: Math.min(...all), last: Math.max(...all) }))
      .filter((e) => e.base <= 1);
    if (!complete.length) {
      return undefined;
    }
    const { base } = complete[0];
    const perEra = Math.max(...complete.map((e) => e.last)) - base + 1;
    const from =
      summary.session - (latest.esix - base) - (latest.eix - eix) * perEra;
    return { from, to: Math.min(from + perEra - 1, summary.session) };
  },
);

// Points of each collator of the system chain (`chainKey`) in an era (`eix`),
// the sum of the points of its sessions that are loaded `[{ address, pt }]`.
// The latest session of the chain is not part of it.
export const selectEraCollatorsPoints = createSelector(
  [
    selectCollatorsAll,
    (_state, chainKey) => chainKey,
    (state, chainKey, eix) => selectEraChainSessionIds(state, chainKey, eix, false),
  ],
  (all, chainKey, ids) => {
    const byAddress = {};
    all
      .filter((c) => c.chain_key === chainKey && ids.includes(c.session))
      .forEach((c) => {
        byAddress[c.address] = (byAddress[c.address] ?? 0) + (c.pt ?? 0);
      });
    return Object.entries(byAddress).map(([address, pt]) => ({ address, pt }));
  },
);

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

export const selectCollatorKindsByAddress = (state, chainKeys, address) =>
  chainKeys.map(
    (chainKey) =>
      selectCollatorsLatestByChain(state, chainKey).find(
        (c) => c.address === address,
      )?.kind,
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
