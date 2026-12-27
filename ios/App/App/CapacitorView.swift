import SwiftUI
import Capacitor
import CoreMotion

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        GameViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(StepsPlugin())
        bridge?.registerPluginInstance(DevicePlugin())
        bridge?.registerPluginInstance(LivePlugin())
        bridge?.registerPluginInstance(CloudPlugin())
        bridge?.registerPluginInstance(CalendarPlugin())
    }
}

/// Bugünün adım sayısını telefonun hareket sensöründen okur. Veri telefondan çıkmaz.
@objc(StepsPlugin)
final class StepsPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "StepsPlugin"
    let jsName = "Steps"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "today", returnType: CAPPluginReturnPromise)
    ]
    private let pedometer = CMPedometer()

    /// İlk çağrıda iOS hareket izni sorar. state: "ok", "denied" ya da "none" (sensör yok).
    @objc func today(_ call: CAPPluginCall) {
        guard CMPedometer.isStepCountingAvailable() else {
            call.resolve(["state": "none", "steps": 0])
            return
        }
        let now = Date()
        pedometer.queryPedometerData(from: Calendar.current.startOfDay(for: now), to: now) { data, _ in
            if let data = data {
                call.resolve(["state": "ok", "steps": data.numberOfSteps.intValue])
                return
            }
            let status = CMPedometer.authorizationStatus()
            let denied = status == .denied || status == .restricted
            call.resolve(["state": denied ? "denied" : "ok", "steps": 0])
        }
    }
}
