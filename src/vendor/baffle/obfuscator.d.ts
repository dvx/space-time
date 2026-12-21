interface Mask {
  readonly value: string
  readonly bitmap: number[]
  text(value: string): Mask
  render(characters: string): string
}
declare function obfuscator(title: HTMLElement): Mask
export default obfuscator
