import { Lesson } from '../types/learning';
import { LESSONS_C1_PART_1 } from './lessonsC1Part1';
import { LESSONS_C1_PART_2 } from './lessonsC1Part2';
import { LESSONS_C1_PART_3 } from './lessonsC1Part3';
import { LESSONS_C1_PART_4 } from './lessonsC1Part4';
import { LESSONS_C2_PART_1 } from './lessonsC2Part1';
import { LESSONS_C2_PART_2 } from './lessonsC2Part2';
import { LESSONS_C2_PART_3 } from './lessonsC2Part3';

export const LESSONS_C1_REMAINING: Lesson[] = [
  ...LESSONS_C1_PART_1,
  ...LESSONS_C1_PART_2,
  ...LESSONS_C1_PART_3,
  ...LESSONS_C1_PART_4,
];

export const LESSONS_C2_REMAINING: Lesson[] = [
  ...LESSONS_C2_PART_1,
  ...LESSONS_C2_PART_2,
  ...LESSONS_C2_PART_3,
];

export const LESSONS_C1_C2_REMAINING: Lesson[] = [
  ...LESSONS_C1_REMAINING,
  ...LESSONS_C2_REMAINING,
];
