import Foundation

/// Oyun kapalıyken tamamlanan görev. Oyun açılınca watchMarks() ile işler.
struct Mark: Codable, Equatable {
    /// Oyundaki QCD: iki görev arası 10 dakika.
    static let wait: TimeInterval = 600
    var id: String
    var day: String
    /// Milisaniye.
    var at: Double
}

/// Oyunun telefon dışına (ana ekran bileşeni ve Apple Watch) gönderdiği günlük özet.
/// Alan adları oyun/index.html içindeki deviceState() ile aynı olmalı.
struct DayState: Codable, Equatable {
    struct Quest: Codable, Equatable, Identifiable {
        var id: String
        var n: String
        var e: String
        /// Özetin yazıldığı gün bitirildi mi.
        var d: Bool
        /// Tekrarlanan alışkanlık mı. Değilse bir kez bitirilir.
        var r: Bool
        /// Alışkanlığın günleri (0 = Pazar). Boşsa her gün.
        var w: [Int]?
    }

    /// Oyunun dili: "tr" ya da "en". Eski özetlerde yoktur.
    var l: String?
    var day: String
    var name: String
    var level: Int
    var streak: Int
    /// Yeni görev tamamlanabilecek an (milisaniye).
    var next: Double
    /// Kahraman çalışıyorsa görev tamamlanamaz.
    var work: Bool
    /// Oyunun işlediği son saat işareti (milisaniye).
    var ack: Double
    var quests: [Quest]

    /// Bileşenin ve saatin yazıları oyunun diline uyar.
    func say(_ turkish: String, _ english: String) -> String { l == "en" ? english : turkish }

    /// Dışarıda işaretlenen görevler bitmiş sayılır, sıradaki görevin bekleme süresi uzar.
    func applying(_ marks: [Mark], on date: Date) -> DayState {
        let today = Self.key(date)
        var state = self
        for mark in marks {
            guard let i = state.quests.firstIndex(where: { $0.id == mark.id }) else { continue }
            if state.quests[i].r && mark.day != today { continue }
            if state.day != today && state.quests[i].r { state = state.opened(on: date) }
            state.quests[i].d = true
            state.next = max(state.next, mark.at + Mark.wait * 1000)
        }
        return state
    }

    /// Yeni günün özeti: alışkanlıklar yeniden açık.
    private func opened(on date: Date) -> DayState {
        var state = self
        state.day = Self.key(date)
        for i in state.quests.indices where state.quests[i].r { state.quests[i].d = false }
        return state
    }

    static func decode(_ text: String?) -> DayState? {
        guard let data = text?.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(DayState.self, from: data)
    }

    static func key(_ date: Date) -> String {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    /// Verilen günün görevleri. Gün değiştiyse alışkanlıklar yeniden açılır.
    func quests(on date: Date) -> [Quest] {
        let sameDay = Self.key(date) == day
        let weekday = Calendar(identifier: .gregorian).component(.weekday, from: date) - 1
        return quests.compactMap { quest in
            if let days = quest.w, !days.contains(weekday) { return nil }
            if sameDay { return quest }
            if !quest.r && quest.d { return nil }
            var open = quest
            open.d = false
            return open
        }
    }
}
