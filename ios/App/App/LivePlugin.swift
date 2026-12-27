import ActivityKit
import Capacitor

/// Kilit ekranındaki ve Dynamic Island'daki canlı sayacı açar, kapatır.
@objc(LivePlugin)
final class LivePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LivePlugin"
    let jsName = "Live"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "show", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hide", returnType: CAPPluginReturnPromise),
    ]

    /// start ve end milisaniyedir. Aynı sayaç zaten açıksa dokunmaz.
    @objc func show(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), ActivityAuthorizationInfo().areActivitiesEnabled else {
            return call.resolve(["state": "off"])
        }
        let start = Date(timeIntervalSince1970: (call.getDouble("start") ?? 0) / 1000)
        let end = Date(timeIntervalSince1970: (call.getDouble("end") ?? 0) / 1000)
        guard end > start, end > Date() else { return call.resolve(["state": "off"]) }
        let attributes = SayacAttributes(
            key: call.getString("key") ?? "", emoji: call.getString("emoji") ?? "⏳",
            title: call.getString("title") ?? "", done: call.getString("done") ?? "",
            game: call.getString("game") ?? "", over: call.getString("over") ?? "")
        let content = ActivityContent(state: SayacAttributes.ContentState(start: start, end: end), staleDate: end)
        Task {
            var open = false
            for activity in Activity<SayacAttributes>.activities {
                if activity.attributes.key == attributes.key, activity.content.state == content.state, activity.activityState == .active {
                    open = true
                } else {
                    await activity.end(nil, dismissalPolicy: .immediate)
                }
            }
            if open { return call.resolve(["state": "ok"]) }
            do {
                _ = try Activity.request(attributes: attributes, content: content, pushType: nil)
                call.resolve(["state": "ok"])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func hide(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else { return call.resolve() }
        Task {
            for activity in Activity<SayacAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            call.resolve()
        }
    }
}
