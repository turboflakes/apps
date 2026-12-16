import {
  createAction,
  createSlice,
  createEntityAdapter,
  createSelector,
  isAnyOf,
} from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import maxBy from "lodash/maxBy";
import * as React from "react";
import { useDispatch, useSelector } from "react-redux";
import apiSlice from "./apiSlice";
import { socketActions } from "./socketSlice";
import { calculateMCR, calculateMSR } from "../../util/math";
import { gradeByRatios } from "../../util/grade";
import {
  extendedApi as sessionsApi,
  selectSessionsAll,
  selectSessionByIndex,
  selectSessionCurrent,
} from "./sessionsSlice";
import { selectChain } from "../chain/chainSlice";
import {
  isCollationSessionRelayDefault,
  getSessionsPerEra,
  getCollationChainKeys,
} from "../../constants";
import {
  selectAllSessionsAH,
  selectSessionCurrentIndexAH,
} from "./sessionsAHSlice";
import {
  selectAllSessionsPP,
  selectSessionCurrentIndexPP,
} from "./sessionsPPSlice";
import {
  selectAllSessionsBU,
  selectSessionCurrentIndexBU,
} from "./sessionsBUSlice";
import {
  selectCollatorsHistoryRange,
  selectIsHistoryMode,
} from "../layout/layoutSlice";

// Whether the collation of the network is shown by relay chain session rather
// than by the session of each system chain
export const selectIsCollationRelay = (state) => {
  const network = selectChain(state);
  return !!network && !!isCollationSessionRelayDefault(network);
};

