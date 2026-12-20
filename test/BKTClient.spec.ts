import { delay, http, HttpResponse } from 'msw'
import { SetupServer } from 'msw/node'
import assert from 'assert'
import {
  beforeEach,
  afterEach,
  expect,
  suite,
  test,
  beforeAll,
  afterAll,
  vi,
} from 'vitest'
import {
  BKTClientImpl,
  defaultStringToTypeConverter,
  destroyBKTClient,
  getBKTClient,
  initializeBKTClientInternal,
  newDefaultBKTEvaluationDetails,
  stringToBoolConverter,
  stringToNumberConverter,
  stringToObjectConverter,
} from '../src/BKTClient'
import { BKTValue } from '../src/BKTValue'
import {
  BKTStorage,
  createBKTStorage,
  InMemoryStorage,
} from '../src/BKTStorage'
import { BKTConfig, defineBKTConfig } from '../src/BKTConfig'
import { GetEvaluationsRequest } from '../src/internal/model/request/GetEvaluationsRequest'
import { GetEvaluationsResponse } from '../src/internal/model/response/GetEvaluationsResponse'
import {
  evaluation1,
  holdoutEvaluation,
  user1Evaluations,
} from './mocks/evaluations'
import {
  setupServerAndListen,
  getDefaultComponent,
  TestPlatformModule,
  FakeClock,
} from './utils'

import { user1 } from './mocks/users'
import {
  InternalServerErrorException,
  ServiceUnavailableException,
  TimeoutException,
} from '../src/BKTExceptions'
import { Evaluation } from '../src/internal/model/Evaluation'
import {
  EvaluationEvent,
  EventType,
  RootEventType,
} from '../src/internal/model/Event'
import { Reason } from '../src/internal/model/Reason'
import { BKTEvaluation } from '../src/BKTEvaluation'
import { ErrorResponse } from '../src/internal/model/response/ErrorResponse'
import { RegisterEventsRequest } from '../src/internal/model/request/RegisterEventsRequest'
import { RegisterEventsResponse } from '../src/internal/model/response/RegisterEventsResponse'
import { DefaultComponent } from '../src/internal/di/Component'
import { DataModule } from '../src/internal/di/DataModule'
import { InteractorModule } from '../src/internal/di/InteractorModule'
import { EvaluationTask } from '../src/internal/scheduler/EvaluationTask'
import { BKTEvaluationDetails } from '../src/BKTEvaluationDetails'
import { BKTEvaluationSyncStatus } from '../src/BKTEvaluationSyncStatus'
import { requiredInternalConfig } from '../src/internal/InternalConfig'
import { SourceId } from '../src/internal/model/SourceId'
import {
  EventSourceErrorLike,
  EventSourceInstance,
  EventSourceLike,
  EventSourceLikeInit,
  MessageEventLike,
} from '../src/internal/streaming/EventSourceLike'

