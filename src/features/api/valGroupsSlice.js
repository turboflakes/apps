import {
  createSlice,
  createEntityAdapter,
  current
} from '@reduxjs/toolkit'
import forEach from 'lodash/forEach'
import groupBy from 'lodash/groupBy'
import isUndefined from 'lodash/isUndefined'
import { calculateMVR, calculateBAR } from '../../util/math'
import { versionDisplay } from '../../util/display'
import { gradeByValidator } from '../../util/grade'
import { selectPointsShares } from './pointsSharesSlice'
import {
  matchValidatorReceived,
  matchValidatorsReceived,
  selectValidatorById,
  selectCollatorsStatsBySessionAndAddress,
  withCollationStats
} from './validatorsSlice'
import {
  selectValProfileByAddress,
} from './valProfilesSlice'


// Slice

const adapter = createEntityAdapter()

const valGroupsSlice = createSlice({
  name: 'valGroups',
  initialState: adapter.getInitialState(),
  reducers: {},
  extraReducers(builder) {
    builder
    .addMatcher(matchValidatorReceived, (state, action) => {
      if (action.payload.is_auth && action.payload.is_para) {
        const _state = current(state)
        const session = action.payload.session;
        const groupId = action.payload.para.group;
        const address = action.payload.address;
        const id = `${session}_${groupId}`;
        if (!!_state.entities[id]) {
          if (!_state.entities[id]._validatorIds.includes(`${session}_${address}`)) {
            const _validatorIds = [..._state.entities[id]._validatorIds, `${session}_${address}`]
            adapter.upsertOne(state, {
              id,
              session,
              _validatorIds
            })
          }
        } else {
          adapter.upsertOne(state, {
            id,
            session,
            _validatorIds: [`${session}_${address}`]
          })
        }
      }
    })
    .addMatcher(matchValidatorsReceived, (state, action) => {
      // Filter validators if authority and p/v
      const filtered = action.payload.data.filter(v => v.is_auth && v.is_para && !isUndefined(v.para_summary));

      // Group validators by session first
      const groupedBySession = groupBy(filtered, v => !!v.session ? v.session : action.payload.session)

      forEach(groupedBySession, (validators, session) => {

        // Group validators by groupID
        const groupedByValGroupId = groupBy(validators, v => v.para.group);

        const groups = Object.values(groupedByValGroupId).map(group =>  {
          return {
          id: `${session}_${group[0].para.group}`,
          _group_id: group[0].para.group,
          _para_id: group[0].para.pid,
          _validatorIds: group.map(v => `${session}_${v.address}`),
          _core_assignments: !isUndefined(group[0].para_summary) ? group[0].para_summary.ca : 0,
          _mvr: group.map(v => calculateMVR(v.para_summary.ev, v.para_summary.iv, v.para_summary.mv)).reduce((a, b) => a + b, 0) / group.length,
          _bar: group.map(v => calculateBAR(v.para.bitfields?.ba, v.para.bitfields?.bu)).reduce((a, b) => a + b, 0) / group.length,
          _validity_ev: group.map(v => v.para_summary.ev).reduce((a, b) => a + b, 0),
          _validity_iv: group.map(v => v.para_summary.iv).reduce((a, b) => a + b, 0),
          _validity_mv: group.map(v => v.para_summary.mv).reduce((a, b) => a + b, 0),
          _validity_votes: group.map(v => v.para_summary.ev + v.para_summary.iv + v.para_summary.mv).reduce((a, b) => a + b, 0),
          _backing_points: parseInt(group.map(v => ((v.auth.ep - v.auth.sp) - (v.auth.ab.length * 20)) ? (v.auth.ep - v.auth.sp) - (v.auth.ab.length * 20) : 0).reduce((a, b) => a + b, 0)  / group.length),
          _availability: group.map(v => v.para.bitfields.ba).reduce((a, b) => a + b, 0),
          _unavailability: group.map(v => v.para.bitfields.bu).reduce((a, b) => a + b, 0),
          ...(group.some(v => !isUndefined(v.discovery)) ? { _versions: group.map(v => versionDisplay(v.discovery?.nv)) } : {}),
        }})
        adapter.upsertMany(state, groups)
      })
    })
  }
})

export default valGroupsSlice;

// Selectors
const {
  selectById,
} = adapter.getSelectors(state => state.val_groups)

export const selectValGroupBySessionAndGroupId = (state, session, groupId) => selectById(state, `${session}_${groupId}`);

export const selectValidatorIdsBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._validatorIds) ? selectById(state, `${session}_${groupId}`)._validatorIds : []) : [];

export const selectValGroupParaIdBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._para_id) ? selectById(state, `${session}_${groupId}`)._para_id : undefined) : undefined;

export const selectValGroupMvrBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
(!isUndefined(selectById(state, `${session}_${groupId}`)._mvr) ? selectById(state, `${session}_${groupId}`)._mvr : undefined) : undefined;

export const selectValGroupBarBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
(!isUndefined(selectById(state, `${session}_${groupId}`)._bar) ? selectById(state, `${session}_${groupId}`)._bar : undefined) : undefined;

export const selectValGroupAvailabilityBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._availability) ? selectById(state, `${session}_${groupId}`)._availability : 0) : 0;

export const selectValGroupUnavailabilityBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._unavailability) ? selectById(state, `${session}_${groupId}`)._unavailability : 0) : 0;

export const selectValGroupValidityExplicitVotesBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._validity_ev) ? selectById(state, `${session}_${groupId}`)._validity_ev : 0) : 0;

export const selectValGroupValidityImplicitVotesBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._validity_iv) ? selectById(state, `${session}_${groupId}`)._validity_iv : 0) : 0;

export const selectValGroupValidityMissedVotesBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._validity_mv) ? selectById(state, `${session}_${groupId}`)._validity_mv : 0) : 0;

export const selectValGroupValidityVotesBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._validity_votes) ? selectById(state, `${session}_${groupId}`)._validity_votes : 0) : 0;

export const selectValGroupBackingPointsBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._backing_points) ? selectById(state, `${session}_${groupId}`)._backing_points : 0) : 0;

export const selectValGroupCoreAssignmentsBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._core_assignments) ? selectById(state, `${session}_${groupId}`)._core_assignments : 0) : 0;

export const selectValGroupVersionsBySessionAndGroupId = (state, session, groupId) => !isUndefined(selectById(state, `${session}_${groupId}`)) ?
  (!isUndefined(selectById(state, `${session}_${groupId}`)._versions) ? selectById(state, `${session}_${groupId}`)._versions : 0) : 0;

// calculated here, they depend on the points shares of the backend
export const selectValGroupGradesBySessionAndGroupId = (state, session, groupId) => {
  const pointsShares = selectPointsShares(state)
  const collatorsStats = selectCollatorsStatsBySessionAndAddress(state)
  return selectValidatorsBySessionAndGroupId(state, session, groupId)
    .filter(v => !isUndefined(v))
    .map(v => gradeByValidator(withCollationStats(v, collatorsStats), pointsShares))
}

export const selectValidatorsBySessionAndGroupId = (state, session, groupId) =>
  selectValidatorIdsBySessionAndGroupId(state, session, groupId).map(id => {
    const validator = selectValidatorById(state, id);
    return {
      ...validator,
      profile: selectValProfileByAddress(state, validator.address)
    }
  });
