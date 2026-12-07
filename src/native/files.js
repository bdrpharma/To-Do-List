import { isNative } from './platform'

/**
 * Save a text file. In the browser this triggers a normal download.
 * In the Android app (where `<a download>` does nothing) it writes the file to the
 * app cache and opens the system share sheet, so it can be saved to Files/Drive or sent.
 * Resolves to 'downloaded' | 'shared' | 'cancelled'.
 */
export async function saveTextFile(filename, content, mime) {
  if (!isNative) {
    const url = URL.createObjectURL(new Blob([content], { type: mime }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
    return 'downloaded'
  }

  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
  const { uri } = await Filesystem.writeFile({ path: filename, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 })
  try {
    await Share.share({ title: filename, files: [uri], dialogTitle: `Save or share ${filename}` })
    return 'shared'
  } catch (err) {
    if (/cancel/i.test(err?.message ?? '')) return 'cancelled'
    throw err
  }
}
