import { configureStore } from "@reduxjs/toolkit";
import appSlice from "../features/app/appSlice";
import apiSlice from "../features/api/apiSlice";
import chainSlice from "../features/chain/chainSlice";
import web3Slice from "../features/web3/web3Slice";
import layoutSlice from "../features/layout/layoutSlice";
import socketMiddleware from "../features/api/socketMiddleware";
import socketSlice from "../features/api/socketSlice";
import blocksSlice from "../features/api/blocksSlice";
import blocksAHSlice from "../features/api/blocksAHSlice";
import blocksPPSlice from "../features/api/blocksPPSlice";
import blocksBUSlice from "../features/api/blocksBUSlice";
import sessionsSlice from "../features/api/sessionsSlice";
import collationStatsSlice from "../features/api/collationStatsSlice";
import sessionsAHSlice from "../features/api/sessionsAHSlice";
import sessionsPPSlice from "../features/api/sessionsPPSlice";
import sessionsBUSlice from "../features/api/sessionsBUSlice";
import collationKindSlice from "../features/api/collationKindSlice";
import collatorsSlice from "../features/api/collatorsSlice";
import slotsAHSlice from "../features/api/slotsAHSlice";
import slotsPPSlice from "../features/api/slotsPPSlice";
import slotsBUSlice from "../features/api/slotsBUSlice";
import predictionsSlice from "../features/api/predictionsSlice";
import validatorsSlice from "../features/api/validatorsSlice";
import authoritiesSlice from "../features/api/authoritiesSlice";
import valGroupsSlice from "../features/api/valGroupsSlice";
import coresSlice from "../features/api/coresSlice";
import parachainsSlice from "../features/api/parachainsSlice";
import valProfilesSlice from "../features/api/valProfilesSlice";
import collatorProfilesSlice from "../features/api/collatorProfilesSlice";
import poolsSlice from "../features/api/poolsSlice";
import poolsMetadataSlice from "../features/api/poolsMetadataSlice";
import boardsSlice from "../features/api/boardsSlice";
import boardsLimitsSlice from "../features/api/boardsLimitsSlice";
import pkgSlice from "../features/api/pkgSlice";
import pointsSharesSlice from "../features/api/pointsSharesSlice";

export const store = configureStore({
  reducer: {
    app: appSlice.reducer,
    chain: chainSlice.reducer,
    web3: web3Slice.reducer,
    layout: layoutSlice.reducer,
    authorities: authoritiesSlice.reducer,
    blocks: blocksSlice.reducer,
    blocks_ah: blocksAHSlice.reducer,
    blocks_pp: blocksPPSlice.reducer,
    blocks_bu: blocksBUSlice.reducer,
    sessions: sessionsSlice.reducer,
    collation_stats: collationStatsSlice.reducer,
    sessions_ah: sessionsAHSlice.reducer,
    sessions_pp: sessionsPPSlice.reducer,
    sessions_bu: sessionsBUSlice.reducer,
    collation_kind: collationKindSlice.reducer,
    collators: collatorsSlice.reducer,
    slots_ah: slotsAHSlice.reducer,
    slots_pp: slotsPPSlice.reducer,
    slots_bu: slotsBUSlice.reducer,
    predictions: predictionsSlice.reducer,
    validators: validatorsSlice.reducer,
    val_profiles: valProfilesSlice.reducer,
    collator_profiles: collatorProfilesSlice.reducer,
    val_groups: valGroupsSlice.reducer,
    cores: coresSlice.reducer,
    parachains: parachainsSlice.reducer,
    pools: poolsSlice.reducer,
    pools_metadata: poolsMetadataSlice.reducer,
    boards: boardsSlice.reducer,
    boards_limits: boardsLimitsSlice.reducer,
    socket: socketSlice.reducer,
    pkg: pkgSlice.reducer,
    points_shares: pointsSharesSlice.reducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types
        ignoredActions: ["socket/messagesDispatched"],
      },
    }).concat([apiSlice.middleware, socketMiddleware]),
  // middleware: (getDefaultMiddleware) =>
  //   getDefaultMiddleware({immutableCheck: false, serializableCheck: false,}).concat([apiSlice.middleware, socketMiddleware]),
});
