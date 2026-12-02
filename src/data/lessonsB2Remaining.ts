import { Lesson } from '../types/learning';
import { LESSONS_B2_PART_1 } from './lessonsB2Part1';
import { LESSONS_B2_PART_2 } from './lessonsB2Part2';
import { LESSONS_B2_PART_3 } from './lessonsB2Part3';
import { LESSONS_B2_PART_4 } from './lessonsB2Part4';
import { LESSONS_B2_PART_5 } from './lessonsB2Part5';
import { LESSONS_B2_PART_6 } from './lessonsB2Part6';

export const LESSONS_B2_REMAINING: Lesson[] = [
  ...LESSONS_B2_PART_1,
  ...LESSONS_B2_PART_2,
  ...LESSONS_B2_PART_3,
  ...LESSONS_B2_PART_4,
  ...LESSONS_B2_PART_5,
  ...LESSONS_B2_PART_6,
];
