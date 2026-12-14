import isUndefined from "lodash/isUndefined";

// The range always covers whole eras: the start is moved to the first session
// of its era and the end to the last session of its era (within the sessions
// of the timeline). The range is kept as it is when the eras are not known.
export const snapRangeToEras = (range, sessions) => {
  const first = sessions.find((s) => s.six === range[0]);
  const last = sessions.find((s) => s.six === range[1]);
  if (isUndefined(first?.eix) || isUndefined(last?.eix)) {
    return range;
  }
  return [
    Math.min(...sessions.filter((s) => s.eix === first.eix).map((s) => s.six)),
    Math.max(...sessions.filter((s) => s.eix === last.eix).map((s) => s.six)),
  ];
};
