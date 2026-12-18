import { BKTEvaluation } from './BKTEvaluation'
import { BKTUser } from './BKTUser'
import { Component } from './internal/di/Component'
import {
  clearInstance,
  getInstance,
  setInstance,
  clearPageLifecycleCleanup,
} from './internal/instance'
import { ApiId } from './internal/model/MetricsEventData'
import { TaskScheduler } from './internal/scheduler/TaskScheduler'
import { toBKTUser } from './internal/UserHolder'
import { BKTValue } from './BKTValue'
import { BKTEvaluationDetails } from './BKTEvaluationDetails'
import {
  BKTEvaluationSyncStatus,
  BKTEvaluationSyncStatusListener,
} from './BKTEvaluationSyncStatus'
import {
  asIllegalStateException,
  isBKTException,
} from './internal/utils/exceptions'

export interface BKTClient {
  booleanVariation: (featureId: string, defaultValue: boolean) => boolean

  booleanVariationDetails: (
    featureId: string,
    defaultValue: boolean,
  ) => BKTEvaluationDetails<boolean>

  stringVariation: (featureId: string, defaultValue: string) => string

  stringVariationDetails: (
    featureId: string,
    defaultValue: string,
  ) => BKTEvaluationDetails<string>

  numberVariation: (featureId: string, defaultValue: number) => number

  numberVariationDetails: (
    featureId: string,
    defaultValue: number,
  ) => BKTEvaluationDetails<number>

  objectVariation: (featureId: string, defaultValue: BKTValue) => BKTValue

  /**
   * Retrieves the evaluation details for a given feature based on its ID.
   *
   * @param featureId - The unique identifier for the feature.
   * @param defaultValue - The default value to return if no result is found. This value should be of type `BKTValue`.
   *
   * @returns An object of type `BKTEvaluationDetail<BKTValue>` containing the evaluation details.
   *
   * Note: The returned value will be either a BKTJsonObject or a BKTJsonArray. If no result is found, it will return the provided `defaultValue`, which can be of any type within `BKTValue`.
   */
  objectVariationDetails: (
    featureId: string,
    defaultValue: BKTValue,
  ) => BKTEvaluationDetails<BKTValue>

  /**
   * @deprecated use objectVariation(featureId: string, defaultValue: BKTValue) instead.
   */
  jsonVariation: <T>(featureId: string, defaultValue: T) => T

  track: (goalId: string, value: number) => Promise<void>
  currentUser: () => BKTUser
  updateUserAttributes: (attributes: Record<string, string>) => Promise<void>
  fetchEvaluations: (timeoutMillis?: number) => Promise<void>
  flush: () => Promise<void>
  /**
   * @deprecated use stringVariationDetails(featureId: string, defaultValue: string) instead.
   */
  evaluationDetails: (featureId: string) => BKTEvaluation | null

  addEvaluationUpdateListener: (listener: () => void) => string
  removeEvaluationUpdateListener: (listenerId: string) => void
  clearEvaluationUpdateListeners: () => void

  /**
   * Returns whether syncing flag values with the server works right now.
   */
  evaluationSyncStatus: () => BKTEvaluationSyncStatus
  /**
   * Adds a listener that is called on every state change, and on every reported
   * error even if the state stays `FAILING`. To be told when flag values change,
   * use `addEvaluationUpdateListener` instead.
   *
   * @returns The listener id, for `removeEvaluationSyncStatusListener`.
   */
  addEvaluationSyncStatusListener: (
    listener: BKTEvaluationSyncStatusListener,
  ) => string
  /**
   * Removes the listener with the id that `addEvaluationSyncStatusListener` returned.
   */
  removeEvaluationSyncStatusListener: (listenerId: string) => void
  /**
   * Removes every listener added with `addEvaluationSyncStatusListener`.
   */
  clearEvaluationSyncStatusListeners: () => void
}

export class BKTClientImpl implements BKTClient {
  taskScheduler: TaskScheduler | null = null

  constructor(public component: Component) {}

