import { createHash } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShrBundleCallback } from '../../core/database/entities/shr-bundle-callback.entity';
import {
  ShrBundleSubmission,
  ShrBundleSubmissionOutcome,
  ShrBundleSubmissionSource,
} from '../../core/database/entities/shr-bundle-submission.entity';

/** Caller-side context a submission is recorded with. */
export type ShrSubmissionContext = {
  source: ShrBundleSubmissionSource;
  visitUuid?: string;
  patientUuid?: string;
  submissionFamily?: string;
};

/** Everything known about one POST /shr/bundles attempt once it settled. */
export type RecordedShrSubmission = ShrSubmissionContext & {
  bundle: { id?: string; entry?: unknown[] };
  locationUuid: string;
  consentTokenSent: boolean;
  callbackUrlSent: boolean;
  outcome: ShrBundleSubmissionOutcome;
  httpStatus?: number;
  /** DHA's synchronous response body (acknowledged submissions). */
  response?: unknown;
  errorMessage?: string;
};

/** Headers never persisted with a callback dump. */
const REDACTED_HEADERS = new Set([
  'authorization',
  'cookie',
  'x-consent-token',
  'proxy-authorization',
]);

/**
 * The record of what this service has sent to the SHR, and of what DHA said
 * about it — synchronously on the POST, and later on the `X-HIE-Callback`.
 *
 * Recording a submission is bookkeeping: the DHA call has already happened,
 * so a failed write logs and never changes the caller's outcome. Recording a
 * callback is the opposite — it is the endpoint's whole job, so its errors
 * surface and DHA sees a 5xx it can retry.
 */
@Injectable()
export class ShrSubmissionStore {
  constructor(
    @InjectRepository(ShrBundleSubmission)
    private readonly submissionRepository: Repository<ShrBundleSubmission>,
    @InjectRepository(ShrBundleCallback)
    private readonly callbackRepository: Repository<ShrBundleCallback>,
  ) {}

  async recordSubmission(
    submission: RecordedShrSubmission,
  ): Promise<ShrBundleSubmission | null> {
    try {
      const response = asRecord(submission.response);
      const entity = this.submissionRepository.create({
        bundleId: submission.bundle.id ?? '',
        locationUuid: submission.locationUuid,
        source: submission.source,
        visitUuid: submission.visitUuid ?? null,
        patientUuid: submission.patientUuid ?? null,
        submissionFamily: submission.submissionFamily ?? null,
        entryCount: submission.bundle.entry?.length ?? 0,
        payloadSha256: createHash('sha256')
          .update(JSON.stringify(submission.bundle))
          .digest('hex'),
        consentTokenSent: submission.consentTokenSent,
        callbackUrlSent: submission.callbackUrlSent,
        outcome: submission.outcome,
        httpStatus: submission.httpStatus ?? null,
        mediatorId: stringField(response, 'mediator_id'),
        mediatorStatus: truncate(stringField(response, 'status'), 100),
        mediatorMessage: stringField(response, 'message'),
        responseBody:
          submission.response === undefined
            ? null
            : JSON.stringify(submission.response),
        errorMessage: submission.errorMessage ?? null,
      });
      return await this.submissionRepository.save(entity);
    } catch (error) {
      Logger.error(
        `Could not record SHR submission of bundle ${submission.bundle.id}: ${(error as Error)?.message ?? error}`,
      );
      return null;
    }
  }

  /**
   * Dump a callback verbatim and, when it can be tied to a submission, mirror
   * its status onto that row. DHA documents `mediator_id` as the submitted
   * bundle's own `id`, so either key finds the submission; the callback body's
   * shape is not documented, so the lookups are best effort.
   */
  async recordCallback(
    payload: unknown,
    headers: Record<string, string | string[] | undefined>,
  ): Promise<ShrBundleCallback> {
    const body = asRecord(payload);
    const mediatorId =
      stringField(body, 'mediator_id') ?? stringField(body, 'mediatorId');
    const bundleId =
      stringField(body, 'bundle_id') ??
      stringField(body, 'bundleId') ??
      (body?.resourceType === 'Bundle' ? stringField(body, 'id') : null);
    const status = truncate(
      stringField(body, 'status') ?? stringField(body, 'outcome'),
      100,
    );

    const submission = await this.findSubmission(mediatorId ?? bundleId);
    const callback = await this.callbackRepository.save(
      this.callbackRepository.create({
        submissionId: submission?.id ?? null,
        mediatorId,
        bundleId,
        status,
        headers: JSON.stringify(redact(headers)),
        payload: JSON.stringify(payload ?? null),
      }),
    );

    if (submission) {
      await this.submissionRepository.update(submission.id, {
        latestCallbackStatus: status ?? 'received',
        latestCallbackAt: new Date(),
      });
    }
    Logger.log(
      `SHR bundle callback #${callback.id} received` +
        (submission
          ? ` for submission #${submission.id} (bundle ${submission.bundleId})`
          : ' — no matching submission') +
        (status ? `: ${status}` : ''),
    );
    return callback;
  }

  /** The latest submission for a bundle (a re-submitted visit reuses its id). */
  private async findSubmission(
    id: string | null,
  ): Promise<ShrBundleSubmission | null> {
    if (!id) {
      return null;
    }
    return (
      (await this.submissionRepository.findOne({
        where: { mediatorId: id },
        order: { id: 'DESC' },
      })) ??
      (await this.submissionRepository.findOne({
        where: { bundleId: id },
        order: { id: 'DESC' },
      }))
    );
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringField(
  record: Record<string, unknown> | null,
  key: string,
): string | null {
  const value = record?.[key];
  if (typeof value === 'string' && value) {
    return value;
  }
  return typeof value === 'number' ? String(value) : null;
}

function truncate(value: string | null, max: number): string | null {
  return value && value.length > max ? value.slice(0, max) : value;
}

function redact(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string | string[] | undefined> {
  return Object.fromEntries(
    Object.entries(headers).filter(
      ([name]) => !REDACTED_HEADERS.has(name.toLowerCase()),
    ),
  );
}
