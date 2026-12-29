// DOM adapter for EVA-UI's Stat Tile (MIT, see licenses/eva-ui.txt).
import { element } from './dom'

export function statTile(label: string, caption: string, labelJp?: string) {
  const tile = element('div', null, 'eu-sync-ro eu-sync-part')
  const key = element('span', label, 'eu-sync-ro-k')
  if (labelJp) {
    const jp = element('i', labelJp)
    jp.lang = 'ja'
    key.append(jp)
  }
  const row = element('span', null, 'eu-sync-ro-v')
  row.dataset.bloom = 'text'
  const value = element('b')
  row.append(value)
  tile.append(key, row, element('span', caption, 'eu-sync-ro-sub'))
  return { tile, key, row, value }
}
