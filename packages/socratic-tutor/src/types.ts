/**
 * Data model for Socratic dialogue trees.
 *
 * Trees are plain JSON (stored in curricula/tutor/, CC BY 4.0) so engineers
 * and educators can write and translate them without touching code.
 */

export type Lang = 'ar' | 'en';

export interface LocalizedText {
  ar: string;
  en: string;
}

/** 3D lab components a node can draw attention to. */
export type FocusTarget = 'pv' | 'inverter' | 'battery' | 'generator' | 'protection' | 'loads' | 'audit';

export type ConditionOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'includes' | 'excludes';

/**
 * A comparison against the telemetry snapshot. `path` is a dotted path such
 * as "generator.currentA". Compare either with a literal `value` or with
 * another telemetry path via `valuePath`. The virtual path `faultCodes`
 * holds the list of active fault codes.
 */
export interface Condition {
  path: string;
  op: ConditionOp;
  value?: string | number | boolean;
  valuePath?: string;
}

export interface ConditionGroup {
  all?: Condition[];
  any?: Condition[];
}

export interface AnswerOption {
  id: string;
  text: LocalizedText;
  correct: boolean;
  /** Shown after choosing this option. For wrong answers it should prompt further thinking, not reveal the answer. */
  feedback: LocalizedText;
}

interface BaseNode {
  id: string;
  /** May contain telemetry placeholders such as {{generator.currentA}} or {{battery.weakestCellIndex|plus1}}. */
  prompt: LocalizedText;
  focus?: FocusTarget[];
}

export interface QuestionNode extends BaseNode {
  type: 'question';
  options: AnswerOption[];
  hint?: LocalizedText;
  next: string;
}

/** The trainee must change something in the simulator; completion is checked from live telemetry. */
export interface TaskNode extends BaseNode {
  type: 'task';
  condition: ConditionGroup;
  /** Simulated seconds the condition must hold continuously. Default 0 (any single tick). */
  holdS?: number;
  hint?: LocalizedText;
  /** Unscored tasks are "watch and observe" steps. Default true. */
  scored?: boolean;
  next: string;
}

export interface SummaryNode extends BaseNode {
  type: 'summary';
  iecRuleIds?: string[];
}

export type TutorNode = QuestionNode | TaskNode | SummaryNode;

export interface TutorTree {
  schemaVersion: 1;
  scenarioId: string;
  title: LocalizedText;
  startNodeId: string;
  nodes: TutorNode[];
}

export interface Feedback {
  nodeId: string;
  optionId: string;
  correct: boolean;
  text: LocalizedText;
}

export interface TranscriptEntry {
  nodeId: string;
  kind: 'answer' | 'hint' | 'task-complete';
  optionId?: string;
  correct?: boolean;
}

/** Serialisable tutor session state. All engine functions return a new state object. */
export interface TutorState {
  scenarioId: string;
  nodeId: string;
  finished: boolean;
  /** Wrong attempts per question node. */
  wrongAttempts: Record<string, number>;
  /** Nodes on which the trainee asked for a hint. */
  hintsUsed: string[];
  /** Points earned per completed scored node (0..1). */
  points: Record<string, number>;
  /** Simulated seconds the current task's condition has held. */
  conditionHeldS: number;
  lastFeedback: Feedback | null;
  transcript: TranscriptEntry[];
}
