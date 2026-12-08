import type { NodeOptions } from '@sentry/node';
import * as sentry from '@sentry/node';
import type { Redactor } from 'enmascara';
import { maskOrDrop } from './masking.js';
import { maskSpan, reduceSpan } from './spans.js';
import { withTraceHeaderIntegration } from './trace-header.js';

type BeforeSend = NonNullable<NodeOptions['beforeSend']>;
type BeforeSendTransaction = NonNullable<NodeOptions['beforeSendTransaction']>;
type BeforeSendSpan = NonNullable<NodeOptions['beforeSendSpan']>;
type BeforeBreadcrumb = NonNullable<NodeOptions['beforeBreadcrumb']>;
type ItemHook<Item> = (item: Item) => Item | null;
type EventHint = Parameters<BeforeSend>[1];
type EventHook<Event> = (
  event: Event,
  hint: EventHint,
) => PromiseLike<Event | null> | Event | null;
type StaticSpanCallback = Parameters<typeof sentry.withStaticSpan>[0];

const STATIC_TRACE_LIFECYCLE = 'static';

const WITH_STATIC_SPAN_EXPORT = 'withStaticSpan';

const markStaticSpanCallback: typeof sentry.withStaticSpan | undefined =
  WITH_STATIC_SPAN_EXPORT in sentry ? sentry.withStaticSpan : undefined;

/**
 * Sentry options returned by {@link maskedSentryOptions}: the options
 * received, with their masking hooks and integrations always defined.
 * `beforeSendTransaction` is only replaced when Sentry uses it, which excludes
 * streamed spans in `@sentry/node` 11.
 *
 * @example
 * ```ts
 * import type { MaskedSentryOptions } from 'enmascara-sentry';
 *
 * function sentWithoutIdentifiers(options: MaskedSentryOptions) {
 *   return options.beforeSendLog({ level: 'info', message: 'CURP GODE561231HDFRRN00' });
 * }
 * // { level: 'info', message: 'CURP [CURP]' }
 * ```
 */
export type MaskedSentryOptions = NodeOptions & {
  /** The integrations received, plus the one that masks the envelope's `trace` header. */
  readonly integrations: NonNullable<NodeOptions['integrations']>;
  /** Masks errors and messages after your own `beforeSend`, and drops them if masking fails. */
  readonly beforeSend: NonNullable<NodeOptions['beforeSend']>;
  /** Masks spans after your own `beforeSendSpan`, keeping only their timing if masking fails. */
  readonly beforeSendSpan: NonNullable<NodeOptions['beforeSendSpan']>;
  /** Masks breadcrumbs after your own `beforeBreadcrumb`, and drops them if masking fails. */
  readonly beforeBreadcrumb: NonNullable<NodeOptions['beforeBreadcrumb']>;
  /** Masks logs after your own `beforeSendLog`, and drops them if masking fails. */
  readonly beforeSendLog: NonNullable<NodeOptions['beforeSendLog']>;
  /** Masks metrics after your own `beforeSendMetric`, and drops them if masking fails. */
  readonly beforeSendMetric: NonNullable<NodeOptions['beforeSendMetric']>;
};

function isPromiseLike<Event>(
  result: PromiseLike<Event | null> | Event | null,
): result is PromiseLike<Event | null> {
  return (
    typeof result === 'object' &&
    result !== null &&
    'then' in result &&
    typeof result.then === 'function'
  );
}

function maskedEventHook<Event extends object>(
  redactor: Redactor,
  applicationHook: EventHook<Event> | undefined,
): EventHook<Event> {
  return (event, hint) => {
    const result =
      applicationHook === undefined ? event : applicationHook(event, hint);
    return isPromiseLike(result)
      ? Promise.resolve(result).then((resolved) =>
          maskOrDrop(redactor, resolved),
        )
      : maskOrDrop(redactor, result);
  };
}

function streamsSpans(options: NodeOptions): boolean {
  return (
    markStaticSpanCallback !== undefined &&
    options.traceLifecycle !== STATIC_TRACE_LIFECYCLE
  );
}

