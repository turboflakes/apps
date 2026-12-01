import { createSlice, createEntityAdapter } from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import { extendedApi, matchSlotReceived } from "./slotsSlice";

// Slots of the `pp` system chain by `ix` (a slot has one owner): `address` is
// the owner and `ab` the authored blocks (none if the slot was missed). They
// are kept apart per chain as their indexes are different. NOTE: `session` is
// the session of the system chain, not the relay chain session
const adapter = createEntityAdapter({
  selectId: (slot) => slot.ix,
  sortComparer: (a, b) => a.ix - b.ix,
});

const slotsSlice = createSlice({
  name: "slots_pp",
  initialState: {
    // index of the current (open) slot
    current: undefined,
    ...adapter.getInitialState(),
  },
  reducers: {},
  extraReducers(builder) {
    // the latest slots of the chain
    builder.addMatcher(
      extendedApi.endpoints.getSlots.matchFulfilled,
      (state, action) => {
        const { chain_key, slots } = action.payload;
        if (chain_key !== "pp") {
          return;
        }
        adapter.upsertMany(
          state,
          (slots ?? []).map(({ ix, session, cix, owner, ab, pt, is_short }) => ({
            ix,
            cix,
            ab,
            pt,
            is_short: is_short ?? false,
            missed: ab.length === 0,
            chain_key,
            session,
            address: owner,
          })),
        );
      },
    );
    // the current (open) slot, requested or pushed by the websocket. It is
    // stored even without blocks yet (the owner is known), so it is the only
    // one that can have none without being missed
    builder.addMatcher(matchSlotReceived, (state, action) => {
      const { chain_key, session, slot, closed } = action.payload;
      if (chain_key !== "pp") {
        return;
      }
      // the slots that were closed when the current one changed, with their
      // final data
      adapter.upsertMany(
        state,
        (closed ?? []).map((c) => ({
          ix: c.ix,
          cix: c.cix,
          ab: c.ab ?? [],
          pt: c.pt ?? 0,
          is_short: c.is_short ?? false,
          missed: (c.ab ?? []).length === 0,
          chain_key,
          session,
          address: c.owner,
        })),
      );
      if (isUndefined(slot)) {
        return;
      }
      state.current = slot.ix;
      adapter.upsertOne(state, {
        ix: slot.ix,
        cix: slot.cix,
        ab: slot.ab ?? [],
        pt: slot.pt ?? 0,
        is_short: slot.is_short ?? false,
        missed: false,
        chain_key,
        session,
        address: slot.owner,
      });
    });
  },
});

export default slotsSlice;

// Selectors
export const {
  selectAll: selectAllSlotsPP,
  selectById: selectSlotByIndexPP,
} = adapter.getSelectors((state) => state.slots_pp);

export const selectSlotCurrentIndexPP = (state) => state.slots_pp.current;

// Current slot of the chain (undefined while it is not loaded or has no blocks)
export const selectSlotCurrentPP = (state) =>
  selectSlotByIndexPP(state, state.slots_pp.current);
