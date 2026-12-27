import SwiftUI
import WidgetKit

struct DayEntry: TimelineEntry {
    let date: Date
    let state: DayState?
}

struct DayProvider: TimelineProvider {
    func placeholder(in context: Context) -> DayEntry { DayEntry(date: Date(), state: nil) }

    func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
        completion(DayEntry(date: Date(), state: DayState.decode(SharedStore.read())))
    }

    /// Oyun her değişiklikte bileşeni yeniler. İkinci kayıt gece yarısı alışkanlıkları yeniden açar.
    func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
        let state = DayState.decode(SharedStore.read())
        let now = Date()
        let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86400 + 7200))
        let next = midnight > now ? midnight : now.addingTimeInterval(86400)
        completion(Timeline(entries: [DayEntry(date: now, state: state), DayEntry(date: next, state: state)], policy: .atEnd))
    }
}

struct DayWidgetView: View {
    @Environment(\.widgetFamily) private var family
    var entry: DayEntry

    var body: some View {
        let summary = DaySummary(state: entry.state, date: entry.date)
        switch family {
        case .accessoryCircular:
            Gauge(value: summary.progress) { Text("Görev") } currentValueLabel: {
                Text("\(summary.done)/\(summary.quests.count)")
            }
            .gaugeStyle(.accessoryCircularCapacity).clearBackground()
        case .accessoryRectangular:
            LockWidgetView(summary: summary).clearBackground()
        case .systemMedium:
            MediumWidgetView(summary: summary).gameBackground()
        default:
            SmallWidgetView(summary: summary).gameBackground()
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
struct GorevWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "gun", provider: DayProvider()) { DayWidgetView(entry: $0) }
            .configurationDisplayName("Günün görevleri")
            .description("Kalan görevlerin ve serin.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular])
    }
}
