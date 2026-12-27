import ActivityKit
import SwiftUI
import WidgetKit

@available(iOS 16.2, *)
struct SayacWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: SayacAttributes.self) { context in
            SayacLockView(context: context)
                .activityBackgroundTint(Color(red: 0.09, green: 0.06, blue: 0.2))
                .activitySystemActionForegroundColor(WidgetColors.gold)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(context.attributes.emoji).font(.largeTitle) }
                DynamicIslandExpandedRegion(.trailing) {
                    SayacTime(context: context).font(.title2.bold()).frame(maxWidth: 96)
                }
                DynamicIslandExpandedRegion(.center) { Text(context.attributes.title).font(.headline).lineLimit(1) }
                DynamicIslandExpandedRegion(.bottom) { SayacBar(context: context) }
            } compactLeading: {
                Text(context.attributes.emoji)
            } compactTrailing: {
                SayacTime(context: context).font(.caption.bold()).frame(maxWidth: 52)
            } minimal: {
                Text(context.attributes.emoji)
            }
            .keylineTint(WidgetColors.gold)
        }
    }
}

@available(iOS 16.2, *)
private struct SayacTime: View {
    let context: ActivityViewContext<SayacAttributes>

    var body: some View {
        if context.isStale {
            Text(context.attributes.over).foregroundStyle(WidgetColors.gold)
        } else {
            Text(timerInterval: context.state.start...context.state.end, countsDown: true)
                .monospacedDigit()
                .multilineTextAlignment(.trailing)
                .foregroundStyle(WidgetColors.gold)
        }
    }
}

@available(iOS 16.2, *)
private struct SayacBar: View {
    let context: ActivityViewContext<SayacAttributes>

    var body: some View {
        ProgressView(timerInterval: context.state.start...context.state.end, countsDown: false) {
            EmptyView()
        } currentValueLabel: {
            EmptyView()
        }
        .tint(WidgetColors.gold)
    }
}

@available(iOS 16.2, *)
private struct SayacLockView: View {
    let context: ActivityViewContext<SayacAttributes>

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 12) {
                Text(context.attributes.emoji).font(.largeTitle)
                VStack(alignment: .leading, spacing: 2) {
                    Text(context.attributes.title).font(.system(.headline, design: .rounded)).lineLimit(1)
                    Text(context.isStale ? context.attributes.done : context.attributes.game).font(.caption).opacity(0.75).lineLimit(1)
                }
                Spacer(minLength: 0)
                SayacTime(context: context).font(.system(.title, design: .rounded).bold()).frame(maxWidth: 130, alignment: .trailing)
            }
            SayacBar(context: context)
        }
        .foregroundStyle(.white)
        .padding(16)
    }
}
