import { Component } from '../di/Component'
import { StreamingTask } from '../streaming/StreamingTask'
import { EvaluationTask } from './EvaluationTask'
import { EventTask } from './EventTask'
import { ScheduledTask } from './ScheduledTask'

// Coalesces a burst of updateUserAttributes() calls (e.g. several attributes
// set at login) into a single reconnect() instead of one per call.
const RECONNECT_STREAMING_DEBOUNCE_MILLIS = 200

export class TaskScheduler {
  private schedulers: ScheduledTask[]
  // The stream (StreamingTask) or the poller (EvaluationTask).
  private evaluationTask: ScheduledTask
  private reconnectStreamingTimer: ReturnType<typeof setTimeout> | undefined
  private stopped = false

  constructor(private component: Component) {
    this.evaluationTask = this.component.config().enableStreaming
      ? new StreamingTask(this.component)
      : new EvaluationTask(this.component)
    this.schedulers = [this.evaluationTask, new EventTask(this.component)]
  }

  // Starts every task except the evaluation task, which waits for the first
  // fetch: see enableEvaluationTask().
  start() {
    this.schedulers
      .filter((scheduler) => scheduler !== this.evaluationTask)
      .forEach((scheduler) => {
        // App code that runs while a task starts (for example an injected
        // EventSource) may call destroyBKTClient(). Start no more tasks after
        // that, or they would keep running with no owner to stop them.
        if (this.stopped) return
        scheduler.start()
      })
  }

  // Called once the first fetch has ended, success or failure, so the stream
  // or the first poll never runs at the same time as that fetch.
  enableEvaluationTask() {
    // The stream that opens here reads the current user, so a reconnect still
    // waiting from updateUserAttributes() would only send the same attributes.
    clearTimeout(this.reconnectStreamingTimer)
    this.reconnectStreamingTimer = undefined
    this.evaluationTask.start()
  }

  stop() {
    this.stopped = true
    this.schedulers.forEach((scheduler) => scheduler.stop())
    clearTimeout(this.reconnectStreamingTimer)
    this.reconnectStreamingTimer = undefined
  }

  // Called by BKTClientImpl.updateUserAttributes when streaming is active.
  // No-op when polling (the find returns nothing). Debounced: harmless if the
  // timer fires after stop() (reconnect() no-ops when not running), but
  // stop() clears it anyway so destroy doesn't leave a timer behind.
  reconnectStreaming(): void {
    const task = this.schedulers.find((s) => s instanceof StreamingTask) as
      | StreamingTask
      | undefined
    if (!task) return
    clearTimeout(this.reconnectStreamingTimer)
    this.reconnectStreamingTimer = setTimeout(() => {
      task.reconnect()
    }, RECONNECT_STREAMING_DEBOUNCE_MILLIS)
  }
}
