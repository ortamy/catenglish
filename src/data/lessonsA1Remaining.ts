import { Lesson } from '../types/learning';
import { LESSONS_A1_PART_1 } from './lessonsA1Part1';
import { LESSONS_A1_PART_2 } from './lessonsA1Part2';
import { LESSONS_A1_PART_3 } from './lessonsA1Part3';

export const LESSONS_A1_REMAINING: Lesson[] = [
  ...LESSONS_A1_PART_1,
  ...LESSONS_A1_PART_2,
  ...LESSONS_A1_PART_3,
];