suite('BKTClient', () => {
  let server: SetupServer
  let config: BKTConfig
  let component: DefaultComponent
  let clock: FakeClock

  beforeAll(() => {
    server = setupServerAndListen()
  })

  beforeEach(() => {
    clock = new FakeClock()

    config = defineBKTConfig({
      apiKey: 'api_key_value',
      apiEndpoint: 'https://api.bucketeer.io',
      featureTag: 'feature_tag_value',
      appVersion: '1.2.3',
      eventsMaxQueueSize: 3,
      fetch,
    })

    component = new DefaultComponent(
      new TestPlatformModule(),
      new DataModule(user1, requiredInternalConfig(config)),
      new InteractorModule(),
    )
  })

  afterEach(() => {
    destroyBKTClient()
    server.resetHandlers()
  })

  afterAll(() => {
    server.close()
  })

  suite('initializeBKTClient', () => {
    test('first evaluation request succeeds', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      const evaluationInteractor =
        getDefaultComponent(client).evaluationInteractor()

      const evaluation = evaluationInteractor.getLatest(
        user1Evaluations.evaluations[0].featureId,
      )

      expect(evaluation).toStrictEqual(user1Evaluations.evaluations[0])
    })

    test('first evaluation request timeouts', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          async () => {
            await delay(1000)
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
      )

      await expect(async () => {
        await initializeBKTClientInternal(component, 500)
      }).rejects.toThrow(TimeoutException)

      const client = getBKTClient()

      assert(client !== null)

      const evaluationInteractor =
        getDefaultComponent(client).evaluationInteractor()

      const evaluation = evaluationInteractor.getLatest(
        user1Evaluations.evaluations[0].featureId,
      )

      expect(evaluation).toBeNull()
    })

    test('an update listener that throws is logged, and init resolves and calls the next listener', async () => {
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, () =>
          HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          }),
        ),
      )
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {})
      try {
        const listenerError = new Error('app listener failed')
        const nextListener = vi.fn()

        const initPromise = initializeBKTClientInternal(component, 1000)
        const client = getBKTClient()
        assert(client !== null)
        client.addEvaluationUpdateListener(() => {
          throw listenerError
        })
        client.addEvaluationUpdateListener(nextListener)

        await initPromise
        expect(nextListener).toHaveBeenCalledTimes(1)
        expect(consoleError).toHaveBeenCalledWith(
          'EvaluationInteractor: an update listener threw',
          listenerError,
        )
      } finally {
        consoleError.mockRestore()
      }
    })

    test('second call should immediately resolves without api request', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        // second initializeBKTClient will fail if there's a API request
        http.post(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.error()
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      await initializeBKTClientInternal(component, 1000)
    })

    test('destroyBKTClient() while evaluationInteractor().initialize() is still pending never schedules tasks (regression: React 18 StrictMode mount/unmount leak)', async () => {
      let resolveInitialize: () => void = () => {}
      const initializePromise = new Promise<void>((resolve) => {
        resolveInitialize = resolve
      })
      vi.spyOn(component.evaluationInteractor(), 'initialize').mockReturnValue(
        initializePromise,
      )
      const fetchSpy = vi.spyOn(component.evaluationInteractor(), 'fetch')

      // Don't await yet: setInstance() runs synchronously before the pending
      // initialize() await, so getBKTClient() is already populated here.
      const initPromise = initializeBKTClientInternal(component, 1000)
      const client = getBKTClient() as unknown as BKTClientImpl
      expect(client).not.toBeNull()

      // destroyBKTClient() races the pending initialize(): with the old
      // ordering this had nothing to stop yet (taskScheduler was still null)
      // and the resumed continuation would schedule tasks anyway.
      destroyBKTClient()
      expect(getBKTClient()).toBeNull()

      resolveInitialize()
      await initPromise

      expect(client.taskScheduler).toBeNull()
      expect(fetchSpy).not.toHaveBeenCalled()
      expect(client.evaluationSyncStatus().state).toBe('DESTROYED')
    })

    test('evaluationInteractor().initialize() rejecting clears the singleton so a retry actually re-initializes (regression: silent no-op on retry)', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )

      const initSpy = vi
        .spyOn(component.evaluationInteractor(), 'initialize')
        .mockRejectedValueOnce(new Error('storage corrupted'))

      await expect(
        initializeBKTClientInternal(component, 1000),
      ).rejects.toThrow('storage corrupted')
      // Without the fix, the singleton stays registered here and the retry
      // below silently no-ops via `if (getInstance()) return Promise.resolve()`.
      expect(getBKTClient()).toBeNull()

      await initializeBKTClientInternal(component, 1000)
      expect(getBKTClient()).not.toBeNull()
      expect(initSpy).toHaveBeenCalledTimes(2)
    })

    test('evaluationInteractor().initialize() rejecting after a destroy + re-init replaced the instance does not clear the new instance', async () => {
      // First attempt: initialize() left pending so it can be orphaned.
      let rejectFirstInit: (err: Error) => void = () => {}
      const firstInitPromise = new Promise<void>((_resolve, reject) => {
        rejectFirstInit = reject
      })
      vi.spyOn(component.evaluationInteractor(), 'initialize').mockReturnValue(
        firstInitPromise,
      )
      const firstInitCall = initializeBKTClientInternal(component, 1000)
      const firstClient = getBKTClient()
      assert(firstClient !== null)

      // Orphan the first attempt, then start a second one on a fresh component.
      destroyBKTClient()
      const secondComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(user1, requiredInternalConfig(config)),
        new InteractorModule(),
      )
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )
      await initializeBKTClientInternal(secondComponent, 1000)
      const secondClient = getBKTClient()
      expect(secondClient).not.toBeNull()

      // The orphaned first attempt now rejects — it must not clear the
      // second (current) client's singleton registration.
      rejectFirstInit(new Error('stale storage error'))
      await expect(firstInitCall).rejects.toThrow('stale storage error')

      expect(getBKTClient()).toBe(secondClient)
      expect(firstClient.evaluationSyncStatus().state).toBe('DESTROYED')
      expect(secondClient!.evaluationSyncStatus().state).toBe('SYNCED')
    })

    suite('evaluation storage errors keep the client working', () => {
      // Only the evaluation storage fails, so event tracking keeps working
      // and its own storage errors do not mix into these tests.
      const failingEvaluationStorage = <T,>(key: string): BKTStorage<T> =>
        key.endsWith('_bkt_evaluations')
          ? {
              get: () => Promise.reject(new Error('read failed')),
              set: () => Promise.reject(new Error('write failed')),
              clear: () => Promise.resolve(),
            }
          : createBKTStorage<T>(key)

      let failingComponent: DefaultComponent

      beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {})
        failingComponent = new DefaultComponent(
          new TestPlatformModule(),
          new DataModule(
            user1,
            requiredInternalConfig({
              ...config,
              storageFactory: failingEvaluationStorage,
            }),
          ),
          new InteractorModule(),
        )
      })

      afterEach(() => {
        vi.restoreAllMocks()
      })

      test('init resolves, the client stays registered, and the init fetch fills the cache in memory', async () => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(`${config.apiEndpoint}/get_evaluations`, () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          }),
        )

        const initPromise = initializeBKTClientInternal(failingComponent, 1000)
        const client = getBKTClient()
        assert(client !== null)
        const updateListener = vi.fn()
        client.addEvaluationUpdateListener(updateListener)

        await initPromise

        expect(getBKTClient()).toBe(client)
        expect(updateListener).toHaveBeenCalledOnce()
        expect(
          client.stringVariation(evaluation1.featureId, 'default_value'),
        ).toBe(evaluation1.variationValue)
      })

      test('init rejects only with the init fetch error, and variations return the default value', async () => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(
            `${config.apiEndpoint}/get_evaluations`,
            async () => {
              await delay(1000)
              return HttpResponse.json({
                evaluations: user1Evaluations,
                userEvaluationsId: 'user_evaluation_id_value',
              })
            },
            { once: true },
          ),
        )

        await expect(
          initializeBKTClientInternal(failingComponent, 500),
        ).rejects.toThrow(TimeoutException)

        const client = getBKTClient()
        assert(client !== null)
        expect(
          client.stringVariation(evaluation1.featureId, 'default_value'),
        ).toBe('default_value')
      })

      test('updateUserAttributes() resolves and reconnects streaming when the storage write fails', async () => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(`${config.apiEndpoint}/get_evaluations`, () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          }),
        )
        await initializeBKTClientInternal(failingComponent, 1000)
        const client = getBKTClient() as BKTClientImpl
        assert(client.taskScheduler !== null)
        const reconnectSpy = vi.spyOn(client.taskScheduler, 'reconnectStreaming')

        await client.updateUserAttributes({ key: 'value' })

        expect(reconnectSpy).toHaveBeenCalledOnce()
        expect(
          failingComponent
            .evaluationInteractor()
            .getUserAttributesState().userAttributesUpdated,
        ).toBe(true)
      })
    })
  })

  suite('getBKTClient', () => {
    test('returns null if not initialized', () => {
      expect(getBKTClient()).toBeNull()
    })
  })

  test('destroyBKtClient', async () => {
    server.use(
      http.post<
        Record<string, never>,
        GetEvaluationsRequest,
        GetEvaluationsResponse
      >(`${config.apiEndpoint}/get_evaluations`, () => {
        return HttpResponse.json({
          evaluations: user1Evaluations,
          userEvaluationsId: 'user_evaluation_id_value',
        })
      }),
    )

    await initializeBKTClientInternal(component, 1000)

    expect(getBKTClient()).not.toBeNull()

    destroyBKTClient()

    expect(getBKTClient()).toBeNull()
  })

  suite('stringVariation', () => {
    test.each([
      ['1', '', '1'],
      ['-1', '', '-1'],
      ['1.0', '', '1.0'],
      ['string', '', 'string'],
      ['true', '', 'true'],
      ['false', '', 'false'],
      ['{}', '', '{}'],
    ])(
      'value=%s, default=%s, actual=%s',
      async (value: string, defaultValue: string, actual: string) => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(`${config.apiEndpoint}/get_evaluations`, () => {
            return HttpResponse.json({
              evaluations: {
                ...user1Evaluations,
                evaluations: [buildEvaluation(value)],
              },
              userEvaluationsId: 'user_evaluation_id_value',
            })
          }),
          http.post<
            Record<string, never>,
            RegisterEventsRequest,
            RegisterEventsResponse
          >(`${config.apiEndpoint}/register_events`, () => {
            return HttpResponse.json({})
          }),
        )

        await initializeBKTClientInternal(component, 1000)

        const client = getBKTClient()

        assert(client !== null)

        expect(client.stringVariation('feature_id_value', defaultValue)).toBe(
          actual,
        )
      },
    )

    test('returns default value if feature is not found', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      expect(client.stringVariation('feature_id_value', 'default')).toBe(
        'default',
      )
    })
  })

  suite('numberVariation', () => {
    test.each([
      ['1', 0, 1],
      ['-1', 0, -1],
      ['1.0', 0, 1],
      ['1.0a', 0, 0],
      ['no int', 0, 0],
    ])(
      'value=%s, default=%s, actual=%s',
      async (value: string, defaultValue: number, actual: number) => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(
            `${config.apiEndpoint}/get_evaluations`,
            () => {
              return HttpResponse.json({
                evaluations: {
                  ...user1Evaluations,
                  evaluations: [buildEvaluation(value)],
                },
                userEvaluationsId: 'user_evaluation_id_value',
              })
            },
            { once: true },
          ),
          http.post<
            Record<string, never>,
            RegisterEventsRequest,
            RegisterEventsResponse
          >(`${config.apiEndpoint}/register_events`, () => {
            return HttpResponse.json({})
          }),
        )

        await initializeBKTClientInternal(component, 1000)

        const client = getBKTClient()

        assert(client !== null)

        expect(client.numberVariation('feature_id_value', defaultValue)).toBe(
          actual,
        )
      },
    )

    test('returns default value if feature is not found', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      expect(client.numberVariation('feature_id_value', 99)).toBe(99)
      expect(client.booleanVariation('feature_id_value', true)).toBe(true)
      expect(client.stringVariation('feature_id_value', '99')).toBe('99')
      expect(client.objectVariation('feature_id_value', 1)).toStrictEqual(1)
      expect(client.objectVariation('feature_id_value', true)).toStrictEqual(
        true,
      )
      expect(
        client.objectVariation('feature_id_value', 'default_text'),
      ).toStrictEqual('default_text')
      expect(
        client.objectVariation('feature_id_value', { k: 'v' }),
      ).toStrictEqual({ k: 'v' })
      expect(
        client.objectVariation('feature_id_value', [{ k: 'v' }]),
      ).toStrictEqual([{ k: 'v' }])
    })
  })

  suite('booleanVariation', () => {
    test.each([
      ['true', false, true],
      ['false', true, false],
      ['true', true, true],
      ['TRUE', false, true],
      ['truea', false, false],
      ['not bool', false, false],
      ['not bool', true, true],
      ['1', false, false],
      ['{}', false, false],
    ])(
      'value=%s, default=%s, actual=%s',
      async (value: string, defaultValue: boolean, actual: boolean) => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(
            `${config.apiEndpoint}/get_evaluations`,
            () => {
              return HttpResponse.json({
                evaluations: {
                  ...user1Evaluations,
                  evaluations: [buildEvaluation(value)],
                },
                userEvaluationsId: 'user_evaluation_id_value',
              })
            },
            { once: true },
          ),
          http.post<
            Record<string, never>,
            RegisterEventsRequest,
            RegisterEventsResponse
          >(`${config.apiEndpoint}/register_events`, () => {
            return HttpResponse.json({})
          }),
        )

        await initializeBKTClientInternal(component, 1000)

        const client = getBKTClient()

        assert(client !== null)

        expect(client.booleanVariation('feature_id_value', defaultValue)).toBe(
          actual,
        )
      },
    )

    // cases for defaultValue is covered in the above test
  })

  suite('objectVariation', () => {
    const JSON_VALUE = '{"key": "value"}'

    test.each([
      [JSON_VALUE, {}, JSON.parse(JSON_VALUE)],
      ['true', JSON.parse(JSON_VALUE), JSON.parse(JSON_VALUE)],
      ['true', {}, {}],
      ['not bool', {}, {}],
      ['1', {}, {}],
      ['{}', {}, {}],
      ['[{"key": "value"}]', {}, [{ key: 'value' }]],
      ['', {}, {}],
      ['', 'default', 'default'],
      [' ', 1, 1],
      ['', true, true],
      ['true', {}, {}],
      ['1', 'default', 'default'],
      ['false', 1, 1],
      ['2', true, true],
    ])(
      'value=%s, default=%s, actual=%s',
      async (value, defaultValue, actual) => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(
            `${config.apiEndpoint}/get_evaluations`,
            () => {
              return HttpResponse.json({
                evaluations: {
                  ...user1Evaluations,
                  evaluations: [buildEvaluation(value)],
                },
                userEvaluationsId: 'user_evaluation_id_value',
              })
            },
            { once: true },
          ),
          http.post<
            Record<string, never>,
            RegisterEventsRequest,
            RegisterEventsResponse
          >(`${config.apiEndpoint}/register_events`, () => {
            return HttpResponse.json({})
          }),
        )

        await initializeBKTClientInternal(component, 1000)

        const client = getBKTClient()

        assert(client !== null)

        expect(
          JSON.stringify(
            client.objectVariation('feature_id_value', defaultValue),
          ),
        ).toBe(JSON.stringify(actual))
      },
    )

    // cases for defaultValue is covered in the above test
  })

  suite('jsonVariation', () => {
    const JSON_VALUE = '{"key": "value"}'

    test.each([
      [JSON_VALUE, {}, JSON.parse(JSON_VALUE)],
      ['true', JSON.parse(JSON_VALUE), true],
      ['true', {}, true],
      ['not bool', {}, {}],
      ['1', {}, 1],
      ['{}', {}, {}],
    ])(
      'value=%s, default=%s, actual=%s',
      async (value, defaultValue, actual) => {
        server.use(
          http.post<
            Record<string, never>,
            GetEvaluationsRequest,
            GetEvaluationsResponse
          >(
            `${config.apiEndpoint}/get_evaluations`,
            () => {
              return HttpResponse.json({
                evaluations: {
                  ...user1Evaluations,
                  evaluations: [buildEvaluation(value)],
                },
                userEvaluationsId: 'user_evaluation_id_value',
              })
            },
            { once: true },
          ),
          http.post<
            Record<string, never>,
            RegisterEventsRequest,
            RegisterEventsResponse
          >(`${config.apiEndpoint}/register_events`, () => {
            return HttpResponse.json({})
          }),
        )

        await initializeBKTClientInternal(component, 1000)

        const client = getBKTClient()

        assert(client !== null)

        expect(
          JSON.stringify(
            client.jsonVariation('feature_id_value', defaultValue),
          ),
        ).toBe(JSON.stringify(actual))
      },
    )
    // cases for defaultValue is covered in the above test
  })

  test('track', async () => {
    server.use(
      http.post<
        Record<string, never>,
        GetEvaluationsRequest,
        GetEvaluationsResponse
      >(
        `${config.apiEndpoint}/get_evaluations`,
        () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        },
        { once: true },
      ),
      http.post<
        Record<string, never>,
        RegisterEventsRequest,
        RegisterEventsResponse
      >(`${config.apiEndpoint}/register_events`, () => {
        return HttpResponse.json({})
      }),
    )

    await initializeBKTClientInternal(component, 1000)

    const client = getBKTClient()

    assert(client !== null)

    await client.track('goal_id_value', 0.4)

    const storage = getDefaultComponent(client).dataModule.eventStorage()

    const lastEvent = (await storage.getAll()).at(-1)

    assert(lastEvent?.type === EventType.GOAL)

    expect(lastEvent.event.goalId).toBe('goal_id_value')
    expect(lastEvent.event.value).toBe(0.4)
  })

  test('track without await - like previous versions', async () => {
    server.use(
      http.post<
        Record<string, never>,
        GetEvaluationsRequest,
        GetEvaluationsResponse
      >(
        `${config.apiEndpoint}/get_evaluations`,
        () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        },
        { once: true },
      ),
      http.post<
        Record<string, never>,
        RegisterEventsRequest,
        RegisterEventsResponse
      >(`${config.apiEndpoint}/register_events`, () => {
        return HttpResponse.json({})
      }),
    )

    await initializeBKTClientInternal(component, 1000)

    const client = getBKTClient()

    assert(client !== null)
    await client.flush()
    // Call track without await (fire and forget) like previous SDK versions
    client.track('goal_id_value', 0.4)

    // Give some time for the async operation to complete
    await new Promise((resolve) => setTimeout(resolve, 10))

    const storage = getDefaultComponent(client).dataModule.eventStorage()

    const allEvents = await storage.getAll()

    // Check that events exist
    expect(allEvents.length).toBeGreaterThan(0)

    // Find the GOAL event among all events
    const goalEvent = allEvents.find((event) => event.type === EventType.GOAL)

    // Assert that the GOAL event exists and has correct properties
    assert(goalEvent !== undefined)
    expect(goalEvent.event.goalId).toBe('goal_id_value')
    expect(goalEvent.event.value).toBe(0.4)
  })

  test('currentUser', async () => {
    server.use(
      http.post<
        Record<string, never>,
        GetEvaluationsRequest,
        GetEvaluationsResponse
      >(
        `${config.apiEndpoint}/get_evaluations`,
        () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        },
        { once: true },
      ),
    )

    await initializeBKTClientInternal(component, 1000)

    const client = getBKTClient()

    assert(client !== null)

    expect(client.currentUser()).toStrictEqual({
      id: 'user_id_1',
      attributes: {
        age: '28',
      },
    })
  })

  test('updateUserAttributes', async () => {
    server.use(
      http.post<
        Record<string, never>,
        GetEvaluationsRequest,
        GetEvaluationsResponse
      >(
        `${config.apiEndpoint}/get_evaluations`,
        () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        },
        { once: true },
      ),
      http.post<
        Record<string, never>,
        RegisterEventsRequest,
        RegisterEventsResponse
      >(`${config.apiEndpoint}/register_events`, () => {
        return HttpResponse.json({})
      }),
    )

    await initializeBKTClientInternal(component, 1000)

    const client = getBKTClient()

    assert(client !== null)

    const userHolder = getDefaultComponent(client).userHolder()
    const storage = getDefaultComponent(client).dataModule.evaluationStorage()

    expect(userHolder.get().data).toStrictEqual({ age: '28' })
    expect(await storage.getCurrentEvaluationsId()).toBe(
      'user_evaluation_id_value',
    )

    // 1. Update user attributes
    await client.updateUserAttributes({ key: 'value' })

    expect(userHolder.get().data).toStrictEqual({ key: 'value' })
    expect(await storage.getCurrentEvaluationsId()).toBe(
      'user_evaluation_id_value',
    )
    // 2. getUserAttributesState() is a synchronous cache read, so it only
    // reflects the update once updateUserAttributes() has been awaited (as
    // above) — updateUserAttributes() itself awaits setUserAttributesUpdated()
    // internally, so callers never need to await anything beyond that.
    expect(storage.getUserAttributesState().userAttributesUpdated).toBeTruthy()
  })

  suite('fetchEvaluations', async () => {
    test('success', async () => {
      const updatedEvaluation1 = {
        ...evaluation1,
        variationValue: 'updated_evaluation_value',
      } satisfies Evaluation

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: {
                id: 'user_evaluation_id_value',
                evaluations: [evaluation1],
                createdAt: clock.currentTimeMillis().toString(),
                forceUpdate: false,
                archivedFeatureIds: [],
              },
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: {
                id: 'user_evaluation_id_value_updated',
                evaluations: [updatedEvaluation1],
                createdAt: clock.currentTimeMillis().toString(),
                forceUpdate: false,
                archivedFeatureIds: [],
              },
              userEvaluationsId: 'user_evaluation_id_value_updated',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      const detail1 = client.evaluationDetails(evaluation1.featureId)
      expect(detail1?.variationId).toBe(evaluation1.variationId)
      expect(detail1?.variationValue).toBe(evaluation1.variationValue)

      await client.fetchEvaluations()

      const detail2 = client.evaluationDetails(evaluation1.featureId)
      expect(detail2?.variationId).toBe(updatedEvaluation1.variationId)
      expect(detail2?.variationValue).toBe(updatedEvaluation1.variationValue)
    })

    test('failure', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: {
                id: 'user_evaluation_id_value',
                evaluations: [evaluation1],
                createdAt: clock.currentTimeMillis().toString(),
                forceUpdate: false,
                archivedFeatureIds: [],
              },
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<Record<string, never>, GetEvaluationsRequest, ErrorResponse>(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json(
              {
                error: {
                  code: 500,
                  message: 'Internal Server Error',
                },
              },
              { status: 500 },
            )
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      const detail1 = client.evaluationDetails(evaluation1.featureId)
      expect(detail1?.variationId).toBe(evaluation1.variationId)
      expect(detail1?.variationValue).toBe(evaluation1.variationValue)

      await expect(async () => client.fetchEvaluations()).rejects.toThrow(
        InternalServerErrorException,
      )

      // evaluation is not updated
      const detail2 = client.evaluationDetails(evaluation1.featureId)
      expect(detail2?.variationId).toBe(evaluation1.variationId)
      expect(detail2?.variationValue).toBe(evaluation1.variationValue)
    })
  })

  suite('flush', () => {
    test('success', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(
          `${config.apiEndpoint}/register_events`,
          () => {
            return HttpResponse.json({})
          },
          { once: true },
        ),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      const eventStorage = getDefaultComponent(client).dataModule.eventStorage()

      expect((await eventStorage.getAll()).length).toBe(2)

      await client.flush()

      expect((await eventStorage.getAll()).length).toBe(0)
    })

    test('failure', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<Record<string, never>, RegisterEventsRequest, ErrorResponse>(
          `${config.apiEndpoint}/register_events`,
          () => {
            return HttpResponse.json(
              {
                error: {
                  code: 500,
                  message: 'Internal Server Error',
                },
              },
              { status: 500 },
            )
          },
          { once: true },
        ),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      const eventStorage = getDefaultComponent(client).dataModule.eventStorage()

      expect((await eventStorage.getAll()).length).toBe(2)

      await expect(() => client.flush()).rejects.toThrow(
        InternalServerErrorException,
      )

      expect((await eventStorage.getAll()).length).toBe(2)
    })

    test('flushes all events across multiple batches', async () => {
      // Set up a config with a small eventsMaxQueueSize for testing
      const smallBatchConfig = defineBKTConfig({
        ...config,
        eventsMaxQueueSize: 3, // Small batch size to force multiple batches
      })

      const smallBatchComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(
          { id: user1.id, data: user1.data },
          requiredInternalConfig(smallBatchConfig),
        ),
        new InteractorModule(),
      )

      let registerEventsCallCount = 0

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, async ({ request }) => {
          registerEventsCallCount++
          const body =
            (await request.json()) as unknown as RegisterEventsRequest
          // Verify batch size doesn't exceed limit
          expect(body.events.length).toBeLessThanOrEqual(3)
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(smallBatchComponent, 1000)

      const client = getBKTClient()
      assert(client !== null)

      const eventStorage = getDefaultComponent(client).dataModule.eventStorage()

      // Initial events from initialization (2 metrics events)
      const initialEventCount = (await eventStorage.getAll()).length
      expect(initialEventCount).toBeGreaterThan(0)

      // Add more events to exceed one batch (3 events per batch)
      // Let's add 5 goal events, so total = initialEventCount + 5
      for (let i = 0; i < 5; i++) {
        // Simulate cached events
        // By prefilling the storage with goal events
        // if we use client.track(), it will automatically trigger register_events when reaching 
        // the batch size in the listener; that operation is not awaited and causes flaky tests
        await eventStorage.add({
          id: `5ea231b4-c3c7-4b9f-97a2-ee50337f51f${i}`,
          type: EventType.GOAL,
          event: {
            timestamp: 1661780821,
            goalId: 'goal2',
            userId: user1.id,
            user: user1,
            value: 0.0,
            tag: 'javascript',
            sourceId: SourceId.JAVASCRIPT,
            sdkVersion: '1.0.0',
            metadata: {
              app_version: '1.2.3',
              os_version: 'os_version_value',
              device_model: 'device_model_value',
            },
            '@type': RootEventType.GoalEvent,
          },
        })
      }

      const totalEvents = (await eventStorage.getAll()).length
      expect(totalEvents).toBeGreaterThan(3) // Ensure we have more than one batch

      // Flush should send all events in multiple batches
      await client.flush()

      // Verify all events were sent
      expect((await eventStorage.getAll()).length).toBe(0)

      // Verify multiple API calls were made (ceiling of totalEvents / 3)
      const expectedCalls = Math.ceil(totalEvents / 3)
      expect(registerEventsCallCount).toBe(expectedCalls)
    })
  })

  suite('evaluationDetails', () => {
    test('return BKTEvaluation if target evaluation exists', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      expect(
        client.evaluationDetails(evaluation1.featureId),
      ).toStrictEqual<BKTEvaluation>({
        id: evaluation1.id,
        featureId: evaluation1.featureId,
        featureVersion: evaluation1.featureVersion,
        userId: user1.id,
        reason: evaluation1.reason.type,
        variationId: evaluation1.variationId,
        variationName: evaluation1.variationName,
        variationValue: evaluation1.variationValue,
      })
    })

    test('return null if target evaluation does not exist', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: user1Evaluations,
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()

      assert(client !== null)

      expect(client.evaluationDetails('non_existent_feature_id')).toBeNull()
    })
  })

  suite('HOLDOUT reason', () => {
    test('the event keeps the HOLDOUT reason and the group ID the server returns', async () => {
      const sentRequests: RegisterEventsRequest[] = []
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: {
                ...user1Evaluations,
                evaluations: [holdoutEvaluation],
              },
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, async ({ request }) => {
          sentRequests.push(
            (await request.json()) as unknown as RegisterEventsRequest,
          )
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      expect(
        client.stringVariationDetails(holdoutEvaluation.featureId, 'default'),
      ).toStrictEqual({
        featureId: holdoutEvaluation.featureId,
        featureVersion: holdoutEvaluation.featureVersion,
        userId: holdoutEvaluation.userId,
        variationId: holdoutEvaluation.variationId,
        variationName: holdoutEvaluation.variationName,
        variationValue: holdoutEvaluation.variationValue,
        reason: 'HOLDOUT',
      } satisfies BKTEvaluationDetails<string>)

      await client.flush()

      const sentEvaluationEvents = sentRequests
        .flatMap((body) => body.events)
        .filter((e) => e.type === EventType.EVALUATION)
        .map((e) => e.event as EvaluationEvent)
      expect(sentEvaluationEvents.length).toBe(1)
      expect(sentEvaluationEvents[0].reason).toStrictEqual({
        type: 'HOLDOUT',
        ruleId: '',
        holdoutGroupId: 'holdout-group-id-1',
      } satisfies Reason)
    })

    test('evaluationDetails() returns the HOLDOUT reason the server returns', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(
          `${config.apiEndpoint}/get_evaluations`,
          () => {
            return HttpResponse.json({
              evaluations: {
                ...user1Evaluations,
                evaluations: [holdoutEvaluation],
              },
              userEvaluationsId: 'user_evaluation_id_value',
            })
          },
          { once: true },
        ),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      expect(
        client.evaluationDetails(holdoutEvaluation.featureId),
      ).toStrictEqual<BKTEvaluation>({
        id: holdoutEvaluation.id,
        featureId: holdoutEvaluation.featureId,
        featureVersion: holdoutEvaluation.featureVersion,
        userId: holdoutEvaluation.userId,
        reason: 'HOLDOUT',
        variationId: holdoutEvaluation.variationId,
        variationName: holdoutEvaluation.variationName,
        variationValue: holdoutEvaluation.variationValue,
      })
    })
  })

  suite('newDefaultBKTEvaluationDetails', () => {
    test.each([
      ['default true', true],
      ['default false', false],
    ])('value=%s, default=%s', (_value: string, defaultValue: boolean) => {
      const userId = '1'
      const featureId = 'featureId'
      const actualEvaluationDetails = newDefaultBKTEvaluationDetails(
        userId,
        featureId,
        defaultValue,
        'ERROR_FLAG_NOT_FOUND',
      )
      expect(actualEvaluationDetails).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: userId,
        variationId: '',
        variationName: '',
        variationValue: defaultValue,
        reason: 'ERROR_FLAG_NOT_FOUND',
      })
    })

    test.each([
      ['default 1', 1],
      ['default 2.0', 2.0],
    ])('value=%s, default=%s', (_value: string, defaultValue: number) => {
      const userId = '1'
      const featureId = 'featureId'
      const actualEvaluationDetails = newDefaultBKTEvaluationDetails(
        userId,
        featureId,
        defaultValue,
        'ERROR_FLAG_NOT_FOUND',
      )
      expect(actualEvaluationDetails.variationValue).toBe(defaultValue)
      expect(actualEvaluationDetails).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: userId,
        variationId: '',
        variationName: '',
        variationValue: defaultValue,
        reason: 'ERROR_FLAG_NOT_FOUND',
      })
    })

    test.each([
      ['default 1', '1'],
      ['default 2.0', '2.0'],
    ])('value=%s, default=%s', (_value: string, defaultValue: string) => {
      const userId = '1'
      const featureId = 'featureId'
      const actualEvaluationDetails = newDefaultBKTEvaluationDetails(
        userId,
        featureId,
        defaultValue,
        'ERROR_FLAG_NOT_FOUND',
      )
      expect(actualEvaluationDetails.variationValue).toBe(defaultValue)
      expect(actualEvaluationDetails).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: userId,
        variationId: '',
        variationName: '',
        variationValue: defaultValue,
        reason: 'ERROR_FLAG_NOT_FOUND',
      })
    })

    test.each([
      ['default 1', '{"key": "value"}'],
      ['default 2.0', '{}'],
    ])('value=%s, default=%s', (_value: string, defaultValueString: string) => {
      const defaultValue = JSON.parse(defaultValueString)
      const userId = '1'
      const featureId = 'featureId'
      const actualEvaluationDetails = newDefaultBKTEvaluationDetails(
        userId,
        featureId,
        defaultValue,
        'ERROR_FLAG_NOT_FOUND',
      )
      expect(JSON.stringify(actualEvaluationDetails.variationValue)).toBe(
        JSON.stringify(defaultValue),
      )
      expect(actualEvaluationDetails).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: userId,
        variationId: '',
        variationName: '',
        variationValue: defaultValue,
        reason: 'ERROR_FLAG_NOT_FOUND',
      })
    })
  })

  suite('RawValueTransformer', () => {
    test.each([
      ['default true', 'default'],
      ['default false', 'default'],
      ['', 'default'],
      [' ', 'default'],
      ['1', 'default'],
      ['12', 'default'],
      ['[]', 'default'],
    ])(
      'convertRawValueToType<string> value=%s, testValue=%s',
      (variationValue: string, _testValue: string) => {
        let result: string | null = null
        const transformer = defaultStringToTypeConverter
        result = transformer(variationValue)
        expect(result).toStrictEqual(variationValue)
      },
    )

    test.each([
      ['default true', null, true],
      ['default false', null, true],
      ['', null, true],
      [' ', null, true],
      ['1', null, true],
      ['12', null, true],
      ['1.0', null, true],
      ['12.0', null, true],
      ['true', true, true],
      ['false', false, true],
      ['[]', null, true],
      ['{}', null, true],
      ['{"key1": "value1"}', null, true],
    ])(
      'convertRawValueToType<boolean> value=%s, expected=%s, testValue=%s',
      (
        variationValue: string,
        expected: boolean | null,
        _testValue: boolean,
      ) => {
        let result: boolean | null = null
        try {
          const transformer = stringToBoolConverter
          result = transformer(variationValue)
          expect(result).toStrictEqual(expected)
        } catch {
          expect(expected).toStrictEqual(null)
        }
      },
    )

    test.each([
      ['default true', null, 1],
      ['default false', null, 1],
      ['', null, 1],
      [' ', null, 2],
      ['1', 1, 1],
      ['12', 12, 1],
      ['1.0', 1, 1],
      ['12.0', 12, 1],
      ['true', null, 1],
      ['false', null, 1],
      ['{}', null, 1],
      ['[]', null, 1],
      ['{"key1": "value1"}', null, 1],
    ])(
      'convertRawValueToType<number> value=%s, expected=%s, testValue=%s',
      (variationValue: string, expected: number | null, _testValue: number) => {
        let result: number | null = null
        try {
          const transformer = stringToNumberConverter
          result = transformer(variationValue)
          expect(result).toStrictEqual(expected)
        } catch {
          expect(expected).toStrictEqual(null)
        }
      },
    )

    test.each([
      ['default true', null, { key1: 'value1' }],
      ['default false', null, { key2: 'value1' }],
      ['', null, { key1: 'value12' }],
      [' ', null, { key1: 'value1222' }],
      ['1', null, {}],
      ['12', null, {}],
      ['1.0', null, {}],
      ['12.0', null, {}],
      [
        'true',
        null,
        { key222: 'value1', key122: 'value1333', key121: 'value13333' },
      ],
      ['false', null, {}],
      ['[]', [], { key133: 'value1' }],
      ['{}', {}, { key122: 'value1333', key121: 'value13333' }],
      [
        '{"key1": "value1"}',
        { key1: 'value1' },
        { key1: 'value1', key2: 'value1', key3: 'value1' },
      ],
      [
        JSON.stringify({ key1: 'value1', key2: 'value1', key3: 'value1' }),
        { key1: 'value1', key2: 'value1', key3: 'value1' },
        { key1: 'value1' },
      ],
    ])(
      'convertRawValueToType<object> value=%s, expected=%s, testValue=%s',
      (variationValue: string, expected: object | null, _testValue: object) => {
        let result: BKTValue | null = null
        try {
          const transformer = stringToObjectConverter
          result = transformer(variationValue)
          expect(result).toStrictEqual(expected)
        } catch {
          expect(expected).toStrictEqual(null)
        }
      },
    )
  })

  suite('BKTEvaluationDetails', () => {
    test('BKTEvaluationDetailsDefaultValue', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: {
              ...user1Evaluations,
              evaluations: [],
            },
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      const userId = 'user_id_1'
      const featureId = 'feature_id_value'
      assert(client !== null)

      expect(
        client.stringVariationDetails(featureId, 'default1'),
      ).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, 'default1', 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.numberVariationDetails(featureId, 22)).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, 22.0, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.booleanVariationDetails(featureId, true)).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, true, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.booleanVariationDetails(featureId, false)).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, false, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.objectVariationDetails(featureId, true)).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, true, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.objectVariationDetails(featureId, 1)).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, 1, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.objectVariationDetails(featureId, 'true')).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, 'true', 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(
        client.objectVariationDetails(featureId, { key: 'value22' }),
      ).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, { key: 'value22' }, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(
        client.objectVariationDetails(featureId, { key: 'value' }),
      ).not.toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, { key: 'value22' }, 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(client.objectVariationDetails(featureId, [])).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, [], 'ERROR_FLAG_NOT_FOUND'),
      )

      expect(
        client.objectVariationDetails(featureId, [{ key: 'value' }]),
      ).toStrictEqual(
        newDefaultBKTEvaluationDetails(userId, featureId, [{ key: 'value' }], 'ERROR_FLAG_NOT_FOUND'),
      )
    })

    test('stringVariationDetails', async () => {
      const featureId = 'stringVariationDetails'
      const mockStringEvaluation = buildEvaluation('default', featureId)

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: {
              ...user1Evaluations,
              evaluations: [mockStringEvaluation],
            },
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)
      expect(client.stringVariationDetails(featureId, '')).toStrictEqual({
        featureId: mockStringEvaluation.featureId,
        featureVersion: mockStringEvaluation.featureVersion,
        userId: mockStringEvaluation.userId,
        variationId: mockStringEvaluation.variationId,
        variationName: mockStringEvaluation.variationName,
        variationValue: mockStringEvaluation.variationValue,
        reason: mockStringEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<string>)

      expect(client.numberVariationDetails(featureId, 1)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: 1,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<number>)

      expect(client.booleanVariationDetails(featureId, true)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: true,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<boolean>)

      expect(
        client.objectVariationDetails(featureId, { key: 'value11' }),
      ).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: { key: 'value11' },
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<BKTValue>)
    })

    test('numVariationDetails', async () => {
      const featureId = 'numVariationDetails'
      const mockStringEvaluation = buildEvaluation('1', featureId)

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: {
              ...user1Evaluations,
              evaluations: [mockStringEvaluation],
            },
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)
      expect(client.numberVariationDetails(featureId, 2)).toStrictEqual({
        featureId: mockStringEvaluation.featureId,
        featureVersion: mockStringEvaluation.featureVersion,
        userId: mockStringEvaluation.userId,
        variationId: mockStringEvaluation.variationId,
        variationName: mockStringEvaluation.variationName,
        variationValue: 1,
        reason: mockStringEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<number>)

      expect(client.stringVariationDetails(featureId, '')).toStrictEqual({
        featureId: featureId,
        featureVersion: mockStringEvaluation.featureVersion,
        userId: mockStringEvaluation.userId,
        variationId: mockStringEvaluation.variationId,
        variationName: mockStringEvaluation.variationName,
        variationValue: '1',
        reason: mockStringEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<string>)

      expect(client.booleanVariationDetails(featureId, true)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: true,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<boolean>)

      expect(
        client.objectVariationDetails(featureId, { key: 'value11' }),
      ).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: { key: 'value11' },
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<BKTValue>)
    })

    test('booleanVariationDetails', async () => {
      const featureId = 'booleanVariationDetails'
      const mockStringEvaluation = buildEvaluation('true', featureId)

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: {
              ...user1Evaluations,
              evaluations: [mockStringEvaluation],
            },
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)
      expect(client.booleanVariationDetails(featureId, false)).toStrictEqual({
        featureId: featureId,
        featureVersion: mockStringEvaluation.featureVersion,
        userId: mockStringEvaluation.userId,
        variationId: mockStringEvaluation.variationId,
        variationName: mockStringEvaluation.variationName,
        variationValue: true,
        reason: mockStringEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<boolean>)

      expect(client.stringVariationDetails(featureId, '')).toStrictEqual({
        featureId: featureId,
        featureVersion: mockStringEvaluation.featureVersion,
        userId: mockStringEvaluation.userId,
        variationId: mockStringEvaluation.variationId,
        variationName: mockStringEvaluation.variationName,
        variationValue: 'true',
        reason: mockStringEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<string>)

      expect(client.numberVariationDetails(featureId, 1)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: 1,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<number>)

      expect(
        client.objectVariationDetails(featureId, { key: 'value11' }),
      ).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockStringEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: { key: 'value11' },
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<BKTValue>)
    })

    test('objectVariationDetails', async () => {
      const featureId = 'objectVariationDetails'
      const mockJsonObjectEvaluation = buildEvaluation(
        '{"key1": "value1"}',
        featureId,
      )

      const featureIdForJsonArray = 'objectVariationDetailsArray'
      const mockJsonArrayEvaluation = buildEvaluation(
        '[{"key1": "value1"}]',
        featureIdForJsonArray,
      )

      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: {
              ...user1Evaluations,
              evaluations: [mockJsonObjectEvaluation, mockJsonArrayEvaluation],
            },
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post<
          Record<string, never>,
          RegisterEventsRequest,
          RegisterEventsResponse
        >(`${config.apiEndpoint}/register_events`, () => {
          return HttpResponse.json({})
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      expect(
        client.objectVariationDetails(featureIdForJsonArray, {}),
      ).toStrictEqual({
        featureId: featureIdForJsonArray,
        featureVersion: mockJsonArrayEvaluation.featureVersion,
        userId: mockJsonArrayEvaluation.userId,
        variationId: mockJsonArrayEvaluation.variationId,
        variationName: mockJsonArrayEvaluation.variationName,
        variationValue: [{ key1: 'value1' }],
        reason: mockJsonArrayEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<BKTValue>)

      expect(client.objectVariationDetails(featureId, {})).toStrictEqual({
        featureId: mockJsonObjectEvaluation.featureId,
        featureVersion: mockJsonObjectEvaluation.featureVersion,
        userId: mockJsonObjectEvaluation.userId,
        variationId: mockJsonObjectEvaluation.variationId,
        variationName: mockJsonObjectEvaluation.variationName,
        variationValue: { key1: 'value1' },
        reason: mockJsonObjectEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<BKTValue>)

      expect(client.objectVariationDetails(featureId, '')).toStrictEqual({
        featureId: mockJsonObjectEvaluation.featureId,
        featureVersion: mockJsonObjectEvaluation.featureVersion,
        userId: mockJsonObjectEvaluation.userId,
        variationId: mockJsonObjectEvaluation.variationId,
        variationName: mockJsonObjectEvaluation.variationName,
        variationValue: { key1: 'value1' },
        reason: mockJsonObjectEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<BKTValue>)

      expect(client.objectVariationDetails(featureId, true)).toStrictEqual({
        featureId: mockJsonObjectEvaluation.featureId,
        featureVersion: mockJsonObjectEvaluation.featureVersion,
        userId: mockJsonObjectEvaluation.userId,
        variationId: mockJsonObjectEvaluation.variationId,
        variationName: mockJsonObjectEvaluation.variationName,
        variationValue: { key1: 'value1' },
        reason: mockJsonObjectEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<BKTValue>)

      expect(client.objectVariationDetails(featureId, 1)).toStrictEqual({
        featureId: mockJsonObjectEvaluation.featureId,
        featureVersion: mockJsonObjectEvaluation.featureVersion,
        userId: mockJsonObjectEvaluation.userId,
        variationId: mockJsonObjectEvaluation.variationId,
        variationName: mockJsonObjectEvaluation.variationName,
        variationValue: { key1: 'value1' },
        reason: mockJsonObjectEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<BKTValue>)

      expect(client.stringVariationDetails(featureId, '')).toStrictEqual({
        featureId: featureId,
        featureVersion: mockJsonObjectEvaluation.featureVersion,
        userId: mockJsonObjectEvaluation.userId,
        variationId: mockJsonObjectEvaluation.variationId,
        variationName: mockJsonObjectEvaluation.variationName,
        variationValue: '{"key1": "value1"}',
        reason: mockJsonObjectEvaluation.reason.type,
      } satisfies BKTEvaluationDetails<string>)

      expect(client.numberVariationDetails(featureId, 1)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockJsonObjectEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: 1,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<number>)

      expect(client.booleanVariationDetails(featureId, true)).toStrictEqual({
        featureId: featureId,
        featureVersion: 0,
        userId: mockJsonObjectEvaluation.userId,
        variationId: '',
        variationName: '',
        variationValue: true,
        reason: 'ERROR_WRONG_TYPE',
      } satisfies BKTEvaluationDetails<boolean>)
    })
  })

  suite('destroyBKTClient - integration', () => {
    test('should call clearPageLifecycleCleanup when destroying client', async () => {
      // Import and spy on clearPageLifecycleCleanup
      const instanceModule = await import('../src/internal/instance')
      const clearSpy = vi.spyOn(instanceModule, 'clearPageLifecycleCleanup')

      // Destroy the client
      destroyBKTClient()

      // Verify clearPageLifecycleCleanup was called
      expect(clearSpy).toHaveBeenCalledTimes(1)

      clearSpy.mockRestore()
    })

    // If destroy leaves a listener registered, a fetch that is already in
    // flight (a poll, or a manual fetchEvaluations() call) can still resolve
    // afterward and invoke it, running app code against a torn-down client.
    test('should clear evaluation update listeners when destroying client', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )

      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      client.addEvaluationUpdateListener(vi.fn())

      destroyBKTClient()

      expect(
        Object.keys(
          getDefaultComponent(client).evaluationInteractor().updateListeners,
        ),
      ).toHaveLength(0)
    })

    test('an update listener that destroys the client stops the other update listeners in the same call', async () => {
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, () =>
          HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          }),
        ),
      )
      const nextListener = vi.fn()

      const initPromise = initializeBKTClientInternal(component, 1000)
      const client = getBKTClient()
      assert(client !== null)
      client.addEvaluationUpdateListener(() => destroyBKTClient())
      client.addEvaluationUpdateListener(nextListener)
      await initPromise

      // The first listener ran and destroyed the client.
      expect(getBKTClient()).toBeNull()
      expect(nextListener).not.toHaveBeenCalled()
    })

    // A manual fetchEvaluations() call can already be waiting on the network
    // when destroy runs. If that call resolves with changed evaluations
    // afterward, the listener map has to already be empty, or this
    // still-in-flight call is the one that fires the stale listener.
    test('should not fire a listener when a manual fetchEvaluations() resolves after destroy', async () => {
      // Step 1: get a real, initialized client with a listener registered on it.
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )
      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      const listener = vi.fn()
      client.addEvaluationUpdateListener(listener)

      // Step 2: swap in a handler that stays pending until releaseResponse()
      // is called, so we can control exactly when the fetch "returns from
      // the network", after destroy has already run.
      let releaseResponse: () => void
      const responseGate = new Promise<void>((resolve) => {
        releaseResponse = resolve
      })
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, async () => {
          await responseGate
          // forceUpdate makes this response an unconditional change, so the
          // test fails without the fix instead of passing by coincidence of
          // a no-op response.
          return HttpResponse.json({
            evaluations: { ...user1Evaluations, forceUpdate: true },
            userEvaluationsId: 'user_evaluation_id_value_2',
          })
        }),
      )

      // Step 3: start the fetch but don't await it, it is now suspended on
      // responseGate, i.e. "in flight". destroyBKTClient() then runs
      // synchronously right after, before the gate is ever released, so it
      // is guaranteed to land while the fetch above is still pending.
      const fetchPromise = client.fetchEvaluations()
      destroyBKTClient()
      expect(getBKTClient()).toBeNull()

      // Step 4: only now let the response through, and let the fetch finish.
      releaseResponse!()
      await fetchPromise

      expect(listener).not.toHaveBeenCalled()
    })

    // Same race as above, but through the actual EvaluationTask the running
    // client already scheduled, instead of a manual fetchEvaluations() call.
    // This is the default, most common way the race happens in practice: a
    // background poll in flight when the app destroys the SDK.
    test('should not fire a listener when the scheduled poll resolves after destroy', async () => {
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, () => {
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )
      await initializeBKTClientInternal(component, 1000)

      const client = getBKTClient()
      assert(client !== null)

      const listener = vi.fn()
      client.addEvaluationUpdateListener(listener)

      let releaseResponse: () => void
      const responseGate = new Promise<void>((resolve) => {
        releaseResponse = resolve
      })
      server.use(
        http.post<
          Record<string, never>,
          GetEvaluationsRequest,
          GetEvaluationsResponse
        >(`${config.apiEndpoint}/get_evaluations`, async () => {
          await responseGate
          return HttpResponse.json({
            evaluations: { ...user1Evaluations, forceUpdate: true },
            userEvaluationsId: 'user_evaluation_id_value_2',
          })
        }),
      )

      // Reach the EvaluationTask the running client already created (config
      // in this suite never sets enableStreaming, so it defaults to false
      // and the scheduler's main task is an EvaluationTask), and call its
      // fetchEvaluations() directly instead of waiting on its real timer.
      // That keeps this test deterministic without needing fake timers.
      const evaluationTask = (client as BKTClientImpl).taskScheduler?.[
        'schedulers'
      ].find((s) => s instanceof EvaluationTask) as EvaluationTask | undefined
      assert(evaluationTask !== undefined)

      const fetchPromise = evaluationTask.fetchEvaluations()
      destroyBKTClient()
      expect(getBKTClient()).toBeNull()

      releaseResponse!()
      await fetchPromise

      expect(listener).not.toHaveBeenCalled()
    })
  })

  suite('the stream or the poller starts only after the first fetch ends', () => {
    class FakeEventSource implements EventSourceInstance {
      static instances: FakeEventSource[] = []
      readyState = 0
      onopen: ((ev: unknown) => void) | null = null
      onmessage: ((ev: MessageEventLike) => void) | null = null
      onerror: ((ev: EventSourceErrorLike | unknown) => void) | null = null
      constructor(
        public readonly url: string,
        public readonly init?: EventSourceLikeInit,
      ) {
        FakeEventSource.instances.push(this)
      }
      addEventListener(): void {}
      removeEventListener(): void {}
      close(): void {}
    }

    const pollingInterval = 60_000
    // Longer than every wait below, so the first fetch never times out by
    // accident while its reply is held.
    const longTimeout = 300_000
    let fetchCount = 0
    let releaseFirstReply: () => void = () => {}

    // The first get_evaluations reply waits until releaseFirstReply() and
    // answers with firstStatus. Later requests answer 200 at once.
    const holdFirstReply = (firstStatus = 200) => {
      const released = new Promise<void>((resolve) => {
        releaseFirstReply = resolve
      })
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, async () => {
          fetchCount++
          if (fetchCount === 1) {
            await released
            if (firstStatus !== 200) {
              return HttpResponse.json(
                { error: { code: firstStatus, message: 'request failed' } },
                { status: firstStatus },
              )
            }
          }
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
        http.post(`${config.apiEndpoint}/register_events`, () =>
          HttpResponse.json({ errors: {} }),
        ),
      )
    }

    const buildComponent = (override: Partial<BKTConfig> = {}) =>
      new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(
          user1,
          requiredInternalConfig(
            defineBKTConfig(
              Object.assign(
                {
                  apiKey: 'api_key_value',
                  apiEndpoint: config.apiEndpoint,
                  featureTag: 'feature_tag_value',
                  appVersion: '1.2.3',
                  enableStreaming: true,
                  eventSource: FakeEventSource as unknown as EventSourceLike,
                  pollingInterval,
                  fetch,
                },
                override,
              ),
            ),
          ),
        ),
        new InteractorModule(),
      )

    const pollingOnly = { enableStreaming: false }

    // Lets pending requests and promise callbacks run. Under fake timers it
    // runs only 0 ms timers, so it never moves the clock.
    const settle = async () => {
      for (let i = 0; i < 20; i++) {
        if (vi.isFakeTimers()) {
          await vi.advanceTimersByTimeAsync(0)
        } else {
          await new Promise((resolve) => setTimeout(resolve, 5))
        }
      }
    }

    const waitForFirstRequest = async () => {
      for (let i = 0; i < 100 && fetchCount === 0; i++) await settle()
      expect(fetchCount).toBe(1)
    }

    beforeEach(() => {
      FakeEventSource.instances = []
      fetchCount = 0
    })

    afterEach(() => {
      releaseFirstReply()
      vi.useRealTimers()
    })

    test('streaming: the first fetch reply cannot overwrite newer data from the stream\'s first put, because the stream request carries the userEvaluationsId saved by the first fetch', async () => {
      // The first reply is not held here: it answers at once.
      holdFirstReply()
      releaseFirstReply()
      await initializeBKTClientInternal(buildComponent(), longTimeout)

      const body = JSON.parse(FakeEventSource.instances[0].init?.body ?? '')
      expect(body.userEvaluationsId).toBe('user_evaluation_id_value')
    })

    test('the stream opens only after the first fetch ends', async () => {
      holdFirstReply()
      const initPromise = initializeBKTClientInternal(
        buildComponent(),
        longTimeout,
      )
      await waitForFirstRequest()

      expect(FakeEventSource.instances).toHaveLength(0)

      releaseFirstReply()
      await initPromise
    })

    test.each([
      { firstStatus: 200, initEnds: 'resolves' },
      { firstStatus: 500, initEnds: 'rejects' },
    ])(
      'polling: the first poll comes pollingInterval after the first fetch ends ($firstStatus, init $initEnds)',
      async ({ firstStatus }) => {
        vi.useFakeTimers()
        holdFirstReply(firstStatus)
        const initPromise = initializeBKTClientInternal(
          buildComponent(pollingOnly),
          longTimeout,
        ).catch(() => {})
        await waitForFirstRequest()
        await vi.advanceTimersByTimeAsync(30_000)
        releaseFirstReply()
        await settle()
        await initPromise

        await vi.advanceTimersByTimeAsync(pollingInterval - 1_000)
        await settle()
        const countJustBefore = fetchCount
        await vi.advanceTimersByTimeAsync(1_000)
        await settle()

        // No poll 1 s before pollingInterval has passed since the first fetch
        // ended, and one poll right at it.
        expect([countJustBefore, fetchCount]).toEqual([1, 2])
      },
    )

    test('a destroy during the first fetch opens no stream', async () => {
      holdFirstReply()
      const initPromise = initializeBKTClientInternal(
        buildComponent(),
        longTimeout,
      )
      await waitForFirstRequest()

      destroyBKTClient()
      releaseFirstReply()
      await initPromise
      await settle()

      expect(FakeEventSource.instances).toHaveLength(0)
    })

    test('a destroy and a new init during the first fetch: only the new client opens a stream', async () => {
      holdFirstReply()
      const firstInit = initializeBKTClientInternal(
        buildComponent(),
        longTimeout,
      )
      await waitForFirstRequest()

      destroyBKTClient()
      await initializeBKTClientInternal(buildComponent(), longTimeout)
      releaseFirstReply()
      await firstInit
      await settle()

      expect(FakeEventSource.instances).toHaveLength(1)
    })

    test('updateUserAttributes during the first fetch: the stream opens once, with the new attributes', async () => {
      holdFirstReply()
      const initPromise = initializeBKTClientInternal(
        buildComponent(),
        longTimeout,
      )
      await waitForFirstRequest()
      const client = getBKTClient()
      assert(client !== null)

      await client.updateUserAttributes({ plan: 'premium' })
      // Longer than the 200 ms wait before the stream reconnects.
      await new Promise((resolve) => setTimeout(resolve, 300))
      releaseFirstReply()
      await initPromise
      await settle()

      expect(
        FakeEventSource.instances.map(
          (es) => JSON.parse(es.init?.body ?? '').user.data,
        ),
      ).toEqual([{ plan: 'premium' }])
    })

    test('a first fetch that ends within 200 ms after updateUserAttributes(): the pending reconnect timer cannot close and reopen the stream, because the stream start clears the timer', async () => {
      holdFirstReply()
      const initPromise = initializeBKTClientInternal(
        buildComponent(),
        longTimeout,
      )
      await waitForFirstRequest()
      const client = getBKTClient()
      assert(client !== null)

      await client.updateUserAttributes({ plan: 'premium' })
      // The fetch ends inside the 200 ms wait before the stream reconnects.
      releaseFirstReply()
      await initPromise
      // Longer than that 200 ms wait.
      await new Promise((resolve) => setTimeout(resolve, 300))

      expect(
        FakeEventSource.instances.map(
          (es) => JSON.parse(es.init?.body ?? '').user.data,
        ),
      ).toEqual([{ plan: 'premium' }])
    })

    // These also passed before this change. They guard the start after a
    // failed first fetch.

    test.each([
      { firstStatus: 500, timeoutMillis: longTimeout, ends: 'a 500' },
      { firstStatus: 200, timeoutMillis: 100, ends: 'a timeout' },
    ])(
      'the stream opens after a first fetch that ends with $ends',
      async ({ firstStatus, timeoutMillis }) => {
        holdFirstReply(firstStatus)
        const initPromise = initializeBKTClientInternal(
          buildComponent(),
          timeoutMillis,
        )
        if (firstStatus !== 200) {
          await waitForFirstRequest()
          releaseFirstReply()
        }
        await expect(initPromise).rejects.toThrow()
        await settle()

        expect(FakeEventSource.instances).toHaveLength(1)
      },
    )
  })

  suite('evaluationSyncStatus', () => {
    const respondWith = (status: number) => {
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, () =>
          status === 200
            ? HttpResponse.json({
                evaluations: user1Evaluations,
                userEvaluationsId: 'user_evaluation_id_value',
              })
            : HttpResponse.json(
                { error: { code: status, message: 'request failed' } },
                { status },
              ),
        ),
      )
    }

    const initializedClient = async () => {
      respondWith(200)
      await initializeBKTClientInternal(component, 1000)
      const client = getBKTClient()
      assert(client !== null)
      return client
    }

    test('a successful init gives SYNCED', async () => {
      const client = await initializedClient()

      const status = client.evaluationSyncStatus()
      expect(status.state).toBe('SYNCED')
      expect(status.lastSyncedAt).not.toBeNull()
      expect(status.lastError).toBeNull()
    })

    // Only the first try failed: the poller reports after its retries.
    test('a 503 at init still rejects as before, keeps INITIALIZING and calls no listener', async () => {
      respondWith(503)

      const initPromise = initializeBKTClientInternal(component, 1000)
      const client = getBKTClient()
      assert(client !== null)
      const listener = vi.fn()
      client.addEvaluationSyncStatusListener(listener)
      await expect(initPromise).rejects.toThrow(ServiceUnavailableException)

      const status = client.evaluationSyncStatus()
      expect(status.state).toBe('INITIALIZING')
      expect(status.lastSyncedAt).toBeNull()
      expect(status.lastError).toBeNull()
      expect(listener).not.toHaveBeenCalled()
    })

    // A flow that used up its retries (here the polling fallback, after the
    // stream failed at start) can report a failure before the init request
    // ends. A failed init request reports nothing, so FAILING stays.
    test('a polling failure reported before a failed init request ends keeps FAILING', async () => {
      respondWith(503)

      const initPromise = initializeBKTClientInternal(component, 1000)
      const client = getBKTClient()
      assert(client !== null)
      const pollError = new InternalServerErrorException('Internal Server Error')
      component.pollingSyncReporter().reportFailure(pollError)
      await expect(initPromise).rejects.toThrow(ServiceUnavailableException)

      const status = client.evaluationSyncStatus()
      expect(status.state).toBe('FAILING')
      expect(status.lastError?.cause).toBe(pollError)
    })

    test('a failed fetchEvaluations() changes nothing and still throws as before', async () => {
      const client = await initializedClient()
      const before = client.evaluationSyncStatus()
      const listener = vi.fn()
      client.addEvaluationSyncStatusListener(listener)

      respondWith(500)
      await expect(client.fetchEvaluations()).rejects.toThrow(
        InternalServerErrorException,
      )

      expect(client.evaluationSyncStatus()).toEqual(before)
      expect(listener).not.toHaveBeenCalled()
    })

    test('a successful fetchEvaluations() after a 503 at init sets SYNCED with one listener call', async () => {
      respondWith(503)
      await expect(
        initializeBKTClientInternal(component, 1000),
      ).rejects.toThrow(ServiceUnavailableException)
      const client = getBKTClient()
      assert(client !== null)
      const listener = vi.fn()
      client.addEvaluationSyncStatusListener(listener)

      respondWith(200)
      await client.fetchEvaluations()

      expect(listener).toHaveBeenCalledTimes(1)
      expect(client.evaluationSyncStatus().state).toBe('SYNCED')
    })

    test('a removed listener is not called, and clear removes the others', async () => {
      const client = await initializedClient()
      const removed = vi.fn()
      const cleared = vi.fn()
      const id = client.addEvaluationSyncStatusListener(removed)
      client.addEvaluationSyncStatusListener(cleared)

      client.removeEvaluationSyncStatusListener(id)
      client.clearEvaluationSyncStatusListeners()
      destroyBKTClient()

      expect(removed).not.toHaveBeenCalled()
      expect(cleared).not.toHaveBeenCalled()
    })

    test('destroyBKTClient() gives the listener DESTROYED once, and a fetch that ends later calls no listener', async () => {
      const client = await initializedClient()
      const listener = vi.fn()
      client.addEvaluationSyncStatusListener(listener)

      let releaseResponse: () => void
      const responseReleased = new Promise<void>((resolve) => {
        releaseResponse = resolve
      })
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, async () => {
          await responseReleased
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value_2',
          })
        }),
      )
      const fetchResult = client.fetchEvaluations()

      destroyBKTClient()

      expect(listener).toHaveBeenCalledTimes(1)
      expect(listener.mock.calls[0][0].state).toBe('DESTROYED')

      releaseResponse!()
      await fetchResult

      expect(listener).toHaveBeenCalledTimes(1)
    })

    test('a DESTROYED listener can start a new client', async () => {
      const client = await initializedClient()
      const newComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(user1, requiredInternalConfig(config)),
        new InteractorModule(),
      )
      let newInit: Promise<void> | undefined
      client.addEvaluationSyncStatusListener((status) => {
        if (status.state === 'DESTROYED') {
          newInit = initializeBKTClientInternal(newComponent, 1000)
        }
      })

      destroyBKTClient()
      await newInit

      const current = getBKTClient()
      expect(current).not.toBeNull()
      expect(getDefaultComponent(current!)).toBe(newComponent)
    })

    test('a stream that fails while init starts the tasks calls no listener before the first fetch', async () => {
      class ThrowingEventSource {
        constructor() {
          throw new Error('bad url')
        }
      }
      let fetchCount = 0
      server.use(
        http.post(`${config.apiEndpoint}/get_evaluations`, () => {
          fetchCount++
          return HttpResponse.json({
            evaluations: user1Evaluations,
            userEvaluationsId: 'user_evaluation_id_value',
          })
        }),
      )
      const streamingConfig = defineBKTConfig({
        apiKey: 'api_key_value',
        apiEndpoint: config.apiEndpoint,
        featureTag: 'feature_tag_value',
        appVersion: '1.2.3',
        enableStreaming: true,
        eventSource: ThrowingEventSource as unknown as EventSourceLike,
        fetch,
      })
      const streamingComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(user1, requiredInternalConfig(streamingConfig)),
        new InteractorModule(),
      )

      // The app adds its listener before init finishes, and destroys the
      // client on the first error. A failed stream try is not reported, and
      // the give-up waits 10 s, so the first listener call is the SYNCED
      // after the first fetch, with no error.
      const initPromise = initializeBKTClientInternal(streamingComponent, 1000)
      const client = getBKTClient()
      assert(client !== null)
      const calls: Array<{
        status: BKTEvaluationSyncStatus
        fetchCount: number
      }> = []
      client.addEvaluationSyncStatusListener((status) => {
        calls.push({ status, fetchCount })
        if (status.lastError !== null) destroyBKTClient()
      })
      await initPromise

      expect(getBKTClient()).toBe(client)
      expect(calls[0].fetchCount).toBeGreaterThan(0)
      expect(calls[0].status.state).toBe('SYNCED')
      expect(calls.every((call) => call.status.lastError === null)).toBe(true)
    })

    test.each([
      { responseStatus: 200, initEnds: 'resolves' },
      { responseStatus: 500, initEnds: 'rejects' },
    ])(
      'destroy while the first init fetch waits for a $responseStatus response gives DESTROYED once, and init $initEnds',
      async ({ responseStatus }) => {
        let requestReceived: () => void
        const requestStarted = new Promise<void>((resolve) => {
          requestReceived = resolve
        })
        let releaseResponse: () => void
        const responseReleased = new Promise<void>((resolve) => {
          releaseResponse = resolve
        })
        server.use(
          http.post(`${config.apiEndpoint}/get_evaluations`, async () => {
            requestReceived()
            await responseReleased
            return responseStatus === 200
              ? HttpResponse.json({
                  evaluations: user1Evaluations,
                  userEvaluationsId: 'user_evaluation_id_value',
                })
              : HttpResponse.json(
                  { error: { code: 500, message: 'request failed' } },
                  { status: 500 },
                )
          }),
        )

        const initPromise = initializeBKTClientInternal(component, 1000)
        const client = getBKTClient()
        assert(client !== null)
        const states: string[] = []
        client.addEvaluationSyncStatusListener((status) =>
          states.push(status.state),
        )

        // Destroy only after the request reached the server, so init is past
        // the cache load and waits for the first fetch.
        await requestStarted
        destroyBKTClient()
        expect(states).toEqual(['DESTROYED'])

        releaseResponse!()
        // Init settles last, so the checks below see every listener call that
        // init can make.
        if (responseStatus === 200) {
          await initPromise
        } else {
          await expect(initPromise).rejects.toThrow(
            InternalServerErrorException,
          )
        }

        expect(states).toEqual(['DESTROYED'])
        const status = client.evaluationSyncStatus()
        expect(status.state).toBe('DESTROYED')
        expect(status.lastSyncedAt).toBeNull()
        expect(status.lastError).toBeNull()
      },
    )

    test('a storageFactory that throws for the evaluation storage gives DESTROYED, and the listener can start a new client', async () => {
      respondWith(200)
      const throwingComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(
          user1,
          requiredInternalConfig({
            ...config,
            storageFactory: <T>(key: string): BKTStorage<T> => {
              if (key.endsWith('_bkt_evaluations')) {
                throw new Error('storage corrupted')
              }
              return new InMemoryStorage<T>(key)
            },
          }),
        ),
        new InteractorModule(),
      )
      const newComponent = new DefaultComponent(
        new TestPlatformModule(),
        new DataModule(user1, requiredInternalConfig(config)),
        new InteractorModule(),
      )

      const initPromise = initializeBKTClientInternal(throwingComponent, 1000)
      const client = getBKTClient()
      assert(client !== null)
      const states: string[] = []
      let newInit: Promise<void> | undefined
      client.addEvaluationSyncStatusListener((status) => {
        states.push(status.state)
        if (status.state === 'DESTROYED') {
          newInit = initializeBKTClientInternal(newComponent, 1000)
        }
      })

      await expect(initPromise).rejects.toThrow('storage corrupted')
      await newInit

      expect(states).toEqual(['DESTROYED'])
      const current = getBKTClient()
      expect(current).not.toBeNull()
      expect(getDefaultComponent(current!)).toBe(newComponent)
    })

    // Rule: the init result reports only success. An init error is not
    // reported, whatever it comes from: the state stays INITIALIZING until a
    // sync succeeds, or polling fails after its retries.
    suite('an init error not from the request changes nothing', () => {
      const startInit = (initComponent: DefaultComponent) => {
        const initPromise = initializeBKTClientInternal(initComponent, 1000)
        const client = getBKTClient()
        assert(client !== null)
        return { initPromise, client }
      }

      test('an init error not related to the request cannot set FAILING, because the init result reports only success', async () => {
        respondWith(200)
        const storageError = new Error('event storage unavailable')
        const throwingConfig = defineBKTConfig({
          apiKey: 'api_key_value',
          apiEndpoint: config.apiEndpoint,
          featureTag: 'feature_tag_value',
          appVersion: '1.2.3',
          fetch,
          storageFactory: <T>(key: string): BKTStorage<T> => {
            if (key.endsWith('_bkt_events')) {
              throw storageError
            }
            return new InMemoryStorage<T>(key)
          },
        })
        const throwingComponent = new DefaultComponent(
          new TestPlatformModule(),
          new DataModule(user1, requiredInternalConfig(throwingConfig)),
          new InteractorModule(),
        )

        const { initPromise, client } = startInit(throwingComponent)
        const listener = vi.fn()
        client.addEvaluationSyncStatusListener(listener)

        // Waits for init to end. The app still gets the same error object.
        await expect(initPromise).rejects.toBe(storageError)

        const status = client.evaluationSyncStatus()
        expect(status.state).toBe('INITIALIZING')
        expect(status.lastError).toBeNull()
        expect(listener).not.toHaveBeenCalled()
      })
    })
  })
})

function buildEvaluation(
  value: string,
  featureId: string = 'feature_id_value',
): Evaluation {
  return {
    id: 'evaluation_id_value',
    featureId: featureId,
    featureVersion: 1,
    userId: user1.id,
    variationId: 'variation_id_value',
    variationName: 'variation_name_value',
    variationValue: value,
    reason: {
      type: 'DEFAULT',
    },
  }
}
