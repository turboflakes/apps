import {
  createAction,
  createSlice,
  createEntityAdapter,
  createSelector,
  isAnyOf,
} from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import isNull from "lodash/isNull";
import groupBy from "lodash/groupBy";
import mergeWith from "lodash/mergeWith";
import isArray from "lodash/isArray";
import max from "lodash/max";
import min from "lodash/min";
import apiSlice from "./apiSlice";
import {
  calculateMVR,
  calculateBAR,
  calculateBUR,
  calculateMCR,
} from "../../util/math";
import { socketActions } from "./socketSlice";
import {
  selectSessionByIndex,
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "./sessionsSlice";
import { selectIsLiveMode } from "../layout/layoutSlice";
import { selectValGroupMvrBySessionAndGroupId } from "./valGroupsSlice";
import { selectChain, selectChainInfo } from "../chain/chainSlice";
import { selectPointsShares } from "./pointsSharesSlice";
import { selectValProfileByAddress } from "./valProfilesSlice";
import {
  gradeBySessions,
  gradeByValidator,
} from "../../util/grade";
import { chainAddress } from "../../util/crypto";
import { getSessionsPerEra, isCollationSessionRelayDefault } from "../../constants";

export const extendedApi = apiSlice.injectEndpoints({
  tagTypes: ["Validators"],
  endpoints: (builder) => ({
    getValidators: builder.query({
      query: ({
        address,
        session,
        role,
        number_last_sessions,
        from,
        to,
        ranking,
        avg,
        size,
        subset,
        nominees_only,
        summary,
        stats,
        profile,
        discovery,
        preds,
        fetch_peers,
      }) => ({
        url: `/validators`,
        params: {
          address,
          session,
          role,
          number_last_sessions,
          from,
          to,
          ranking,
          avg,
          size,
          subset,
          nominees_only,
          summary,
          stats,
          profile,
          discovery,
          preds,
          fetch_peers,
        },
      }),
      providesTags: (result, error, arg) => [{ type: "Validators", id: arg }],
      async onQueryStarted(
        params,
        { getState, extra, dispatch, queryFulfilled },
      ) {
        try {
          await queryFulfilled;

          // `onSuccess` subscribe for updates
          const session = selectSessionByIndex(getState(), params.session);

          if (
            (params.role === "authority" ||
              params.role === "para_authority" ||
              params.nominees_only === true) &&
            session.is_current
          ) {
            if (params.summary) {
              let msg = JSON.stringify({
                method: "subscribe_para_authorities_summary",
                params: [params.session.toString()],
              });
              dispatch(socketActions.messageQueued(msg));
              // NOTE: always unsubscribe previous session
              msg = JSON.stringify({
                method: "unsubscribe_para_authorities_summary",
                params: [(params.session - 1).toString()],
              });
              dispatch(socketActions.messageQueued(msg));
            } else if (params.stats) {
              let msg = JSON.stringify({
                method: "subscribe_para_authorities_stats",
                params: [params.session.toString()],
              });
              dispatch(socketActions.messageQueued(msg));
              // NOTE: always unsubscribe previous session
              msg = JSON.stringify({
                method: "unsubscribe_para_authorities_stats",
                params: [(params.session - 1).toString()],
              });
              dispatch(socketActions.messageQueued(msg));
            }
          }
        } catch (err) {
          // `onError` side-effect
          // dispatch(socketActions.messageQueued(msg))
        }
      },
    }),
    getValidatorByAddress: builder.query({
      query: ({
        address,
        session,
        summary,
        stats,
        discovery,
      }) => ({
        url: `/validators/${address}`,
        params: { session, summary, stats, discovery },
      }),
      providesTags: (result, error, arg) => [{ type: "Validators", id: arg }],
      async onQueryStarted(
        { address, session, summary, stats, discovery },
        { getState, dispatch, queryFulfilled },
      ) {
        try {
          const { data } = await queryFulfilled;
          // `onSuccess` subscribe for updates
          const isLiveMode = selectIsLiveMode(getState());
          if (isLiveMode) {
            const msg = JSON.stringify({
              method: "subscribe_validator",
              params: [address.toString()],
            });
            dispatch(socketActions.messageQueued(msg));
          }
          if (data.is_para) {
            data.para.peers.forEach((peer) => {
              dispatch(
                extendedApi.endpoints.getValidatorPeerByAuthority.initiate(
                  {
                    address,
                    peer,
                    session,
                    summary,
                    stats,
                    discovery,
                  },
                  { forceRefetch: true },
                ),
              );
            });
          }
        } catch (err) {
          // `onError` side-effect
          // dispatch(socketActions.messageQueued(msg))
        }
      },
    }),
    getValidatorPeerByAuthority: builder.query({
      query: ({
        address,
        peer,
        session,
        summary,
        stats,
        discovery,
      }) => ({
        url: `/validators/${address}/peers/${peer}`,
        params: { session, summary, stats, discovery },
      }),
      providesTags: (result, error, arg) => [{ type: "Validators", id: arg }],
      async onQueryStarted(_, { getState, dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // `onSuccess` subscribe for updates
          const isLiveMode = selectIsLiveMode(getState());
          if (isLiveMode && data.is_auth) {
            const msg = JSON.stringify({
              method: "subscribe_validator",
              params: [data.address.toString()],
            });
            dispatch(socketActions.messageQueued(msg));
          }
        } catch (err) {
          // `onError` side-effect
          // dispatch(socketActions.messageQueued(msg))
        }
      },
    }),
    getValidatorGradeByAddress: builder.query({
      query: ({ address, number_last_sessions, summary, stats, avg }) => ({
        url: `/validators/${address}/grade`,
        params: { address, number_last_sessions, summary, stats, avg },
      }),
      providesTags: (result, error, arg) => [{ type: "Validators", id: arg }],
    }),
  }),
});

export const {
  useGetValidatorsQuery,
  useGetValidatorByAddressQuery,
  useGetValidatorPeerByAuthorityQuery,
  useGetValidatorGradeByAddressQuery,
} = extendedApi;

// Actions
export const socketValidatorReceived = createAction(
  "validators/validatorReceived",
);

export const socketValidatorsReceived = createAction(
  "validators/validatorsReceived",
);

// Slice
const adapter = createEntityAdapter({
  selectId: (data) => `${data.session}_${data.address}`,
});

export const matchValidatorReceived = isAnyOf(
  socketValidatorReceived,
  extendedApi.endpoints.getValidatorByAddress.matchFulfilled,
  extendedApi.endpoints.getValidatorPeerByAuthority.matchFulfilled,
);

export const matchValidatorsReceived = isAnyOf(
  socketValidatorsReceived,
  extendedApi.endpoints.getValidators.matchFulfilled,
);

const validatorsSlice = createSlice({
  name: "validators",
  initialState: adapter.getInitialState(),
  reducers: {},
  extraReducers(builder) {
    builder
      .addMatcher(matchValidatorReceived, (state, action) => {
        adapter.upsertOne(state, { ...action.payload, _ts: +new Date() });
      })
      .addMatcher(matchValidatorsReceived, (state, action) => {
        const validators = action.payload.data.map((validator) => ({
          ...validator,
          session: !!validator.session
            ? validator.session
            : action.payload.session,
          _ts: +new Date(),
        }));
        adapter.upsertMany(state, validators);
      });
  },
});

export default validatorsSlice;

// Selectors
export const {
  selectAll: selectValidatorsAll,
  selectById: selectValidatorById,
} = adapter.getSelectors((state) => state.validators);

export const selectValidatorBySessionAndAddress = (state, session, address) =>
  selectValidatorById(state, `${session}_${address}`);


export const selectEraRelayIds = createSelector(
  [
    (state) => selectSessionCurrent(state),
    (_state, sessionIndex) => sessionIndex,
    (state, sessionIndex) =>
      selectSessionByIndex(
        state,
        isUndefined(sessionIndex) ? selectSessionCurrent(state) : sessionIndex,
      ),
    (state) => getSessionsPerEra(selectChain(state)),
  ],
  (currentSession, sessionIndex, session, sessionsPerEra) => {
    const isHistory = !isUndefined(sessionIndex);
    const baseSession = isHistory ? sessionIndex : currentSession;
    const eraFirst = baseSession - Math.max((session?.esix ?? 1) - 1, 0);
    const previousSessions = Math.max(currentSession - eraFirst, 0);
    const relayIds = isHistory
      ? Array.from(
          { length: Math.min(sessionsPerEra, previousSessions) },
          (_, i) => eraFirst + i,
        )
      : [
          ...buildSessionIdsArrayHelper(currentSession - 1, previousSessions),
          currentSession,
        ];
    return { isHistory, session, relayIds, previousSessions };
  },
);

export const selectEraRelayValidators = createSelector(
  [
    (state, _address, sessionIndex) =>
      selectEraRelayIds(state, sessionIndex).relayIds,
    (state) => state.validators.entities,
    (_state, address) => address,
  ],
  (relayIds, entities, address) =>
    relayIds.map((id) => entities[`${id}_${address}`]),
);

export const selectValidatorsByAddressAndSessions = (
  state,
  address,
  sessions = [],
  exclude_partial_sessions = false,
) =>
  sessions
    .map((sessionId) => {
      if (exclude_partial_sessions) {
        const session = selectSessionByIndex(state, sessionId);
        if (isUndefined(session)) {
          return undefined;
        }
      }
      const validator = selectValidatorById(state, `${sessionId}_${address}`);
      if (isUndefined(validator)) {
        return undefined;
      }
      if (validator.is_para) {
        return {
          ...validator,
          _val_group_mvr: selectValGroupMvrBySessionAndGroupId(
            state,
            sessionId,
            validator.para.group,
          ),
        };
      }
      return {
        ...validator,
      };
    })
    .filter((v) => !isUndefined(v));

// Collation summary of a metanode accumulated over sessions (undefined if the
// validator is not a collator in any of the sessions)
export const selectCollationSummaryByAddressAndSessions = (
  state,
  address,
  sessions = [],
) => {
  const validators = sessions
    .map((sessionId) => selectValidatorById(state, `${sessionId}_${address}`))
    .filter((v) => v?.is_collator && !isUndefined(v.collation_summary));
  if (!validators.length) {
    return undefined;
  }
  const sum = (key) =>
    validators
      .map((v) => v.collation_summary[key] ?? 0)
      .reduce((a, b) => a + b, 0);
  return {
    // sessions in which the validator was a collator
    sessions: validators.length,
    os: sum("os"),
    eb: sum("eb"),
    pb: sum("pb"),
    pt: sum("pt"),
    ms: sum("ms"),
  };
};

// NOTE: the collation is only taken into account if `withCollation` is true
export const selectValidatorGradeBySessionAndAddress = (
  state,
  session,
  address,
  withCollation = false,
) => {
  const v = selectValidatorBySessionAndAddress(state, session, address);
  if (isUndefined(v)) {
    return "-";
  }
  const isPara = !isUndefined(v.para_summary) && !isUndefined(v.para);
  const isCollation =
    withCollation && v.is_collator && !isUndefined(v.collation_summary);
  if (!isPara && !isCollation) {
    return "-";
  }
  // without the collation the grade is the one of the validator only, else as in
  // the grids (with the collation by chain of the metanodes and the weights)
  return gradeByValidator(
    isCollation
      ? withCollationStats(v, selectCollatorsStatsBySessionAndAddress(state))
      : { ...v, is_collator: false },
    selectPointsShares(state),
  );
};

// NOTE: right after a session change the pool counter is not yet available for
// the new session, in that case fall back to the most recent previous session that has it
export const selectValidatorPoolCounterBySessionAndAddress = (
  state,
  session,
  address,
  maxLookback = 6,
) => {
  for (let i = 0; i <= maxLookback; i++) {
    const v = selectValidatorBySessionAndAddress(state, session - i, address);
    if (!isUndefined(v) && !isUndefined(v.pool_counter)) {
      return v.pool_counter;
    }
  }
  return "-";
};

export const selectParaAuthoritySessionsByAddressAndSessions = (
  state,
  address,
  sessions = [],
) =>
  selectValidatorsByAddressAndSessions(state, address, sessions)
    .filter((v) => v.is_auth && v.is_para)
    .map((v) => v.session);

function mergeArrays(objValue, srcValue) {
  if (isArray(objValue)) {
    return objValue.concat(srcValue);
  }
}

const selectValidatorsBySessions = (state, sessions = [], suffix = "") => {
  let validators = {};
  sessions.forEach((sessionId) => {
    const session = selectSessionByIndex(state, sessionId);
    const key = `_stashes${suffix}`;
    if (!isUndefined(session) && !isUndefined(session[key])) {
      const a = session[key].map((s) =>
        selectValidatorBySessionAndAddress(state, sessionId, s),
      );
      const b = groupBy(a, (v) => v.address);
      mergeWith(validators, b, mergeArrays);
    }
  });
  return Object.values(validators);
};

function createRows(
  id,
  identity,
  address,
  validator_index,
  node_version,
  subset,
  active_sessions,
  para_sessions,
  authored_blocks,
  core_assignments,
  explicit_votes,
  implicit_votes,
  missed_votes,
  disputes,
  avg_pts,
  commission,
  paraId,
  availability,
  unavailability,
  timeline,
  own_stake,
  nominators_stake,
  nominators_raw_stake,
  nominators_counter,
  is_collator,
  collation_sessions,
  collation_owned_slots,
  collation_expected_blocks,
  collation_produced_blocks,
  collation_missed_blocks,
  collation_points,
  collation_missed_slots,
  collation_chains,
) {
  return {
    id,
    identity,
    address,
    validator_index,
    node_version,
    subset,
    active_sessions,
    para_sessions,
    authored_blocks,
    core_assignments,
    explicit_votes,
    implicit_votes,
    missed_votes,
    disputes,
    avg_pts,
    commission,
    paraId,
    availability,
    unavailability,
    timeline,
    own_stake,
    nominators_stake,
    nominators_raw_stake,
    nominators_counter,
    is_collator,
    collation_sessions,
    collation_owned_slots,
    collation_expected_blocks,
    collation_produced_blocks,
    collation_missed_blocks,
    collation_points,
    collation_missed_slots,
    collation_chains,
  };
}

function createBasicRows(
  id,
  identity,
  address,
  commission,
  own_stake,
  nominators_stake,
  nominators_raw_stake,
  nominators_counter,
) {
  return {
    id,
    identity,
    address,
    commission,
    own_stake,
    nominators_stake,
    nominators_raw_stake,
    nominators_counter,
  };
}

// SCORES
// https://github.com/turboflakes/one-t/blob/main/SCORES.md
//
// Performance Score
// SCORE_1 = (1 - MVR) * 0.50
//         + BAR * 0.25
//         + (AVG_PV_POINTS - MIN_AVG_PV_POINTS) / (MAX_AVG_PV_POINTS - MIN_AVG_PV_POINTS) * 0.18
//         + PV_SESSIONS / TOTAL_SESSIONS * 0.07
// As in the grades, the newest sessions weight more: WEIGHT = 0.5 ^ (AGE / H), where AGE is the
// number of sessions back from the newest one and H a quarter of the sessions given. MVR, BAR and
// AVG_PV_POINTS are the weighted averages of the para sessions, and PV_SESSIONS / TOTAL_SESSIONS
// is the ratio of the weights.

// Performance Score with collation
// Validators that also collated, with at least MIN_COLLATION_EXPECTED_BLOCKS expected blocks over
// the sessions, get part of the score from their collation, weighted by the points shares:
// SCORE_2 = SCORE_1 * (1 - W) + (1 - MCR) * W
// where MCR is the missed collation ratio of each parachain (weighted missed blocks over weighted
// expected blocks) averaged by the shares of the parachains, and W is the weighted average over
// the sessions of the share of the parachains collated (see the points shares).
// Validators without collation keep SCORE_1.

const performance_score = (
  mvr,
  bar,
  avg_pts,
  min_avg_pts,
  max_avg_pts,
  para_sessions,
  total_sessions,
) => {
  return (
    (1 - mvr) * 0.5 +
    bar * 0.25 +
    ((avg_pts - min_avg_pts) / (max_avg_pts - min_avg_pts)) * 0.18 +
    (para_sessions / total_sessions) * 0.07
  );
};

const MIN_COLLATION_EXPECTED_BLOCKS = 24;

const metanode_performance_score = (performance_score, mcr) =>
  performance_score * 0.75 + (1 - mcr) * 0.25;

// Final score of a validator row: the performance score, combined with the
// collation if there are enough expected collation blocks
const calculate_score = (
  row,
  mvr,
  bar,
  mcr,
  min_avg_pts,
  max_avg_pts,
  total_sessions,
) => {
  if (!(row.para_sessions > 0)) {
    return null;
  }
  const score = performance_score(
    mvr,
    bar,
    row.avg_pts,
    min_avg_pts,
    max_avg_pts,
    row.para_sessions,
    total_sessions,
  );
  return row.collation_expected_blocks >= MIN_COLLATION_EXPECTED_BLOCKS
    ? metanode_performance_score(score, mcr)
    : score;
};

// Timeline
//
// NOTE: MVR_LEVELS are configurable in ONE-T bot.
// Default values are:
// fn default_mvr_level_1() -> u32 {
//   2000
// }
// fn default_mvr_level_2() -> u32 {
//   4000
// }
// fn default_mvr_level_3() -> u32 {
//   6000
// }
// fn default_mvr_level_4() -> u32 {
//   9000
// }
// They should be in sync to whatever is defined there.
//
const RATIO_LEVELS = [9000, 6000, 4000, 2000, -1];

const GLYPHS = {
  waiting: "_",
  active: "•",
  activePVL0: "❚",
  activePVL1: "❙",
  activePVL2: "❘",
  activePVL3: "!",
  activePVL4: "¿",
  activeIdle: "?",
  NA: ".",
  fromRatios: function (mvr, bur) {
    if (isUndefined(mvr) || isUndefined(bur)) {
      return this.activeIdle;
    }
    const rounded = Math.round((1 - (mvr * 0.8 + bur * 0.2)) * 10000);
    const index = RATIO_LEVELS.findIndex((l) => rounded > l);
    return this[`activePVL${index}`];
  },
};

export const SUBSET = {
  TVP: "DN",
  NONTVP: "Others",
  C100: "C100",
  NONVAL: "Non-validator",
};

export const selectValidatorsWaitingBySessions = (
  state,
  sessions = [],
  isHistory = false,
  identityFilter = "",
  isFetching,
) => {
  const chainInfo = selectChainInfo(state);
  const validators = selectValidatorsBySessions(
    state,
    sessions,
    isHistory ? "_insights" : "",
  );

  // NOTE: the store also holds validators fetched for other roles (e.g. authorities),
  // only the ones that are not authorities in the most recent session are waiting
  const waiting = validators.filter((x) => !x[x.length - 1].is_auth);

  const rows = waiting.map((x, i) => {
    let session = x.length - 1;
    const profile = selectValProfileByAddress(state, x[session].address);
    const address = x[session].address;

    return createBasicRows(
      i + 1,
      profile._identity ?? null,
      address,
      profile?.commission ?? null,
      profile?.own_stake ?? null,
      profile?.nominators_stake ?? null,
      profile?.nominators_raw_stake ?? null,
      profile?.nominators_counter ?? null,
    );
  });

  const filteredRows = rows.filter((v) =>
    !isUndefined(v.identity) && !isUndefined(v.address)
      ? v.identity?.toLowerCase().includes(identityFilter?.toLowerCase()) ||
        v.address?.toLowerCase().includes(identityFilter?.toLowerCase()) ||
        chainAddress(v.address, chainInfo.ss58Format)
          .toLowerCase()
          .includes(identityFilter?.toLowerCase())
      : false,
  );

  return filteredRows;
};

// Blocks expected and produced by each collator in each system chain, from the
// collators loaded (`${session}_${address}` => `{ [paraId]: { eb, pb } }`).
// Only by relay chain session, which is the session of the validators.
// NOTE: read from the state, the collators slice depends on this one
export const selectCollatorsStatsBySessionAndAddress = createSelector(
  [
    (state) => state.collators.entities,
    (state) => !!isCollationSessionRelayDefault(selectChain(state)),
  ],
  (entities, isRelay) => {
    const byKey = {};
    if (!isRelay) {
      return byKey;
    }
    Object.values(entities).forEach((c) => {
      if (isUndefined(c.para_id) || isUndefined(c.eb)) {
        return;
      }
      const key = `${c.session}_${c.address}`;
      byKey[key] = { ...byKey[key], [c.para_id]: { eb: c.eb, pb: c.pb } };
    });
    return byKey;
  },
);

// The validator with the collation by chain of a metanode, from the collators
// loaded (`collatorsStats`), unless it already has it
export const withCollationStats = (v, collatorsStats) =>
  v.is_collator && isUndefined(v.collation_stats)
    ? { ...v, collation_stats: collatorsStats[`${v.session}_${v.address}`] }
    : v;

// Para-validators and collators are graded, the collators that are not
// para-validators only by the collation
const isGraded = (v) =>
  (v.is_auth &&
    v.is_para &&
    !isUndefined(v.para_summary) &&
    !isUndefined(v.para)) ||
  (v.is_collator && !isUndefined(v.collation_summary));

// Grade of each validator graded in a session `[{ address, isAuth, grade }]`
export const selectValidatorGradesBySession = createSelector(
  [
    (state, session) => selectSessionByIndex(state, session)?._stashes,
    (state) => state.validators.entities,
    (state) => selectCollatorsStatsBySessionAndAddress(state),
    (state) => selectPointsShares(state),
    (_state, session) => session,
  ],
  (stashes = [], entities, collatorsStats, pointsShares, session) =>
    stashes
      .map((address) => entities[`${session}_${address}`])
      .filter((v) => !isUndefined(v) && isGraded(v))
      .map((v) => ({
        address: v.address,
        isAuth: !!v.is_auth,
        grade: gradeByValidator(
          withCollationStats(v, collatorsStats),
          pointsShares,
        ),
      })),
);

export const selectValidatorsInsightsBySessions = (
  state,
  sessions = [],
  isHistory = false,
  identityFilter = "",
  subsetFilter = "",
  isFetching,
) => {
  const chainInfo = selectChainInfo(state);
  const collatorsStats = selectCollatorsStatsBySessionAndAddress(state);
  const validators = selectValidatorsBySessions(
    state,
    sessions,
    isHistory ? "_insights" : "",
  );
  const rows = validators.map((x, i) => {
    const f1 = x.filter((y) => y.is_auth);
    const authored_blocks = f1
      .map((v) => v.auth.ab.length)
      .reduce((a, b) => a + b, 0);
    const f2 = x.filter(
      (y) =>
        y.is_auth &&
        y.is_para &&
        !isUndefined(y.para_summary) &&
        !isUndefined(y.para),
    );
    // const para_points = f2.length > 0 ? f2.map(v => v.para_summary.pt - (v.para_summary.ab * 20)).reduce((a, b) => a + b, 0) : null;
    const para_points =
      f2.length > 0
        ? f2
            .map((v) => {
              let total_pts = v.auth.ep - v.auth.sp;
              let total_author_pts = v.auth.ab.length * 20;
              return total_pts > total_author_pts
                ? total_pts - total_author_pts
                : 0;
            })
            .reduce((a, b) => a + b, 0)
        : null;
    const core_assignments =
      f2.length > 0
        ? f2.map((v) => v.para_summary.ca).reduce((a, b) => a + b, 0)
        : null;
    const implicit_votes =
      f2.length > 0
        ? f2.map((v) => v.para_summary.iv).reduce((a, b) => a + b, 0)
        : null;
    const explicit_votes =
      f2.length > 0
        ? f2.map((v) => v.para_summary.ev).reduce((a, b) => a + b, 0)
        : null;
    const missed_votes =
      f2.length > 0
        ? f2.map((v) => v.para_summary.mv).reduce((a, b) => a + b, 0)
        : null;
    const disputes =
      f2.length > 0
        ? f2
            .map((v) =>
              !isUndefined(v.para.disputes) ? v.para.disputes.length : 0,
            )
            .reduce((a, b) => a + b, 0)
        : null;

    const avg_bck_pts = f2.length > 0 ? para_points / f2.length : null;
    const paraId = f2.length > 0 ? f2.map((v) => v.para.pid) : null;
    const validator_index = !!f1.length ? f1[0].auth.aix : null;

    // Collation summary, only available if the validator is a collator
    const f3 = x.filter((y) => y.is_collator && !isUndefined(y.collation_summary));
    const sumCollation = (k) =>
      f3.map((v) => v.collation_summary[k] ?? 0).reduce((a, b) => a + b, 0);
    const is_collator = f3.length > 0;
    const collation_sessions = is_collator ? f3.length : null;
    const collation_owned_slots = is_collator ? sumCollation("os") : null;
    const collation_expected_blocks = is_collator ? sumCollation("eb") : null;
    // NOTE: the summary only accounts for the slots already closed, the entry that
    // currently holds the slot has its produced blocks in `pb` and points in `pt`
    const collation_current_slots = x
      .flatMap((y) => y.collation ?? [])
      .filter((c) => !isUndefined(c.slot));
    const sumCurrentSlots = (k) =>
      collation_current_slots
        .map((c) => c[k] ?? 0)
        .reduce((a, b) => a + b, 0);
    const collation_current_slot_blocks = sumCurrentSlots("pb");
    const collation_current_slot_points = sumCurrentSlots("pt");
    const collation_produced_blocks = is_collator
      ? sumCollation("pb") + collation_current_slot_blocks
      : null;
    // missed blocks and ratio are only known for the closed slots
    const collation_missed_blocks = is_collator
      ? sumCollation("eb") - sumCollation("pb")
      : null;
    const collation_points = is_collator
      ? sumCollation("pt") + collation_current_slot_points
      : null;
    const collation_missed_slots = is_collator ? sumCollation("ms") : null;
    // System chains the validator is collating, given by the `collation` entries
    // with a `slot`
    const collation_chains = is_collator
      ? [
          ...new Set(
            x
              .flatMap((y) => y.collation ?? [])
              .filter((c) => !isUndefined(c.slot))
              .map((c) => c.pid),
          ),
        ]
      : null;

    const timeline = sessions.map((s) => {
      const y = x.find((e) => e.session === s);
      if (!isUndefined(y)) {
        if (
          y.is_auth &&
          y.is_para &&
          !isUndefined(y.para_summary) &&
          !isUndefined(y.para)
        ) {
          const mvr = calculateMVR(
            y.para_summary.ev,
            y.para_summary.iv,
            y.para_summary.mv,
          );
          const bur = calculateBUR(y.para.bitfields?.ba, y.para.bitfields?.bu);
          return GLYPHS.fromRatios(mvr, bur);
        } else if (y.is_auth) {
          return GLYPHS.active;
        } else {
          return GLYPHS.NA;
        }
      } else {
        return GLYPHS.waiting;
      }
    });

    // NOTE: the most recent session is given by the last element
    let session = x.length - 1;
    const profile = selectValProfileByAddress(state, x[session].address);
    const address = x[session].address;
    const node_version = x[session].discovery ? x[session].discovery.nv : "";

    // Bitfields availability
    const availability =
      f2.length > 0
        ? f2.map((v) => v.para.bitfields?.ba).reduce((a, b) => a + b, 0)
        : null;
    const unavailability =
      f2.length > 0
        ? f2.map((v) => v.para.bitfields?.bu).reduce((a, b) => a + b, 0)
        : null;

    const row = createRows(
      i + 1,
      !isUndefined(profile) ? profile._identity : null,
      address,
      validator_index,
      node_version,
      !isUndefined(profile) ? SUBSET[profile.subset] : null,
      f1.length,
      f2.length,
      authored_blocks,
      core_assignments,
      explicit_votes,
      implicit_votes,
      missed_votes,
      disputes,
      avg_bck_pts,
      !isUndefined(profile) ? profile.commission : null,
      paraId,
      availability,
      unavailability,
      timeline.join(""),
      profile?.own_stake ?? null,
      profile?.nominators_stake ?? null,
      profile?.nominators_raw_stake ?? null,
      profile?.nominators_counter ?? null,
      is_collator,
      collation_sessions,
      collation_owned_slots,
      collation_expected_blocks,
      collation_produced_blocks,
      collation_missed_blocks,
      collation_points,
      collation_missed_slots,
      collation_chains,
    );
    // the collation by chain of the metanodes, from the collators loaded
    const records = x.map((y) => withCollationStats(y, collatorsStats));
    return { ...row, grade: gradeBySessions(
      records,
      sessions.length,
      selectPointsShares(state),
    ) };
  });

  const min_avg_pts = min(
    rows.filter((v) => !isNull(v.avg_pts)).map((v) => v.avg_pts),
  );
  const max_avg_pts = max(
    rows.filter((v) => !isNull(v.avg_pts)).map((v) => v.avg_pts),
  );

  const filteredRows = rows
    .map((v) => {
      const mvr =
        v.para_sessions > 0
          ? calculateMVR(v.explicit_votes, v.implicit_votes, v.missed_votes)
          : null;
      const bar =
        v.para_sessions > 0
          ? calculateBAR(v.availability, v.unavailability)
          : null;

      const bur =
        v.para_sessions > 0
          ? calculateBUR(v.availability, v.unavailability)
          : null;
      const mcr =
        v.collation_expected_blocks > 0
          ? calculateMCR(
              v.collation_expected_blocks,
              v.collation_expected_blocks - v.collation_missed_blocks,
            )
          : null;
      const score = calculate_score(
        v,
        mvr,
        bar,
        mcr,
        min_avg_pts,
        max_avg_pts,
        sessions.length,
      );
      return {
        ...v,
        mvr,
        bar,
        bur,
        mcr,
        score,
        isFetching,
      };
    })
    .filter((v) =>
      !isUndefined(v.identity) && !isUndefined(v.address)
        ? v.identity?.toLowerCase().includes(identityFilter?.toLowerCase()) ||
          v.address?.toLowerCase().includes(identityFilter?.toLowerCase()) ||
          chainAddress(v.address, chainInfo.ss58Format)
            .toLowerCase()
            .includes(identityFilter?.toLowerCase())
        : false,
    );

  if (subsetFilter !== "") {
    return filteredRows.filter((v) =>
      !isUndefined(v.subset) ? v.subset === subsetFilter : false,
    );
  }
  return filteredRows;
};
