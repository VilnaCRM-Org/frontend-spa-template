import FooterUnavailable from '@/components/layouts/footer-unavailable';

describe('FooterUnavailable', () => {
  it('renders nothing in place of the footer', () => {
    expect(FooterUnavailable()).toBeNull();
  });
});
