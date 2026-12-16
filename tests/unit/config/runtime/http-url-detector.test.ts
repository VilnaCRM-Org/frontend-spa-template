import httpUrlDetector from '@/config/runtime/http-url-detector';

describe('httpUrlDetector', () => {
  it.each(['http://api.example', 'https://api.example/v1', 'http://localhost:4000'])(
    'accepts %s',
    (value) => {
      expect(httpUrlDetector.is(value)).toBe(true);
    }
  );

  it.each([undefined, '', 'not-a-url', '/api', 'ftp://files.example/api', 'javascript:alert(1)'])(
    'rejects %s',
    (value) => {
      expect(httpUrlDetector.is(value)).toBe(false);
    }
  );
});
