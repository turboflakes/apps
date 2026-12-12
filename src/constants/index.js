import isUndefined from "lodash/isUndefined";
import iconPolkadotSVG from "../assets/polkadot_icon.svg";
import logoPolkadotSVG from "../assets/Polkadot_Logo_Horizontal_Pink-Black.svg";
import iconKusamaSVG from "../assets/kusama_icon.svg";
import logoKusamaSVG from "../assets/KUSAMA_6.svg";
import iconWestendSVG from "../assets/westend_icon.svg";
import logoWestendSVG from "../assets/westend_icon.svg";
import iconPaseoSVG from "../assets/paseo_icon.svg";
import logoPaseoSVG from "../assets/paseo_logo_header.svg";
import { prodParasKusama } from "./productionRelayKusama";
import { prodParasPolkadot } from "./productionRelayPolkadot";
import { prodParasPaseo } from "./productionRelayPaseo";
import { prodParasWestend } from "./productionRelayWestend";
import { chainColors, nodeColors } from "./colors";
import { chainLogos, nodeLogos, namedLogos } from "../assets/logos";
import { sanitize } from "../util/sanitize";
import raidenWEBP from "../assets/raiden.webp";
import gokunWEBP from "../assets/gokun.webp";
import galenWEBP from "../assets/galen.webp";
import cocoWEBP from "../assets/coco.webp";
import momoWEBP from "../assets/momo.webp";
import totoWEBP from "../assets/toto.webp";
import dodoWEBP from "../assets/dodo.webp";
import gogoWEBP from "../assets/gogo.webp";
import jojoWEBP from "../assets/jojo.webp";
import boboWEBP from "../assets/bobo.webp";
import loloWEBP from "../assets/lolo.webp";
import fofoWEBP from "../assets/fofo.webp";

