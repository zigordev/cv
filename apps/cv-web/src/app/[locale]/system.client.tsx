'use client';

import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

export interface System {
  readonly chosen: string;
  readonly cited: readonly string[] | undefined;
  readonly leaving: boolean;
  readonly choose: (layer: string) => void;
  readonly cite: (parts: readonly string[] | undefined) => void;
  readonly leave: (is: boolean) => void;
}

const SystemContext = createContext<System | undefined>(undefined);

const projectPath = /\/projects\/([^/#?]+)$/;

export function partOf(address: string): string | undefined {
  const [path = '', id] = address.split('#');
  const project = projectPath.exec(path)?.[1];
  return id ?? (project === undefined ? undefined : `projects-${project}`);
}

export function layerOf(part: string): string | undefined {
  return /^projects-(.+)$/.exec(part)?.[1];
}

export interface SystemProviderProps {
  readonly first: string;
  readonly children: ReactNode;
}

export function SystemProvider({ first, children }: SystemProviderProps) {
  const [chosen, choose] = useState(first);
  const [cited, cite] = useState<readonly string[]>();
  const [leaving, leave] = useState(false);
  const system = useMemo(
    () => ({ chosen, cited, leaving, choose, cite, leave }),
    [chosen, cited, leaving]
  );
  return <SystemContext value={system}>{children}</SystemContext>;
}

export function useSystem(): System {
  const system = useContext(SystemContext);
  if (system === undefined) {
    throw new Error('A part of the system stands outside its provider');
  }
  return system;
}

export interface FrontProps {
  readonly className: string | undefined;
  readonly children: ReactNode;
}

export function Front({ className, children }: FrontProps) {
  const { leaving } = useSystem();
  return (
    <div className={className} data-leaving={leaving ? '' : undefined}>
      {children}
    </div>
  );
}

export interface CitedProps {
  readonly part: string;
  readonly className: string | undefined;
  readonly children: ReactNode;
}

export function Cited({ part, className, children }: CitedProps) {
  const { cited } = useSystem();
  return (
    <span className={className} data-cited={cited?.includes(part) ? '' : undefined}>
      {children}
    </span>
  );
}
