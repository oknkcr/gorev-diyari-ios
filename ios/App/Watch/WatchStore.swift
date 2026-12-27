import Foundation
import WatchConnectivity

/// Telefondan gelen günlük özeti tutar, saatte işaretlenen görevleri telefona yollar.
final class WatchStore: NSObject, ObservableObject, WCSessionDelegate {
    static let wait: TimeInterval = 600 // Oyundaki QCD: iki görev arası 10 dakika.
    @Published private(set) var state: DayState?
    /// Telefonun henüz işlemediği işaretler: görev kimliği ve işaretlendiği an.
    @Published private(set) var marks: [String: Date] = [:]
    private let disk = UserDefaults.standard

    override init() {
        super.init()
        state = DayState.decode(disk.string(forKey: "gun"))
        marks = disk.dictionary(forKey: "isaret") as? [String: Date] ?? [:]
        guard WCSession.isSupported() else { return }
        WCSession.default.delegate = self
        WCSession.default.activate()
    }

    func quests(at date: Date) -> [DayState.Quest] {
        (state?.quests(on: date) ?? []).map { quest in
            var quest = quest
            if let mark = marks[quest.id], !quest.r || Calendar.current.isDate(mark, inSameDayAs: date) { quest.d = true }
            return quest
        }
    }

    /// Yeni görev işaretlenebilecek an.
    var nextTime: Date {
        let phone = Date(timeIntervalSince1970: (state?.next ?? 0) / 1000)
        return max(phone, marks.values.max()?.addingTimeInterval(Self.wait) ?? .distantPast)
    }

    func complete(_ quest: DayState.Quest) {
        let now = Date()
        guard !quest.d, state?.work != true, nextTime <= now else { return }
        marks[quest.id] = now
        disk.set(marks, forKey: "isaret")
        WCSession.default.transferUserInfo(["id": quest.id, "day": DayState.key(now), "at": (now.timeIntervalSince1970 * 1000).rounded()])
    }

    private func receive(_ context: [String: Any]) {
        guard let text = context["json"] as? String, let fresh = DayState.decode(text) else { return }
        DispatchQueue.main.async {
            self.state = fresh
            self.marks = self.marks.filter { $0.value.timeIntervalSince1970 * 1000 > fresh.ack + 1 }
            self.disk.set(text, forKey: "gun")
            self.disk.set(self.marks, forKey: "isaret")
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        receive(session.receivedApplicationContext)
    }

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        receive(applicationContext)
    }
}