// Define Network settings
const networkSettings = {
  polkadot: {
    name: "Polkadot",
    endpoint: process.env.REACT_APP_POLKADOT_API_ENDPOINT,
    externalWSS: "wss://polkadot.rpc.turboflakes.io",
    icon: iconPolkadotSVG,
    logo: logoPolkadotSVG,
    url: "https://polkadot.network",
    ss58Format: 0,
    maxValidators: 16,
    maxHistoryEras: 32,
    coreAssignmentsTarget: 240,
    blocksPerSessionTarget: 2400,
    sessionsPerDayTarget: 6,
    sessionsPerEra: 6,
    cores: 80,
    poolIds: [process.env.REACT_APP_POLKADOT_POOL_ID_1],
    chains: prodParasPolkadot,
    validators: [
      {
        stash: "12gPFmRqnsDhc9C5DuXyXBFA23io5fSGtKTSAimQtAWgueD2",
        name: "RAIDEN",
        image: raidenWEBP,
      },
      {
        stash: "16BEvxYpyRWPaFbtwCPzSCtHVKr1soViaobKojNWBH12U5dk",
        name: "GOKUN",
        image: gokunWEBP,
      },
      {
        stash: "145QiuMq8w1vBVXfwDVFxUSchdRZ6W1tTGb1uZ45TcoUskRC",
        name: "GALEN",
        image: galenWEBP,
      },
    ],
    isDNAvailable: false,
    isTestNetwork: false,
    stepUnits: 1000,
    stepMultiplier: 10,
    isCollationAvailable: true,
    isCollationSessionRelayDefault: false,
    collationBlocksPerSlot: { ah: 12, pp: 12, bu: 4 },
    collationChainName: { ah: "Asset Hub", pp: "People", bu: "Bulletin" },
    collationChainParaId: { ah: 1000, pp: 1004, bu: 1010 },
    collationMaximumSlotsNumber: 128,
    collationOnlyMaximumSessions: 6,
  },
  kusama: {
    name: "Kusama",
    endpoint: process.env.REACT_APP_KUSAMA_API_ENDPOINT,
    externalWSS: "wss://kusama.rpc.turboflakes.io",
    icon: iconKusamaSVG,
    logo: logoKusamaSVG,
    url: "https://kusama.network",
    ss58Format: 2,
    maxValidators: 24,
    // maxHistoryEras: 16,
    maxHistoryEras: 32,
    coreAssignmentsTarget: 60,
    blocksPerSessionTarget: 600,
    sessionsPerDayTarget: 24,
    sessionsPerEra: 6,
    cores: 100,
    poolIds: [
      process.env.REACT_APP_KUSAMA_POOL_ID_1,
      process.env.REACT_APP_KUSAMA_POOL_ID_2,
    ],
    chains: prodParasKusama,
    validators: [
      {
        stash: "Fm9FrPpsUZQvRRWgQMQHqdHvGPxq3qfwEyCMi8GqNH6tbEJ",
        name: "GOGO",
        image: gogoWEBP,
      },
      {
        stash: "HS4wfui3HrAG3K7UUFsUK4PVd1GXtqRQUdT5vH18gyTe88D",
        name: "JOJO",
        image: jojoWEBP,
      },
      {
        stash: "FZsMKYHoQG1dAVhXBMyC7aYFYpASoBrrMYsAn1gJJUAueZX",
        name: "COCO",
        image: cocoWEBP,
      },
      {
        stash: "GA7j1FHWXpEU4kavowEte6LWR3NgZ8bkv4spWa9joiQF5R2",
        name: "MOMO",
        image: momoWEBP,
      },
      {
        stash: "GwJweN3Q8VjBMkd2wWLQsgMXrwmFLD6ihfS146GkmiYg5gw",
        name: "TOTO",
        image: totoWEBP,
      },
      {
        stash: "FUu6iSzpfStHnbtbzFy2gsnBLttwNgNSULSCQCgMjPfkYwF",
        name: "DODO",
        image: dodoWEBP,
      },
      {
        stash: "H2DRrJ1k3L4DyTGsCfhdo4mGNCf2fmx2X1XgePB9yqXvpvc",
        name: "BOBO",
        image: boboWEBP,
      },
      {
        stash: "G7HPomns9WnruzqbS3JH8gDfef8V1SsbrjQ7qnsckep8ct6",
        name: "LOLO",
        image: loloWEBP,
      },
      {
        stash: "HtR5DB7uwmQwU49p9XrFNKW35b2EaH8Ac7abAamyUYZyUvX",
        name: "FOFO",
        image: fofoWEBP,
      },
    ],
    isDNAvailable: false,
    isTestNetwork: false,
    stepUnits: 1,
    stepMultiplier: 50,
    isCollationAvailable: true,
    isCollationSessionRelayDefault: false,
    collationBlocksPerSlot: { ah: 12, pp: 4 },
    collationChainName: { ah: "Asset Hub", pp: "People" },
    collationChainParaId: { ah: 1000, pp: 1004 },
    collationMaximumSlotsNumber: 128,
    collationOnlyMaximumSessions: 6,
  },
  paseo: {
    name: "Paseo",
    endpoint: process.env.REACT_APP_PASEO_API_ENDPOINT,
    externalWSS: "wss://paseo.rpc.turboflakes.io",
    icon: iconPaseoSVG,
    logo: logoPaseoSVG,
    url: "https://github.com/paseo-network",
    ss58Format: 42,
    maxValidators: 24,
    // maxHistoryEras: 16,
    maxHistoryEras: 32,
    coreAssignmentsTarget: 60,
    blocksPerSessionTarget: 600,
    sessionsPerDayTarget: 24,
    sessionsPerEra: 6,
    cores: 40,
    poolIds: [],
    chains: prodParasPaseo,
    validators: [],
    isDNAvailable: false,
    isTestNetwork: true,
    stepUnits: 1000,
    stepMultiplier: 25,
    isCollationAvailable: true,
    isCollationSessionRelayDefault: false,
    collationBlocksPerSlot: { ah: 6, pp: 6 },
    collationChainName: { ah: "Asset Hub", pp: "People" },
    collationChainParaId: { ah: 1000, pp: 1004 },
    collationMaximumSlotsNumber: 128,
    collationOnlyMaximumSessions: 6,
  },
  westend: {
    name: "Westend",
    endpoint: process.env.REACT_APP_WESTEND_API_ENDPOINT,
    externalWSS: "wss://westend-rpc.polkadot.io",
    icon: iconWestendSVG,
    logo: logoWestendSVG,
    url: "https://polkadot.network",
    ss58Format: 42,
    maxValidators: 16,
    maxHistoryEras: 32,
    coreAssignmentsTarget: 60,
    blocksPerSessionTarget: 600,
    sessionsPerDayTarget: 24,
    sessionsPerEra: 6,
    cores: 20,
    poolIds: [process.env.REACT_APP_WESTEND_POOL_ID_1],
    chains: prodParasWestend,
    validators: [],
    isDNAvailable: false,
    isTestNetwork: true,
    stepUnits: 10,
    stepMultiplier: 1,
    isCollationAvailable: true,
    isCollationSessionRelayDefault: true,
    collationBlocksPerSlot: { ah: 12, pp: 12, bu: 4 },
    collationChainName: { ah: "Asset Hub", pp: "People", bu: "Bulletin" },
    collationChainParaId: { ah: 1000, pp: 1004, bu: 1010 },
    collationMaximumSlotsNumber: 128,
    collationOnlyMaximumSessions: 6,
  },
};

export const getNetworks = () => Object.keys(networkSettings);
export const getNetworkName = (network) => networkSettings[network].name;
export const getNetworkHost = (network) => networkSettings[network].endpoint;
// Useful to open https://polkadot.js.org/apps/ with the right network
export const getNetworkExternalWSS = (network) =>
  networkSettings[network].externalWSS;
