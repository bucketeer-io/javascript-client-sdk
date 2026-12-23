import { suite, test, expect, beforeEach, afterEach, assert } from 'vitest'
import {
  destroyBKTClient,
  getBKTClient,
  initializeBKTClient,
} from './module'
import { BKTConfig, defineBKTConfig } from '../src/BKTConfig'
import { BKTUser, defineBKTUser } from '../src/BKTUser'
import { FEATURE_ID_STRING, USER_ID } from './constants'
import './assertions'
import { BKTClient, BKTClientImpl } from '../src/BKTClient'
import { DefaultComponent } from '../src/internal/di/Component'
import { EvaluationStorageImpl } from '../src/internal/evaluation/EvaluationStorage'
import { evaluation1 } from '../test/mocks/evaluations'
import { fetchLike } from './environment'

suite('e2e/BKTClientTest', () => {
  let config: BKTConfig
  let user: BKTUser

  afterEach(() => {
    destroyBKTClient()
  })

  suite('get string variation using user attribute when initializing', () => {
    beforeEach(async () => {
      config = defineBKTConfig({
        apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
        apiKey: import.meta.env.VITE_BKT_API_KEY,
        featureTag: 'javascript',
        appVersion: '1.2.3',
        fetch: fetchLike,
      })

      user = defineBKTUser({
        id: USER_ID,
        customAttributes: { app_version: '0.0.1' },
      })

      await initializeBKTClient(config, user)
    })

    test('test', async () => {
      const client = getBKTClient()
      assert(client != null)
      expect(client.stringVariation(FEATURE_ID_STRING, '')).toBe('value-2')
    })
  })

  suite('evaluation update flow', () => {
    beforeEach(async () => {
      config = defineBKTConfig({
        apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
        apiKey: import.meta.env.VITE_BKT_API_KEY,
        featureTag: 'javascript',
        appVersion: '1.2.3',
        fetch: fetchLike,
      })

      user = defineBKTUser({
        id: USER_ID,
      })

      await initializeBKTClient(config, user)
    })

    test('test', async () => {
      const client = getBKTClient()

      assert(client != null)

      expect(client.stringVariation(FEATURE_ID_STRING, '')).toBe('value-1')

      await client.updateUserAttributes({ app_version: '0.0.1' })

      await client.fetchEvaluations()

      expect(client.stringVariation(FEATURE_ID_STRING, '')).toBe('value-2')

      const detail = client.evaluationDetails(FEATURE_ID_STRING)

      expect(detail).toBeEvaluation({
        id: 'feature-js-e2e-string:5:bucketeer-js-user-id-1',
        featureId: FEATURE_ID_STRING,
        featureVersion: 5,
        userId: USER_ID,
        variationId: '802f2b29-a5c5-47d1-b5ba-f457d224c7b2',
        variationName: 'variation 2',
        variationValue: 'value-2',
        reason: 'RULE',
      })
    })
  })

  suite('forceUpdate', () => {
    beforeEach(async () => {
      config = defineBKTConfig({
        apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
        apiKey: import.meta.env.VITE_BKT_API_KEY,
        featureTag: 'javascript',
        appVersion: '1.2.3',
        fetch: fetchLike,
      })

      user = defineBKTUser({
        id: USER_ID,
      })

      await initializeBKTClient(config, user)
    })

    test('userEvaluationsId is different and evaluatedAt is too old', async () => {
      const client = getBKTClient()

      assert(client != null)

      const evaluationStorage = getDefaultComponent(
        client,
      ).dataModule.evaluationStorage() as EvaluationStorageImpl

      const current = await evaluationStorage.storage.get()

      assert(current != null)

      const randomEvaluationsId = crypto
        .getRandomValues(new Uint8Array(16))
        .join('')
        .slice(0, 19)
        .toString()

      // update evaluations manually, and check if evaluation1 is deleted after fetchEvaluations
      await evaluationStorage.storage.set({
        ...current,
        evaluations: { [evaluation1.featureId]: evaluation1 },
        currentEvaluationsId: randomEvaluationsId,
        evaluatedAt: '1',
      })

      const testTarget = await evaluationStorage.storage.get()

      assert(testTarget != null)

      expect(testTarget.evaluatedAt).toBe('1')
      expect(testTarget.evaluations[evaluation1.featureId]).toStrictEqual(
        evaluation1,
      )

      await client.fetchEvaluations()

      const updated = await evaluationStorage.storage.get()

      assert(updated != null)

      expect(updated.evaluatedAt).not.toBe('1')
      expect(updated.evaluations[evaluation1.featureId]).toBeUndefined()
    })

    test('userEvaluationId is null', async () => {
      const client = getBKTClient()

      assert(client != null)

      const evaluationStorage = getDefaultComponent(
        client,
      ).dataModule.evaluationStorage() as EvaluationStorageImpl

      const current = await evaluationStorage.storage.get()

      assert(current != null)

      // update evaluations manually, and check if evaluation1 is deleted after fetchEvaluations
      await evaluationStorage.storage.set({
        ...current,
        evaluations: { [evaluation1.featureId]: evaluation1 },
        currentEvaluationsId: null,
      })

      const testTarget = await evaluationStorage.storage.get()

      assert(testTarget != null)

      expect(testTarget.currentEvaluationsId).toBeNull()
      expect(testTarget.evaluations[evaluation1.featureId]).toStrictEqual(
        evaluation1,
      )

      await client.fetchEvaluations()

      const updated = await evaluationStorage.storage.get()

      assert(updated != null)

      expect(updated.currentEvaluationsId).not.toBeNull()
      expect(updated.evaluations[evaluation1.featureId]).toBeUndefined()
    })
  })

  suite('featureTag', () => {
    beforeEach(async () => {
      config = defineBKTConfig({
        apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
        apiKey: import.meta.env.VITE_BKT_API_KEY,
        appVersion: '1.2.3',
        fetch: fetchLike,
      })

      user = defineBKTUser({
        id: USER_ID,
      })

      await initializeBKTClient(config, user)
    })

    test('initialize without featureTag should retieve all features', async () => {
      const client = getBKTClient()

      assert(client != null)

      const javascript = client.evaluationDetails('feature-js-e2e-string')
      expect(javascript).not.toBeNull()

      const javascriptEvaluationDetails = client.stringVariationDetails(
        'feature-js-e2e-string',
        '',
      )
      expect(javascriptEvaluationDetails.variationValue).not.toEqual('')

      // can retrieve evaluations for other featureTag
      const android = client.evaluationDetails('feature-android-e2e-string')
      expect(android).not.toBeNull()

      const androidEvaluationDetails = client.stringVariationDetails(
        'feature-android-e2e-string',
        '',
      )
      expect(androidEvaluationDetails.variationValue).not.toStrictEqual('')

      const golang = client.evaluationDetails('feature-go-server-e2e-1')
      expect(golang).not.toBeNull()

      const golangEvaluationDetails = client.stringVariationDetails(
        'feature-go-server-e2e-1',
        '',
      )
      expect(golangEvaluationDetails.variationValue).not.toStrictEqual('')
    })
  })

  suite('evaluation sync status', () => {
    test('a successful init gives SYNCED, also to a listener added before the await', async () => {
      config = defineBKTConfig({
        apiEndpoint: import.meta.env.VITE_BKT_API_ENDPOINT,
        apiKey: import.meta.env.VITE_BKT_API_KEY,
        featureTag: 'javascript',
        appVersion: '1.2.3',
        fetch: fetchLike,
        storageKeyPrefix: 'sync-status',
      })
      user = defineBKTUser({ id: USER_ID })

      // The client exists as soon as initializeBKTClient() starts, so the app
      // can add its listener before awaiting and hear when init succeeds.
      const initPromise = initializeBKTClient(config, user)
      const client = getBKTClient()
      assert(client != null)
      const states: string[] = []
      client.addEvaluationSyncStatusListener((status) => {
        states.push(status.state)
      })
      await initPromise

      const status = client.evaluationSyncStatus()
      expect(status.state).toBe('SYNCED')
      expect(status.lastSyncedAt).not.toBeNull()
      expect(status.lastError).toBeNull()
      expect(states).toEqual(['SYNCED'])
    })
  })
})

const getDefaultComponent = (client: BKTClient): DefaultComponent => {
  return (client as BKTClientImpl).component as DefaultComponent
}
