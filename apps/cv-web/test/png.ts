export const pngSignature: readonly number[] = [137, 80, 78, 71, 13, 10, 26, 10];

export interface Png {
  readonly signature: readonly number[];
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
}

export async function pngOf(response: Response): Promise<Png> {
  const data = new Uint8Array(await response.arrayBuffer());
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return {
    signature: [...data.subarray(0, 8)],
    width: view.getUint32(16),
    height: view.getUint32(20),
    bytes: data.byteLength,
  };
}
