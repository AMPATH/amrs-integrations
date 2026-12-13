import { UnauthorizedException } from '@nestjs/common';
import {
  ShrBundleSubmissionOutcome,
  ShrBundleSubmissionSource,
} from '../../core/database/entities/shr-bundle-submission.entity';
import { ShrBundleCallbackController } from './shr-bundle-callback.controller';
import { ShrSubmissionStore } from './shr-submission.store';

const repository = () => ({
  create: jest.fn((entity: object) => entity),
  save: jest.fn((entity: object) => Promise.resolve({ id: 7, ...entity })),
  findOne: jest.fn(),
  update: jest.fn(),
});

describe('ShrSubmissionStore', () => {
  let submissions: ReturnType<typeof repository>;
  let callbacks: ReturnType<typeof repository>;
  let store: ShrSubmissionStore;

  beforeEach(() => {
    submissions = repository();
    callbacks = repository();
    store = new ShrSubmissionStore(submissions as never, callbacks as never);
  });

  it("records what was sent and dumps DHA's synchronous response", async () => {
    const response = {
      mediator_id: 'bundle-1',
      message: 'Bundle received and queued for processing.',
      status: 'success',
    };

    await store.recordSubmission({
      source: ShrBundleSubmissionSource.VisitSubmission,
      visitUuid: 'visit-1',
      patientUuid: 'patient-1',
      submissionFamily: 'clinical',
      bundle: { id: 'bundle-1', entry: [{}, {}] },
      locationUuid: 'loc-1',
      consentTokenSent: true,
      callbackUrlSent: true,
      outcome: ShrBundleSubmissionOutcome.Acknowledged,
      httpStatus: 200,
      response,
    });

    expect(submissions.save).toHaveBeenCalledWith(
      expect.objectContaining({
        bundleId: 'bundle-1',
        visitUuid: 'visit-1',
        entryCount: 2,
        payloadSha256: expect.stringMatching(/^[0-9a-f]{64}$/),
        mediatorId: 'bundle-1',
        mediatorStatus: 'success',
        mediatorMessage: 'Bundle received and queued for processing.',
        responseBody: JSON.stringify(response),
        errorMessage: null,
      }),
    );
  });

  it('never lets a failed write escape into the submission', async () => {
    submissions.save.mockRejectedValue(new Error('table missing'));

    await expect(
      store.recordSubmission({
        source: ShrBundleSubmissionSource.Passthrough,
        bundle: { id: 'bundle-1' },
        locationUuid: 'loc-1',
        consentTokenSent: false,
        callbackUrlSent: false,
        outcome: ShrBundleSubmissionOutcome.Failed,
      }),
    ).resolves.toBeNull();
  });

  it('dumps a callback verbatim, links it by mediator_id and mirrors its status', async () => {
    submissions.findOne.mockResolvedValueOnce({ id: 3, bundleId: 'bundle-1' });
    const payload = {
      mediator_id: 'bundle-1',
      status: 'processed',
      extra: [1],
    };

    await store.recordCallback(payload, {
      'content-type': 'application/json',
      authorization: 'Bearer secret',
    });

    expect(callbacks.save).toHaveBeenCalledWith({
      submissionId: 3,
      mediatorId: 'bundle-1',
      bundleId: null,
      status: 'processed',
      headers: JSON.stringify({ 'content-type': 'application/json' }),
      payload: JSON.stringify(payload),
    });
    expect(submissions.update).toHaveBeenCalledWith(3, {
      latestCallbackStatus: 'processed',
      latestCallbackAt: expect.any(Date),
    });
  });

  it('keeps a callback it cannot correlate, unlinked', async () => {
    submissions.findOne.mockResolvedValue(null);
    const payload = { resourceType: 'OperationOutcome', issue: [] };

    await store.recordCallback(payload, {});

    expect(callbacks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        submissionId: null,
        payload: JSON.stringify(payload),
      }),
    );
    expect(submissions.update).not.toHaveBeenCalled();
  });

  it('surfaces a failed callback write so DHA can retry', async () => {
    submissions.findOne.mockResolvedValue(null);
    callbacks.save.mockRejectedValue(new Error('db down'));

    await expect(store.recordCallback({}, {})).rejects.toThrow('db down');
  });
});

describe('ShrBundleCallbackController', () => {
  const recordCallback = jest.fn();
  const config: Record<string, string | undefined> = {};
  const controller = new ShrBundleCallbackController(
    { recordCallback } as never,
    { get: (key: string) => config[key] } as never,
  );

  beforeEach(() => {
    recordCallback.mockReset().mockResolvedValue({ id: 11 });
    delete config.SHR_CALLBACK_TOKEN;
  });

  it('accepts any body and acknowledges it', async () => {
    await expect(
      controller.bundleProcessed({ any: 'thing' }, {}),
    ).resolves.toEqual({ received: true, id: 11 });
    expect(recordCallback).toHaveBeenCalledWith({ any: 'thing' }, {});
  });

  it('refuses calls without the configured token', async () => {
    config.SHR_CALLBACK_TOKEN = 's3cret';

    await expect(
      controller.bundleProcessed({}, {}, 'wrong'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(controller.bundleProcessed({}, {}, 's3cret')).resolves.toEqual(
      { received: true, id: 11 },
    );
    expect(recordCallback).toHaveBeenCalledTimes(1);
  });
});
