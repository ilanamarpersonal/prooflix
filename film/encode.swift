// Re-encodes the rendered film with Apple's own encoder, in plain settings every iPhone accepts.
//   swiftc -O encode.swift -o encode && ./encode master.mp4 out.mp4 <width> <height> <video bits per second>
import AVFoundation

let a = CommandLine.arguments
let (w, h, rate) = (Int(a[3])!, Int(a[4])!, Int(a[5])!)
let out = URL(fileURLWithPath: a[2])
try? FileManager.default.removeItem(at: out)
let done = DispatchSemaphore(value: 0)
Task {
  do {
    let asset = AVURLAsset(url: URL(fileURLWithPath: a[1]))
    let vt = try await asset.loadTracks(withMediaType: .video)[0], at = try await asset.loadTracks(withMediaType: .audio)[0]
    let reader = try AVAssetReader(asset: asset), writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
    writer.shouldOptimizeForNetworkUse = true // index first, so it starts before it is fully loaded
    let vo = AVAssetReaderTrackOutput(track: vt, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
    let ao = AVAssetReaderTrackOutput(track: at, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM])
    let vi = AVAssetWriterInput(mediaType: .video, outputSettings: [
      AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h,
      AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
      AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: rate, AVVideoProfileLevelKey: AVVideoProfileLevelH264MainAutoLevel, AVVideoAllowFrameReorderingKey: false, AVVideoMaxKeyFrameIntervalKey: 60, AVVideoExpectedSourceFrameRateKey: 30]])
    let ai = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 128000])
    for (i, o) in [(vi, vo), (ai, ao)] { i.expectsMediaDataInRealTime = false; reader.add(o); writer.add(i) }
    reader.startReading(); writer.startWriting(); writer.startSession(atSourceTime: .zero)
    let group = DispatchGroup()
    for (i, o) in [(vi, vo), (ai, ao)] {
      group.enter()
      i.requestMediaDataWhenReady(on: DispatchQueue(label: i.mediaType.rawValue)) {
        while i.isReadyForMoreMediaData {
          guard let s = o.copyNextSampleBuffer() else { i.markAsFinished(); group.leave(); return }
          i.append(s)
        }
      }
    }
    group.notify(queue: .global()) { _ = reader.status; writer.finishWriting { // holds on to the reader until the end
      print(a[2], writer.status == .completed ? "ok" : "failed \(String(describing: writer.error))"); done.signal() } }
  } catch { print(error); exit(1) }
}
done.wait()
