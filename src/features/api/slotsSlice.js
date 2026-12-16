import { createAction, isAnyOf } from "@reduxjs/toolkit";
import apiSlice from "./apiSlice";
import { socketActions } from "./socketSlice";
import { selectSlotCurrentAH, selectAllSlotsAH } from "./slotsAHSlice";
import { selectSlotCurrentPP, selectAllSlotsPP } from "./slotsPPSlice";
import { selectSlotCurrentBU, selectAllSlotsBU } from "./slotsBUSlice";

export const extendedApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // the latest slots of a system chain (all the collators), with `owner` and
    // the authored blocks `ab` (none if the slot was missed)
    getSlots: builder.query({
      query: ({ chain_key, number_last_slots }) => ({
        url: `/slots`,
        params: { chain_key, number_last_slots },
      }),
    }),
    // the current (open) slot of a system chain. It is subscribed while the
    // request is cached and unsubscribed when the cached request is removed
    getSlotCurrent: builder.query({
      query: ({ chain_key }) => ({
        url: `/slots/current`,
        params: { chain_key },
      }),
      async onCacheEntryAdded(
        { chain_key },
        { dispatch, cacheEntryRemoved },
      ) {
        const message = (method) =>
          socketActions.messageQueued(
            JSON.stringify({ method, params: [chain_key, "current"] }),
          );
        dispatch(message("subscribe_slot"));
        await cacheEntryRemoved;
        dispatch(message("unsubscribe_slot"));
      },
    }),
  }),
});

export const { useGetSlotsQuery, useGetSlotCurrentQuery } = extendedApi;

export const socketSlotReceived = createAction("slots/slotReceived");

// `{ chain_key, session, slot }`, the response or the one pushed
export const matchSlotReceived = isAnyOf(
  socketSlotReceived,
  extendedApi.endpoints.getSlotCurrent.matchFulfilled,
);

// Selectors of the current slot per chain. NOTE: the slices of the chains
// import this file, so they are only used when the selectors are called
const CHAIN_KEYS = ["ah", "pp", "bu"];

// Current (open) slot of a system chain (undefined while it is not loaded)
export const selectSlotCurrentByChain = (state, chainKey) =>
  ({
    ah: selectSlotCurrentAH,
    pp: selectSlotCurrentPP,
    bu: selectSlotCurrentBU,
  })[chainKey]?.(state);

// Latest slot of a system chain owned by the address, the open one included
// (undefined if none is loaded)
export const selectSlotLastByChainAndAddress = (state, chainKey, address) => {
  const slots = {
    ah: selectAllSlotsAH,
    pp: selectAllSlotsPP,
    bu: selectAllSlotsBU,
  }[chainKey]?.(state);
  // the slots are sorted by index
  return [...(slots ?? [])].reverse().find((slot) => slot.address === address);
};

// Latest closed slot of a system chain owned by the address, the open one is
// left out (undefined if none is loaded)
export const selectSlotPreviousByChainAndAddress = (
  state,
  chainKey,
  address,
) => {
  const openIx = selectSlotCurrentByChain(state, chainKey)?.ix;
  const slots = {
    ah: selectAllSlotsAH,
    pp: selectAllSlotsPP,
    bu: selectAllSlotsBU,
  }[chainKey]?.(state);
  // the slots are sorted by index
  return [...(slots ?? [])]
    .reverse()
    .find((slot) => slot.address === address && slot.ix !== openIx);
};

// Open slots owned by the address in the system chains
const selectOpenSlotsByAddress = (state, address) =>
  CHAIN_KEYS
    .map((chainKey) => selectSlotCurrentByChain(state, chainKey))
    .filter((slot) => slot?.address === address);

// Blocks of the open slots owned by the address
export const selectOpenSlotsBlocksByAddress = (state, address) =>
  selectOpenSlotsByAddress(state, address).reduce(
    (acc, slot) => acc + (slot.ab?.length ?? 0),
    0,
  );

// Points of the open slots owned by the address
export const selectOpenSlotsPointsByAddress = (state, address) =>
  selectOpenSlotsByAddress(state, address).reduce(
    (acc, slot) => acc + (slot.pt ?? 0),
    0,
  );

// Points of the open slots of all the system chains
export const selectOpenSlotsPoints = (state) =>
  CHAIN_KEYS.reduce(
    (acc, chainKey) =>
      acc + (selectSlotCurrentByChain(state, chainKey)?.pt ?? 0),
    0,
  );
