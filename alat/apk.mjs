// Bungkus dist/ menjadi aplikasi Android.
//   npm run apk             APK untuk dicoba sendiri (tambah "-- pasang" untuk langsung memasangnya di HP yang tersambung USB)
//   npm run emulator        APK untuk emulator: Tanya kambing memanggil server di komputer ini. Jalankan dulu: node alat/kambing.mjs
//   npm run aab             AAB bertanda tangan kunci rilis, untuk diunggah ke Play Console. Naikkan "version" di package.json tiap kali mengunggah.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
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
const emulator = process.argv.includes('emulator'), aab = process.argv.includes('aab'), kunci = homedir() + '/.config/polikambing/rilis.properties'
if (aab && !existsSync(kunci)) { console.error(`Kunci rilis belum ada di ${kunci}. Tanpa itu AAB tidak bertanda tangan dan ditolak Play Console.`); process.exit(1) }
// Plugin pengenal suara menerima kabar "mikrofon siap" dan kerasnya suara dari Android, tapi tidak meneruskannya. Diteruskan di sini, supaya layar bisa bilang kapan boleh bicara.
const MIK = R + 'node_modules/@capacitor-community/speech-recognition/android/src/main/java/com/getcapacitor/community/speechrecognition/SpeechRecognition.java'
let java = readFileSync(MIK, 'utf8')
for (const [kosong, isi] of [
  ['public void onReadyForSpeech(Bundle params) {}', 'public void onReadyForSpeech(Bundle params) { JSObject r = new JSObject(); r.put("status", "ready"); SpeechRecognition.this.notifyListeners(LISTENING_EVENT, r); }'],
  ['public void onRmsChanged(float rmsdB) {}', 'public void onRmsChanged(float rmsdB) { JSObject r = new JSObject(); r.put("rms", (double) rmsdB); SpeechRecognition.this.notifyListeners("level", r); }'],
]) if (!java.includes(isi)) { if (!java.includes(kosong)) { console.error('Plugin pengenal suara sudah berubah; sesuaikan tambalannya di alat/apk.mjs.'); process.exit(1) } java = java.replace(kosong, isi) }
writeFileSync(MIK, java)
run('npx', ['cap', 'sync', 'android'])
run('./gradlew', [aab ? 'bundleRelease' : 'assembleDebug', '--console=plain', '-q'], R + 'android', { ...process.env, JAVA_HOME: jdk, ANDROID_HOME: sdk })
const v = JSON.parse(readFileSync(R + 'package.json', 'utf8')).version, hasil = `${R}polikambing-${emulator ? 'emulator' : v}.${aab ? 'aab' : 'apk'}`
copyFileSync(R + 'android/app/build/outputs/' + (aab ? 'bundle/release/app-release.aab' : 'apk/debug/app-debug.apk'), hasil)
console.log(`\nJadi: ${hasil} (${(statSync(hasil).size / 1e6).toFixed(1)} MB)`)
if (emulator) {
  const adb = (...a) => run(sdk + '/platform-tools/adb', ['-e', ...a])
  adb('install', '-r', hasil); adb('reverse', 'tcp:5320', 'tcp:5320'); adb('shell', 'am', 'start', '-n', 'com.ashecone.polikambing/.MainActivity')
}
if (!aab && process.argv.includes('pasang')) run(sdk + '/platform-tools/adb', ['install', '-r', hasil])