  /**
   * First init phase: load the evaluation cache. Storage read and save
   * errors do not reject it (EvaluationStorage logs them and keeps the cache
   * in memory); any other rejection is fatal, see
   * initializeBKTClientInternal(). This MUST resolve before
   * scheduleAndFetch() and enableEvaluationTask() run. enableEvaluationTask()
   * starts StreamingTask (when enableStreaming), whose start() synchronously
   * opens the first connection and reads the evaluation cache via
   * EvaluationStorage.getCurrentEvaluationsCondition() — which throws if the
   * cache isn't loaded yet, same contract as getCurrentEvaluationsId() /
   * getEvaluatedAt(). Scheduling before this resolves reintroduces a
   * synchronous crash on every app startup with enableStreaming: true.
   * (Polling's EvaluationTask never had this constraint: EvaluationTask.start()
   * only arms a timer, its real first cache read is the explicit
   * fetchEvaluations() call in scheduleAndFetch(), already sequenced after
   * this.) initializeBKTClientInternal() owns that ordering — it awaits
   * initializeCache() before calling scheduleAndFetch(), and calls
   * enableEvaluationTask() only after the first fetch ends.
   */
  async initializeCache(): Promise<void> {
    await this.component.evaluationInteractor().initialize()
  }

  /**
   * Normal init phase: start the background tasks except the evaluation task
   * (the stream or the poller), then run the first fetch. The evaluation task
   * starts after the first fetch ends: see enableEvaluationTask().
   * Only call after initializeCache() has resolved (see its ordering note).
   * A first-fetch timeout rejecting here is normal and must NOT tear the
   * singleton down — that is why initializeBKTClientInternal() only clears the
   * singleton on an initializeCache() failure, never on this.
   */
  scheduleAndFetch(timeoutMillis: number): Promise<void> {
    this.scheduleTasks()
    // App code can run while the tasks start: a custom storageFactory, called
    // through EventTask.start() when the event storage does not exist yet. It
    // may have destroyed the client (resetTasks() then set taskScheduler to
    // null). Skip the first fetch for a destroyed client.
    if (!this.taskScheduler) return Promise.resolve()
    return this.fetchEvaluations(timeoutMillis)
  }

  /**
   * Starts the stream or the poller. initializeBKTClientInternal() calls it
   * once the first fetch has ended, success or failure, so neither runs at
   * the same time as that fetch (same order as the iOS SDK; the Android SDK
   * does the same for the stream).
   */
  enableEvaluationTask(): void {
    this.taskScheduler?.enableEvaluationTask()
  }

  booleanVariation(featureId: string, defaultValue: boolean): boolean {
    return this.booleanVariationDetails(featureId, defaultValue).variationValue
  }

  booleanVariationDetails(
    featureId: string,
    defaultValue: boolean,
  ): BKTEvaluationDetails<boolean> {
    return this.getVariationDetails(
      featureId,
      defaultValue,
      stringToBoolConverter,
    )
  }

  numberVariation(featureId: string, defaultValue: number): number {
    return this.numberVariationDetails(featureId, defaultValue).variationValue
  }

  numberVariationDetails(
    featureId: string,
    defaultValue: number,
  ): BKTEvaluationDetails<number> {
    return this.getVariationDetails(
      featureId,
      defaultValue,
      stringToNumberConverter,
    )
  }

  stringVariation(featureId: string, defaultValue: string): string {
    return this.stringVariationDetails(featureId, defaultValue).variationValue
  }

  stringVariationDetails(
    featureId: string,
    defaultValue: string,
  ): BKTEvaluationDetails<string> {
    return this.getVariationDetails(
      featureId,
      defaultValue,
      defaultStringToTypeConverter,
    )
  }

  objectVariation(featureId: string, defaultValue: BKTValue): BKTValue {
    const value = this.objectVariationDetails(
      featureId,
      defaultValue,
    ).variationValue
    return value
  }

  objectVariationDetails(
    featureId: string,
    defaultValue: BKTValue,
  ): BKTEvaluationDetails<BKTValue> {
    return this.getVariationDetails(
      featureId,
      defaultValue,
      stringToObjectConverter,
    )
  }

  jsonVariation<T>(featureId: string, defaultValue: T): T {
    const value = this.getVariationValue(featureId)
    if (value === null) {
      return defaultValue
    }
    try {
      return JSON.parse(value)
    } catch {
      return defaultValue
    }
  }

