import { loadFriendSummaries, summarizeFriendError } from '../src/services/friends';
import { getCodeforcesSummary } from '../src/services/codeforcesApi';

jest.mock('../src/services/codeforcesApi', () => ({ getCodeforcesSummary: jest.fn() }));
const mockedSummary = getCodeforcesSummary as jest.MockedFunction<typeof getCodeforcesSummary>;

describe('friends service', () => {
  beforeEach(() => jest.clearAllMocks());
  it('loads successful friend summaries and skips failed requests', async () => {
    mockedSummary.mockResolvedValueOnce({ user: { handle: 'alpha' } } as never).mockRejectedValueOnce(new Error('offline'));
    await expect(loadFriendSummaries(['alpha', 'beta'])).resolves.toEqual([{ user: { handle: 'alpha' }, handle: 'alpha' }]);
  });
  it('returns null when every friend was loaded', () => {
    expect(summarizeFriendError(['alpha'], [{ handle: 'alpha' } as never])).toBeNull();
  });
  it('returns a complete failure message when no friend was loaded', () => {
    expect(summarizeFriendError(['alpha'], [])).toMatch(/Não foi possível carregar os amigos/);
  });
  it('reports partial failures without hiding loaded friends', () => {
    expect(summarizeFriendError(['alpha', 'beta'], [{ handle: 'alpha' } as never])).toMatch(/1 amigo/);
  });
});
