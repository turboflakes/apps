import { useSelector } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useAvgBlockTime } from "./AvgBlockTime";
import {
  useGetSessionByIndexQuery,
  selectSessionByIndex,
} from "../features/api/sessionsSlice";
import { selectSessionByIndexAH } from "../features/api/sessionsAHSlice";
import { selectSessionByIndexPP } from "../features/api/sessionsPPSlice";
import { selectSessionByIndexBU } from "../features/api/sessionsBUSlice";
import { selectBestBlock } from "../features/api/blocksSlice";
import { selectBestBlockAH } from "../features/api/blocksAHSlice";
import { selectBestBlockPP } from "../features/api/blocksPPSlice";
import { selectBestBlockBU } from "../features/api/blocksBUSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";

export const SELECT_SESSION = {
  rc: selectSessionByIndex,
  ah: selectSessionByIndexAH,
  pp: selectSessionByIndexPP,
  bu: selectSessionByIndexBU,
};

export const SELECT_BEST_BLOCK = {
  rc: selectBestBlock,
  ah: selectBestBlockAH,
  pp: selectBestBlockPP,
  bu: selectBestBlockBU,
};

// Seconds since the session (`sessionIndex`) of a chain (`rc`, `ah`, `pp` or
// `bu`) started: the blocks produced since the first block of the session
// (`sbix`), times the average block time. Undefined while any of the data is
// not available.
export function useSessionElapsed(chainKey, sessionIndex) {
  const selectedChain = useSelector(selectChain);
  const isRelay = chainKey === "rc";
  const skip = !isRelay && !isCollationAvailable(selectedChain);
  // NOTE: the current session of a system chain is not part of the list of
  // sessions, it is requested here (the relay one is always loaded)
  useGetSessionByIndexQuery(
    { index: "current", chain_key: chainKey },
    { skip: isRelay || skip },
  );
  const session = useSelector((state) =>
    isUndefined(sessionIndex)
      ? undefined
      : SELECT_SESSION[chainKey](state, sessionIndex),
  );
  const best = useSelector(SELECT_BEST_BLOCK[chainKey]);
  const avgBlockTime = useAvgBlockTime(chainKey);
  if (
    skip ||
    isUndefined(session?.sbix) ||
    isUndefined(best) ||
    isUndefined(avgBlockTime)
  ) {
    return undefined;
  }
  return Math.max(best.block_number - session.sbix, 0) * avgBlockTime;
}
