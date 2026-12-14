import {
  createSlice,
  createEntityAdapter,
  createSelector,
} from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import apiSlice from "./apiSlice";

// Shares of the grade of a validator by chain, in parts per 1000, as configured
// in the backend: `{ relay, paras: { [paraId]: share } }`
export const extendedApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getPointsShares: builder.query({
      query: () => `/points_shares`,
    }),
  }),
});

export const { useGetPointsSharesQuery } = extendedApi;

// One entity by chain: `relay` and the id of each parachain
const RELAY_ID = "relay";

const adapter = createEntityAdapter();

const pointsSharesSlice = createSlice({
  name: "points_shares",
  initialState: adapter.getInitialState(),
  reducers: {},
  extraReducers(builder) {
    builder.addMatcher(
      extendedApi.endpoints.getPointsShares.matchFulfilled,
      (state, action) => {
        const { relay, paras = {} } = action.payload.points_shares;
        adapter.setAll(state, [
          { id: RELAY_ID, shares: relay },
          ...Object.entries(paras).map(([id, shares]) => ({ id, shares })),
        ]);
      },
    );
  },
});

export default pointsSharesSlice;

// Selectors
const { selectEntities: selectPointsSharesEntities } = adapter.getSelectors(
  (state) => state.points_shares,
);

// `{ relay, paras: { [paraId]: share } }`, undefined until it is loaded
export const selectPointsShares = createSelector(
  [selectPointsSharesEntities],
  (entities) => {
    if (isUndefined(entities[RELAY_ID])) {
      return undefined;
    }
    const { [RELAY_ID]: relay, ...paras } = entities;
    return {
      relay: relay.shares,
      paras: Object.fromEntries(
        Object.values(paras).map((p) => [p.id, p.shares]),
      ),
    };
  },
);