  track(goalId: string, value = 0.0): Promise<void> {
    return this.component
      .eventInteractor()
      .trackGoalEvent(
        this.component.config().featureTag,
        this.component.userHolder().get(),
        goalId,
        value,
      )
  }

  currentUser(): BKTUser {
    return toBKTUser(this.component.userHolder().get())
  }

  async updateUserAttributes(
    attributes: Record<string, string>,
  ): Promise<void> {
    this.component.userHolder().updateAttributes((_prev) => ({ ...attributes }))
    await this.component.evaluationInteractor().setUserAttributesUpdated()
    this.taskScheduler?.reconnectStreaming()
  }

  // Init and a manual fetch. Only the success changes the sync status: a
  // failure here is one try, and the poller reports after its retries.
  async fetchEvaluations(timeoutMillis?: number): Promise<void> {
    await BKTClientImpl.fetchEvaluationsInternal(this.component, timeoutMillis)
    this.component.pollingSyncReporter().reportSuccess()
  }

  async flush(): Promise<void> {
    // Keep flushing until all events are sent
    while (true) {
      const result = await this.component.eventInteractor().sendEvents(true)
      if (result.type === 'failure') {
        throw result.error
      }
      // If no events were sent (storage is empty), we're done
      if (!result.sent) {
        break
      }
      // Continue to next batch if there are more events
    }
  }

  evaluationDetails(featureId: string): BKTEvaluation | null {
    const raw = this.component.evaluationInteractor().getLatest(featureId)

    if (raw) {
      return {
        id: raw.id,
        featureId: raw.featureId,
        featureVersion: raw.featureVersion,
        userId: raw.userId,
        variationId: raw.variationId,
        variationName: raw.variationName,
        variationValue: raw.variationValue,
        reason: raw.reason.type,
      } satisfies BKTEvaluation
    }

    return null
  }

  addEvaluationUpdateListener(listener: () => void): string {
    return this.component.evaluationInteractor().addUpdateListener(listener)
  }

  removeEvaluationUpdateListener(listenerId: string) {
    this.component.evaluationInteractor().removeUpdateListener(listenerId)
  }

  clearEvaluationUpdateListeners() {
    this.component.evaluationInteractor().clearUpdateListeners()
  }

  evaluationSyncStatus(): BKTEvaluationSyncStatus {
    return this.component.evaluationSyncStatusTracker().getStatus()
  }

  addEvaluationSyncStatusListener(
    listener: BKTEvaluationSyncStatusListener,
  ): string {
    return this.component.evaluationSyncStatusTracker().addListener(listener)
  }

  removeEvaluationSyncStatusListener(listenerId: string) {
    this.component.evaluationSyncStatusTracker().removeListener(listenerId)
  }

  clearEvaluationSyncStatusListeners() {
    this.component.evaluationSyncStatusTracker().clearListeners()
  }

  /**
   * Sends DESTROYED to the sync status listeners once, then removes them.
   * Only destroyBKTClient() calls this.
   */
  markSyncStatusDestroyed() {
    this.component.evaluationSyncStatusTracker().markDestroyed()
  }

  private getVariationDetails<T extends BKTValue>(
    featureId: string,
    defaultValue: T,
    typeConverter: StringToTypeConverter<T>,
  ): BKTEvaluationDetails<T> {
    const raw = this.component.evaluationInteractor().getLatest(featureId)
    const user = this.component.userHolder().get()
    const featureTag = this.component.config().featureTag

    const variationValue = raw?.variationValue

    // Handle conversion based on the type of T
    let result: T | null = null

    if (variationValue !== undefined && variationValue !== null) {
      try {
        result = typeConverter(variationValue)
      } catch {
        result = null
      }
    }

    if (raw !== null && result !== null) {
      this.component
        .eventInteractor()
        .trackEvaluationEvent(featureTag, user, raw)
      return {
        featureId: raw.featureId,
        featureVersion: raw.featureVersion,
        userId: raw.userId,
        variationId: raw.variationId,
        variationName: raw.variationName,
        variationValue: result,
        reason: raw.reason.type,
      } satisfies BKTEvaluationDetails<T>
    } else if (raw === null) {
      // Flag not found in storage
      this.component
        .eventInteractor()
        .trackDefaultEvaluationEvent(featureTag, user, featureId, 'ERROR_FLAG_NOT_FOUND')

      return newDefaultBKTEvaluationDetails(user.id, featureId, defaultValue, 'ERROR_FLAG_NOT_FOUND')
    } else {
      // raw !== null but result === null (type conversion failed)
      this.component
        .eventInteractor()
        .trackDefaultEvaluationEvent(featureTag, user, featureId, 'ERROR_WRONG_TYPE')

      return newDefaultBKTEvaluationDetails(user.id, featureId, defaultValue, 'ERROR_WRONG_TYPE')
    }
  }

