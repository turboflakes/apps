import { createSlice, createEntityAdapter, createSelector } from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import apiSlice from "./apiSlice";
import { matchCollatorsReceived, selectChainCollators } from "./collatorsSlice";
import { selectChainInfo } from "../chain/chainSlice";
import { gradeByRatios } from "../../util/grade";
import { calculateMCR } from "../../util/math";
import { chainAddress } from "../../util/crypto";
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

export const selectCollatorsInsightsByChain = createSelector(
  [
    (state, chainKey) => selectChainCollators(state, chainKey),
    (_, __, slot) => slot,
    (_, __, ___, identityFilter) => identityFilter,
    (state) => state.collator_profiles.entities,
    (state) => state.val_profiles.entities,
    selectChainInfo,
  ],
  (collators, slot, identityFilter, collatorProfiles, valProfiles, chainInfo) => {
    const filter = identityFilter?.toLowerCase();
    return collators
      .map((c) => {
        const isOwner = !isUndefined(slot) && c.address === slot.address;
        const identity =
          collatorProfiles[c.address]?.identity
            ? collatorProfiles[c.address]._identity
            : valProfiles[c.address]?.identity
              ? valProfiles[c.address]._identity
              : undefined;
        return {
          ...c,
          id: `${c.chain_key}_${c.address}`,
          identity,
          // grade of the closed slots only
          grade: gradeByRatios(undefined, undefined, calculateMCR(c.eb, c.pb)),
          // expected - authored, of the closed slots only
          mb: c.eb - c.pb,
          os: isOwner ? c.os + 1 : c.os,
          pb: isOwner ? c.pb + (slot.ab?.length ?? 0) : c.pb,
          pt: isOwner ? c.pt + slot.pt : c.pt,
        };
      })
      .filter(
        (c) =>
          !filter ||
          c.identity?.toLowerCase().includes(filter) ||
          c.address.toLowerCase().includes(filter) ||
          (!isUndefined(chainInfo) &&
            chainAddress(c.address, chainInfo.ss58Format)
              .toLowerCase()
              .includes(filter)),
      );
  },
);
