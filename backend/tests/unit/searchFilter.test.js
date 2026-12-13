const { buildSearchFilter } = require('../../src/services/eventService');

const NOW = new Date('2030-01-01T00:00:00.000Z');

describe('buildSearchFilter', () => {
  it('always restricts results to upcoming events', () => {
    expect(buildSearchFilter({}, NOW)).toEqual({ date: { $gt: NOW } });
  });

  it('builds case-insensitive partial matches for name and venue', () => {
    const filter = buildSearchFilter({ q: 'rock', venue: 'arena' }, NOW);
    expect(filter.name).toEqual({ $regex: 'rock', $options: 'i' });
    expect(filter.venue).toEqual({ $regex: 'arena', $options: 'i' });
  });

  it('escapes regex characters so user input is matched literally', () => {
    const filter = buildSearchFilter({ q: 'a.*(b)' }, NOW);
    expect(filter.name.$regex).toBe('a\\.\\*\\(b\\)');
  });

  it('prefers the explicit name filter over q', () => {
    expect(buildSearchFilter({ q: 'a', name: 'b' }, NOW).name.$regex).toBe('b');
  });

  it('adds date, category and price bounds', () => {
    const from = new Date('2030-02-01');
    const to = new Date('2030-03-01');
    const filter = buildSearchFilter(
      { from, to, minPrice: 0, maxPrice: 500, category: 'SPORTS' },
      NOW,
    );
    expect(filter).toEqual({
      date: { $gt: NOW, $gte: from, $lte: to },
      category: 'SPORTS',
      price: { $gte: 0, $lte: 500 },
    });
  });
});
