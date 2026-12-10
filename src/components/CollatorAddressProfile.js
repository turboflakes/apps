import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Identicon from "@polkadot/react-identicon";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import metanodeFile from "../assets/metanode.webp";
import {
  selectCollatorProfileByAddress,
  useGetCollatorProfileByAddressQuery,
} from "../features/api/collatorProfilesSlice";
import { selectCollatorKindsByAddress } from "../features/api/collatorsSlice";
import { selectChain, selectChainInfo } from "../features/chain/chainSlice";
import { getCollationChainKeys } from "../constants";
import { stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";

export default function CollatorAddressProfile({ address }) {
  const theme = useTheme();
  useGetCollatorProfileByAddressQuery(address);
  const collatorProfile = useSelector((state) =>
    selectCollatorProfileByAddress(state, address),
  );
  const profile = collatorProfile?.identity ? collatorProfile : null;
  const selectedChain = useSelector(selectChain);
  const chainInfo = useSelector(selectChainInfo);
  const isMetanode = useSelector(
    (state) =>
      selectCollatorKindsByAddress(
        state,
        getCollationChainKeys(selectedChain),
        address,
      ),
    shallowEqual,
  ).includes("v");
  const [copied, setCopied] = React.useState(false);

  if (!chainInfo) {
    return null;
  }

  const display = chainAddress(address, chainInfo.ss58Format);
  const handleCopy = () => {
    navigator.clipboard.writeText(display).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <Box sx={{ p: 2, display: "flex", width: "100%", maxWidth: 664 }}>
      <Box sx={{ mt: theme.spacing(1 / 2) }}>
        <Identicon
          style={{ marginRight: theme.spacing(1) }}
          value={display}
          size={24}
          theme={"polkadot"}
        />
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <Typography variant="h5">
          {profile?.identity ? profile._identity : stashDisplay(display)}
        </Typography>
        <Typography variant="caption" color={theme.palette.grey[700]}>
          {display}
          <IconButton
            size="small"
            aria-label="copy address to clipboard"
            onClick={handleCopy}
            sx={{ ml: 0.5, p: 0.5, color: "inherit" }}
          >
            <FontAwesomeIcon
              style={{ fontSize: "0.75rem" }}
              icon={copied ? faCheck : faCopy}
            />
          </IconButton>
        </Typography>
      </Box>
      {isMetanode ? (
        <img
          src={metanodeFile}
          style={{ width: "auto", height: 64 }}
          alt="Metanode"
        />
      ) : null}
    </Box>
  );
}
