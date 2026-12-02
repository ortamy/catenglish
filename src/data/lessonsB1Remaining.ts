import { Lesson } from '../types/learning';
import { LESSONS_B1_PART_1 } from './lessonsB1Part1';
import { LESSONS_B1_PART_2 } from './lessonsB1Part2';
import { LESSONS_B1_PART_3 } from './lessonsB1Part3';
import { LESSONS_B1_PART_4 } from './lessonsB1Part4';
import { LESSONS_B1_PART_5 } from './lessonsB1Part5';
import { LESSONS_B1_PART_6 } from './lessonsB1Part6';
import { LESSONS_B1_PART_7 } from './lessonsB1Part7';

export const LESSONS_B1_REMAINING: Lesson[] = [
  ...LESSONS_B1_PART_1,
  ...LESSONS_B1_PART_2,
  ...LESSONS_B1_PART_3,
  ...LESSONS_B1_PART_4,
  ...LESSONS_B1_PART_5,
  ...LESSONS_B1_PART_6,
  ...LESSONS_B1_PART_7,
];
