import * as React from "react";
import { useSelector } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { Typography } from "@mui/material";
import Box from "@mui/material/Box";
import SectionDivider from "./SectionDivider";
import Identicon from "@polkadot/react-identicon";
import IconButton from "@mui/material/IconButton";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy, faCheck } from "@fortawesome/free-solid-svg-icons";
import GradeIcon from "./GradeIcon";
import OnetWatermarkBox from "./OnetWatermarkBox";
import metanodeFile from "../assets/metanode.webp";
import {
  selectSessionCurrent,
  selectSessionHistory,
} from "../features/api/sessionsSlice";
import {
  selectValProfileByAddress,
  useGetValidatorProfileByAddressQuery,
} from "../features/api/valProfilesSlice";
import {
  selectValidatorBySessionAndAddress,
  selectValidatorGradeBySessionAndAddress,
} from "../features/api/validatorsSlice";
import { selectChain, selectChainInfo } from "../features/chain/chainSlice";
import { selectIsLiveMode } from "../features/layout/layoutSlice";
import { stakeDisplay, stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { getTurboValidators } from "../constants";

export default function ValAddressProfile({
  address,
  maxSessions,
  showGrade,
  showSubset,
  showDark,
}) {
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const { isSuccess, isFetching } =
    useGetValidatorProfileByAddressQuery(address);
  const selectedChain = useSelector(selectChain);
  const isLiveMode = useSelector(selectIsLiveMode);
  const historySession = useSelector(selectSessionHistory);
  const currentSession = useSelector(selectSessionCurrent);
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const sessionIndex = isLiveMode
    ? currentSession
    : !!historySession
      ? historySession
      : currentSession;
  const chainInfo = useSelector(selectChainInfo);
  const validator = useSelector((state) =>
    selectValidatorBySessionAndAddress(state, sessionIndex, address),
  );
  const isMetanode = !!validator?.is_collator;
  const liveGrade = useSelector((state) =>
    selectValidatorGradeBySessionAndAddress(
      state,
      currentSession,
      address,
      true,
    ),
  );
  const grades = [
    {
      label: "live",
      current: {
        grade: liveGrade,
        title: "Validator grade for the current session.",
      },
    },
    { label: "history" },
  ];
  if (!isLiveMode) {
    grades.reverse();
  }
  const [copied, setCopied] = React.useState(false);
  const handleCopy = () => {
    navigator.clipboard
      .writeText(chainAddress(address, chainInfo.ss58Format))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
  };

  if (isFetching || isUndefined(valProfile) || isUndefined(chainInfo)) {
    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: 212,
          borderRadius: 3,
        }}
      >
        <OnetWatermarkBox bgcolor="transparent" />
      </Box>
    );
  }

  if (!isSuccess) {
    return null;
  }

  const turboValidator = getTurboValidators(selectedChain)?.find(
    (v) => v.stash === chainAddress(address, chainInfo.ss58Format),
  );

  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        maxWidth: 664,
        // metanodes have an additional row with the collation
        height: isMetanode || isBelowSm ? "auto" : 212,
        minHeight: 212,
        // borderRadius: 3,
        // boxShadow: 'rgba(149, 157, 165, 0.2) 0px 8px 24px',
        // boxShadow: 'rgba(0, 0, 0, 0.05) 0px 6px 24px 0px, rgba(0, 0, 0, 0.08) 0px 0px 0px 1px;'
        // boxShadow: 'rgba(69, 205, 233, 0.4) 5px 5px, rgba(69, 205, 233, 0.3) 10px 10px, rgba(69, 205, 233, 0.2) 15px 15px, rgba(69, 205, 233, 0.1) 20px 20px, rgba(69, 205, 233, 0.05) 25px 25px;'
        // boxShadow: 'rgba(11, 19, 16, 0.4) 5px 5px, rgba(11, 19, 16, 0.3) 10px 10px, rgba(11, 19, 16, 0.2) 15px 15px, rgba(11, 19, 16, 0.1) 20px 20px, rgba(11, 19, 16, 0.05) 25px 25px;'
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
              value={chainAddress(address, chainInfo.ss58Format)}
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
                <Typography
                  variant="h5"
                  color={
                    showDark
                      ? theme.palette.text.secondary
                      : theme.palette.text.primary
                  }
                >
                  {valProfile?.identity
                    ? valProfile._identity
                    : stashDisplay(chainAddress(address, chainInfo.ss58Format))}
                </Typography>
                <Typography
                  variant="caption"
                  color={
                    showDark ? theme.palette.grey[300] : theme.palette.grey[700]
                  }
                >
                  {isBelowSm
                    ? stashDisplay(
                        chainAddress(address, chainInfo.ss58Format),
                        8,
                      )
                    : chainAddress(address, chainInfo.ss58Format)}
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
              {turboValidator ? (
                <Box
                  sx={{
                    ml: theme.spacing(2),
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <img
                    src={turboValidator.image}
                    style={{ width: "auto", height: 64 }}
                    alt={turboValidator.name}
                  />
                </Box>
              ) : null}
            </Box>
            <SectionDivider dark={showDark} sx={{ my: 2 }} />
            <Box
              sx={{
                display: "flex",
                width: "100%",
                flexWrap: { xs: "wrap", sm: "nowrap" },
              }}
            >
              {isMetanode ? (
                <Box
                  sx={{
                    mr: theme.spacing(2),
                    display: "flex",
                    alignItems: "flex-start",
                  }}
                >
                  <img
                    src={metanodeFile}
                    style={{ width: "auto", height: 64 }}
                    alt="Metanode"
                  />
                </Box>
              ) : null}
              {showGrade ? (
                <Box sx={{ display: "flex", alignSelf: "flex-start" }}>
                  {grades.map(({ label, current }, index) => (
                    <Box
                      key={label}
                      sx={{
                        width: 64,
                        mr: theme.spacing(2),
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: index === 0 ? "flex-start" : "flex-end",
                        alignItems: "center",
                      }}
                    >
                      <GradeIcon
                        sessionIndex={sessionIndex}
                        maxSessions={maxSessions}
                        address={address}
                        current={current}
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
              ) : (
                <Box sx={{ mr: theme.spacing(2) }} />
              )}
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
                {selectedChain !== "polkadot" ? (
                  <Box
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
                      color={
                        showDark
                          ? theme.palette.grey[300]
                          : theme.palette.grey[700]
                      }
                    >
                      commission
                    </Typography>
                    <Box>
                      <Typography
                        variant="h6"
                        component="span"
                        color={
                          showDark
                            ? theme.palette.text.secondary
                            : theme.palette.text.primary
                        }
                      >
                        {valProfile._commission}
                      </Typography>
                    </Box>
                  </Box>
                ) : null}
                <Box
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
                    color={
                      showDark
                        ? theme.palette.grey[300]
                        : theme.palette.grey[700]
                    }
                  >
                    bonded
                  </Typography>
                  <Box>
                    <Typography
                      variant="h6"
                      component="span"
                      sx={{ whiteSpace: "nowrap" }}
                      color={
                        showDark
                          ? theme.palette.text.secondary
                          : theme.palette.text.primary
                      }
                    >
                      {stakeDisplay(
                        valProfile.own_stake,
                        chainInfo,
                        4,
                        true,
                        true,
                        true,
                        { ...theme.typography["h6"] },
                      )}
                    </Typography>
                  </Box>
                </Box>
                <Box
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
                    color={
                      showDark
                        ? theme.palette.grey[300]
                        : theme.palette.grey[700]
                    }
                  >
                    nominators
                  </Typography>
                  <Box>
                    <Typography
                      variant="h6"
                      component="span"
                      color={
                        showDark
                          ? theme.palette.text.secondary
                          : theme.palette.text.primary
                      }
                    >
                      {valProfile.nominators_counter}
                    </Typography>
                  </Box>
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "left",
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{ whiteSpace: "nowrap" }}
                    gutterBottom
                    color={
                      showDark
                        ? theme.palette.grey[300]
                        : theme.palette.grey[700]
                    }
                  >
                    nominators stake
                  </Typography>
                  <Box>
                    <Typography
                      variant="h6"
                      component="span"
                      color={
                        showDark
                          ? theme.palette.text.secondary
                          : theme.palette.text.primary
                      }
                    >
                      {stakeDisplay(
                        valProfile.nominators_stake,
                        chainInfo,
                        4,
                        true,
                        true,
                        true,
                        { ...theme.typography["h6"] },
                      )}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
