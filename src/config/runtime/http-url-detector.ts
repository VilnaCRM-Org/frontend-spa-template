class HttpUrlDetector {
  public is(value: string | undefined): value is string {
    try {
      const { protocol } = new URL(String(value));

      return protocol === 'http:' || protocol === 'https:';
    } catch {
      return false;
    }
  }
}

const httpUrlDetector = new HttpUrlDetector();

export default httpUrlDetector;
