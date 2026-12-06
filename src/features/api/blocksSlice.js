import {
  createAction,
  createSlice,
  createEntityAdapter,
  isAnyOf,
  current,
} from "@reduxjs/toolkit";
import isUndefined from "lodash/isUndefined";
import findLast from "lodash/findLast";
import apiSlice from "./apiSlice";
import { socketActions } from "./socketSlice";
import { selectSessionByIndex } from "./sessionsSlice";
import { calculateMVR, calculateBAR } from "../../util/math";

const toBlockChain = (chain_key) =>
  ["ah", "pp", "bu"].includes(chain_key) ? chain_key : "rc";

// message to subscribe or unsubscribe the best block of a chain
const bestBlockMessage = (method, { chain_key, author }) => {
  return socketActions.messageQueued(
    JSON.stringify({
      method,
      params: [
        "best",
        "0",
        toBlockChain(chain_key),
        ...(author ? ["author"] : []),
      ],
    }),
  );
};

// message to subscribe or unsubscribe the finalized block of a chain
// - system chains (asset hub, people, bulletin) are subscribed by chain key
//   without the block from the previous session
// - relay chain subscribes to finalized block and from previous session at the same index
const finalizedBlockMessage = (method, { chain_key, author }) => {
  const isSystemChain = ["ah", "pp", "bu"].includes(chain_key);
  return socketActions.messageQueued(
    JSON.stringify({
      method,
      params: [
        ...(isSystemChain
          ? ["finalized", "0", chain_key, "stats"]
          : ["finalized", "1"]),
        ...(author ? ["author"] : []),
      ],
    }),
  );
};

const BLOCK_MESSAGES = {
  best: bestBlockMessage,
  finalized: finalizedBlockMessage,
};

// whether another cached request still needs the same block subscription
const isBlockStillRequested = (state, { blockId, chain_key, author }) =>
  Object.values(state[apiSlice.reducerPath].queries).some(
    (query) =>
      query?.endpointName === "getBlock" &&
      query.originalArgs?.blockId === blockId &&
      toBlockChain(query.originalArgs.chain_key) === toBlockChain(chain_key) &&
      !!query.originalArgs.author === !!author,
  );

export const extendedApi = apiSlice.injectEndpoints({
  tagTypes: ["Blocks"],
  endpoints: (builder) => ({
    getBlocks: builder.query({
      query: ({ session, stats, author }) => ({
        url: `/blocks`,
        params: { session, stats, author },
      }),
      providesTags: (result, error, arg) => [{ type: "Blocks", id: arg }],
    }),
    getBlock: builder.query({
      query: ({ blockId, stats, chain_key, author }) => ({
        url: `/blocks/${blockId}`,
        params: { stats, chain_key, author },
      }),
      providesTags: (result, error, arg) => [{ type: "Blocks", id: arg }],
      // unsubscribes the best and finalized blocks when the cached request is
      // removed, unless another one shares the same subscription
      async onCacheEntryAdded(
        params,
        { getState, dispatch, cacheEntryRemoved },
      ) {
        const message = BLOCK_MESSAGES[params.blockId];
        if (isUndefined(message)) {
          return;
        }
        await cacheEntryRemoved;
        if (!isBlockStillRequested(getState(), params)) {
          dispatch(message("unsubscribe_block", params));
        }
      },
      async onQueryStarted(params, { getState, dispatch, queryFulfilled }) {
        try {
          // const { data } = await queryFulfilled;
          await queryFulfilled;
          // `onSuccess` subscribe for updates
          if (params.blockId === "finalized") {
            dispatch(finalizedBlockMessage("subscribe_block", params));
          } else if (params.blockId === "best") {
            dispatch(bestBlockMessage("subscribe_block", params));
          }
        } catch (err) {
          // `onError` side-effect
          // dispatch(socketActions.messageQueued(msg))
        }
      },
    }),
  }),
});

export const { useGetBlockQuery, useGetBlocksQuery } = extendedApi;

// Max number of blocks kept in the store for each system chain (asset hub, people)
export const MAX_SYSTEM_CHAIN_BLOCKS = 100;

// Actions
export const socketBlockReceived = createAction("blocks/blockReceived");

export const socketBlocksReceived = createAction("blocks/blocksReceived");

// Slice
export const blocksAdapter = createEntityAdapter({
  selectId: (data) => data.block_number,
  sortComparer: (a, b) => a.block_number - b.block_number,
});

export const matchBlockReceived = isAnyOf(
  socketBlockReceived,
  extendedApi.endpoints.getBlock.matchFulfilled,
);

export const matchBlocksReceived = isAnyOf(
  socketBlocksReceived,
  extendedApi.endpoints.getBlocks.matchFulfilled,
);

const _calculateBlockMvr = (current, previous) => {
  if (isUndefined(current) || isUndefined(current.stats)) {
    return -1;
  }
  if (
    isUndefined(previous) ||
    isUndefined(previous.stats) ||
    current.block_number - 1 !== previous.block_number
  ) {
    const mvr = calculateMVR(
      current.stats.ev,
      current.stats.iv,
      current.stats.mv,
    );
    if (isUndefined(mvr)) {
      return -1;
    }
    return mvr;
  }
  return calculateMVR(
    current.stats.ev - previous.stats.ev,
    current.stats.iv - previous.stats.iv,
    current.stats.mv - previous.stats.mv,
  );
};

