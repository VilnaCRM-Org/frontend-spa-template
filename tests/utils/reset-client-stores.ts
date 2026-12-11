import useConnectivityStore from '@/lib/connectivity/use-connectivity-store';

export function resetClientStores(): void {
  useConnectivityStore.setState(useConnectivityStore.getInitialState(), true);
}