  private getVariationValue(featureId: string): string | null {
    const raw = this.component.evaluationInteractor().getLatest(featureId)

    const user = this.component.userHolder().get()
    const featureTag = this.component.config().featureTag

    if (raw) {
      this.component
        .eventInteractor()
        .trackEvaluationEvent(featureTag, user, raw)
    } else {
      this.component
        .eventInteractor()
        .trackDefaultEvaluationEvent(featureTag, user, featureId, 'ERROR_FLAG_NOT_FOUND')
    }

    return raw?.variationValue ?? null
  }

  private scheduleTasks(): void {
    this.taskScheduler = new TaskScheduler(this.component)
    this.taskScheduler.start()
  }

  resetTasks(): void {
    // A destroy racing a pending initializeBKTClientInternal() is handled there
    // by an identity check after the initializeCache() await (getInstance() !==
    // client), since destroyBKTClient() clears the singleton synchronously right
    // after this call — so nothing extra is needed here when taskScheduler is
    // still null.
    if (this.taskScheduler) {
      this.taskScheduler.stop()
      this.taskScheduler = null
    }
  }

  static async fetchEvaluationsInternal(
    component: Component,
    timeoutMillis?: number,
  ): Promise<void> {
    const result = await component
      .evaluationInteractor()
      .fetch(component.userHolder().get(), timeoutMillis)

    if (result.type === 'failure') {
      await component
        .eventInteractor()
        .trackFailure(
          ApiId.GET_EVALUATIONS,
          component.config().featureTag,
          result.error,
        )
        .catch((err) => {
          /* ignore error from the storage layer */
          console.error(
            'BKTClient: Storage layer error in fetchEvaluations::trackFailure',
            err,
          )
        })
      throw result.error
    } else {
      await component
        .eventInteractor()
        .trackSuccess(
          ApiId.GET_EVALUATIONS,
          component.config().featureTag,
          result.seconds,
          result.sizeByte,
        )
        .catch((err) => {
          /* ignore error from the storage layer */
          console.error(
            'BKTClient: Storage layer error in fetchEvaluations::trackSuccess',
            err,
          )
        })
    }
  }
}

export const getBKTClient = (): BKTClient | null => {
  return getInstance()
}