const calculateBlockMvr = (i, data, current, previous) => {
  const mvr = _calculateBlockMvr(current, previous);
  if (mvr === -1) {
    return undefined;
  }
  if (isUndefined(mvr)) {
    return calculateBlockMvr(i - 1, data, current, data[i - 1]);
  }
  return mvr;
};

const _calculateBlockBar = (current, previous) => {
  if (isUndefined(current) || isUndefined(current.stats)) {
    return -1;
  }
  if (
    isUndefined(previous) ||
    isUndefined(previous.stats) ||
    current.block_number - 1 !== previous.block_number
  ) {
    const bar = calculateBAR(current.stats.ba, current.stats.bu);
    if (isUndefined(bar)) {
      return -1;
    }
    return bar;
  }
  return calculateBAR(
    current.stats.ba - previous.stats.ba,
    current.stats.bu - previous.stats.bu,
  );
};

const calculateBlockBar = (i, data, current, previous) => {
  const bar = _calculateBlockBar(current, previous);
  if (bar === -1) {
    return undefined;
  }
  if (isUndefined(bar)) {
    return calculateBlockBar(i - 1, data, current, data[i - 1]);
  }
  return bar;
};

const blocksSlice = createSlice({
  name: "blocks",
  initialState: blocksAdapter.getInitialState(),
  reducers: {},
  extraReducers(builder) {
    builder
      .addMatcher(matchBlockReceived, (state, action) => {
        // Only kept the last 1000 blocks in the store
        let currentState = current(state);
        if (currentState.ids.length >= 1000) {
          blocksAdapter.removeOne(state, currentState.ids[0]);
        }
        const block = action.payload;
        // NOTE: Only map relay-chain blocks
        if (block.hasOwnProperty("chain_key") && block.chain_key !== "rc") {
          return;
        }

        if (block.is_finalized) {
          blocksAdapter.upsertOne(state, {
            ...action.payload,
            _mvr: !isUndefined(block.stats)
              ? calculateBlockMvr(
                  0,
                  [],
                  block,
                  currentState.entities[block.block_number - 1],
                )
              : undefined,
            _bar: !isUndefined(block.stats)
              ? calculateBlockBar(
                  0,
                  [],
                  block,
                  currentState.entities[block.block_number - 1],
                )
              : undefined,
            _ts: +new Date(),
          });
        } else {
          blocksAdapter.upsertOne(state, {
            ...action.payload,
            _ts: +new Date(),
            // time the best block was first received (kept when the block is
            // finalized later)
            _ts_best:
              currentState.entities[block.block_number]?._ts_best ??
              +new Date(),
          });
        }
      })
      .addMatcher(matchBlocksReceived, (state, action) => {
        let currentState = current(state);
        const blocks = action.payload.data
          .filter(
            (block) =>
              !block.hasOwnProperty("chain_key") || block.chain_key === "rc",
          )
          .map((block, i) => {
            if (block.is_finalized && !isUndefined(block.stats)) {
              const previousBlock =
                i > 0
                  ? isUndefined(currentState.entities[block.block_number - 1])
                    ? action.payload.data[i - 1]
                    : currentState.entities[block.block_number - 1]
                  : currentState.entities[block.block_number - 1];
              return {
                ...block,
                _mvr: calculateBlockMvr(
                  i,
                  action.payload.data,
                  block,
                  previousBlock,
                ),
                _bar: !isUndefined(block.stats)
                  ? calculateBlockBar(
                      i,
                      action.payload.data,
                      block,
                      previousBlock,
                    )
                  : undefined,
                _ts: +new Date(),
              };
            }
            return {
              ...block,
              _ts: +new Date(),
            };
          });
        blocksAdapter.upsertMany(state, blocks);
      });
  },
});

export default blocksSlice;

// Selectors
export const { selectAll, selectById: selectBlockById } =
  blocksAdapter.getSelectors((state) => state.blocks);

export const selectBlock = (state) =>
  !!state.blocks.ids.length
    ? state.blocks.entities[state.blocks.ids[state.blocks.ids.length - 1]]
    : undefined;
export const selectBestBlock = (state) => {
  if (!!state.blocks.ids.length) {
    const block = findLast(selectAll(state), (block) =>
      isUndefined(block.is_finalized),
    );
    if (!isUndefined(block)) {
      return block;
    }
  }
};

export const selectFinalizedBlock = (state) => {
  if (!!state.blocks.ids.length) {
    const block = findLast(
      selectAll(state),
      (block) => !isUndefined(block.is_finalized) && block.is_finalized,
    );
    if (!isUndefined(block)) {
      return block;
    }
  }
};

export const selectPreviousFinalizedBlock = (state) => {
  const finalized = selectFinalizedBlock(state);
  if (!isUndefined(finalized)) {
    return selectBlockById(state, finalized.block_number - 1);
  }
};

export const selectBlocksBySession = (state, sessionIndex) => {
  const session = selectSessionByIndex(state, sessionIndex);
  if (!isUndefined(session)) {
    return selectAll(state).filter(
      (b) => b.is_finalized && b.block_number >= session.sbix,
    );
  }
  return [];
};

export const selectLastXBlocks = (state, x = 600) => {
  // const finalizedBlocks = selectAll(state).filter(b => b.is_finalized && !isUndefined(b.stats) ? b.stats.ev + b.stats.iv + b.stats.mv !== 0 : false)
  //
  const finalizedBlocks = selectAll(state);
  return finalizedBlocks.slice(Math.max(finalizedBlocks.length - x, 1));
};
