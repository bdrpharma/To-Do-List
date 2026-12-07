// Runs the Android Gradle wrapper from the project root on any OS:
//   node scripts/gradle.mjs assembleDebug
// (npm's Windows shell may not run `gradlew` from the current folder.)
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const androidDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'android')
const isWin = process.platform === 'win32'
// Use the full path: some Windows setups don't run programs from the current folder.
const wrapper = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew')

const { status, error } = spawnSync(isWin ? `"${wrapper}"` : wrapper, process.argv.slice(2), { cwd: androidDir, stdio: 'inherit', shell: isWin })
if (error) {
  console.error(error.message)
  process.exit(1)
}
process.exit(status ?? 1)
