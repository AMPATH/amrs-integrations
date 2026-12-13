import { LocationFacilityHelper } from './location-facility.helper';

describe('LocationFacilityHelper.getFacilityLocationUuids', () => {
  const repository = { findOneBy: jest.fn(), findBy: jest.fn() };
  const helper = new LocationFacilityHelper(repository as never);

  beforeEach(() => jest.resetAllMocks());

  it('expands a location to every location sharing its fr_code', async () => {
    repository.findOneBy.mockResolvedValue({
      frCode: 'FID-1',
      facilityCode: '15204',
    });
    repository.findBy.mockResolvedValue([
      { location_uuid: 'consultation' },
      { location_uuid: 'registration' },
    ]);

    await expect(
      helper.getFacilityLocationUuids('consultation'),
    ).resolves.toEqual(['consultation', 'registration']);
    expect(repository.findBy).toHaveBeenCalledWith({ frCode: 'FID-1' });
  });

  it('falls back to facility_code when there is no fr_code', async () => {
    repository.findOneBy.mockResolvedValue({
      frCode: null,
      facilityCode: '15204',
    });
    repository.findBy.mockResolvedValue([{ location_uuid: 'triage' }]);

    await expect(
      helper.getFacilityLocationUuids('consultation'),
    ).resolves.toEqual(['consultation', 'triage']);
    expect(repository.findBy).toHaveBeenCalledWith({ facilityCode: '15204' });
  });

  it('treats an unmapped location as its own facility', async () => {
    repository.findOneBy.mockResolvedValue(null);

    await expect(helper.getFacilityLocationUuids('nowhere')).resolves.toEqual([
      'nowhere',
    ]);
    expect(repository.findBy).not.toHaveBeenCalled();
  });
});