export const getNetworkIcon = (network) => networkSettings[network].icon;
export const getNetworkLogo = (network) => networkSettings[network].logo;
export const getNetworkURL = (network) => networkSettings[network].url;
export const getTotalCores = (network) => networkSettings[network].cores;
export const getNetworkSS58Format = (network) =>
  networkSettings[network].ss58Format;
export const getMaxValidators = (network) =>
  networkSettings[network].maxValidators;
export const getMaxHistoryEras = (network) =>
  networkSettings[network].maxHistoryEras;
export const getMaxHistorySessions = (network) =>
  networkSettings[network].maxHistoryEras * 6;
export const getCoreAssignmentsTarget = (network) =>
  networkSettings[network].coreAssignmentsTarget;
export const getBlocksPerSessionTarget = (network) =>
  networkSettings[network].blocksPerSessionTarget;
export const getSessionsPerDayTarget = (network) =>
  networkSettings[network].sessionsPerDayTarget;
export const getNetworkPoolId = (network, index) =>
  networkSettings[network].poolIds[index];
// Useful to present TurboFlakes validators
export const getTurboValidators = (network) =>
  networkSettings[network].validators;
// Useful for the leaderboard tabs selection
export const getNetworkIndex = (network) =>
  Object.keys(networkSettings).findIndex((n) => n === network);
export const getNetworkKey = (index) => Object.keys(networkSettings)[index];
export const isNetworkSupported = (network) =>
  Object.keys(networkSettings).includes(network);
// Useful for parachains
export const isChainSupported = (network, paraId) =>
  networkSettings[network].chains
    .map((chain) => chain.paraId)
    .includes(Number(paraId));
export const getChainName = (network, paraId) =>
  networkSettings[network].chains.find(
    (chain) => chain.paraId === Number(paraId),
  ).text;
export const getChainInfo = (network, paraId) =>
  networkSettings[network].chains.find(
    (chain) => chain.paraId === Number(paraId),
  ).info;
export const getChainNameShort = (network, paraId, length = 10) => {
  const name = networkSettings[network].chains.find(
    (chain) => chain.paraId === Number(paraId),
  ).text;
  return name.length > length
    ? `${name.split(" ")[0].substring(0, length)}..`
    : `${name}`;
};

export const getChainColor = (network, paraId) => {
  const color = nodeColors[sanitize(getChainName(network, paraId))];
  return color ? color : chainColors[sanitize(getChainName(network, paraId))];
};

export const getChainLogo = (network, paraId) => {
  if (!isChainSupported(network, paraId)) {
    return namedLogos.empty;
  }
  const namedLogo = namedLogos[getChainInfo(network, paraId)];
  if (isUndefined(namedLogo)) {
    const nodeLogo = nodeLogos[sanitize(getChainInfo(network, paraId))];
    if (isUndefined(nodeLogo)) {
      const chainLogo = chainLogos[sanitize(getChainName(network, paraId))];
      if (isUndefined(chainLogo)) {
        return namedLogos.empty;
      }
      return chainLogo;
    }
    return nodeLogo;
  }
  return namedLogo;
};

export const isDNAvailable = (network) =>
  networkSettings[network].isDNAvailable;

export const isCollationAvailable = (network) =>
  networkSettings[network].isCollationAvailable;

export const isCollationSessionRelayDefault = (network) =>
  networkSettings[network].isCollationSessionRelayDefault;

export const getCollationChainKeys = (network) =>
  isCollationAvailable(network)
    ? Object.keys(networkSettings[network].collationChainName ?? {})
    : [];

export const isCollationChainAvailable = (network, chainKey) =>
  getCollationChainKeys(network).includes(chainKey);

export const getCollationMaximumSlotsNumber = (network) =>
  networkSettings[network].collationMaximumSlotsNumber;

export const getCollationOnlyMaximumSessions = (network) =>
  networkSettings[network].collationOnlyMaximumSessions;

export const getCollationBlocksPerSlot = (network, chainKey) =>
  networkSettings[network].collationBlocksPerSlot?.[chainKey];

export const getCollationChainName = (network, chainKey) =>
  networkSettings[network].collationChainName?.[chainKey];

export const getCollationChainNameByParaId = (network, paraId) => {
  const chainKey = Object.entries(
    networkSettings[network].collationChainParaId ?? {},
  ).find(([, id]) => id === Number(paraId))?.[0];
  return chainKey ? getCollationChainName(network, chainKey) : undefined;
};

export const getSessionsPerEra = (network) =>
  networkSettings[network]?.sessionsPerEra;

export const isTestNetwork = (network) =>
  networkSettings[network].isTestNetwork;

export const getStepUnits = (network) => networkSettings[network].stepUnits;
export const getStepMultiplier = (network) =>
  networkSettings[network].stepMultiplier;

// Used in all NOMI traits
export const DECIMALS = 10000000;
