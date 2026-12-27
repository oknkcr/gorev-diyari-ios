import AppIntents
import SwiftUI
import WidgetKit

struct DayEntry: TimelineEntry {
    let date: Date
    let state: DayState?
}

/// Bileşende bir göreve dokununca çalışır. Ödülü oyun açılınca oyun verir.
@available(iOS 17, *)
struct CompleteQuestIntent: AppIntent {
    static let title: LocalizedStringResource = "Görevi tamamla"
    static let isDiscoverable = false

    @Parameter(title: "Görev") var quest: String

    init() {}
    init(quest: String) { self.quest = quest }

    func perform() async throws -> some IntentResult {
        let now = Date()
        var marks = SharedStore.readMarks()
        guard let state = DayState.decode(SharedStore.read(.day))?.applying(marks, on: now),
              !state.work, state.next <= now.timeIntervalSince1970 * 1000,
              state.quests(on: now).contains(where: { $0.id == quest && !$0.d })
        else { return .result() }
        marks.append(Mark(id: quest, day: DayState.key(now), at: (now.timeIntervalSince1970 * 1000).rounded()))
        SharedStore.writeMarks(marks)
        return .result()
    }
}

struct DayProvider: TimelineProvider {
    func placeholder(in context: Context) -> DayEntry { DayEntry(date: Date(), state: nil) }

    private func load(_ date: Date) -> DayState? {
        DayState.decode(SharedStore.read(.day))?.applying(SharedStore.readMarks(), on: date)
    }

    func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
        completion(DayEntry(date: Date(), state: load(Date())))
    }

    /// Oyun her değişiklikte bileşeni yeniler. Sonraki kayıtlar bekleme bitince düğmeleri,
    /// gece yarısı da alışkanlıkları yeniden açar.
    func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
        let now = Date()
        let state = load(now)
        let calendar = Calendar.current
        let midnight = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now.addingTimeInterval(86400)
        let ready = Date(timeIntervalSince1970: (state?.next ?? 0) / 1000)
        var dates = [now, midnight]
        if ready > now, ready < midnight { dates.insert(ready, at: 1) }
        completion(Timeline(entries: dates.map { DayEntry(date: $0, state: state) }, policy: .atEnd))
    }
}

struct DayWidgetView: View {
    @Environment(\.widgetFamily) private var family
    var entry: DayEntry

    var body: some View {
        let summary = DaySummary(state: entry.state, date: entry.date)
        switch family {
        case .accessoryCircular:
            Gauge(value: summary.progress) { Text(verbatim: "✅") } currentValueLabel: {
                Text("\(summary.done)/\(summary.quests.count)")
            }
            .gaugeStyle(.accessoryCircularCapacity).clearBackground()
        case .accessoryRectangular:
            LockWidgetView(summary: summary).clearBackground()
        case .systemMedium:
            medium(summary).gameBackground()
        default:
            SmallWidgetView(summary: summary).gameBackground()
        }
    }
}

private extension DayWidgetView {
    func medium(_ summary: DaySummary) -> MediumWidgetView {
        guard #available(iOS 17, *) else { return MediumWidgetView(summary: summary) }
        return MediumWidgetView(summary: summary) { quest, label in
            AnyView(Button(intent: CompleteQuestIntent(quest: quest.id)) { label }.buttonStyle(.plain))
        }
    }
}

private extension View {
    @ViewBuilder func gameBackground() -> some View {
        if #available(iOS 17, *) {
            containerBackground(for: .widget) { WidgetColors.background }
        } else {
            padding().frame(maxWidth: .infinity, maxHeight: .infinity).background(WidgetColors.background)
        }
    }

    @ViewBuilder func clearBackground() -> some View {
        if #available(iOS 17, *) { containerBackground(for: .widget) { Color.clear } } else { self }
    }
}

@main
struct GorevBundle: WidgetBundle {
    var body: some Widget {
        GorevWidget()
        if #available(iOS 16.2, *) { SayacWidget() }
    }
}

struct GorevWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "gun", provider: DayProvider()) { DayWidgetView(entry: $0) }
            .configurationDisplayName("Günün görevleri")
            .description("Kalan görevlerin ve serin. Orta boyda göreve dokunup tamamlayabilirsin.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular])
    }
}
