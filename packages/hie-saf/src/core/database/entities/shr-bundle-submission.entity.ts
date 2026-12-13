import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** Where a submitted bundle came from. */
export enum ShrBundleSubmissionSource {
  /** `POST /shr/visit-submission` — a closed AMRS visit mapped by this service. */
  VisitSubmission = 'visit-submission',
  /** `POST /shr/bundles` — a caller-built bundle forwarded as-is. */
  Passthrough = 'passthrough',
}

/** What DHA's middleware answered to the POST itself (not the async verdict). */
export enum ShrBundleSubmissionOutcome {
  /** 2xx — DHA received the bundle; contents are validated asynchronously. */
  Acknowledged = 'acknowledged',
  /** Non-2xx or transport error — DHA did not take the bundle. */
  Failed = 'failed',
}

/**
 * One row per `POST /shr/bundles` this service makes to DHA's middleware: what
 * was sent (identity, size, hash — never the clinical payload itself) and
 * DHA's synchronous answer, dumped raw.
 *
 * DHA validates bundle contents asynchronously and reports the verdict to the
 * `X-HIE-Callback` URL; those callbacks land in `shr_bundle_callback` and the
 * latest one is mirrored onto `latest_callback_status` here.
 *
 * `synchronize` is off and this repo has no migrations, so the table is created
 * by hand:
 *
 * ```sql
 * CREATE TABLE shr_bundle_submission (
 *   id                     INT AUTO_INCREMENT PRIMARY KEY,
 *   bundle_id              VARCHAR(255) NOT NULL,
 *   location_uuid          VARCHAR(255) NOT NULL,
 *   source                 VARCHAR(30)  NOT NULL,
 *   visit_uuid             VARCHAR(255) NULL,
 *   patient_uuid           VARCHAR(255) NULL,
 *   submission_family      VARCHAR(20)  NULL,
 *   entry_count            INT          NOT NULL DEFAULT 0,
 *   payload_sha256         CHAR(64)     NOT NULL,
 *   consent_token_sent     TINYINT(1)   NOT NULL DEFAULT 0,
 *   callback_url_sent      TINYINT(1)   NOT NULL DEFAULT 0,
 *   outcome                VARCHAR(20)  NOT NULL,
 *   http_status            INT          NULL,
 *   mediator_id            VARCHAR(255) NULL,
 *   mediator_status        VARCHAR(100) NULL,
 *   mediator_message       TEXT         NULL,
 *   response_body          LONGTEXT     NULL,
 *   error_message          TEXT         NULL,
 *   latest_callback_status VARCHAR(100) NULL,
 *   latest_callback_at     DATETIME     NULL,
 *   date_created           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
 *   KEY shr_bundle_submission_bundle_id (bundle_id),
 *   KEY shr_bundle_submission_mediator_id (mediator_id),
 *   KEY shr_bundle_submission_visit_uuid (visit_uuid)
 * );
 * ```
 */
@Entity({ name: 'shr_bundle_submission' })
export class ShrBundleSubmission {
  @PrimaryGeneratedColumn({ type: 'int' })
  id!: number;

  @Column({ type: 'varchar', length: 255, name: 'bundle_id' })
  @Index('shr_bundle_submission_bundle_id')
  bundleId!: string;

  @Column({ type: 'varchar', length: 255, name: 'location_uuid' })
  locationUuid!: string;

  @Column({ type: 'varchar', length: 30, name: 'source' })
  source!: ShrBundleSubmissionSource;

  @Column({ type: 'varchar', length: 255, name: 'visit_uuid', nullable: true })
  @Index('shr_bundle_submission_visit_uuid')
  visitUuid!: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'patient_uuid',
    nullable: true,
  })
  patientUuid!: string | null;

  @Column({
    type: 'varchar',
    length: 20,
    name: 'submission_family',
    nullable: true,
  })
  submissionFamily!: string | null;

  @Column({ type: 'int', name: 'entry_count', default: 0 })
  entryCount!: number;

  /** SHA-256 of the serialized bundle — the bundle mapper is deterministic, so
   * an unchanged visit re-serializes to the same hash. */
  @Column({ type: 'char', length: 64, name: 'payload_sha256' })
  payloadSha256!: string;

  @Column({ type: 'boolean', name: 'consent_token_sent', default: false })
  consentTokenSent!: boolean;

  @Column({ type: 'boolean', name: 'callback_url_sent', default: false })
  callbackUrlSent!: boolean;

  @Column({ type: 'varchar', length: 20, name: 'outcome' })
  outcome!: ShrBundleSubmissionOutcome;

  @Column({ type: 'int', name: 'http_status', nullable: true })
  httpStatus!: number | null;

  @Column({ type: 'varchar', length: 255, name: 'mediator_id', nullable: true })
  @Index('shr_bundle_submission_mediator_id')
  mediatorId!: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'mediator_status',
    nullable: true,
  })
  mediatorStatus!: string | null;

  @Column({ type: 'text', name: 'mediator_message', nullable: true })
  mediatorMessage!: string | null;

  /** DHA's synchronous response, verbatim. */
  @Column({ type: 'longtext', name: 'response_body', nullable: true })
  responseBody!: string | null;

  @Column({ type: 'text', name: 'error_message', nullable: true })
  errorMessage!: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'latest_callback_status',
    nullable: true,
  })
  latestCallbackStatus!: string | null;

  @Column({ type: 'datetime', name: 'latest_callback_at', nullable: true })
  latestCallbackAt!: Date | null;

  @CreateDateColumn({ type: 'timestamp', name: 'date_created' })
  dateCreated!: Date;
}
