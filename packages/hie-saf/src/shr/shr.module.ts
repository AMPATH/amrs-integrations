import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FacilityLocation } from '../core/database/entities/facility-locations.entity';
import { HwrSync } from '../core/database/entities/hwr_sync.entity';
import { ShrConsentSession } from '../core/database/entities/shr-consent-session.entity';
import { ShrBundleSubmission } from '../core/database/entities/shr-bundle-submission.entity';
import { ShrBundleCallback } from '../core/database/entities/shr-bundle-callback.entity';
import { HealthWorkerRegistryModule } from '../health-worker-registry/health-worker-registry.module';
import { HealthWorkerRegistryService } from '../health-worker-registry/health-worker-registry.service';
import { HieHttpRequestModule } from '../hie-http-request/hie-http-request.module';
import { LocationFacilityHelper } from '../shared/utils/location-facility.helper';
import { ShrConsentSessionStore } from './shr-consent-session.store';
import { ShrController } from './shr.controller';
import { ShrService } from './shr.service';
import { OpenMrsVisitClient } from './visit-submission/openmrs-visit.client';
import { ShaFhirClient } from './visit-submission/sha-fhir.client';
import { ShrVisitSubmissionController } from './visit-submission/shr-visit-submission.controller';
import { ShrVisitSubmissionService } from './visit-submission/shr-visit-submission.service';
import { PractitionerResolver } from '../shared/utils/practitioner-resolver.helper';
import { ShrSubmissionStore } from './submission-tracking/shr-submission.store';
import { ShrBundleCallbackController } from './submission-tracking/shr-bundle-callback.controller';

@Module({
  imports: [
    HieHttpRequestModule,
    HealthWorkerRegistryModule,
    TypeOrmModule.forFeature([
      FacilityLocation,
      HwrSync,
      ShrConsentSession,
      ShrBundleSubmission,
      ShrBundleCallback,
    ]),
  ],
  controllers: [
    ShrController,
    ShrVisitSubmissionController,
    // X-HIE-Callback target (POST /callback/shr/bundles)
    ShrBundleCallbackController,
  ],
  providers: [
    ShrService,
    ShrConsentSessionStore,
    ShrSubmissionStore,
    LocationFacilityHelper,
    PractitionerResolver,
    HealthWorkerRegistryService,
    // Closed-visit → SHR bundle submission (POST /shr/visit-submission)
    ShrVisitSubmissionService,
    OpenMrsVisitClient,
    ShaFhirClient,
  ],
})
export class ShrModule {}
