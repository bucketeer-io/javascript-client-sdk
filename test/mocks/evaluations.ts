import { Evaluation } from '../../src/internal/model/Evaluation'
import { UserEvaluations } from '../../src/internal/model/UserEvaluations'

export const evaluation1 = {
  id: 'test-feature-1:9:user_id_1',
  featureId: 'test-feature-1',
  featureVersion: 9,
  userId: 'user_id_1',
  variationId: 'test-feature-1-variation-A',
  variationName: 'test variation name1',
  variationValue: 'test variation value1',
  reason: {
    type: 'CLIENT',
  },
} satisfies Evaluation

export const evaluation2 = {
  id: 'test-feature-2:9:user_id_1',
  featureId: 'test-feature-2',
  featureVersion: 9,
  userId: 'user_id_1',
  variationId: 'test-feature-2-variation-A',
  variationName: 'test variation name2',
  variationValue: 'test variation value2',
  reason: {
    type: 'RULE',
  },
} satisfies Evaluation

export const evaluation3 = {
  id: 'test-feature-1:9:user_id_2',
  featureId: 'test-feature-3',
  featureVersion: 9,
  userId: 'user_id_2',
  variationId: 'test-feature-1-variation-A',
  variationName: 'test variation name2',
  variationValue: 'test variation value2',
  reason: {
    type: 'ERROR_FLAG_NOT_FOUND',
  },
} satisfies Evaluation

// The evaluation of a held-out user, as the server sends it: the reason has the
// type HOLDOUT and the ID of the holdout group.
export const holdoutEvaluation = {
  id: 'test-feature-holdout:3:user_id_1',
  featureId: 'test-feature-holdout',
  featureVersion: 3,
  userId: 'user_id_1',
  variationId: 'test-feature-holdout-variation-B',
  variationName: 'holdout variation name',
  variationValue: 'holdout variation value',
  reason: {
    type: 'HOLDOUT',
    ruleId: '',
    holdoutGroupId: 'holdout-group-id-1',
  },
} satisfies Evaluation

export const user1Evaluations = {
  id: '17388826713971171773',
  evaluations: [evaluation1, evaluation2],
  createdAt: '0',
  archivedFeatureIds: [],
  forceUpdate: false,
} satisfies UserEvaluations