export const initializeBKTClientInternal = async (
  component: Component,
  timeoutMillis = 5_000,
): Promise<void> => {
  if (getInstance()) {
    return
  }

  const client = new BKTClientImpl(component)
  setInstance(client)

  try {
    await client.initializeCache()
  } catch (err) {
    // Storage read and write errors do not reach here: EvaluationStorage logs
    // them and keeps the cache in memory. This catch is a safety net for any
    // other failure (for example the storage throwing when it is created).
    // Without a loaded evaluation cache the client can never work.
    // Remove the singleton so a retry of initializeBKTClient() actually
    // re-initializes instead of silently no-oping on the dead instance — but
    // only if this client is still the registered one (a destroy + re-init may
    // have replaced it while initializeCache() was pending, in which case this
    // rejection belongs to an already-orphaned attempt and must not clear the
    // new client).
    if (getInstance() === client) {
      clearInstance()
      // The client is gone, so its sync status must not stay INITIALIZING.
      // Sends DESTROYED after clearInstance(), so a listener can start a new
      // client here. The app still gets the error from the rejected promise.
      client.markSyncStatusDestroyed()
    }
    throw err
  }

  // destroyBKTClient() may have run while initializeCache() was pending (e.g.
  // React 18 StrictMode mount/unmount). It synchronously clears the singleton,
  // so if we are no longer the registered instance, a destroy (or a destroy +
  // re-init) happened while we awaited — stop here, or scheduling now would
  // leak an unstoppable stream and timers. Same identity check the catch block
  // above uses.
  if (getInstance() !== client) return
  // The app still gets the same rejection as before.
  try {
    await client.scheduleAndFetch(timeoutMillis)
  } catch (err) {
    // An SDK exception is the failed request (for example the timeout). It is
    // only the first try, so it is not reported: the state stays INITIALIZING
    // until a sync succeeds, or the poller reports a failure after its
    // retries. Any other throw (for example a custom storageFactory that
    // throws for the event storage) is not related to the request and sets
    // FAILING at once.
    // Checking the type is enough to tell them apart: only the first fetch
    // throws SDK exceptions here. Task startup throws none (a stream open
    // error is caught in StreamConnection), and app code that runs during
    // startup (storageFactory, an injected EventSource) cannot create one:
    // the SDK exception classes are not exported, and isBKTException()
    // checks with instanceof.
    if (!isBKTException(err)) {
      component
        .evaluationSyncStatusTracker()
        .reportInitError(
          asIllegalStateException(err, 'failed when initializing'),
        )
    }
    throw err
  } finally {
    // After the first fetch, on every exit: success, failure, timeout, or a
    // throw while the other tasks start. A destroy (or a destroy + re-init)
    // during the fetch replaced this client: start nothing for it then.
    if (getInstance() === client) client.enableEvaluationTask()
  }
}

export const destroyBKTClient = (): void => {
  const clientImpl = getInstance() as BKTClientImpl | null
  if (clientImpl) {
    clientImpl.resetTasks()
    // A fetch already in flight (poll or manual fetchEvaluations()) can
    // still resolve after this point, so clear listeners now rather than
    // relying on each caller to check whether the client is still alive.
    clientImpl.clearEvaluationUpdateListeners()
  }
  // Clean up page lifecycle event listeners
  clearPageLifecycleCleanup()
  clearInstance()
  // Last, after the client is fully destroyed: a listener may start a new
  // client here. Sends DESTROYED to the sync status listeners once, then
  // removes them. A request still in flight can no longer change the status
  // after this.
  clientImpl?.markSyncStatusDestroyed()
}

function assetNonBlankString(input: string) {
  if (input.trim().length == 0) {
    throw new Error('Input string must be non-blank')
  }
}

function parseJsonObjectOrArray(input: string) {
  const primitiveTypes = ['number', 'string', 'boolean', 'null']
  const parsed = JSON.parse(input)

  if (primitiveTypes.includes(typeof parsed) || parsed === null) {
    throw new Error('Only JSON objects or array are allowed')
  }

  return parsed
}

export const newDefaultBKTEvaluationDetails = <T extends BKTValue>(
  userId: string,
  featureId: string,
  defaultValue: T,
  reason: BKTEvaluationDetails<T>['reason'],
): BKTEvaluationDetails<T> => {
  return {
    featureId: featureId,
    featureVersion: 0,
    userId: userId,
    variationId: '',
    variationName: '',
    variationValue: defaultValue,
    reason: reason,
  } satisfies BKTEvaluationDetails<T>
}

export type StringToTypeConverter<T> = (input: string) => T | null

export const defaultStringToTypeConverter: StringToTypeConverter<string> = (
  input: string,
) => input

export const stringToBoolConverter: StringToTypeConverter<boolean> = (
  input: string,
) => {
  assetNonBlankString(input)

  const lowcaseValue = input.toLowerCase()
  if (lowcaseValue === 'true') {
    return true
  } else if (lowcaseValue === 'false') {
    return false
  } else {
    return null
  }
}

export const stringToNumberConverter: StringToTypeConverter<number> = (
  input: string,
) => {
  assetNonBlankString(input)
  const parsedNumber = Number(input)
  return isNaN(parsedNumber) ? null : parsedNumber
}

export const stringToObjectConverter: StringToTypeConverter<BKTValue> = (
  input: string,
) => {
  assetNonBlankString(input)
  return parseJsonObjectOrArray(input)
}
