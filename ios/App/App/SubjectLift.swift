import UIKit
import Capacitor
import Vision
import CoreImage

/// Lifts the toy out of the photo on the device with Apple's Vision subject lifting
/// (the same tech as "Copy subject" in Photos). Free, private and ~1 s. iOS 17+.
@objc(SubjectLiftPlugin)
public class SubjectLiftPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SubjectLiftPlugin"
    public let jsName = "SubjectLift"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "lift", returnType: CAPPluginReturnPromise)
    ]

    @objc func lift(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.unavailable("Krever iOS 17")
            return
        }
        guard var b64 = call.getString("image") else {
            call.reject("Mangler bilde")
            return
        }
        if b64.hasPrefix("data:"), let comma = b64.firstIndex(of: ",") {
            b64 = String(b64[b64.index(after: comma)...])
        }
        guard let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters),
              let photo = UIImage(data: data) else {
            call.reject("Kunne ikke lese bildet")
            return
        }

        DispatchQueue.global(qos: .userInitiated).async {
            // Upright and at most 1600 px, so orientation is right and it stays fast.
            let maxSide: CGFloat = 1600
            let k = min(1, maxSide / max(photo.size.width, photo.size.height))
            let size = CGSize(width: floor(photo.size.width * k), height: floor(photo.size.height * k))
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            let upright = UIGraphicsImageRenderer(size: size, format: format).image { _ in
                photo.draw(in: CGRect(origin: .zero, size: size))
            }
            guard let cg = upright.cgImage else {
                call.reject("Kunne ikke lese bildet")
                return
            }
            do {
                let request = VNGenerateForegroundInstanceMaskRequest()
                let handler = VNImageRequestHandler(cgImage: cg, options: [:])
                try handler.perform([request])
                guard let result = request.results?.first, !result.allInstances.isEmpty else {
                    call.reject("Fant ingen leke i bildet", "NO_SUBJECT")
                    return
                }
                // Only the toy: Vision finds every object in the photo, so keep the one that is
                // big and near the middle (where children aim the camera), plus any other piece
                // that is almost as important (e.g. a toy made of two parts).
                let chosen = Self.mainInstances(result)
                let buffer = try result.generateMaskedImage(
                    ofInstances: chosen,
                    from: handler,
                    croppedToInstancesExtent: false
                )
                let image = CIImage(cvPixelBuffer: buffer)
                let context = CIContext()
                guard let png = context.pngRepresentation(
                    of: image,
                    format: .RGBA8,
                    colorSpace: CGColorSpace(name: CGColorSpace.sRGB) ?? CGColorSpaceCreateDeviceRGB()
                ) else {
                    call.reject("Kunne ikke lage utklipp")
                    return
                }
                call.resolve(["image": "data:image/png;base64," + png.base64EncodedString()])
            } catch {
                call.reject("Utklipp feilet: \(error.localizedDescription)")
            }
        }
    }

    /// Score each instance by area, weighted towards the centre of the photo.
    @available(iOS 17.0, *)
    static func mainInstances(_ result: VNInstanceMaskObservation) -> IndexSet {
        let all = result.allInstances
        guard all.count > 1 else { return all }
        let mask = result.instanceMask
        CVPixelBufferLockBaseAddress(mask, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
        guard let base = CVPixelBufferGetBaseAddress(mask) else { return all }
        let w = CVPixelBufferGetWidth(mask), h = CVPixelBufferGetHeight(mask)
        let rowBytes = CVPixelBufferGetBytesPerRow(mask)
        let px = base.assumingMemoryBound(to: UInt8.self)
        var score = [Int: Double]()
        let step = 2
        for y in stride(from: 0, to: h, by: step) {
            let dy = Double(y) / Double(h) - 0.5
            for x in stride(from: 0, to: w, by: step) {
                let label = Int(px[y * rowBytes + x])
                if label == 0 { continue }
                let dx = Double(x) / Double(w) - 0.5
                let centre = max(0, 1 - (dx * dx + dy * dy).squareRoot() * 1.6) // 1 in the middle, 0 at the corners
                score[label, default: 0] += 0.25 + centre
            }
        }
        guard let best = score.max(by: { $0.value < $1.value }) else { return all }
        var keep = IndexSet(integer: best.key)
        for (label, s) in score where label != best.key && s >= best.value * 0.6 {
            keep.insert(label)
        }
        return keep
    }
}

/// Our bridge view controller: registers the app's own plugins.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SubjectLiftPlugin())
    }
}
