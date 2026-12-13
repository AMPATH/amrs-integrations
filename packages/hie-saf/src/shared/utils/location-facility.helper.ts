import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FacilityLocation } from '../../core/database/entities/facility-locations.entity';
import { Repository } from 'typeorm';

@Injectable()
export class LocationFacilityHelper {
  constructor(
    @InjectRepository(FacilityLocation)
    private facilityLocationRepository: Repository<FacilityLocation>,
  ) {}

  public getFacilityUsingLocationUuid(locationUuid: string) {
    return this.facilityLocationRepository.findOneBy({
      location_uuid: locationUuid,
    });
  }

  /**
   * Every location uuid that belongs to the same facility as `locationUuid` —
   * `facility_locations` maps each AMRS location (registration, triage,
   * consultation, …) to its facility, keyed by `fr_code` (falling back to
   * `facility_code`). Always includes `locationUuid` itself; an unmapped
   * location is its own, single-location facility.
   */
  public async getFacilityLocationUuids(
    locationUuid: string,
  ): Promise<string[]> {
    const facility = await this.getFacilityUsingLocationUuid(locationUuid);
    const where = facility?.frCode
      ? { frCode: facility.frCode }
      : facility?.facilityCode
        ? { facilityCode: facility.facilityCode }
        : null;
    if (!where) {
      return [locationUuid];
    }
    const siblings = await this.facilityLocationRepository.findBy(where);
    return [
      ...new Set([
        locationUuid,
        ...siblings.map((location) => location.location_uuid),
      ]),
    ];
  }
}
