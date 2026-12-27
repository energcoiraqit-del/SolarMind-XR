/**
 * @solarmind/socratic-tutor
 *
 * Deterministic Socratic tutor. It reads the physics engine's telemetry
 * snapshot and walks the trainee through an expert-authored decision tree of
 * causal questions, hints and hands-on tasks (Arabic and English). No network
 * or paid AI service is required.
 */

export const SOCRATIC_TUTOR_VERSION = '0.3.0';

export * from './types';
export {
  answer,
  currentNode,
  evaluateCondition,
  evaluateGroup,
  evaluateTask,
  getNode,
  getPath,
  hintVisible,
  masteryScore,
  progress,
  renderText,
  requestHint,
  startTutor,
  taskProgress,
  validateTree,
  type Telemetry,
} from './engine';
export { TUTOR_TREES, getTutorTree } from './trees';
