import { Peer } from 'peerjs';
import { CORE_SRC } from './peerCore';

export function createEngine(onEvent) {
  // eslint-disable-next-line no-new-func
  const make = new Function('return (' + CORE_SRC + ')')();
  return make(Peer, onEvent);
}
export const PeerBridge = () => null;
