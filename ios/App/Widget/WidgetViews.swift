import SwiftUI

/// Bileşenin görünümleri. WidgetKit'e bağlı değildir, böylece scripts/gorunum-resmi.swift resmini çizebilir.
struct DaySummary {
    var streak: Int
    var level: Int
    var quests: [DayState.Quest]
    /// Yeni görev işaretlenebilecek an. Şimdi işaretlenebiliyorsa boş.
    var waitUntil: Date?
    var working: Bool
    var english: Bool

    init(state: DayState?, date: Date) {
        streak = state?.streak ?? 0
        level = state?.level ?? 1
        quests = state?.quests(on: date) ?? []
        working = state?.work ?? false
        english = state?.l == "en"
        let next = Date(timeIntervalSince1970: (state?.next ?? 0) / 1000)
        waitUntil = next > date ? next : nil
    }

    var done: Int { quests.filter(\.d).count }
    var open: [DayState.Quest] { quests.filter { !$0.d } }
    var progress: Double { quests.isEmpty ? 0 : Double(done) / Double(quests.count) }
    var title: String {
        if quests.isEmpty { return say("Bir görev ekle", "Add a quest") }
        if open.isEmpty { return say("Bugün tamam!", "All done today!") }
        return say("\(open.count) görev kaldı", open.count == 1 ? "1 quest left" : "\(open.count) quests left")
    }
    var levelText: String { say("Seviye \(level)", "Level \(level)") }
    func say(_ turkish: String, _ other: String) -> String { english ? other : turkish }
}

enum WidgetColors {
    static let gold = Color(red: 1, green: 0.83, blue: 0.35)
    static let background = LinearGradient(
        colors: [Color(red: 0.2, green: 0.13, blue: 0.37), Color(red: 0.07, green: 0.05, blue: 0.16)],
        startPoint: .top, endPoint: .bottom)
}

struct ProgressRing: View {
    var summary: DaySummary
    var width: CGFloat = 8

    var body: some View {
        ZStack {
            Circle().stroke(.white.opacity(0.18), lineWidth: width)
            Circle().trim(from: 0, to: summary.progress)
                .stroke(WidgetColors.gold, style: StrokeStyle(lineWidth: width, lineCap: .round))
                .rotationEffect(.degrees(-90))
            Text("\(summary.done)/\(summary.quests.count)").font(.system(.headline, design: .rounded)).minimumScaleFactor(0.6)
        }
    }
}

struct SmallWidgetView: View {
    var summary: DaySummary

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                ProgressRing(summary: summary).frame(width: 58, height: 58)
                Spacer()
                VStack(spacing: 0) {
                    Text("🔥").font(.title2)
                    Text("\(summary.streak)").font(.system(.headline, design: .rounded))
                }
            }
            Spacer(minLength: 0)
            Text(summary.title).font(.system(.subheadline, design: .rounded).bold())
            Text(summary.open.first.map { "\($0.e) \($0.n)" } ?? summary.levelText)
                .font(.caption).opacity(0.8).lineLimit(1)
        }
        .foregroundStyle(.white)
    }
}

/// `button`, satırı dokununca görevi tamamlayan düğmeye çevirir (iOS 17). Verilmezse satır yalnızca yazıdır.
struct MediumWidgetView: View {
    var summary: DaySummary
    var button: ((DayState.Quest, AnyView) -> AnyView)?

    private var canTap: Bool { button != nil && !summary.working && summary.waitUntil == nil }

    private func row(_ quest: DayState.Quest) -> AnyView {
        let text = Text("\(quest.e) \(quest.n)").font(.subheadline).lineLimit(1)
        guard canTap, let button else { return AnyView(text) }
        return button(quest, AnyView(HStack(spacing: 6) {
            Image(systemName: "circle").foregroundStyle(WidgetColors.gold)
            text
        }.contentShape(Rectangle())))
    }

    var body: some View {
        HStack(spacing: 16) {
            VStack(spacing: 8) {
                ProgressRing(summary: summary, width: 9).frame(width: 70, height: 70)
                Text(summary.say("🔥 \(summary.streak) gün", "🔥 \(summary.streak) days")).font(.system(.caption, design: .rounded).bold())
            }
            VStack(alignment: .leading, spacing: 6) {
                Text(summary.title).font(.system(.headline, design: .rounded)).foregroundStyle(WidgetColors.gold)
                ForEach(summary.open.prefix(3)) { quest in
                    row(quest)
                }
                if button != nil, !summary.open.isEmpty, summary.working {
                    Text(summary.say("Kahramanın çalışıyor", "Your hero is working")).font(.caption).opacity(0.7)
                } else if button != nil, !summary.open.isEmpty, let time = summary.waitUntil {
                    (Text(summary.say("⏳ Sıradaki görev ", "⏳ Next quest at ")) + Text(time, style: .time)).font(.caption).opacity(0.7)
                } else if summary.open.count > 3 {
                    Text(summary.say("ve \(summary.open.count - 3) görev daha", "and \(summary.open.count - 3) more")).font(.caption).opacity(0.7)
                }
                if summary.open.isEmpty { Text(summary.levelText).font(.subheadline).opacity(0.8) }
            }
            Spacer(minLength: 0)
        }
        .foregroundStyle(.white)
    }
}

struct LockWidgetView: View {
    var summary: DaySummary

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("🔥 \(summary.streak) · \(summary.title)").font(.headline).lineLimit(1)
            ForEach(summary.open.prefix(2)) { quest in
                Text(quest.n).font(.caption).lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
