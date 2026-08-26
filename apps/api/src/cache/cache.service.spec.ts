import { CacheService } from './cache.service';

describe('CacheService', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
  });

  afterAll(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('stores and retrieves JSON values with the in-memory fallback', async () => {
    const cache = new CacheService();
    await cache.set('projects:list', [{ id: 'project-1' }]);

    await expect(cache.get('projects:list')).resolves.toEqual([{ id: 'project-1' }]);
  });

  it('invalidates a cached collection immediately', async () => {
    const cache = new CacheService();
    await cache.set('projects:list', [{ id: 'project-1' }]);
    await cache.invalidate('projects:list');

    await expect(cache.get('projects:list')).resolves.toBeNull();
  });

  it('invalidates matching keys without affecting other collections', async () => {
    const cache = new CacheService();
    await cache.set('projects:list:one', { id: 'one' });
    await cache.set('projects:list:two', { id: 'two' });
    await cache.set('credits:list', { id: 'credits' });
    await cache.invalidatePattern('projects:list:*');

    await expect(cache.get('projects:list:one')).resolves.toBeNull();
    await expect(cache.get('projects:list:two')).resolves.toBeNull();
    await expect(cache.get('credits:list')).resolves.toEqual({ id: 'credits' });
  });
});
