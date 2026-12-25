import type { ComponentType } from 'react';
import Chat from './Chat';
import HomelabPanel from './HomelabPanel';
import Infrastructure from './Infrastructure';
import KvStore from './KvStore';
import Optimus from './Optimus';
import Spotr from './Spotr';

/** The write-up for each project in lib/data.ts, by slug. */
export const studies: Record<string, ComponentType> = {
  spotr: Spotr,
  'kv-store': KvStore,
  chat: Chat,
  'homelab-panel': HomelabPanel,
  infrastructure: Infrastructure,
  optimus: Optimus,
};
