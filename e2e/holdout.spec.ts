import { suite, test, expect, beforeEach, afterEach, assert } from 'vitest'
import { BKTClient, BKTClientImpl } from '../src/BKTClient'
import { initializeBKTClient, getBKTClient, destroyBKTClient } from './module'
import { BKTConfig, defineBKTConfig } from '../src/BKTConfig'
import { BKTUser, defineBKTUser } from '../src/BKTUser'
import { DefaultComponent } from '../src/internal/di/Component'
import {
  FEATURE_ID_HOLDOUT,
  HOLDOUT_GROUP_ID,
  HOLDOUT_USER_ID,
} from './constants'
import { EventType } from '../src/internal/model/Event'
import { fetchLike } from './environment'

function getDefaultComponent(client: BKTClient): DefaultComponent {
  return (client as BKTClientImpl).component as DefaultComponent
}

suite('e2e/holdout', () => {
  let config: BKTConfig
  let user: BKTUser

  beforeEach(async () => {
    config = defineBKTConfig({
      apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
      apiKey: import.meta.env.VITE_BKT_API_KEY,
      featureTag: 'javascript',
      appVersion: '1.2.3',
      fetch: fetchLike,
      // Own storage, so the events of the other test files never mix with
      // the events checked here.
      storageKeyPrefix: 'holdout',
    })

    user = defineBKTUser({
      id: HOLDOUT_USER_ID,
    })

    await initializeBKTClient(config, user)
  })

  afterEach(() => {
    destroyBKTClient()
  })

  test('a held-out user gets the HOLDOUT reason, and the evaluation event keeps it with the group ID', async () => {
    const client = getBKTClient()

    assert(client != null)

    expect(
      client.stringVariationDetails(FEATURE_ID_HOLDOUT, 'default'),
    ).toStrictEqual({
      featureId: FEATURE_ID_HOLDOUT,
      featureVersion: 3,
      userId: HOLDOUT_USER_ID,
      variationId: 'e9bbdee0-1872-471d-a1c9-84f7df58b758',
      variationName: 'Variation 2',
      variationValue: 'variation-2',
      reason: 'HOLDOUT',
    })

    const component = getDefaultComponent(client)

    const evaluationEvents = (
      await component.dataModule.eventStorage().getAll()
    ).flatMap((e) => (e.type === EventType.EVALUATION ? [e.event] : []))
    expect(evaluationEvents).toHaveLength(1)
    expect(evaluationEvents[0].reason).toStrictEqual({
      type: 'HOLDOUT',
      ruleId: '',
      holdoutGroupId: HOLDOUT_GROUP_ID,
    })

    await client.flush()

    expect(await component.dataModule.eventStorage().getAll()).toHaveLength(0)
  })
})
