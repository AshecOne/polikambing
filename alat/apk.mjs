// Bungkus dist/ menjadi APK Android: npm run apk  (tambah "-- pasang" untuk langsung memasangnya di HP yang tersambung USB)
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
const R = new URL('..', import.meta.url).pathname
const run = (cmd, args, cwd = R, env = process.env) => { const { status, error } = spawnSync(cmd, args, { cwd, env, stdio: 'inherit' }); if (error || status) { console.error(`Gagal: ${cmd} ${args.join(' ')}${error ? ' (' + error.message + ')' : ''}`); process.exit(1) } }
// Gradle untuk Capacitor 8 perlu JDK 21 ke atas; Android Studio membawanya sendiri
const versi = d => { try { return +/JAVA_VERSION="(\d+)/.exec(readFileSync(d + '/release', 'utf8'))[1] } catch { return 0 } }
const jdk = [process.env.JAVA_HOME, '/opt/android-studio/jbr', homedir() + '/android-studio/jbr', '/snap/android-studio/current/jbr', '/usr/lib/jvm/java-21-openjdk-amd64', '/Applications/Android Studio.app/Contents/jbr/Contents/Home'].find(d => d && versi(d) >= 21)
if (!jdk) { console.error('JDK 21 tidak ditemukan. Pasang Android Studio, atau arahkan JAVA_HOME ke JDK 21.'); process.exit(1) }
const sdk = process.env.ANDROID_HOME ?? homedir() + '/Android/Sdk'
if (!existsSync(sdk)) { console.error(`Android SDK tidak ada di ${sdk}. Pasang lewat Android Studio, atau atur ANDROID_HOME.`); process.exit(1) }
if (!existsSync(R + 'android')) { console.error('Folder android/ tidak ada. Folder ini tidak ikut di git; salin dari cadangan, atau buat baru dengan: npx cap add android'); process.exit(1) }
run('npx', ['cap', 'sync', 'android'])
run('./gradlew', ['assembleDebug', '--console=plain', '-q'], R + 'android', { ...process.env, JAVA_HOME: jdk, ANDROID_HOME: sdk })
const v = JSON.parse(readFileSync(R + 'package.json', 'utf8')).version, apk = `${R}empatnada-${v}.apk`
copyFileSync(R + 'android/app/build/outputs/apk/debug/app-debug.apk', apk)
console.log(`\nJadi: ${apk} (${(statSync(apk).size / 1e6).toFixed(1)} MB)`)
if (process.argv.includes('pasang')) run(sdk + '/platform-tools/adb', ['install', '-r', apk])