export const extendedApi = apiSlice.injectEndpoints({
  tagTypes: ["Collators"],
  endpoints: (builder) => ({
    getCollators: builder.query({
      queryFn: (
        {
          chain,
          chain_key,
          session,
          stats,
          kind_counter,
          block_numbers,
          missed_slots,
          address,
          number_last_sessions,
          from,
          to,
          relay,
        },
        { getState },
        _extraOptions,
        baseQuery,
      ) => baseQuery({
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
          from,
          to,
          relay: relay ?? (selectIsCollationRelay(getState()) || undefined),
          profile:
            isUndefined(address) &&
            isUndefined(from) &&
            (isUndefined(session) || session === "current")
              ? true
              : undefined,
        },
      }),
      providesTags: (result, error, arg) => [{ type: "Collators", id: arg }],
      async onQueryStarted(params, { dispatch, getState }) {
        // subscribe the current session of the system chain (the server
        // ignores duplicated subscriptions). With `relay` the collators and
        // stats pushed are of the relay chain session
        const chainKey = params.chain_key ?? params.chain;
        if (
          !isUndefined(chainKey) &&
          isUndefined(params.address) &&
          isUndefined(params.from) &&
          (isUndefined(params.session) || params.session === "current")
        ) {
          dispatch(
            socketActions.messageQueued(
              JSON.stringify({
                method: "subscribe_collators",
                params:
                  (params.relay ?? selectIsCollationRelay(getState()))
                    ? [chainKey, "relay"]
                    : [chainKey],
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
    // grade of the collator in a system chain, calculated by the backend
    getCollatorGradeByAddress: builder.query({
      query: ({ address, chain_key, number_last_sessions, avg }) => ({
        url: `/collators/${address}/grade`,
        params: { chain_key, number_last_sessions, avg },
      }),
      providesTags: (result, error, arg) => [{ type: "Collators", id: arg }],
    }),
  }),
});

export const {
  useGetCollatorsQuery,
  useGetCollatorQuery,
  useGetCollatorGradeByAddressQuery,
} = extendedApi;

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
      // a range (`from`, `to`) is returned without summary, only the
      // collators of each session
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

// Latest collator entry of an address in a system chain, whatever the session
// (the sessions of the slots are of the system chain, not of the relay chain)
export const selectCollatorByChainAndAddress = (state, chainKey, address) =>
  maxBy(
    selectCollatorsAll(state).filter(
      (c) => c.chain_key === chainKey && c.address === address,
    ),
    (c) => c.session,
  );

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

// Maximum number of sessions between `from` and `to` the server accepts
export const COLLATORS_MAXIMUM_RANGE = 12;

// Ranges of at most `max` sessions covering `from` to `to`
export const splitSessionsRange = (from, to, max = COLLATORS_MAXIMUM_RANGE) => {
  const ranges = [];
  for (let start = from; start <= to; start += max) {
    ranges.push({ from: start, to: Math.min(start + max - 1, to) });
  }
  return ranges;
};

// Loads the collators of the chains for the sessions from `from` to `to`, in
// ranges the server accepts. Returns whether any is being fetched
export const useCollatorsRange = (chainKeys, from, to, skip) => {
  const dispatch = useDispatch();
  const [isFetching, setIsFetching] = React.useState(false);
  const chainsKey = chainKeys.join(",");

  React.useEffect(() => {
    if (skip || !chainsKey || isUndefined(from) || isUndefined(to)) {
      return undefined;
    }
    let cancelled = false;
    const requests = chainsKey
      .split(",")
      .flatMap((chain_key) =>
        splitSessionsRange(from, to).map((range) =>
          dispatch(extendedApi.endpoints.getCollators.initiate({ chain_key, ...range })),
        ),
      );
    setIsFetching(true);
    Promise.allSettled(requests).then(() => {
      if (!cancelled) {
        setIsFetching(false);
      }
    });
    return () => {
      cancelled = true;
      requests.forEach((request) => request.unsubscribe());
    };
  }, [dispatch, chainsKey, from, to, skip]);

  return isFetching;
};

// Loads the collators of the sessions of the validators history, so the grade
// of the metanodes can be calculated (only by relay chain session). Returns
// whether any is being fetched
export const useCollatorsHistoryForGrades = (sessionIds, skip) => {
  const network = useSelector(selectChain);
  return useCollatorsRange(
    getCollationChainKeys(network),
    sessionIds?.length ? Math.min(...sessionIds) : undefined,
    sessionIds?.length ? Math.max(...sessionIds) : undefined,
    skip || !isCollationSessionRelayDefault(network),
  );
};

export const loadEraChainSessions = (chainKey, eix) => async (dispatch, getState) => {
  if (selectIsCollationRelay(getState())) {
    const state = getState();
    const current = selectSessionByIndex(state, selectSessionCurrent(state));
    if (isUndefined(current?.esix) || isUndefined(eix)) {
      return;
    }
    const sessionsPerEra = getSessionsPerEra(selectChain(state));
    const from =
      current.six -
      current.esix +
      1 -
      (current.eix - eix) * sessionsPerEra;
    const to = Math.min(from + sessionsPerEra - 1, current.six - 1);
    dispatch(
      extendedApi.endpoints.getCollators.initiate(
        { chain_key: chainKey, stats: true },
        { subscribe: false },
      ),
    );
    if (to >= from) {
      dispatch(
        sessionsApi.endpoints.getSessions.initiate(
          { from, to, stats: true, collation_stats: true },
          { subscribe: false },
        ),
      );
    }
    return;
  }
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

const SELECT_CURRENT_SESSION = {
  ah: selectSessionCurrentIndexAH,
  pp: selectSessionCurrentIndexPP,
  bu: selectSessionCurrentIndexBU,
};

// Relay chain sessions with the stats the system chain (`chainKey`) had in each
// one, in the shape of the system chain sessions
const makeSelectRelayCollationSessions = (chainKey) =>
  createSelector(
    [
      (state) => selectSessionsAll(state),
      (state) => state.collation_stats.entities,
      (state) => selectCollatorsSummaryLatest(state, chainKey),
    ],
    (sessions, entities, summary) =>
      sessions.map(({ six, eix, esix }) => {
        const stats =
          entities[`rc_${six}_${summary?.para_id}`] ??
          (six === summary?.session ? summary?.stats : undefined);
        return { six, eix, esix, sbix: stats?.sbix, stats };
      }),
  );

const SELECT_RELAY_SESSIONS = {
  ah: makeSelectRelayCollationSessions("ah"),
  pp: makeSelectRelayCollationSessions("pp"),
  bu: makeSelectRelayCollationSessions("bu"),
};

const NO_SESSIONS = [];

// Sessions of the collation of a system chain, the relay chain ones or its own
export const selectCollationSessions = (state, chainKey) =>
  (selectIsCollationRelay(state)
    ? SELECT_RELAY_SESSIONS
    : SELECT_ALL_SESSIONS)[chainKey]?.(state) ?? NO_SESSIONS;

export const selectCollationSessionCurrent = (state, chainKey) =>
  selectIsCollationRelay(state)
    ? selectSessionCurrent(state)
    : SELECT_CURRENT_SESSION[chainKey]?.(state);

// Args of `getSessions` for the sessions of the collation of a system chain
export const collationSessionsArgs = (isRelay, chainKey, number_last_sessions) =>
  isRelay
    ? { number_last_sessions, stats: true, collation_stats: true }
    : { chain_key: chainKey, number_last_sessions, stats: true };

// Sessions of the system chain (`chainKey`) in an era (`eix`), sorted. The
// latest session of the chain is only part of them with `includeLatest`, as
// long as it is of the era (it is open until the next one starts).
export const selectEraChainSessionIds = createSelector(
  [
    (state, chainKey) => selectCollationSessions(state, chainKey),
    (_state, _chainKey, eix) => eix,
    (state, chainKey) => selectCollatorsSummaryLatest(state, chainKey),
    (_state, _chainKey, _eix, includeLatest) => includeLatest,
  ],
  (sessions = [], eix, summary, includeLatest) => {
    // the relay chain sessions include the latest one, which is open
    const ids = sessions
      .filter((s) => s.eix === eix)
      .map((s) => s.six)
      .filter((six) => includeLatest || six !== summary?.session);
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

// Collator in the latest session of the system chain (undefined if none)
export const selectCollatorLatestByChainAndAddress = (
  state,
  chainKey,
  address,
) =>
  selectCollatorByChainSessionAndAddress(
    state,
    chainKey,
    selectCollatorsSummaryLatest(state, chainKey)?.session,
    address,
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

// Average MSR of the collators of the system chains where the address is a
// collator (0 if there are none)
export const selectAverageMsrByAddress = (state, address) => {
  const msrs = CHAIN_KEYS.flatMap((chainKey) => {
    const collators = selectCollatorsLatestByChain(state, chainKey);
    return collators.some((c) => c.address === address)
      ? collators
          .map((c) => calculateMSR(c.os, c.ms))
          .filter((msr) => !isUndefined(msr))
      : [];
  });
  return msrs.length ? msrs.reduce((a, b) => a + b, 0) / msrs.length : 0;
};

// Grade of a collator given the grades of the chains where it collates:
// - one chain: the grade of the backend
// - more chains: from the MCR of the blocks of all the chains together
//   (no weights by chain, since the chains of a collator have none)
export const gradeByChainGrades = (grades) => {
  if (grades.length === 1) {
    return grades[0].grade ?? "-";
  }
  const produced = grades.reduce((a, g) => a + (g.produced_blocks_total ?? 0), 0);
  const missed = grades.reduce((a, g) => a + (g.missed_blocks_total ?? 0), 0);
  if (produced + missed === 0) {
    return "-";
  }
  return gradeByRatios(undefined, undefined, calculateMCR(produced + missed, produced));
};

// Grade of a collator in the current session, in the chains where it collates
// (`chainKeys`): the MCR of the latest session of each chain, as in the live
// MCR box, pooled when it collates in more than one chain
export const selectCollatorLiveGradeByAddress = (state, address, chainKeys) => {
  const { eb, pb } = chainKeys.reduce(
    (acc, chainKey) => {
      const collator = selectCollatorLatestByChainAndAddress(
        state,
        chainKey,
        address,
      );
      return { eb: acc.eb + (collator?.eb ?? 0), pb: acc.pb + (collator?.pb ?? 0) };
    },
    { eb: 0, pb: 0 },
  );
  return {
    isFetching: false,
    grade: gradeByRatios(undefined, undefined, calculateMCR(eb, pb)),
  };
};

// Grade of a collator for the last sessions, in the chains where it collates
// (`chainKeys`), from the grades loaded by `useGetCollatorGradeByAddressQuery`
// with the same arguments
export const selectCollatorGradeByAddress = (
  state,
  address,
  chainKeys,
  maxSessions,
) => {
  const queries = chainKeys.map((chain_key) =>
    extendedApi.endpoints.getCollatorGradeByAddress.select({
      address,
      chain_key,
      number_last_sessions: maxSessions,
      avg: "weighted",
    })(state),
  );
  const isFetching = queries.some((q) => q.isLoading || q.isFetching);
  const grades = queries.filter((q) => q.isSuccess && q.data).map((q) => q.data);
  return {
    isFetching,
    grade: grades.length && !isFetching ? gradeByChainGrades(grades) : "-",
  };
};
