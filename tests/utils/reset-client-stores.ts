import useConnectivityStore from '@/lib/connectivity/use-connectivity-store';

function resetClientStores(): void {
  useConnectivityStore.setState(useConnectivityStore.getInitialState(), true);
}

export default resetClientStores;
