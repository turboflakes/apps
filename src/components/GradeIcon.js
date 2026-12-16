import * as React from 'react';
import Tooltip from '@mui/material/Tooltip';
import {
  useGetValidatorGradeByAddressQuery,
 } from '../features/api/validatorsSlice'
import gradeAplus from '../assets/grades/grade_a_plus.webp';
import gradeA from '../assets/grades/grade_a.webp';
import gradeBplus from '../assets/grades/grade_b_plus.webp';
import gradeB from '../assets/grades/grade_b.webp';
import gradeCplus from '../assets/grades/grade_c_plus.webp';
import gradeC from '../assets/grades/grade_c.webp';
import gradeDplus from '../assets/grades/grade_d_plus.webp';
import gradeD from '../assets/grades/grade_d.webp';
import gradeF from '../assets/grades/grade_f.webp';
import emptyGrade from '../assets/grades/empty_grade.svg';

const GRADES = {
  "A+" : gradeAplus,
  "A" : gradeA,
  "B+" : gradeBplus,
  "B" : gradeB,
  "C+" : gradeCplus,
  "C" : gradeC,
  "D+" : gradeDplus,
  "D" : gradeD,
  "F" : gradeF,
  "-" : emptyGrade
}

export default function GradeIcon({address, size = 96, maxSessions, collator, current}) {

  // `current`: `{grade, title}` of the validator in a session, already calculated
  const preset = collator ?? current;

  // `collator`: `{grade, isFetching}` of a collator that is not a validator
  const {data, isFetching, isSuccess, isError} = useGetValidatorGradeByAddressQuery({address, number_last_sessions: maxSessions, avg: "weighted"}, {skip: !!preset});

  if (preset) {
    if (preset.isFetching) {
      return (
        <Tooltip title={`Grade not available.`} arrow>
          <img src={GRADES['-']} style={{ width: "auto", height: size }} alt={`Grade not available.`}/>
        </Tooltip>
      );
    }
    return (
      <Tooltip title={preset.title ?? `Collator grade for the last ${maxSessions} sessions. Recent sessions count more than older ones.`} arrow>
        <img src={GRADES[preset.grade] ?? GRADES['-']} style={{ width: "auto", height: size }} alt={`Grade: ${preset.grade}`}/>
      </Tooltip>
    );
  }

  if (isFetching || isError) {
    return (
      <Tooltip title={`Grade not available.`} arrow>
        <img src={GRADES['-']} style={{
            width: "auto",
            height: size }} alt={`Grade not available.`}/>
      </Tooltip>
    );
  }

  // calculated by the backend, the recent sessions weigh more
  const grade = isSuccess ? data.grade : '-'

  return (
    <Tooltip title={`Validator grade for the last ${maxSessions} sessions. Recent sessions count more than older ones.`} arrow>
      <img src={GRADES[grade] ?? GRADES['-']} style={{
          width: "auto",
          height: size }} alt={`Grade: ${grade}`}/>
    </Tooltip>
  );
}
