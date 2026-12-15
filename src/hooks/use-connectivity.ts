import type { ConnectivityState } from '@/lib/connectivity/types/connectivity-state';
import useConnectivityStore from '@/lib/connectivity/use-connectivity-store';

// Container-free on purpose: a paint-path component can read it without the DI graph (#147).
export default function useConnectivity(): boolean {
  return useConnectivityStore((state: ConnectivityState): boolean => state.online);
}
