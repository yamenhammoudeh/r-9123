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
                let buffer = try result.generateMaskedImage(
                    ofInstances: result.allInstances,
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
}

/// Our bridge view controller: registers the app's own plugins.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(SubjectLiftPlugin())
    }
}
