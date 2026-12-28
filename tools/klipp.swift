// Klipper ut en bit av en låt till media/<namn>.m4a. Kör från projektmappen:
//   swift tools/klipp.swift <ljudfil> <namn> <start> <stopp> <slut>
// Tider i sekunder i originallåten. <stopp> = precis innan raden som ska gissas.
import AVFoundation

let args = CommandLine.arguments
guard args.count == 6, let start = Double(args[3]), let stop = Double(args[4]), let end = Double(args[5]),
      start >= 0, start < stop, stop < end else {
    print("Användning: swift tools/klipp.swift <ljudfil> <namn> <start> <stopp> <slut>")
    exit(1)
}
let out = URL(fileURLWithPath: "media/\(args[2]).m4a")
let asset = AVURLAsset(url: URL(fileURLWithPath: args[1]), options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
guard let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A) else {
    print("Kan inte läsa \(args[1])")
    exit(1)
}
try? FileManager.default.removeItem(at: out)
export.outputURL = out
export.outputFileType = .m4a
let time = { (s: Double) in CMTime(seconds: s, preferredTimescale: 44100) }
export.timeRange = CMTimeRange(start: time(start), end: time(end))
let done = DispatchSemaphore(value: 0)
export.exportAsynchronously { done.signal() }
done.wait()
guard export.status == .completed else {
    print("Misslyckades: \(export.error?.localizedDescription ?? "okänt fel")")
    exit(1)
}
print("Klart. Lägg till i questions.js:")
print("  audio: { src: \"media/\(args[2]).m4a\", stop: \(String(format: "%g", stop - start)) },")
