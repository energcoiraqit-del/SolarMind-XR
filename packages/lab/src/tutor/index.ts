export { answer, answerWith, gate, rankHybrid, nearTopics, nearLabel, NEAR, referralFor, HYBRID, ASKS, retrieve, intentFaq, withNet, MIN_SCORE, STRONG_SCORE, type Audience, type TutorAnswer, type NearTopic, type TutorCtx } from './retrieval';
export { answerLocal } from './local';
export { semanticSims, warmSemantic, setSemanticEngine, semanticStatus, chooseSmart, getSmart, onSmart, smartPercent, setSemanticEnv, aiLinkFlag, envSupported, modelPlan, fastEnough, type Smart, type SmartState } from './semantic';
export { serverAnswer, newTutorSession, TUTOR_URL, TIMEOUT_MS } from './server';
export { onTopic, screen, MAX_QUESTION, type GuardVerdict } from './guard';
export { passages, type Passage } from './kb';
export { normalize, prepare, tokenize, numbersIn } from './normalize';
export { toFusha } from './dialect';
export { validReply, numbersGrounded } from './validate';
