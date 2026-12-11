const ROUTE_PATHS = {
  home: '/',
  forbidden: '/forbidden',
  serverError: '/server-error',
  exampleList: '/example/example-list',
  privacyPolicy: '/privacy-policy',
  termsOfUse: '/terms-of-use',
  notFound: '*',
} as const;

export default ROUTE_PATHS;
