import isUndefined from 'lodash/isUndefined'
import { calculateMVR, calculateBUR, calculateMCR } from './math'

// Note: Deprecated
export const grade = (ratio) => { return  gradeByRatio(ratio) }

// Grade by the ratios available:
// - validators only (mvr and bur): 1 - (0.75 * mvr + 0.25 * bur)
// - collators only (mcr): 1 - mcr
// - validators and collators (metanodes): 1 - (0.6 * mvr + 0.15 * bur + 0.25 * mcr)
export const gradeByRatios = (mvr, bur, mcr) => {
  const hasPara = Number.isFinite(mvr) && Number.isFinite(bur)
  const hasCollation = Number.isFinite(mcr)
  if (hasPara && hasCollation) {
    return gradeByRatio(1-(mvr * 0.6 + bur * 0.15 + mcr * 0.25))
  }
  if (hasPara) {
    return gradeByRatio(1-(mvr * 0.75 + bur * 0.25))
  }
  if (hasCollation) {
    return gradeByRatio(1-mcr)
  }
  return "-"
}

// Grade of a validator object, by the para-validation (`para_summary` and `para`)
// and/or the collation (`collation_summary`) available
export const gradeByValidator = (v) => {
  const isPara = !isUndefined(v.para_summary) && !isUndefined(v.para)
  const isCollation = !!v.is_collator && !isUndefined(v.collation_summary)
  return gradeByRatios(
    isPara ? calculateMVR(v.para_summary.ev, v.para_summary.iv, v.para_summary.mv) : undefined,
    isPara ? calculateBUR(v.para.bitfields?.ba, v.para.bitfields?.bu) : undefined,
    isCollation ? calculateMCR(v.collation_summary.eb, v.collation_summary.pb) : undefined,
  )
}

// Grade of the sessions of a validator (records of the `validators` endpoint),
// where the recent sessions weigh more: the weight of a session halves every
// quarter of `numberSessions`, counted back from the latest session
export const gradeBySessions = (records = [], numberSessions = 1) => {
  const latest = Math.max(...records.map((r) => r.session))
  const halfLife = numberSessions / 4
  const mvr = { sum: 0, total: 0 }
  const bur = { sum: 0, total: 0 }
  const mcr = { sum: 0, total: 0 }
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
  })

  const ratio = (acc) => (acc.total > 0 ? acc.sum / acc.total : undefined)
  return gradeByRatios(ratio(mvr), ratio(bur), ratio(mcr))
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
