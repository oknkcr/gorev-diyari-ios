import Capacitor
import GameKit
import WatchConnectivity
import WidgetKit

/// Oyunun günlük özetini bileşene ve saate taşır, saatte ve bileşende işaretlenen görevleri oyuna verir, Game Center'ı açar.
@objc(DevicePlugin)
final class DevicePlugin: CAPPlugin, CAPBridgedPlugin, WCSessionDelegate {
    let identifier = "DevicePlugin"
    let jsName = "Device"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeMarks", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScores", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openScores", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "insets", returnType: CAPPluginReturnPromise),
    ]
    private let queueKey = "saatIsaretleri"
    private let lock = NSLock()
    private var latest = ""

    override func load() {
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    /// Çentiğin ve ana ekran çubuğunun oyun ekranını örten yüksekliği (nokta).
    @objc func insets(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let view = self?.bridge?.webView, let window = view.window else {
                call.reject("Pencere hazır değil")
                return
            }
            let frame = view.convert(view.bounds, to: window)
            call.resolve([
                "top": max(0, window.safeAreaInsets.top - frame.minY),
                "bottom": max(0, window.safeAreaInsets.bottom - (window.bounds.maxY - frame.maxY)),
            ])
        }
    }

    // MARK: Bileşen ve saat

    @objc func sync(_ call: CAPPluginCall) {
        latest = call.getString("json") ?? ""
        SharedStore.write(latest, to: .day)
        WidgetCenter.shared.reloadAllTimelines()
        sendToWatch()
        call.resolve()
    }

    private func sendToWatch() {
        let session = WCSession.default
        guard WCSession.isSupported(), session.activationState == .activated, session.isWatchAppInstalled, !latest.isEmpty else { return }
        try? session.updateApplicationContext(["json": latest])
    }

    /// Bekleyen işaretleri verir ve listeyi boşaltır.
    @objc func takeMarks(_ call: CAPPluginCall) {
        lock.lock()
        let marks = UserDefaults.standard.array(forKey: queueKey) as? [[String: Any]] ?? []
        UserDefaults.standard.removeObject(forKey: queueKey)
        lock.unlock()
        let widgetMarks = SharedStore.readMarks()
        if !widgetMarks.isEmpty { SharedStore.writeMarks([]) }
        let list: JSArray = marks.map { mark -> JSValue in
            ["id": mark["id"] as? String ?? "", "day": mark["day"] as? String ?? "", "at": mark["at"] as? Double ?? 0] as JSObject
        } + widgetMarks.map { ["id": $0.id, "day": $0.day, "at": $0.at] as JSObject }
        call.resolve(["marks": list])
    }

    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) {
        lock.lock()
        let marks = UserDefaults.standard.array(forKey: queueKey) as? [[String: Any]] ?? []
        UserDefaults.standard.set(marks + [userInfo], forKey: queueKey)
        lock.unlock()
        notifyListeners("marks", data: [:])
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        DispatchQueue.main.async { self.sendToWatch() }
    }

    func sessionWatchStateDidChange(_ session: WCSession) {
        DispatchQueue.main.async { self.sendToWatch() }
    }

    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    // MARK: Game Center

    /// Yalnızca oyuncu sıralamayı açtıysa çağrılır, kendiliğinden giriş istemez.
    @objc func submitScores(_ call: CAPPluginCall) {
        let scores = readScores(call)
        signIn { ok in
            guard ok else { return call.resolve(["state": "off"]) }
            self.submit(scores) { call.resolve(["state": $0]) }
        }
    }

    /// state: "ok", "off" (Game Center kapalı) ya da "none" (App Store Connect'te tablo yok).
    @objc func openScores(_ call: CAPPluginCall) {
        let scores = readScores(call)
        signIn { ok in
            guard ok else { return call.resolve(["state": "off"]) }
            self.submit(scores) { state in
                DispatchQueue.main.async {
                    if state == "ok" { GKAccessPoint.shared.trigger(state: .leaderboards) {} }
                    call.resolve(["state": state])
                }
            }
        }
    }

    private func readScores(_ call: CAPPluginCall) -> [String: Int] {
        var scores: [String: Int] = [:]
        for (id, value) in call.getObject("scores") ?? [:] {
            if let number = value as? NSNumber { scores[id] = number.intValue }
        }
        return scores
    }

    private func signIn(_ done: @escaping (Bool) -> Void) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated { return done(true) }
            var finished = false
            GKLocalPlayer.local.authenticateHandler = { [weak self] screen, _ in
                if let screen {
                    self?.bridge?.viewController?.present(screen, animated: true)
                    return
                }
                if finished { return }
                finished = true
                done(GKLocalPlayer.local.isAuthenticated)
            }
        }
    }

    private func submit(_ scores: [String: Int], _ done: @escaping (String) -> Void) {
        GKLeaderboard.loadLeaderboards(IDs: Array(scores.keys)) { boards, _ in
            guard let boards, !boards.isEmpty else { return done("none") }
            for board in boards {
                board.submitScore(scores[board.baseLeaderboardID] ?? 0, context: 0, player: GKLocalPlayer.local) { _ in }
            }
            done("ok")
        }
    }
}
