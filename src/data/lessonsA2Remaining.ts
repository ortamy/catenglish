import { Lesson } from '../types/learning';
import { LESSONS_A2_PART_1 } from './lessonsA2Part1';
import { LESSONS_A2_PART_2 } from './lessonsA2Part2';
import { LESSONS_A2_PART_3 } from './lessonsA2Part3';
import { LESSONS_A2_PART_4 } from './lessonsA2Part4';
import { LESSONS_A2_PART_5 } from './lessonsA2Part5';
import { LESSONS_A2_PART_6 } from './lessonsA2Part6';

export const LESSONS_A2_REMAINING: Lesson[] = [
  ...LESSONS_A2_PART_1,
  ...LESSONS_A2_PART_2,
  ...LESSONS_A2_PART_3,
  ...LESSONS_A2_PART_4,
  ...LESSONS_A2_PART_5,
  ...LESSONS_A2_PART_6,
];
