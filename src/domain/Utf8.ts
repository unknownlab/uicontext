// The same UTF-8 codecs Effect uses. Hermes has TextEncoder and NativeMetro supplies a missing
// TextDecoder. Their DOM typings aren't part of the phone's lib. Keep these declarations local.
declare const TextEncoder: new () => { encode(text: string): Uint8Array<ArrayBuffer> }
declare const TextDecoder: new () => { decode(bytes: Uint8Array): string }

export const encodeUtf8 = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text)
export const decodeUtf8 = (bytes: Uint8Array): string => new TextDecoder().decode(bytes)
