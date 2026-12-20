import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Typography } from "@mui/material";
import {
  useGetBlockQuery,
  selectFinalizedBlock,
} from "../features/api/blocksSlice";
import {
  selectFinalizedBlockAH,
} from "../features/api/blocksAHSlice";
import {
  selectFinalizedBlockPP,
} from "../features/api/blocksPPSlice";
import {
  selectFinalizedBlockBU,
} from "../features/api/blocksBUSlice";

const SELECTORS = {
  rc: selectFinalizedBlock,
  ah: selectFinalizedBlockAH,
  pp: selectFinalizedBlockPP,
  bu: selectFinalizedBlockBU,
};

export default function FinalizedBlockBoxHeader({ dark, chain_key = "rc" }) {
  const theme = useTheme();
  const { isFetching } = useGetBlockQuery(
    {
      blockId: "finalized",
      stats: true,
      ...(chain_key !== "rc" ? { chain_key } : { author: true }),
    },
    { refetchOnMountOrArgChange: true },
  );

  const finalized = useSelector(SELECTORS[chain_key]);

  const isLoading = isFetching || isUndefined(finalized);

  return (
    <Box
      sx={{
        mx: { xs: 0, sm: 2 },
        display: "flex",
        alignItems: "flex-start",
      }}
    >
      <Box
        sx={{
          mx: 2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
        }}
      >
        <Typography
          variant="caption1"
          color={dark ? theme.palette.text.secondary : "default"}
          sx={{ whiteSpace: "nowrap" }}
        >
          finalized block
        </Typography>
        <Typography
          variant="h6"
          color={
            dark ? theme.palette.text.secondary : theme.palette.text.primary
          }
        >
          {isLoading ? (
            <Skeleton
              variant="rounded"
              sx={{
                display: "inline-block",
                width: 64,
                height: 8,
                bgcolor: theme.palette.grey[100],
                borderRadius: 3,
              }}
            />
          ) : (
            finalized.block_number.format()
          )}
        </Typography>
      </Box>
    </Box>
  );
}
