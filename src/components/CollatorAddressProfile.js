import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import Identicon from "@polkadot/react-identicon";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import {
  selectCollatorProfileByAddress,
  useGetCollatorProfileByAddressQuery,
} from "../features/api/collatorProfilesSlice";
import GradeIcon from "./GradeIcon";
import {
  selectCollatorGradeByAddress,
  selectCollatorLiveGradeByAddress,
} from "../features/api/collatorsSlice";
import { selectIsLiveMode } from "../features/layout/layoutSlice";
import SectionDivider from "./SectionDivider";
import { selectChainInfo } from "../features/chain/chainSlice";
import { stashDisplay, stakeDisplay } from "../util/display";
import { getCollationChainNameByParaId } from "../constants";
import { selectChain } from "../features/chain/chainSlice";
import { chainAddress } from "../util/crypto";

export default function CollatorAddressProfile({
  address,
  chainKeys,
  maxSessions,
}) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  useGetCollatorProfileByAddressQuery(address);
  const collatorProfile = useSelector((state) =>
    selectCollatorProfileByAddress(state, address),
  );
  const profile = collatorProfile?.identity ? collatorProfile : null;
  const chainInfo = useSelector(selectChainInfo);
  const selectedChain = useSelector(selectChain);
  const candidacy = collatorProfile?.candidacy ?? [];
  const isLiveMode = useSelector(selectIsLiveMode);

  const historyGrade = useSelector(
    (state) =>
      selectCollatorGradeByAddress(state, address, chainKeys, maxSessions),
    shallowEqual,
  );
  const liveGrade = useSelector(
    (state) => selectCollatorLiveGradeByAddress(state, address, chainKeys),
    shallowEqual,
  );
  const grades = [
    {
      label: "live",
      collator: {
        ...liveGrade,
        title: "Collator grade for the current session.",
      },
    },
    { label: "history", collator: historyGrade },
  ];
  if (!isLiveMode) {
    grades.reverse();
  }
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
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        maxWidth: 664,
        minHeight: 212,
      }}
    >
      <Box
        sx={{
          display: "flex",
          height: "100%",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", flex: 1 }}>
          <Box sx={{ mt: theme.spacing(1 / 2) }}>
            <Identicon
              style={{ marginRight: theme.spacing(1) }}
              value={display}
              size={24}
              theme={"polkadot"}
            />
          </Box>
          <Box sx={{ flex: 1 }}>
            <Box
              sx={{
                maxWidth: 556,
                minHeight: 56,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ display: "flex", flexDirection: "column" }}>
                <Typography variant="h5">
                  {profile?.identity
                    ? profile._identity
                    : stashDisplay(display)}
                </Typography>
                <Typography variant="caption" color={theme.palette.grey[700]}>
                  {isBelowSm ? stashDisplay(display, 12) : display}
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
            </Box>
            <SectionDivider sx={{ my: 2 }} />
            <Box
              sx={{
                display: "flex",
                width: "100%",
                flexWrap: { xs: "wrap", sm: "nowrap" },
              }}
            >
              <Box sx={{ display: "flex", alignSelf: "flex-start" }}>
                {grades.map(({ label, collator }, index) => (
                  <Box
                    key={label}
                    sx={{
                      width: index === 0 ? 64 : 48,
                      mr: theme.spacing(2),
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: index === 0 ? "flex-start" : "flex-end",
                      alignItems: "center",
                    }}
                  >
                    <GradeIcon
                      address={address}
                      maxSessions={maxSessions}
                      collator={collator}
                      size={index === 0 ? 64 : 32}
                    />
                    <Typography
                      sx={{ mt: 1 }}
                      variant="caption"
                      color={theme.palette.grey[800]}
                    >
                      {index === 0 ? <b>{label}</b> : label}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  rowGap: 1,
                  flexBasis: { xs: "100%", sm: "auto" },
                  mt: { xs: 2, sm: 0 },
                }}
              >
                {candidacy.map(({ pid, deposit }) => (
                  <Box
                    key={pid}
                    sx={{
                      mr: theme.spacing(2),
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "left",
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{ whiteSpace: "nowrap" }}
                      gutterBottom
                      color={theme.palette.grey[700]}
                    >
                      {`deposit on ${getCollationChainNameByParaId(selectedChain, pid) ?? pid}`}
                    </Typography>
                    <Box>
                      <Typography
                        variant="h6"
                        component="span"
                        color={theme.palette.text.primary}
                      >
                        {stakeDisplay(deposit, chainInfo, 4, true, true, true, {
                          ...theme.typography["h6"],
                        })}
                      </Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
