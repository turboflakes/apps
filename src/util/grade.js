import isUndefined from 'lodash/isUndefined'
import { calculateMVR, calculateBUR, calculateMCR } from './math'

// Note: Deprecated
export const grade = (ratio) => { return  gradeByRatio(ratio) }

// Collation as part of the grade, from the stats by parachain id (`collation_stats`)
// and the points shares of the backend (`selectPointsShares`):
// - mcr: the one of each chain, averaged by the shares of the chains
// - weight: shares of the chains collated, out of them plus the relay chain one
// Only the chains with expected blocks count (undefined if there are none)
export const collationScore = (collationStats = {}, pointsShares) => {
  if (isUndefined(pointsShares)) {
    return undefined
  }
  let shares = 0
  let sum = 0
  Object.entries(collationStats).forEach(([paraId, stats]) => {
    const share = pointsShares.paras[paraId] ?? 0
    const mcr = calculateMCR(stats.eb, stats.pb)
    if (share > 0 && Number.isFinite(mcr)) {
      shares += share
      sum += share * Math.max(mcr, 0)
    }
  })
  if (shares === 0) {
    return undefined
  }
  return { mcr: sum / shares, weight: shares / (pointsShares.relay + shares) }
}

// Grade by the ratios available, as calculated by the backend:
// - validators only (mvr and bur): relay = 1 - (0.75 * mvr + 0.25 * bur)
// - collators only (mcr): 1 - mcr
// - validators and collators (metanodes): relay * (1 - weight) + (1 - mcr) * weight,
//   where `mcr` and `weight` are given by `collationScore`. Without the weight
//   the grade is unknown ("-")
export const gradeByRatios = (mvr, bur, mcr, weight) => {
  const hasPara = Number.isFinite(mvr) && Number.isFinite(bur)
  const hasCollation = Number.isFinite(mcr)
  const relay = 1 - (mvr * 0.75 + bur * 0.25)
  if (hasPara && hasCollation) {
    if (!Number.isFinite(weight)) {
      return "-"
    }
    return gradeByRatio(relay * (1 - weight) + (1 - mcr) * weight)
  }
  if (hasPara) {
    return gradeByRatio(relay)
  }
  if (hasCollation) {
    return gradeByRatio(1-mcr)
  }
  return "-"
}

// Grade of a validator object, by the para-validation (`para_summary` and `para`)
// and/or the collation (`collation_stats`, or else `collation_summary`) available
export const gradeByValidator = (v, pointsShares) => {
  const isPara = !isUndefined(v.para_summary) && !isUndefined(v.para)
  const isCollation = !!v.is_collator && !isUndefined(v.collation_summary)
  const score = isCollation ? collationScore(v.collation_stats, pointsShares) : undefined
  return gradeByRatios(
    isPara ? calculateMVR(v.para_summary.ev, v.para_summary.iv, v.para_summary.mv) : undefined,
    isPara ? calculateBUR(v.para.bitfields?.ba, v.para.bitfields?.bu) : undefined,
    score?.mcr ?? (isCollation ? calculateMCR(v.collation_summary.eb, v.collation_summary.pb) : undefined),
    score?.weight,
  )
}

// Grade of the sessions of a validator (records of the `validators` endpoint),
// where the recent sessions weigh more: the weight of a session halves every
// quarter of `numberSessions`, counted back from the latest session
export const gradeBySessions = (records = [], numberSessions = 1, pointsShares) => {
  const latest = Math.max(...records.map((r) => r.session))
  const halfLife = numberSessions / 4
  const mvr = { sum: 0, total: 0 }
  const bur = { sum: 0, total: 0 }
  const mcr = { sum: 0, total: 0 }
  // missed and expected blocks by parachain id, and the collation weight of the
  // sessions with duties
  const byPara = {}
  const collationWeight = { sum: 0, total: 0 }
  const add = (acc, value, weight) => {
    if (Number.isFinite(value)) {
      acc.sum += value * weight
      acc.total += weight
    }
  }

  records.forEach((r) => {
    const weight = Math.pow(0.5, (latest - r.session) / halfLife)
    if (r.is_para && !isUndefined(r.para_summary) && !isUndefined(r.para)) {
      add(mvr, calculateMVR(r.para_summary.ev, r.para_summary.iv, r.para_summary.mv), weight)
      add(bur, calculateBUR(r.para.bitfields?.ba, r.para.bitfields?.bu), weight)
    }
    const expected = r.collation_summary?.eb
    if (expected > 0) {
      mcr.sum += (expected - r.collation_summary.pb) * weight
      mcr.total += expected * weight
    }
    const stats = Object.entries(r.collation_stats ?? {})
    stats.forEach(([paraId, { eb, pb }]) => {
      byPara[paraId] = byPara[paraId] ?? { eb: 0, pb: 0 }
      byPara[paraId].eb += (eb ?? 0) * weight
      byPara[paraId].pb += (pb ?? 0) * weight
    })
    // a collator session without the stats by chain has no known weight
    if (r.is_para || (stats.length > 0 && expected > 0)) {
      add(collationWeight, collationScore(r.collation_stats, pointsShares)?.weight ?? 0, weight)
    }
  })

  const ratio = (acc) => (acc.total > 0 ? acc.sum / acc.total : undefined)
  // by chain only when all the sessions with collation have it
  const hasStats = records.every(
    (r) => !(r.collation_summary?.eb > 0) || !isUndefined(r.collation_stats),
  )
  const score = hasStats ? collationScore(byPara, pointsShares) : undefined
  return gradeByRatios(
    ratio(mvr),
    ratio(bur),
    score?.mcr ?? ratio(mcr),
    score ? (ratio(collationWeight) ?? score.weight) : undefined,
  )
}

const gradeByRatio = (ratio) => {
  if (isUndefined(ratio) || isNaN(ratio)) {
    return "-"
  }
  let p = Math.round(ratio * 10000);
  if (p >= 9901) {
    return "A+"
  } else if (p >= 9501) {
    return "A"
  } else if (p >= 9001) {
    return "B+"
  } else if (p >= 8001) {
    return "B"
  } else if (p >= 7001) {
    return "C+"
  } else if (p >= 6001) {
    return "C"
  } else if (p >= 5001) {
    return "D+"
  } else if (p >= 4001) {
    return "D"
  } else {
    return "F"
  }
}
