import { createSlice, createEntityAdapter } from "@reduxjs/toolkit";
import apiSlice from "./apiSlice";
import { matchCollatorsReceived } from "./collatorsSlice";
import { selectValProfileByAddress } from "./valProfilesSlice";

export const extendedApi = apiSlice.injectEndpoints({
  tagTypes: ["CollatorProfiles"],
  endpoints: (builder) => ({
    getCollatorProfileByAddress: builder.query({
      query: (address) => ({
        url: `/collators/${address}/profile`,
      }),
      providesTags: (result, error, arg) => [
        { type: "CollatorProfiles", id: arg },
      ],
    }),
  }),
});

export const { useGetCollatorProfileByAddressQuery } = extendedApi;

const identityDisplay = (identity, fallback) =>
  identity
    ? identity.sub
      ? `${identity.name}/${identity.sub}`
      : `${identity.name}`
    : fallback;

// Slice
const adapter = createEntityAdapter({
  selectId: (data) => data.stash,
});

const collatorProfilesSlice = createSlice({
  name: "col_profiles",
  initialState: adapter.getInitialState(),
  reducers: {},
  extraReducers(builder) {
    builder.addMatcher(
      extendedApi.endpoints.getCollatorProfileByAddress.matchFulfilled,
      (state, action) => {
        const { identity, stash } = action.payload;
        adapter.upsertOne(state, {
          ...action.payload,
          _identity: identityDisplay(identity, stash),
          _ts: +new Date(),
        });
      },
    );
    builder.addMatcher(matchCollatorsReceived, (state, action) => {
      const profiles = (action.payload?.data ?? [])
        .filter((c) => !!c.profile)
        .map((c) => ({
          ...c.profile,
          stash: c.address,
          _identity: identityDisplay(c.profile.identity, c.address),
          _ts: +new Date(),
        }));
      adapter.upsertMany(state, profiles);
    });
  },
});

export default collatorProfilesSlice;

// Selectors

export const { selectAll, selectById: selectCollatorProfileByAddress } =
  adapter.getSelectors((state) => state.collator_profiles);

// The identity of a collator, if any: from the collator profile (received
// with the collators) or from the validator profile (already in the store)
export const selectCollatorIdentityByAddress = (state, address) => {
  if (!address) {
    return undefined;
  }
  const profile = selectCollatorProfileByAddress(state, address);
  if (profile?.identity) {
    return profile._identity;
  }
  const valProfile = selectValProfileByAddress(state, address);
  return valProfile?.identity ? valProfile._identity : undefined;
};
