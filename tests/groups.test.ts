import { parseJoinQrPayload } from '@/features/groups/groupsService';

describe('group QR parsing', () => {
  test('extracts join_token from shikhara QR URI', () => {
    expect(parseJoinQrPayload('shikhara://join?token=abc-123_XYZ')).toEqual({
      join_token: 'abc-123_XYZ',
    });
  });

  test('treats 6-char alphanumeric string as uppercase join_code', () => {
    expect(parseJoinQrPayload('ab12cd')).toEqual({
      join_code: 'AB12CD',
    });
  });

  test('falls back to raw join_token for longer strings', () => {
    expect(parseJoinQrPayload('opaque_long_token_value_here')).toEqual({
      join_token: 'opaque_long_token_value_here',
    });
  });
});