function maskedBeforeSendSpan(
  redactor: Redactor,
  options: NodeOptions,
): BeforeSendSpan {
  const applicationBeforeSendSpan = options.beforeSendSpan;
  const beforeSendSpan: BeforeSendSpan = (span) => {
    try {
      return maskSpan(
        redactor,
        applicationBeforeSendSpan === undefined
          ? span
          : applicationBeforeSendSpan(span),
      );
    } catch {
      return reduceSpan(span);
    }
  };
  return markStaticSpanCallback !== undefined && !streamsSpans(options)
    ? markStaticSpanCallback(beforeSendSpan as unknown as StaticSpanCallback)
    : beforeSendSpan;
}

function maskedBeforeSendTransaction(
  redactor: Redactor,
  options: NodeOptions,
): Pick<NodeOptions, 'beforeSendTransaction'> {
  return streamsSpans(options)
    ? {}
    : {
        beforeSendTransaction: maskedEventHook<
          Parameters<BeforeSendTransaction>[0]
        >(redactor, options.beforeSendTransaction),
      };
}

function maskedItemHook<Item extends object>(
  redactor: Redactor,
  applicationHook: ItemHook<Item> | undefined,
): ItemHook<Item> {
  return (item) =>
    maskOrDrop(
      redactor,
      applicationHook === undefined ? item : applicationHook(item),
    );
}

function maskedBeforeBreadcrumb(
  redactor: Redactor,
  applicationBeforeBreadcrumb: BeforeBreadcrumb | undefined,
): BeforeBreadcrumb {
  return (breadcrumb, hint) =>
    maskOrDrop(
      redactor,
      applicationBeforeBreadcrumb === undefined
        ? breadcrumb
        : applicationBeforeBreadcrumb(breadcrumb, hint),
    );
}

/**
 * Returns a copy of the Sentry options whose hooks mask every identifier the
 * redactor detects before an error event, transaction, span, log, metric or
 * breadcrumb leaves the process: messages, exception values, stack frame
 * variables, `request` (URL, query, data, headers and cookies), `extra`,
 * `contexts`, `user`, `tags`, span names and attributes, log messages, the
 * attributes of logs and metrics, and breadcrumbs. An `EnmascaraTraceHeader`
 * integration, added after the integrations of the application, also masks
 * the transaction in the trace header of each envelope.
 *
 * Each payload is masked as a copy, so the original stays as it was. The
 * identifiers Sentry generates for events, traces and spans (`event_id`,
 * `trace_id`, `span_id` and `parent_span_id`, in hexadecimal) are kept even
 * when their digits look like a CLABE or a card.
 *
 * The hooks of the application still run first, and masking applies to what
 * they return; if they return `null`, the payload is dropped. The options
 * received are never modified. With streamed spans in `@sentry/node` 11,
 * `beforeSendTransaction` is left as received, because Sentry ignores it.
 *
 * Masking fails closed: if the redactor throws, error events, transactions,
 * logs, metrics and breadcrumbs are dropped, the transaction is removed from
 * the trace header, and a span, which Sentry does not let a hook drop, is sent
 * with its name replaced by `[REDACTED]` and only its timing.
 *
 * @param redactor - Redactor created with `createRedactor` from `enmascara`.
 * @param options - Options for `Sentry.init` from `@sentry/node`, version 10
 * or 11.
 * @returns The options, ready for `Sentry.init`.
 * @example
 * ```ts
 * import * as Sentry from '@sentry/node';
 * import { createRedactor } from 'enmascara';
 * import { maskedSentryOptions } from 'enmascara-sentry';
 *
 * Sentry.init(
 *   maskedSentryOptions(createRedactor(), { dsn: process.env['SENTRY_DSN'] }),
 * );
 *
 * Sentry.captureException(new Error('RFC GODE561231GR8 no coincide'));
 * // Sentry receives "RFC [RFC] no coincide"
 * ```
 */
export function maskedSentryOptions(
  redactor: Redactor,
  options: NodeOptions,
): MaskedSentryOptions {
  return {
    ...options,
    beforeSend: maskedEventHook(redactor, options.beforeSend),
    ...maskedBeforeSendTransaction(redactor, options),
    beforeSendSpan: maskedBeforeSendSpan(redactor, options),
    beforeBreadcrumb: maskedBeforeBreadcrumb(
      redactor,
      options.beforeBreadcrumb,
    ),
    beforeSendLog: maskedItemHook(redactor, options.beforeSendLog),
    beforeSendMetric: maskedItemHook(redactor, options.beforeSendMetric),
    integrations: withTraceHeaderIntegration(redactor, options.integrations),
  };
}
