import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/**
 * Every callback DHA's middleware POSTs to our `X-HIE-Callback` URL, dumped
 * verbatim. The payload format is not yet documented, so nothing here depends
 * on it: the raw body is always kept, and `mediator_id` / `bundle_id` /
 * `status` are best-effort extractions used to correlate the callback with the
 * `shr_bundle_submission` row it reports on (`submission_id`, null when no
 * match was found).
 *
 * `synchronize` is off and this repo has no migrations, so the table is created
 * by hand:
 *
 * ```sql
 * CREATE TABLE shr_bundle_callback (
 *   id            INT AUTO_INCREMENT PRIMARY KEY,
 *   submission_id INT          NULL,
 *   mediator_id   VARCHAR(255) NULL,
 *   bundle_id     VARCHAR(255) NULL,
 *   status        VARCHAR(100) NULL,
 *   headers       TEXT         NULL,
 *   payload       LONGTEXT     NOT NULL,
 *   date_received TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
 *   KEY shr_bundle_callback_submission_id (submission_id),
 *   KEY shr_bundle_callback_mediator_id (mediator_id),
 *   KEY shr_bundle_callback_bundle_id (bundle_id)
 * );
 * ```
 */
@Entity({ name: 'shr_bundle_callback' })
export class ShrBundleCallback {
  @PrimaryGeneratedColumn({ type: 'int' })
  id!: number;

  @Column({ type: 'int', name: 'submission_id', nullable: true })
  @Index('shr_bundle_callback_submission_id')
  submissionId!: number | null;

  @Column({ type: 'varchar', length: 255, name: 'mediator_id', nullable: true })
  @Index('shr_bundle_callback_mediator_id')
  mediatorId!: string | null;

  @Column({ type: 'varchar', length: 255, name: 'bundle_id', nullable: true })
  @Index('shr_bundle_callback_bundle_id')
  bundleId!: string | null;

  @Column({ type: 'varchar', length: 100, name: 'status', nullable: true })
  status!: string | null;

  /** Request headers, JSON — credentials stripped. */
  @Column({ type: 'text', name: 'headers', nullable: true })
  headers!: string | null;

  /** The callback body, verbatim (JSON-serialized). */
  @Column({ type: 'longtext', name: 'payload' })
  payload!: string;

  @CreateDateColumn({ type: 'timestamp', name: 'date_received' })
  dateReceived!: Date;
}
